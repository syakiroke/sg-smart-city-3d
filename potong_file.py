import json
import math
from pathlib import Path

# potong_file.py berada di dalam sg-smart-city-3d/, sejajar dengan folder public/
BASE_DIR = Path(__file__).resolve().parent
DATA_JSON_DIR = BASE_DIR / "public" / "data" / "json"


def clean_val(val):
    if val is None:
        return None
    if isinstance(val, float) and math.isnan(val):
        return None
    if isinstance(val, str):
        s = val.strip()
        return None if s in ("", "NaN", "nan", "None", "null") else s
    return val


def compact_ev_item(item: dict, keep_fields: set[str], coord_precision: int = 6) -> dict:
    compacted = {}
    for k in keep_fields:
        if k not in item:
            continue
        v = clean_val(item[k])
        if k in ("latitude", "longitude") and isinstance(v, (int, float)):
            v = round(float(v), coord_precision)
        if v is not None:
            compacted[k] = v
    return compacted


def minify_infrastructure_ev(
    input_path: Path | None = None,
    output_path: Path | None = None,
    coord_precision: int = 6,
    keep_ev_fields: set[str] | None = None,
    compact_whitespace: bool = True,
):
    if input_path is None:
        input_path = DATA_JSON_DIR / "infrastructure_ev.json"
    if output_path is None:
        output_path = DATA_JSON_DIR / "infrastructure_ev.min.json"

    input_path = Path(input_path)
    output_path = Path(output_path)

    if keep_ev_fields is None:
        keep_ev_fields = {
            "evcpid",
            "operator",
            "no_of_charging_outlets",
            "plugtype",
            "charging_speed",
            "street_name",
            "building_name",
            "longitude",
            "latitude",
        }

    output_path.parent.mkdir(parents=True, exist_ok=True)

    raw_text = input_path.read_text(encoding="utf-8")
    data = json.loads(
        raw_text,
        parse_constant=lambda c: None if c in ("NaN", "Infinity", "-Infinity") else c,
    )

    ev_section = data.get("ev_charging_points_static")
    if isinstance(ev_section, dict) and isinstance(ev_section.get("items"), list):
        ev_section["items"] = [
            compact_ev_item(item, keep_ev_fields, coord_precision)
            for item in ev_section["items"]
            if isinstance(item, dict)
        ]
        ev_section["count"] = len(ev_section["items"])

    if compact_whitespace:
        serialized = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    else:
        serialized = json.dumps(data, ensure_ascii=False, indent=2)

    output_path.write_text(serialized, encoding="utf-8")

    orig_size = input_path.stat().st_size
    new_size = output_path.stat().st_size
    saved_pct = ((orig_size - new_size) / orig_size * 100) if orig_size else 0

    print(f"Input       : {input_path}")
    print(f"Output      : {output_path}")
    print(f"Ukuran awal : {orig_size / 1024:.1f} KB")
    print(f"Ukuran akhir: {new_size / 1024:.1f} KB")
    print(f"Penghematan : {saved_pct:.1f}%")


if __name__ == "__main__":
    minify_infrastructure_ev()