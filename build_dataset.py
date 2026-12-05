import json
import math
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

OUT_JSON_DIR = PROJECT_ROOT / "public" / "data" / "json"

def sanitize_records(records: list[dict]) -> list[dict]:
    cleaned = []
    for row in records:
        item = {}
        for k, v in row.items():
            if v is None:
                continue
            if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
                continue
            if isinstance(v, str):
                s = v.strip()
                if s == "" or s.lower() in {"nan", "null", "none"}:
                    continue
                item[k] = s
            else:
                item[k] = v
        cleaned.append(item)
    return cleaned


def csv_to_json(csv_path: Path, out_path: Path) -> int:
    df = pd.read_csv(csv_path)
    records = sanitize_records(df.to_dict(orient="records"))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps(records, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    return len(records)


def build_all_datasets():
    OUT_JSON_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}

    csv_targets = {
    "ev_charging_points_sep_2026": PROJECT_ROOT
    / "data"
    / "2. Data Lalu Lintas & Kecepatan Realtime"
    / "Facts & Figures"
    / "Electric Vehicles and Charging Points"
    / "Electric_Vehicle_Charging_Points_Sep 2026.csv",
    "annual_street_lighting": PROJECT_ROOT
    / "data"
    / "2. Data Lalu Lintas & Kecepatan Realtime"
    / "Facts & Figures"
    / "Road Infrastructure"
    / "Street Lighting"
    / "annual_street_lighting.csv",
    "yearly_cycling_paths": PROJECT_ROOT
    / "data"
    / "2. Data Lalu Lintas & Kecepatan Realtime"
    / "Facts & Figures"
    / "Road Infrastructure"
    / "Total Kilometer of Cycling Path"
    / "yearly_cycling_paths_km.csv",
    "yearly_road_length": PROJECT_ROOT
    / "data"
    / "2. Data Lalu Lintas & Kecepatan Realtime"
    / "Facts & Figures"
    / "Road Infrastructure"
    / "Total Kilometer of Roads"
    / "yearly_road_length_km.csv",
}

    for key, src_csv in csv_targets.items():
        if src_csv.exists():
            out_file = OUT_JSON_DIR / f"{key}.json"
            count = csv_to_json(src_csv, out_file)
            manifest[key] = {
                "file": f"/data/json/{out_file.name}",
                "records": count,
            }
            print(f"[OK] {src_csv.name} -> {out_file.name} ({count} baris)")
        else:
            print(f"[SKIP] Tidak ditemukan: {src_csv}")

    (OUT_JSON_DIR / "manifest_extra.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


if __name__ == "__main__":
    build_all_datasets()