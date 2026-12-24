#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
source scripts/godot.sh
find_godot
mkdir -p reports
recorder_pid=''
cleanup() {
  if [[ -n "$recorder_pid" ]]; then
    kill "$recorder_pid" 2>/dev/null || true
    wait "$recorder_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT
if ! python3 - <<'PY'
import json
from urllib.request import urlopen
try:
    with urlopen('http://127.0.0.1:8877/health',timeout=.5) as r:
        assert json.load(r)['app']=='BELMO SKYFORGE'
except Exception:
    raise SystemExit(1)
PY
then
  python3 -m skyforge.server > reports/recorder.log 2>&1 &
  recorder_pid=$!
fi
python3 - <<'PY'
import json,time
from urllib.request import urlopen
for _ in range(30):
    try:
        with urlopen('http://127.0.0.1:8877/health',timeout=.3) as r:
            if json.load(r).get('app')=='BELMO SKYFORGE':break
    except Exception:pass
    time.sleep(.1)
else:raise SystemExit('Recorder failed to start. Read reports/recorder.log; port 8877 may be occupied.')
PY
if [[ ! -d godot/.godot/imported ]]; then
  "${GODOT_CMD[@]}" --headless --path "$PWD/godot" --editor --import --quit > reports/godot_import.log 2>&1
  python3 - <<'PY'
from pathlib import Path
log=Path('reports/godot_import.log').read_text()
if 'SCRIPT ERROR' in log or 'Parse Error' in log:
    raise SystemExit(log)
PY
fi
echo 'Starting SKYFORGE. Standalone mode has no ROS nodes; use RUN_ROS.sh for ROS.'
"${GODOT_CMD[@]}" --path "$PWD/godot" --audio-driver Dummy "$@"
