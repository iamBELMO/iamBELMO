#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
python3 - <<'PY'
import json
from urllib.request import Request,urlopen
try:
    with urlopen(Request('http://127.0.0.1:8877/export',data=b'{}',headers={'Content-Type':'application/json'}),timeout=5) as r:
        print(json.load(r)['path'])
except Exception as e:
    raise SystemExit(f'Cannot export: {e}. Start RUN.sh first.')
PY
