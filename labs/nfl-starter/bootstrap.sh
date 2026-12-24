#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
ZIP_PATH="${HOME}/Downloads/nfl-big-data-bowl-2027.zip"

echo "[1/6] Creating project..."
mkdir -p "$PROJECT_DIR"/{data/raw,data/parquet,reports,src}
cd "$PROJECT_DIR"

if [ ! -f "$ZIP_PATH" ]; then
  echo "ERROR: Could not find: $ZIP_PATH"
  echo "Edit ZIP_PATH in this script if your file is elsewhere."
  exit 1
fi

echo "[2/6] Copying competition zip..."
cp -f "$ZIP_PATH" data/raw/

echo "[3/6] Extracting..."
python3 - <<'PY'
from pathlib import Path
import zipfile

z = Path("data/raw/nfl-big-data-bowl-2027.zip")
out = Path("data/raw/extracted")
out.mkdir(parents=True, exist_ok=True)

with zipfile.ZipFile(z) as f:
    f.extractall(out)

print("Extracted CSV files:")
for p in sorted(out.rglob("*.csv")):
    print(" -", p)
PY

echo "[4/6] Creating virtual environment..."
python3 -m venv .venv
source .venv/bin/activate

echo "[5/6] Installing packages..."
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

echo "[6/6] Registering VS Code/Jupyter kernel..."
python -m ipykernel install --user --name nfl-bdb-2027 --display-name "NFL BDB 2027"

echo
echo "READY."
echo "Open VS Code with:"
echo "  cd $PROJECT_DIR && code ."
echo
echo "Then run:"
echo "  source .venv/bin/activate"
echo "  python src/01_audit.py"
echo "  python src/02_to_parquet.py"
