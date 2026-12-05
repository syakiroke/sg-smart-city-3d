import json
import re
from pathlib import Path
import geopandas as gpd

PROJECT_ROOT = Path(__file__).resolve().parent

# Daftar direktori sumber spesifik dari struktur kompleks Anda
# (Tetap menelusuri seluruh subfolder di dalamnya secara rekursif)
SOURCE_DIRS = [
    PROJECT_ROOT / "data" / "1. Data Spasial & Referensi Master (Statis  Periodik)",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Geospatial",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Facts & Figures",
    PROJECT_ROOT / "data" / "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm" /  "EVCBatch",
    PROJECT_ROOT / "data" / "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm" /  "PubFloodAlerts",
    PROJECT_ROOT / "data" / "4. Data Pelanggaran Lalu Lintas (Violations)",
]

OUTPUT_DIR = PROJECT_ROOT / "public" / "data" / "geojson"
FALLBACK_CRS = "EPSG:3414"  # SVY21 Singapura jika .prj tidak terbaca
TARGET_CRS = "EPSG:4326"    # WGS84 [lon, lat] untuk peta web


def slug_part(text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", text.strip().lower()).strip("_")
    return cleaned or "item"


def build_clean_rel_path(file_path: Path, base_dir: Path) -> Path:
    """Membentuk path relatif yang bersih tanpa spasi berlebih atau karakter khusus."""
    rel_parts = list(file_path.relative_to(base_dir).parts)
    folder_parts = [slug_part(p) for p in rel_parts[:-1]]
    stem_clean = slug_part(Path(rel_parts[-1]).stem)
    return Path(*folder_parts, f"{stem_clean}.geojson")


def normalize_geodataframe(gdf: gpd.GeoDataFrame, source_label: str) -> tuple[gpd.GeoDataFrame, str]:
    orig_crs = str(gdf.crs) if gdf.crs is not None else f"NONE (fallback {FALLBACK_CRS})"
    if gdf.crs is None:
        gdf = gdf.set_crs(FALLBACK_CRS)

    if str(gdf.crs) != TARGET_CRS:
        gdf = gdf.to_crs(TARGET_CRS)

    # Buang baris dengan geometri kosong/invalid jika ada
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty].copy()

    # Konversi kolom bertipe waktu/timestamp ke string agar aman saat ekspor JSON
    for col in gdf.columns:
        if col != gdf.geometry.name:
            if "datetime" in str(gdf[col].dtype) or "timestamp" in str(gdf[col].dtype):
                gdf[col] = gdf[col].astype(str)

    return gdf, orig_crs


def run_conversion() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []
    processed_sources = set()

    for src_dir in SOURCE_DIRS:
        if not src_dir.exists():
            print(f"[INFO] Folder belum ada / dilewati: {src_dir}")
            continue

        # 1. Proses semua file .shp di seluruh kedalaman subfolder
        for shp_path in sorted(src_dir.rglob("*.shp")):
            resolved_key = str(shp_path.resolve())
            if resolved_key in processed_sources:
                continue
            processed_sources.add(resolved_key)

            try:
                gdf = gpd.read_file(shp_path)
                if gdf.empty:
                    print(f"[SKIP] Shapefile kosong: {shp_path}")
                    continue

                gdf, orig_crs = normalize_geodataframe(gdf, shp_path.name)
                out_rel = build_clean_rel_path(shp_path, src_dir)
                out_file = OUTPUT_DIR / out_rel
                out_file.parent.mkdir(parents=True, exist_ok=True)

                gdf.to_file(out_file, driver="GeoJSON")
                manifest.append({
                    "type": "converted_shp",
                    "source_file": str(shp_path.relative_to(PROJECT_ROOT)),
                    "output_file": str(out_file.relative_to(PROJECT_ROOT)),
                    "url_path": f"/data/geojson/{out_rel.as_posix()}",
                    "original_crs": orig_crs,
                    "target_crs": TARGET_CRS,
                    "feature_count": len(gdf),
                })
                print(f"[SHP -> GEOJSON] {shp_path.name} ({len(gdf)} fitur) -> {out_rel.as_posix()}")

            except Exception as exc:
                print(f"[ERR SHP] {shp_path}: {exc}")

        # 2. Proses file .geojson yang memang sudah berformat GeoJSON
        for gj_path in sorted(src_dir.rglob("*.geojson")):
            resolved_key = str(gj_path.resolve())
            if resolved_key in processed_sources:
                continue
            processed_sources.add(resolved_key)

            try:
                gdf = gpd.read_file(gj_path)
                gdf, orig_crs = normalize_geodataframe(gdf, gj_path.name)
                out_rel = build_clean_rel_path(gj_path, src_dir)
                out_file = OUTPUT_DIR / out_rel
                out_file.parent.mkdir(parents=True, exist_ok=True)

                gdf.to_file(out_file, driver="GeoJSON")
                manifest.append({
                    "type": "normalized_geojson",
                    "source_file": str(gj_path.relative_to(PROJECT_ROOT)),
                    "output_file": str(out_file.relative_to(PROJECT_ROOT)),
                    "url_path": f"/data/geojson/{out_rel.as_posix()}",
                    "original_crs": orig_crs,
                    "target_crs": TARGET_CRS,
                    "feature_count": len(gdf),
                })
                print(f"[GEOJSON OK]    {gj_path.name} ({len(gdf)} fitur) -> {out_rel.as_posix()}")

            except Exception as exc:
                print(f"[ERR GEOJSON] {gj_path}: {exc}")

    manifest_path = OUTPUT_DIR / "manifest_geojson.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nSelesai. Total layer siap pakai: {len(manifest)}")
    print(f"Manifest tersimpan di: {manifest_path}")


if __name__ == "__main__":
    run_conversion()