"""Single source for virtual engineering limits, collision shapes and the visual rig."""

from math import cos, pi, sin

SIDES = ("front", "left", "rear", "right")
KINDS = ("vertical", "horizontal", "hammer", "flipper", "lift", "shield")


def add(a, b):
    return a[0] + b[0], a[1] + b[1]


def sub(a, b):
    return a[0] - b[0], a[1] - b[1]


def scale(a, k):
    return a[0] * k, a[1] * k


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def cross(a, b):
    return a[0] * b[1] - a[1] * b[0]


def normal(a):
    return -a[1], a[0]


def unit(yaw):
    return round(cos(yaw), 12), round(sin(yaw), 12)


def rot(v, yaw):
    x, y = unit(yaw)
    return x * v[0] - y * v[1], y * v[0] + x * v[1]


def outline(d):
    h = d["chassis"]
    x = h["length"] / 2
    y = h["width"] / 2
    f = h["front_cut"]
    r = h["rear_cut"]
    return [
        (x, -y + f),
        (x, y - f),
        (x - f, y),
        (-x + r, y),
        (-x, y - r),
        (-x, -y + r),
        (-x + r, -y),
        (x - f, -y),
    ]


def wheels(d):
    a = d["drive"]
    n = a["pairs"]
    h = d["chassis"]
    gap = h["length"] - 2 * a["radius"] - 0.06
    xs = [0.0] if n == 1 else [gap * (i / (n - 1) - 0.5) for i in range(n)]
    return [
        (x, s * (h["width"] / 2 + 0.042 + a["tire"] / 2), a["radius"])
        for x in xs
        for s in (1, -1)
    ]


def rect(x, y, l, w, yaw=0):
    return [
        add((x, y), rot((s * l / 2, t * w / 2), yaw))
        for s, t in ((1, -1), (1, 1), (-1, 1), (-1, -1))
    ]


def plate(d, i):
    c = d["chassis"]
    l = c["length"]
    w = c["width"]
    depth = 0.018 + d["armor"][SIDES[i]] * 0.0008
    if i % 2:
        width = l - c["front_cut"] - c["rear_cut"]
        x = (c["rear_cut"] - c["front_cut"]) / 2
        return (
            (
                x,
                (1 if i == 1 else -1) * (w / 2 + depth / 2),
                0.045 + c["height"] * 0.84,
            ),
            (width, depth, c["height"] * 0.29),
        )
    return (
        ((1 if i == 0 else -1) * (l / 2 + depth / 2), 0, 0.045 + c["height"] * 0.5),
        (depth, w - 2 * c["front_cut" if not i else "rear_cut"], c["height"] * 0.97),
    )


def root(d):
    return d["chassis"]["length"] / 2 + 0.041


def tool_height(d):
    w = d["weapon"]
    k = w["kind"]
    return {
        "vertical": w["reach"] / 2 + 0.028,
        "horizontal": 0.164,
        "hammer": 0.246,
        "flipper": 0.074,
        "lift": 0.084,
        "shield": 0.161,
    }[k]


def footprint(d):
    a = d["drive"]
    return [outline(d)] + [
        rect(x, y, a["radius"] * 2, a["tire"]) for x, y, z in wheels(d)
    ]


def tool_area(d):
    w = d["weapon"]
    r = w["reach"]
    x = root(d)
    if w["kind"] == "horizontal":
        return [add((x + r / 2, 0), scale(unit(pi * j / 12), r / 2)) for j in range(24)]
    return rect(x + r / 2, 0, r, w["span"])


def mass(d):
    c = d["chassis"]
    a = d["drive"]
    w = d["weapon"]
    return (
        c["frame"]
        + 15 * c["length"] * c["width"] * c["height"]
        + sum(d["armor"].values()) * 0.39
        + 2 * a["pairs"] * (1.12 + 36 * a["radius"] * a["tire"])
        + a["power"] * 0.18
        + 8 * (a["grip"] - 0.78)
        + w["housing"]
        + w["power"] * 0.17
        + 26 * w["reach"] * w["span"]
        + d["energy"] * 0.008
    )


def dimensions(d):
    c = d["chassis"]
    a = d["drive"]
    w = d["weapon"]
    return (
        root(d) + w["reach"] + c["length"] / 2 + 0.041,
        c["width"] + 2 * (a["tire"] + 0.042),
        max(
            c["height"] + 0.165,
            2 * a["radius"],
            tool_height(d)
            + (0.0 if w["kind"] in ("horizontal", "shield") else w["reach"])
            + 0.09,
        ),
    )


def convex(poly, p):
    return all(
        cross(sub(b, a), sub(p, a)) >= -1e-9 for a, b in zip(poly, poly[1:] + poly[:1])
    )


def limits(d, v):
    c = d["chassis"]
    w = d["weapon"]
    a = d["drive"]
    if mass(d) > 100 or any(
        x > cap for x, cap in zip(dimensions(d), (1.87, 1.26, 0.86))
    ):
        raise ValueError("mass or envelope exceeded")
    if max(c["front_cut"], c["rear_cut"]) > c["width"] / 2 - 0.085:
        raise ValueError("insufficient mounting face")
    if 2 * a["radius"] * a["pairs"] + 0.06 + 0.018 * (a["pairs"] - 1) > c["length"]:
        raise ValueError("wheels overlap")
    if a["pairs"] == 1 and c["length"] > 1.14:
        raise ValueError("one axle needs compact hull")
    if w["span"] > c["width"]:
        raise ValueError("tool wider than hull")
    if w["kind"] == "horizontal" and abs(w["reach"] - w["span"]) > 1e-10:
        raise ValueError("disc diameter must equal reach")
    if w["kind"] == "vertical" and w["span"] > 0.22:
        raise ValueError("vertical disc too thick")
    if max(d["armor"].values()) > sum(d["armor"].values()) * 0.60:
        raise ValueError("armor concentration")
    for z in v["details"]:
        if not all(
            convex(outline(d), p)
            for p in rect(z["x"], z["y"], z["length"], z["width"], z["yaw"] * pi / 180)
        ):
            raise ValueError("detail overhang")
    return dict(mass=mass(d), envelope=dimensions(d))
