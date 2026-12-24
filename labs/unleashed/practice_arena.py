"""Local, neutral practice only. Submitted code runs in an isolated worker."""

import argparse
import contextlib
import json

from controller_api import command, observe
from geometry import KINDS
from isolation import Worker
from neutral import practice
from referee import run
from rig import export
from simulation import Arena
from validation import load, pack, read


def preflight(e):
    bot = Arena([e["design"], practice("dummy")["design"]])
    w = Worker(e["source"])
    try:
        for k in range(4):
            command(w(observe(*bot.bots, k)))
    finally:
        w.close()
    return {"sha256": e["sha256"], **e["limits"]}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    sub = cli.add_subparsers(dest="cmd", required=True)
    for name in ["pack", "check", "model", "spar", "demo"]:
        p = sub.add_parser(name)
        if name == "pack":
            p.add_argument("directory")
        if name != "demo":
            p.add_argument("zip")
        if name == "model":
            p.add_argument("folder")
        if name == "demo":
            p.add_argument("fixture", choices=KINDS)
        if name in ("demo", "spar"):
            p.add_argument("--against", choices=KINDS + ("dummy",), required=True)
            p.add_argument("--seconds", type=int, default=10)
            p.add_argument("--right", action="store_true")
            p.add_argument("--record")
    a = cli.parse_args()
    if a.cmd == "pack":
        raw = pack(a.directory)
        print(preflight(load(raw)))
        with open(a.zip, "xb") as f:
            f.write(raw)
        return
    e = practice(a.fixture) if a.cmd == "demo" else read(a.zip)
    if a.cmd == "check":
        print(preflight(e))
        return
    if a.cmd == "model":
        b = Arena([e["design"]] * 2).bots[0]
        b.p = (0.0, 0.0)
        if b.kind == "hammer":
            b.tool_angle = 1.11
        export(a.folder, [e], dict(bots=[b.snapshot()], debris=[]))
        return
    duo = [e, practice(a.against)]
    if a.right:
        duo.reverse()
    with open(a.record, "xb") if a.record else contextlib.nullcontext() as f:
        print(json.dumps(run(duo, a.seconds, stream=f), indent=2))


if __name__ == "__main__":
    main()
