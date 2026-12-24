"""Neutral renderer bridge. Each object has one physically owned transform. No free hiding or scaling."""

from math import cos, pi, sin
from pathlib import Path

from geometry import outline, plate, rect, root, rot, tool_height, wheels


def ring(n, l, w):
    return [
        (l / 2 * cos(2 * pi * i / n), w / 2 * sin(2 * pi * i / n)) for i in range(n)
    ]


def build(d, v):
    parts = []

    def solid(tag, mat, poly, lo, hi, axis="z", taper=0):
        n = len(poly)
        pts = [
            (
                x,
                y,
                z
                if not (taper and j)
                else hi
                - (hi - lo)
                * taper
                * (x - min(a[0] for a in poly))
                / max(0.0001, max(a[0] for a in poly) - min(a[0] for a in poly)),
            )
            for j, z in enumerate((lo, hi))
            for x, y in poly
        ]
        if axis == "y":
            pts = [(x, -z, y) for x, y, z in pts]
        faces = [list(range(n))[::-1], list(range(n, 2 * n))] + [
            [i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)
        ]
        parts.append((tag, mat, pts, faces))

    def block(tag, m, x, y, z, l, w, h, yaw=0, taper=0):
        solid(tag, m, rect(x, y, l, w, yaw), z - h / 2, z + h / 2, taper=taper)

    c = d["chassis"]
    w = d["weapon"]
    k = w["kind"]
    H = c["height"] + 0.045
    solid("hull", "shell", outline(d), 0.045, H)
    for x, y, z in wheels(d):
        block(
            "hull", "metal", x, y * 0.87, min(z, H - 0.04), 0.078, abs(y) * 0.26, 0.068
        )
    for i in range(4):
        pos, (l, b, h) = plate(d, i)
        tag = "plate" + str(i)
        block(tag, "stripe", 0, 0, 0, l, b, h)
    for i, (_, y, r) in enumerate(wheels(d)):
        tag = "wheel" + str(i)
        t = d["drive"]["tire"] / 2
        solid(tag, "rubber", ring(32, r * 2, r * 2), -t * 0.88, t * 0.88, "y")
        solid(tag, "metal", ring(24, r * 1.34, r * 1.34), -t * 0.93, t * 0.93, "y")
        solid(tag, "stripe", ring(12, r * 0.54, r * 0.54), -t, t, "y")
        n = {"spoked": 8, "solid": 4, "slotted": 12}[v["hub"]]
        for a in range(n):
            q = 2 * pi * a / n
            poly = rect(
                0.48 * r * cos(q),
                0.48 * r * sin(q),
                r * (0.32 if n > 4 else 0.1),
                r * 0.112,
                q,
            )
            solid(tag, "rubber" if n > 4 else "shell", poly, -0.978 * t, 0.978 * t, "y")
    r = w["reach"]
    b = w["span"]
    z = tool_height(d)
    block(
        "hull",
        "metal",
        root(d) - 0.024,
        0,
        min(z, H - 0.04),
        0.048,
        min(b, 0.16),
        0.065,
    )
    if k in ("horizontal", "vertical"):
        axis = "z" if k == "horizontal" else "y"
        width = 0.077 if k == "horizontal" else b
        solid("tool", "tool", ring(36, r, r), -width * 0.47, width * 0.47, axis)
        solid(
            "tool",
            "metal",
            ring(16, 0.28 * r, 0.28 * r),
            -width * 0.5,
            width * 0.5,
            axis,
        )
        for i in range(6):
            a = i * pi / 3
            solid(
                "tool",
                "stripe",
                rect(0.33 * r * cos(a), 0.33 * r * sin(a), 0.18 * r, 0.06 * r, a),
                -width * 0.49,
                width * 0.49,
                axis,
            )
    elif k == "hammer":
        block("tool", "metal", r * 0.40, 0, 0, r * 0.8, b * 0.41, 0.058)
        block("tool", "tool", r * 0.87, 0, 0, r * 0.26, b, 0.165)
    elif k == "lift":
        for sign in (-1, 1):
            block(
                "tool",
                "tool",
                r / 2,
                sign * b * 0.36,
                0,
                r,
                0.28 * b,
                0.068,
                taper=0.72,
            )
        block("tool", "metal", 0.047, 0, 0.0, 0.094, b, 0.052)
    elif k == "flipper":
        block("tool", "tool", r / 2, 0, 0, r, b, 0.114, taper=0.87)
    else:
        block("tool", "metal", r * 0.48, 0, 0, r * 0.96, b * 0.67, 0.119)
        block("tool", "tool", r * 0.89, 0, 0, r * 0.22, b, 0.274)
    for part in v["details"]:
        m = part["material"]
        x, y, l, b, h, a = [
            part[q] for q in ("x", "y", "length", "width", "height", "yaw")
        ]
        a *= pi / 180
        mode = part["primitive"]
        if mode in ("drum", "bolt"):
            pts = [rot(pt, a) for pt in ring(6 if mode == "bolt" else 24, l, b)]
            solid("hull", m, [(x + u, y + w) for u, w in pts], H, H + h)
        elif mode == "vent":
            for j in range(6):
                dx, dy = rot(((j - 2.5) * l / 6, 0), a)
                block("hull", m, x + dx, y + dy, H + h / 2, l * 0.099, b, h, a)
        else:
            block(
                "hull", m, x, y, H + h / 2, l, b, h, a, 0.86 if mode == "wedge" else 0.0
            )
    return parts


