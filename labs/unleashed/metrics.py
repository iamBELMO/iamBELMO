"""Retrospective scores from the immutable event stream. No score steers the engines."""

from math import ceil
from statistics import median

from controller_api import RATE


def summarize(arena, decisions):
    out = []
    for i, b in enumerate(arena.bots):
        hits = [e for e in arena.events if "loss" in e]
        attacks = [e for e in hits if e["source"] == i and e["kind"] == "attack"]
        successes = [e for e in attacks if e["loss"] >= 1.0]
        n = ceil(arena.tick / RATE)
        wins = len({(e["step"] - 1) // RATE for e in successes})
        latency = sorted(r["ns"][i] for r in decisions if r["ns"][i] is not None)
        out.append(
            dict(
                integrity=b.hp,
                dealt=sum(e["loss"] for e in hits if e["source"] == i),
                taken=sum(e["loss"] for e in hits if e["target"] == i),
                wall_loss=sum(
                    e["loss"] for e in hits if e["target"] == i and e["kind"] == "wall"
                ),
                powered_events=len(attacks),
                successful_attacks=len(successes),
                energy_spent=b.d["energy"] - b.energy,
                weapon_health=b.weapon,
                weapon_functional=bool(b.weapon and b.energy and not b.ended),
                mobility=b.snapshot()["ability"],
                live_wheels=sum(v > 0 for v in b.wheels),
                eligible_windows=n,
                effective_windows=wins,
                effectiveness=wins / n if n else None,
                decisions=len(latency),
                median_ns=median(latency) if latency else None,
                p95_ns=latency[ceil(0.95 * len(latency)) - 1] if latency else None,
                status=b.ended or "running",
                faults=sum(row["fault"][i] is not None for row in decisions),
            )
        )
    return out


def verdict(bots, tie=None):
    # No positional or stylistic points. Use normalized component reserves then a committed lot.
    stopped = [bool(b.ended) for b in bots]
    if stopped[0] != stopped[1]:
        return dict(index=int(stopped[0]), basis=bots[stopped.index(True)].ended)

    def rank(b):
        reserves = (
            sum(b.plates) / sum(b.d["armor"].values())
            + sum(b.wheels) / 54
            + b.weapon / (b.d["weapon"]["housing"] * 2.35)
        ) / 3
        return round(b.hp, 4), round(reserves, 6)

    a, b = map(rank, bots)
    if a != b:
        return dict(index=int(b > a), basis="integrity" if a[0] != b[0] else "reserves")
    return dict(index=tie, basis="tie" if tie is None else "committed lot")
