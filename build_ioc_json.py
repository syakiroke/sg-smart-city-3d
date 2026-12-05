import csv
import json
import re
from datetime import datetime, timezone
from pathlib import Path
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent

SOURCE_DIRS = [
    PROJECT_ROOT / "data" / "1. Data Spasial & Referensi Master (Statis  Periodik)",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Facts & Figures" / "Electric Vehicles and Charging Points",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Facts & Figures" / "Road Infrastructure" / "Street Lighting",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Facts & Figures" / "Road Infrastructure" / "Total Kilometer of Cycling Path",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Facts & Figures" / "Road Infrastructure" / "Total Kilometer of Roads",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Geospatial" / "Planned Road Changes" / "Shapefile",
    PROJECT_ROOT / "data" / "2. Data Lalu Lintas & Kecepatan Realtime" / "Geospatial" / "Planned Road Changes" / "ShapeFile(Interim)-NewSeletarLinkFlyover_22Jan2024",
    PROJECT_ROOT / "data" / "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm" / "EVCBatch",
    PROJECT_ROOT / "data" / "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm" / "PubFloodAlerts",
    PROJECT_ROOT / "data" / "4. Data Pelanggaran Lalu Lintas (Violations)",
]

# Sertakan juga folder induk kategori 3 agar RoadWorks.json & TrafficIncidents.json ikut terbaca
EXTRA_ROOT_DIRS = [
    PROJECT_ROOT / "data" / "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm",
]

OUTPUT_DIR = PROJECT_ROOT / "public" / "data" / "json"


