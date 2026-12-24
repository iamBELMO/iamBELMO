"""Optional neutral-only reproducibility check. Run serially to minimize scheduling jitter."""

import json
from itertools import product

from geometry import KINDS
from neutral import practice
from referee import run


def trial(a, b):
    r = run([practice(a), practice(b)])
    return dict(
        a=a,
        b=b,
        steps=r["steps"],
        verdict=r["verdict"],
        integrity=[round(x["integrity"], 4) for x in r["metrics"]],
        attacks=[x["powered_events"] for x in r["metrics"]],
        faults=sum(x["faults"] for x in r["metrics"]),
    )


def check(matrix):
    if any(r["faults"] for r in matrix):
        raise RuntimeError("controller fault during practice sweep")
    index = {(r["a"], r["b"]): r for r in matrix}
    if len(index) != 36:
        raise ValueError("incomplete sweep")
    for (a, b), x in index.items():
        y = index[b, a]
        left = x["verdict"]["index"]
        right = y["verdict"]["index"]
        if not (
            x["integrity"] == y["integrity"][::-1]
            and x["steps"] == y["steps"]
            and x["attacks"] == y["attacks"][::-1]
            and (left is None and right is None or (left, right) in ((1, 0), (0, 1)))
        ):
            raise RuntimeError(f"asymmetry {a} {b}")


if __name__ == "__main__":
    import argparse
    from concurrent.futures import ProcessPoolExecutor

    p = argparse.ArgumentParser()
    p.add_argument("--jobs", type=int, choices=[1, 2, 3, 4], default=1)
    jobs = p.parse_args().jobs
    if jobs == 1:
        result = [trial(a, b) for a, b in product(KINDS, repeat=2)]
    else:
        with ProcessPoolExecutor(jobs) as pool:
            futures = [pool.submit(trial, a, b) for a, b in product(KINDS, repeat=2)]
            result = [f.result() for f in futures]
    print(json.dumps(result, indent=2))
    check(result)
