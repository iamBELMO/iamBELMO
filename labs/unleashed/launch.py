"""Bootstrap the trusted kit in isolated Python, ignoring site packages and bytecode caches."""

import sys
from pathlib import Path

if not (sys.flags.isolated and sys.flags.no_site and sys.dont_write_bytecode):
    raise SystemExit("Use python3 -ISB launch.py ...")
root = Path(__file__).resolve().parent
if (root / "__pycache__").exists():
    raise SystemExit("Use a fresh extraction without Python caches.")
sys.path.insert(0, str(root))
from organizer import main

main()