def clean_key(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", str(name).strip().lower()).strip("_")
    return cleaned or "col"


def read_csv_safe(csv_path: Path) -> list[dict]:
    for enc in ("utf-8-sig", "utf-8", "cp1252", "latin1"):
        try:
            df = pd.read_csv(csv_path, encoding=enc)
            df.columns = [clean_key(c) for c in df.columns]
            df = df.dropna(how="all")
            records = df.where(pd.notna(df), None).to_dict(orient="records")
            return records
        except UnicodeDecodeError:
            continue
        except Exception as exc:
            print(f"[WARN CSV] {csv_path.name}: {exc}")
            break

    # Fallback standar csv module jika pandas gagal
    try:
        with csv_path.open("r", encoding="utf-8", errors="replace", newline="") as f:
            reader = csv.DictReader(f)
            return [{clean_key(k): v for k, v in row.items()} for row in reader]
    except Exception as exc:
        print(f"[ERR CSV] {csv_path}: {exc}")
        return []


def read_json_safe(json_path: Path):
    try:
        return json.loads(json_path.read_text(encoding="utf-8-sig"))
    except Exception as exc:
        print(f"[ERR JSON] {json_path}: {exc}")
        return None


def extract_list_payload(raw_json) -> list[dict]:
    if isinstance(raw_json, list):
        return [x for x in raw_json if isinstance(x, dict)]
    if isinstance(raw_json, dict):
        if isinstance(raw_json.get("value"), list):
            return [x for x in raw_json["value"] if isinstance(x, dict)]
        for v in raw_json.values():
            if isinstance(v, list) and v and isinstance(v[0], dict):
                return v
    return []


def normalize_point_item(item: dict, source_name: str, default_category: str) -> dict:
    # Cari nama field koordinat umum (LTA / GeoJSON / umum)
    lat = item.get("Latitude") or item.get("latitude") or item.get("lat")
    lon = item.get("Longitude") or item.get("longitude") or item.get("lon") or item.get("lng")

    try:
        lat = float(lat) if lat is not None and lat != "" else None
    except (ValueError, TypeError):
        lat = None

    try:
        lon = float(lon) if lon is not None and lon != "" else None
    except (ValueError, TypeError):
        lon = None

    title = (
        item.get("Type")
        or item.get("type")
        or item.get("RoadName")
        or item.get("Name")
        or item.get("name")
        or default_category
    )
    message = (
        item.get("Message")
        or item.get("message")
        or item.get("Description")
        or item.get("description")
        or ""
    )

    return {
        "source": source_name,
        "category": default_category,
        "title": str(title),
        "message": str(message),
        "lat": lat,
        "lon": lon,
        "raw": item,
    }


def collect_files() -> tuple[list[Path], list[Path]]:
    csv_files: dict[str, Path] = {}
    json_files: dict[str, Path] = {}

    all_roots = list(SOURCE_DIRS) + list(EXTRA_ROOT_DIRS)
    for root in all_roots:
        if not root.exists():
            continue
        # Jika root adalah folder kategori 3 induk, ambil file langsung di level root saja agar tidak duplikat
        if root.name == "3. Data Kesehatan IoT, Aset Lapangan & InsidenAlarm":
            candidates = list(root.glob("*.csv")) + list(root.glob("*.json"))
        else:
            candidates = list(root.rglob("*.csv")) + list(root.rglob("*.json"))

        for p in sorted(candidates):
            if "manifest_json.json" in p.name:
                continue
            key = str(p.resolve())
            if p.suffix.lower() == ".csv":
                csv_files[key] = p
            elif p.suffix.lower() == ".json":
                json_files[key] = p

    return sorted(csv_files.values()), sorted(json_files.values())


def count_geojson_features(gj_path: Path) -> int:
    try:
        data = json.loads(gj_path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("features"), list):
            return len(data["features"])
    except Exception:
        pass
    return 0


def build_ioc_json() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    csv_paths, json_paths = collect_files()

    manifest = []
    road_length_records = []
    cycling_records = []
    street_lighting_records = []
    ev_charging_csv_records = []

    incidents_items = []
    road_works_items = []
    flood_alerts_items = []
    evc_batch_items = []

    accidents_annual = []
    accidents_monthly = []
    accidents_causes = []
    violations_seed = None

    for p in csv_paths:
        rows = read_csv_safe(p)
        manifest.append({
            "format": "csv",
            "file": str(p.relative_to(PROJECT_ROOT)),
            "rows": len(rows),
        })

        lower_name = p.name.lower()
        if "road_length" in lower_name or "kilometer_of_road" in lower_name:
            road_length_records.extend(rows)
        elif "cycling" in lower_name:
            cycling_records.extend(rows)
        elif "street_lighting" in lower_name:
            street_lighting_records.extend(rows)
        elif "charging_points" in lower_name or "ev" in lower_name and "evc" in str(p).lower():
            ev_charging_csv_records.extend(rows)
        elif "casualtiesannual" in lower_name or "annual" in lower_name and "accident" in lower_name:
            accidents_annual.extend(rows)
        elif "casualtiesmonthly" in lower_name or "monthly" in lower_name and "accident" in lower_name:
            accidents_monthly.extend(rows)
        elif "causesofaccidents" in lower_name or "cause" in lower_name and "accident" in lower_name:
            accidents_causes.extend(rows)
        elif "flood" in str(p).lower():
            flood_alerts_items.extend([normalize_point_item(r, p.name, "flood_alert") for r in rows])
        elif "evcbatch" in str(p).lower():
            evc_batch_items.extend([normalize_point_item(r, p.name, "ev_batch") for r in rows])

    for p in json_paths:
        raw = read_json_safe(p)
        if raw is None:
            continue

        items = extract_list_payload(raw)
        manifest.append({
            "format": "json",
            "file": str(p.relative_to(PROJECT_ROOT)),
            "records": len(items) if items else 1,
        })

        lower_name = p.name.lower()
        parent_lower = str(p.parent).lower()

        if "violations_mock" in lower_name:
            violations_seed = raw
        elif "trafficincidents" in lower_name:
            incidents_items.extend([normalize_point_item(it, p.name, "traffic_incident") for it in items])
        elif "roadworks" in lower_name:
            road_works_items.extend([normalize_point_item(it, p.name, "road_work") for it in items])
        elif "flood" in lower_name or "flood" in parent_lower:
            flood_alerts_items.extend([normalize_point_item(it, p.name, "flood_alert") for it in items])
        elif "evcbatch" in lower_name or "evcbatch" in parent_lower:
            evc_batch_items.extend([normalize_point_item(it, p.name, "ev_batch") for it in items])

    # 1. infrastructure_ev.json
    infrastructure_ev = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "road_length": {
            "count": len(road_length_records),
            "latest": road_length_records[-1] if road_length_records else None,
            "series": road_length_records,
        },
        "cycling_paths": {
            "count": len(cycling_records),
            "latest": cycling_records[-1] if cycling_records else None,
            "series": cycling_records,
        },
        "street_lighting": {
            "count": len(street_lighting_records),
            "latest": street_lighting_records[-1] if street_lighting_records else None,
            "series": street_lighting_records,
        },
        "ev_charging_points_static": {
            "count": len(ev_charging_csv_records),
            "items": ev_charging_csv_records,
        },
    }
    (OUTPUT_DIR / "infrastructure_ev.json").write_text(
        json.dumps(infrastructure_ev, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # 2. operations_alerts.json
    operations_alerts = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "traffic_incidents_count": len(incidents_items),
            "road_works_count": len(road_works_items),
            "flood_alerts_count": len(flood_alerts_items),
            "evc_batch_count": len(evc_batch_items),
        },
        "traffic_incidents": incidents_items,
        "road_works": road_works_items,
        "flood_alerts": flood_alerts_items,
        "evc_batch": evc_batch_items,
    }
    (OUTPUT_DIR / "operations_alerts.json").write_text(
        json.dumps(operations_alerts, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # 3. violations_summary.json
    geojson_dir = PROJECT_ROOT / "public" / "data" / "geojson"
    camera_counts = {}
    if geojson_dir.exists():
        for gj in geojson_dir.rglob("*.geojson"):
            if "camera" in gj.name.lower():
                camera_counts[gj.name] = count_geojson_features(gj)

    violations_summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "violations_seed": violations_seed,
        "enforcement_cameras_geojson": {
            "total_cameras": sum(camera_counts.values()),
            "by_layer": camera_counts,
        },
        "accidents_reference": {
            "annual_count": len(accidents_annual),
            "monthly_count": len(accidents_monthly),
            "causes_count": len(accidents_causes),
            "annual_latest": accidents_annual[-1] if accidents_annual else None,
            "monthly_latest": accidents_monthly[-1] if accidents_monthly else None,
            "causes_sample": accidents_causes[:20],
        },
    }
    (OUTPUT_DIR / "violations_summary.json").write_text(
        json.dumps(violations_summary, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # 4. manifest_json.json
    (OUTPUT_DIR / "manifest_json.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print(f"Selesai memproses {len(csv_paths)} CSV dan {len(json_paths)} JSON.")
    print(f"Output tersimpan di: {OUTPUT_DIR}")


if __name__ == "__main__":
    build_ioc_json()