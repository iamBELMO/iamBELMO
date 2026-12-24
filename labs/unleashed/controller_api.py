"""UNLEASHED 1.0. This is the entire observation boundary. Do not import it in controller.py."""

from math import isfinite

HZ = 20
RATE = 240
DURATION = 60
LIMIT = 72.0
NEUTRAL = (0.0, 0.0, 0.0)


def command(a):
    if (
        type(a) != list
        or len(a) != 3
        or any(
            type(x) not in (float, int) or not -1 <= x <= 1 or not isfinite(x)
            for x in a
        )
        or a[2] < 0
    ):
        raise ValueError("return [left, right, tool] in [-1,1], [-1,1], [0,1]")
    return tuple(round(float(x), 9) for x in a)


def observe(me, other, tick):
    def pose(b):
        return dict(
            x=b.p[0], y=b.p[1], vx=b.v[0], vy=b.v[1], yaw=b.angle, turn=b.spin, z=b.z
        )

    return dict(
        tick=tick,
        time=tick / HZ,
        remaining=DURATION - tick / HZ,
        self=dict(
            **pose(me),
            hp=me.hp,
            energy=me.energy,
            plates=me.plates[:],
            wheels=me.wheels[:],
            weapon=me.weapon,
            charge=me.charge,
            cycle=me.cycle,
            ready_in=me.cool,
        ),
        rival=pose(other),
    )
