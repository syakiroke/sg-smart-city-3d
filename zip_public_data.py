from pathlib import Path
import shutil

PROJECT_ROOT = Path(__file__).resolve().parent
DATA_DIR = PROJECT_ROOT / "public" / "data"
ZIP_OUT_DIR = DATA_DIR  # Atau arahkan ke folder terpisah jika tidak ingin tercampur di public/data


def zip_folder_clean(source_folder: Path, output_zip_base: Path) -> Path:
    if not source_folder.exists():
        raise FileNotFoundError(f"Folder tidak ditemukan: {source_folder}")

    archive_path = shutil.make_archive(
        base_name=str(output_zip_base),
        format="zip",
        root_dir=str(source_folder.parent),
        base_dir=source_folder.name,
    )
    return Path(archive_path)


def main() -> None:
    for folder_name in ("geojson", "json"):
        src = DATA_DIR / folder_name
        out_base = ZIP_OUT_DIR / folder_name
        zip_file = zip_folder_clean(src, out_base)
        size_mb = zip_file.stat().st_size / (1024 * 1024)
        print(f"[OK] {zip_file.name} ({size_mb:.2f} MB) -> {zip_file}")


if __name__ == "__main__":
    main()