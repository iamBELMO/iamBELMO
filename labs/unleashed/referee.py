"""Referee shared by isolated practice and the one-use organizer procedure."""

import hashlib
import json
import time
from pathlib import Path

from controller_api import DURATION, HZ, NEUTRAL, RATE, command, observe
from isolation import Worker
from metrics import summarize, verdict
from simulation import Arena


def encode(obj):
    return json.dumps(
        obj, separators=(",", ":"), allow_nan=False, sort_keys=True
    ).encode()


def run(entries, seconds=DURATION, *, stream=None, tie=None, official=False):
    if seconds < 1 or seconds > DURATION or type(seconds) != int:
        raise ValueError("duration")
    workers = []
    try:
        for e in entries:
            workers.append(Worker(e["source"]))
        a = Arena([e["design"] for e in entries])
        decisions = []
        failed = [False, False]
        cursor = 0

        def write(obj):
            if stream is not None:
                stream.write(encode(obj) + b"\n")

        write(
            dict(
                type="header",
                mode="official" if official else "neutral practice",
                rate=RATE,
                hz=HZ,
                seconds=seconds,
                entries=[
                    {k: e[k] for k in ["design", "visual", "sha256"]} for e in entries
                ],
            )
        )

        def record():
            nonlocal cursor
            if stream is not None:
                write(
                    dict(
                        type="state",
                        step=a.tick,
                        bots=[b.snapshot() for b in a.bots],
                        debris=a.debris,
                        events=a.events[cursor:],
                    )
                )
                cursor = len(a.events)

        record()
        for k in range(seconds * HZ):
            obs = [observe(a.bots[i], a.bots[1 - i], k) for i in (0, 1)]
            cmd = [NEUTRAL, NEUTRAL]
            ns = [None, None]
            fault = [None, None]
            for i in (k % 2, 1 - k % 2):
                if failed[i]:
                    continue
                start = time.perf_counter_ns()
                try:
                    cmd[i] = command(workers[i](obs[i]))
                except Exception as err:
                    failed[i] = True
                    fault[i] = type(err).__name__
                    workers[i].close()
                ns[i] = time.perf_counter_ns() - start
            row = dict(type="decision", tick=k, cmd=cmd, ns=ns, fault=fault)
            decisions.append(row)
            write(row)
            done = False
            for _ in range(RATE // HZ):
                done = a.step(cmd)
                record()
                if done:
                    break
            if stream is not None and k % HZ == 0:
                stream.flush()
            if done:
                break
        summary = dict(
            type="result",
            steps=a.tick,
            metrics=summarize(a, decisions),
            verdict=verdict(a.bots, tie),
        )
        write(summary)
        return summary
    finally:
        for w in workers:
            w.close()


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def verify_release(folder):
    root = Path(folder)
    manifest = (root / "SHA256SUMS").read_bytes()
    expected = set()
    for line in manifest.decode().splitlines():
        h, n = line.split("  ", 1)
        if (
            "/" in n
            or n in expected
            or (root / n).is_symlink()
            or digest((root / n).read_bytes()) != h
        ):
            raise ValueError("release mismatch")
        expected.add(n)
    if expected != {
        p.name for p in root.iterdir() if p.name not in ("SHA256SUMS", "__pycache__")
    }:
        raise ValueError("use clean release directory")
    return digest(manifest)


if __name__ == "__main__":
    print("Protocol manifest", verify_release(Path(__file__).resolve().parent))
