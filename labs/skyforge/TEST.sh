#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
mkdir -p reports
python3 -m unittest discover -s tests -v
python3 -m compileall -q skyforge ros_ws/src/skyforge_ros/skyforge_ros
if command -v godot4 >/dev/null 2>&1 || command -v godot >/dev/null 2>&1; then
  source scripts/godot.sh
  find_godot
  "${GODOT_CMD[@]}" --headless --path "$PWD/godot" --editor --import --quit > reports/test_import.log 2>&1
  python3 -m tests.run_godot_qa
else
  echo 'Python tests passed. Godot integration test skipped: native Godot not found.'
fi
