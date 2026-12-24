"""Audit a retained stream using the recorded commands alone. No entry code is executed."""

import json
from pathlib import Path

from controller_api import DURATION, HZ, NEUTRAL, RATE, command
from metrics import summarize, verdict
from rig import export
from simulation import Arena
from validation import require, validate


def audit(path, frame=None, dest=None, lot=None):
    with Path(path).open("rb") as f:
        head = json.loads(next(f))
        entries = head["entries"]
        require(
            head["type"] == "header"
            and len(entries) == 2
            and head["hz"] == HZ
            and head["rate"] == RATE,
            "header",
        )
        require(
            type(head["seconds"]) is int and 0 < head["seconds"] <= DURATION, "duration"
        )
        official = head["mode"] == "official"
        require(head["mode"] in ("neutral practice", "official"), "invalid mode")
        if official:
            require(
                head["seconds"] == DURATION and lot in (0, 1),
                "supply unsealed official lot",
            )
        for e in entries:
            validate(e["design"], e["visual"])
        arena = Arena([q["design"] for q in entries])
        rows = []
        cursor = 0
        selected = None
        faults = set()

        def check():
            nonlocal cursor, selected
            row = json.loads(next(f))
            require(
                row
                == dict(
                    type="state",
                    step=arena.tick,
                    bots=[a.snapshot() for a in arena.bots],
                    events=arena.events[cursor:],
                    debris=arena.debris,
                ),
                f"state mismatch at {arena.tick}",
            )
            cursor = len(arena.events)
            if frame == arena.tick:
                selected = row

        check()
        for k in range(head["seconds"] * HZ):
            r = json.loads(next(f))
            require(
                r["type"] == "decision"
                and r["tick"] == k
                and all(len(r[n]) == 2 for n in ["ns", "cmd", "fault"]),
                "decision",
            )
            for i, ns in enumerate(r["ns"]):
                require(
                    (ns is None and i in faults)
                    or (i not in faults and type(ns) is int and ns >= 0),
                    "timing",
                )
                if r["fault"][i]:
                    faults.add(i)
                if i in faults:
                    require(tuple(r["cmd"][i]) == NEUTRAL, "faulted controller moved")
            rows.append(r)
            u = [command(q) for q in r["cmd"]]
            for substep in range(RATE // HZ):
                stop = arena.step(u)
                check()
                if stop:
                    break
            if stop:
                break
        result = json.loads(next(f))
        require(
            result
            == dict(
                type="result",
                steps=arena.tick,
                metrics=summarize(arena, rows),
                verdict=verdict(arena.bots, lot if official else None),
            )
            and not f.read(1),
            "result mismatch",
        )
        if frame is not None:
            require(selected is not None, "missing step")
            export(dest, entries, selected)
        return result


if __name__ == "__main__":
    import argparse

    p = argparse.ArgumentParser()
    p.add_argument("tape")
    p.add_argument("--step", type=int)
    p.add_argument("--out")
    p.add_argument("--lot", type=int)
    a = p.parse_args()
    if (a.step is None) != (a.out is None):
        p.error("use --step and --out together")
    print(json.dumps(audit(a.tape, a.step, a.out, a.lot), indent=2))
