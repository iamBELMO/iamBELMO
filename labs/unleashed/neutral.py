"""Public calibration rigs with identical plain bodies. No championship designs."""

from geometry import KINDS, SIDES
from validation import validate

STOP = b"def control(o): return [0.,0.,0.]"


def practice(kind):
    if kind not in KINDS + ("dummy",):
        raise ValueError("unknown fixture")
    k = kind if kind != "dummy" else "shield"
    d = dict(
        name="TEST " + kind.upper(),
        chassis=dict(
            length=1.05, width=0.75, height=0.29, front_cut=0.1, rear_cut=0.09, frame=25
        ),
        drive=dict(
            pairs=2, radius=0.149, tire=0.099, grip=0.98, power=38, gearing=0.97
        ),
        armor={side: 12 for side in SIDES},
        energy=1310,
        weapon=dict(
            kind=k,
            reach=0.38,
            span={"vertical": 0.16, "hammer": 0.235}.get(k, 0.38),
            power=34,
            housing=14,
        ),
    )
    v = dict(
        palette=dict(
            shell="#646970",
            stripe="#E2A540",
            rubber="#242424",
            metal="#B1BBC0",
            tool="#848383",
        ),
        finish="satin",
        hub="solid",
        details=[
            dict(
                primitive="vent",
                x=-0.16,
                y=0,
                length=0.21,
                width=0.25,
                height=0.034,
                yaw=0,
                material="metal",
            )
        ],
    )
    src = (
        STOP
        if kind == "dummy"
        else b"""
def control(o):
    r=o["rival"]
    s=o["self"]
    dx,dy=r["x"]-s["x"],r["y"]-s["y"]
    angle=math.remainder(math.atan2(dy,dx)-s["yaw"],math.tau)
    turn=max(-.77,min(.77,1.45*angle-.085*s["turn"]))
    speed=.85*max(0.,math.cos(angle))
    if o["tick"]%51>39 and math.hypot(dx,dy)<2.4:
        speed=-.76
    return [max(-1,min(1,speed-turn)),max(-1,min(1,speed+turn)),float(math.hypot(dx,dy)<3.35)]
"""
    )
    return dict(
        design=d,
        visual=v,
        source=src,
        limits=validate(d, v),
        sha256="public-fixture-" + kind,
    )