def transform(tag, point, d, s, loose):
    x, y, z = point

    def pitch(x, z, a):
        return x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)

    if tag.startswith("plate"):
        j = int(tag[-1])
        if not s["plates"][j]:
            q = loose[j]
            a, b = rot((x, y), q["yaw"])
            X, Y, Z = q["p"]
            return X + a, Y + b, Z + z
        (X, Y, Z), _ = plate(d, j)
        x += X
        y += Y
        z += Z
    if tag.startswith("wheel"):
        j = int(tag[5:])
        X, Y, Z = wheels(d)[j]
        x, z = pitch(x, z, s["roll"][j])
        x += X
        y += Y
        z += Z
    if tag == "tool":
        k = d["weapon"]["kind"]
        a = s["tool_angle"]
        if k == "horizontal":
            x, y = rot((x, y), a)
        elif k == "vertical":
            x, z = pitch(x, z, a)
        else:
            x, z = pitch(x, z, -a)
        x += root(d) + (
            d["weapon"]["reach"] / 2 if k in ("horizontal", "vertical") else 0.0
        )
        z += tool_height(d)
    a = s["pitch"]
    x, z = pitch(x, z - 0.15, a)
    x, y = rot((x, y), s["yaw"])
    X, Y, Z = s["p"]
    return X + x, Y + y, Z + z + 0.15 + abs(sin(a)) * d["chassis"]["length"] * 0.5


def export(folder, entries, state):
    rootdir = Path(folder)
    rootdir.mkdir(parents=True, exist_ok=False)
    with (rootdir / "rig.obj").open("w") as obj, (rootdir / "rig.mtl").open("w") as mat:
        obj.write("mtllib rig.mtl\n")
        offset = 1
        for i, e in enumerate(entries):
            d = e["design"]
            v = e["visual"]
            s = state["bots"][i]
            loose = {p["side"]: p for p in state["debris"] if p["owner"] == i}
            for key, color in v["palette"].items():
                rgb = " ".join(
                    f"{(p / 255) ** 2.2:.6f}" for p in bytes.fromhex(color[1:])
                )
                rough = {"satin": 0.43, "paint": 0.28, "carbon": 0.54, "brushed": 0.36}[
                    v["finish"]
                ]
                if key == "rubber":
                    rough = 0.77
                metal = (
                    0.0
                    if key == "rubber"
                    else 0.88
                    if key in ("metal", "tool") or v["finish"] == "brushed"
                    else 0.23
                )
                mat.write(
                    f"newmtl s{i}_{key}\nKd {rgb}\nPr {rough}\nPm {metal}\nNs {round((1 - rough) * 400)}\n"
                )
            for n, (tag, m, pts, faces) in enumerate(build(d, v)):
                obj.write(f"o s{i}_{tag}_{n}\nusemtl s{i}_{m}\n")
                for point in pts:
                    obj.write("v %.7f %.7f %.7f\n" % transform(tag, point, d, s, loose))
                for face in faces:
                    obj.write("f " + " ".join(str(q + offset) for q in face) + "\n")
                offset += len(pts)


def verify_mesh(d, v):
    """Validate generated, deployed local solids, independently of entrant JSON dimensions."""
    from math import isfinite

    from geometry import dimensions, footprint, tool_area

    states = {
        "pitch": 0,
        "yaw": 0,
        "plates": [1] * 4,
        "roll": [0] * len(wheels(d)),
        "p": [0, 0, 0],
        "tool_angle": 0,
    }
    parts = build(d, v)
    grouped = {}
    length, width, height = dimensions(d)
    for tag, material, pts, faces in parts:
        if material not in v["palette"] or not faces:
            raise ValueError("missing surface")
        cloud = grouped.setdefault(tag, [])
        for p in pts:
            x, y, z = transform(tag, p, d, states, {})
            if not (
                all(map(isfinite, (x, y, z)))
                and -d["chassis"]["length"] / 2 - 0.04100001
                <= x
                <= root(d) + d["weapon"]["reach"] + 0.000001
                and abs(y) <= width / 2 + 0.000001
                and -0.000001 <= z <= height + 0.000001
            ):
                raise ValueError("undeclared visual extent")
            cloud.append((x, y))
    shapes = footprint(d)
    checks = {"hull": shapes[0], "tool": tool_area(d)}
    for i, poly in enumerate(shapes[1:]):
        checks["wheel" + str(i)] = poly
    for i in range(4):
        (x, y, z), (l, w, h) = plate(d, i)
        checks["plate" + str(i)] = rect(x, y, l, w)

    def ext(pts):
        x, y = zip(*pts)
        return min(x), max(x), min(y), max(y)

    if set(checks) != set(grouped):
        raise ValueError("incorrect part set")
    for tag, poly in checks.items():
        if tag == "hull":
            # Chassis vertices are authored by the hull, separate from the axle links.
            if parts[0][2][:8] != [(x, y, 0.045) for x, y in poly]:
                raise ValueError("hull mismatch")
        elif any(abs(x - y) > 1.0e-6 for x, y in zip(ext(poly), ext(grouped[tag]))):
            raise ValueError("component mismatch " + tag)
