from pathlib import Path
import polars as pl

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "extracted"
OUT = ROOT / "data" / "parquet"
OUT.mkdir(parents=True, exist_ok=True)

csv_files = sorted(RAW.rglob("*.csv"))
if not csv_files:
    raise SystemExit(f"No CSV files found under {RAW}")

for i, src in enumerate(csv_files, 1):
    dst = OUT / f"{src.stem}.parquet"
    print(f"[{i}/{len(csv_files)}] {src.name} -> {dst.name}")
    (
        pl.scan_csv(src, infer_schema_length=10000, ignore_errors=True)
        .sink_parquet(dst, compression="zstd")
    )

print("\nParquet conversion complete.")
print(f"Files saved under: {OUT}")
