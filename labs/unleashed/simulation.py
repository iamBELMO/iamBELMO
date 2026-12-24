"""UNLEASHED 1.0. Fixed-step planar rigid bodies, limited vertical dynamics, no renderer inputs."""

import math

from controller_api import LIMIT, RATE
from geometry import (
    SIDES,
    add,
    cross,
    dimensions,
    dot,
    mass,
    normal,
    outline,
    plate,
    rect,
    rot,
    scale,
    sub,
    tool_area,
    unit,
    wheels,
)

DT = 1 / RATE
WALLS = [(unit(i * math.pi / 4), 4.16 if i % 2 == 0 else 4.96) for i in range(8)]
# (recharge lock, drive impulse share, damage share, vertical launch, lateral deflection)
PROFILE = {
    "vertical": (0.54, 0.80, 0.94, 1.24, 0.0),
    "horizontal": (0.62, 0.79, 0.84, 0.0, 0.34),
    "hammer": (0.64, 0.64, 1.0, 0.0, 0.0),
    "flipper": (0.54, 1.0, 0.89, 2.32, 0.0),
    "lift": (0.52, 0.92, 0.90, 1.64, 0.16),
    "shield": (0.63, 0.78, 0.70, 0.0, 0.0),
}


def cap(x, n):
    return max(-n, min(n, x))


def length(a):
    return math.hypot(*a)


def limited(a, n):
    m = length(a)
    return scale(a, n / m) if m > n else a


def box(v):
    x, y = zip(*v)
    return min(x), min(y), max(x), max(y)


def axes(v):
    out = []
    for a, b in zip(v, v[1:] + v[:1]):
        d = normal(sub(b, a))
        n = scale(d, 1 / length(d))
        if not any(abs(dot(p, n)) > 0.999999999 for p in out):
            out.append(n)
    return out


def shape(v):
    return (v, box(v), axes(v))


def overlap(a, b):
    va, ba, ua = a
    vb, bb, ub = b
    if ba[0] >= bb[2] or ba[2] <= bb[0] or ba[1] >= bb[3] or ba[3] <= bb[1]:
        return None
    depth = math.inf
    for n in ua + ub:
        x = [dot(p, n) for p in va]
        y = [dot(p, n) for p in vb]
        plus = max(x) - min(y)
        minus = max(y) - min(x)
        if min(plus, minus) <= 0:
            return None
        if plus < depth:
            depth = plus
            axis = n
        if minus < depth:
            depth = minus
            axis = scale(n, -1)

    def face(v, n):
        u = max(dot(p, n) for p in v)
        return [p for p in v if dot(p, n) > u - 1.0e-7]

    f = face(va, axis)
    g = face(vb, scale(axis, -1))
    side = normal(axis)
    u = [dot(p, side) for p in f]
    v = [dot(p, side) for p in g]
    point = add(
        scale(axis, (dot(f[0], axis) + dot(g[0], axis)) / 2),
        scale(side, (max(min(u), min(v)) + min(max(u), max(v))) / 2),
    )
    return depth, axis, point


class Bot:
    def __init__(self, d, index):
        self.d = d
        self.i = index
        self.kind = d["weapon"]["kind"]
        self.p = (-2.54 if index == 0 else 2.54, 0.0)
        self.angle = math.pi * index
        self.relative = 0.0
        self.v = (0.0, 0.0)
        self.z = self.vz = self.spin = self.pitch = self.pitch_rate = 0.0
        self.m = mass(d) / 85.0
        l, w, _ = dimensions(d)
        self.inertia = self.m * (l * l + w * w) / 13
        self.frame = d["chassis"]["frame"]
        self.hp = 100.0
        self.energy = d["energy"]
        self.weapon = d["weapon"]["housing"] * 2.35
        self.wheels = [54.0 / len(wheels(d))] * len(wheels(d))
        self.plates = [float(d["armor"][side]) for side in SIDES]
        self.roll = [0.0] * len(self.wheels)
        self.charge = self.cool = self.cycle = self.stun = self.still = 0.0
        self.tool_angle = 1.11 if self.kind == "hammer" else 0.0
        self.power = 0.0
        self.mobility = 1.0
        self.brace = 0.0
        self.armed = False
        self.ended = ""
        self.local = {"hull": outline(d)}
        for k, (x, y, z) in enumerate(wheels(d)):
            self.local["wheel" + str(k)] = rect(x, y, z * 2, d["drive"]["tire"])
        for k in range(4):
            (x, y, z), (l, w, h) = plate(d, k)
            self.local["plate" + str(k)] = rect(x, y, l, w)
        self.local["tool"] = tool_area(d)
        self.axes = {k: axes(v) for k, v in self.local.items()}

    def bank(self):
        return [
            sum(min(1, h * len(self.wheels) / 27) for h in self.wheels[k::2])
            / self.d["drive"]["pairs"]
            for k in range(2)
        ]

    def snapshot(self):
        return dict(
            p=[*self.p, self.z],
            yaw=self.angle,
            v=[*self.v, self.vz],
            turn=self.spin,
            pitch=self.pitch,
            tool_angle=self.tool_angle,
            roll=self.roll[:],
            hp=self.hp,
            energy=self.energy,
            spent=self.d["energy"] - self.energy,
            wheels=self.wheels[:],
            plates=self.plates[:],
            weapon=self.weapon,
            kind=self.kind,
            charge=self.charge,
            stun=self.stun,
            ability=sum(self.bank()) / 2 if self.energy > 0 and not self.ended else 0.0,
            ended=self.ended,
            power=self.power,
            cycle=self.cycle,
        )

    def velocity(self, p):
        return add(self.v, scale(normal(sub(p, self.p)), self.spin))

    def impulse(self, p, F):
        self.v = add(self.v, scale(F, 1 / self.m))
        self.spin += cross(sub(p, self.p), F) / self.inertia

    def clamp(self):
        self.v = limited(self.v, 7.5)
        self.spin = cap(self.spin, 8.0)
        self.vz = cap(self.vz, 2.65)

    def advance(self, u):
        d = self.d["drive"]
        w = self.d["weapon"]
        L, R, X = u
        bank = self.bank()
        if self.stun > 0:
            L = R = X = 0.0
        if self.weapon <= 0:
            X = 0.0
        request = [d["power"] * 0.5 * abs(q) * h for q, h in zip((L, R), bank)] + [
            w["power"] * X
        ]
        draw = 1.5 + sum(request)
        factor = min(1.0, LIMIT / draw, self.energy / (DT * draw))
        self.power = draw * factor
        self.energy = max(0.0, self.energy - self.power * DT)
        self.cool = max(0.0, self.cool - DT)
        self.stun = max(0.0, self.stun - DT)
        # Power and housing degradation determine useful actuation. No stored hit after shutdown.
        active = self.weapon > 0 and self.energy > 0
        efficiency = min(1.0, self.weapon / (w["housing"] * 1.175))
        rate = request[2] * factor * efficiency
        self.charge = (
            min(
                1.0,
                max(0.0, self.charge + DT * (rate / 12.0 - (0.8 if X < 0.05 else 0.1))),
            )
            if active
            else 0.0
        )
        self.brace = min(0.29, rate / 104.0) if self.kind == "shield" else 0.0
        self.armed = active and X >= 0.35 and self.charge >= 0.52
        if not active and self.kind == "hammer":
            self.tool_angle = max(0.0, self.tool_angle - 5 * DT)
        elif self.kind in ("vertical", "horizontal"):
            self.tool_angle += (
                DT * self.charge * 50 * (1 if self.kind == "horizontal" else -1)
            )
        elif self.kind != "shield":
            if not active:
                self.cycle = 0.0
            elif (
                self.kind != "lift"
                and self.cycle <= 0
                and self.cool <= 0
                and self.armed
            ):
                self.cycle = DT
            elif self.cycle > 0:
                self.cycle += DT
                if self.cycle >= 0.36:
                    self.cycle = 0.0
                    self.charge *= 0.63
                    self.cool = max(0.14, self.cool)
            f = max(0.0, min(1.0, self.cycle / 0.14, (0.36 - self.cycle) / 0.22))
            self.tool_angle = (
                1.11 * (1 - f)
                if self.kind == "hammer" and active
                else (0.99 if self.kind == "flipper" else 0.67) * f
            )
        F = unit(self.angle)
        S = normal(F)
        forward = dot(self.v, F)
        lateral = dot(self.v, S)
        grounded = self.z < 0.006
        self.mobility = sum(bank) / 2 if self.energy > 0 else 0.0
        width = wheels(self.d)[0][1]
        gain = d["grip"] * min(1, 1.07 - 0.07 * abs(lateral))
        drive = []
        for side, cmd in enumerate((L, R)):
            speed = forward + (2 * side - 1) * width * self.spin
            limit = 10.8 * gain * bank[side] / d["gearing"]
            # Motor force is capped by both torque and available power. Free braking dissipates motion.
            target = cmd * 5.25 * d["gearing"] if self.energy > 0 else 0.0
            force = cap((target - speed) * 4.65, limit)
            if force * speed >= 0:
                force = cap(
                    force, request[side] * factor * 1.65 / max(0.85, abs(speed))
                )
            drive.append(force if grounded and self.stun <= 0 else 0.0)
            for i in range(side, len(self.roll), 2):
                if self.wheels[i] > 0 and grounded:
                    self.roll[i] += speed * DT / d["radius"]
        drag = 0.19 if grounded else 0.036
        lateral_force = cap(-12 * lateral, 15 * gain) if grounded else 0.0
        self.v = add(
            scale(self.v, 1 - drag * DT),
            scale(add(scale(F, sum(drive)), scale(S, lateral_force)), DT / self.m),
        )
        self.spin += (
            width * (drive[1] - drive[0]) / self.inertia
            - (1.1 if grounded else 0.26) * self.spin
        ) * DT
        self.clamp()
        self.p = add(self.p, scale(self.v, DT))
        self.relative = round(
            math.remainder(self.relative + self.spin * DT, 2 * math.pi), 9
        )
        self.angle = math.remainder(self.relative + math.pi * self.i, 2 * math.pi)
        self.pitch_rate += (
            -158 * self.pitch - 12 * self.pitch_rate - 0.15 * sum(drive)
        ) * DT
        self.pitch = cap(self.pitch + self.pitch_rate * DT, 0.49)
        self.vz -= 9.81 * DT
        self.z += self.vz * DT
        if self.z <= 0:
            self.z = 0.0
            self.vz = -self.vz * 0.13 if self.vz < -0.85 else 0.0

    def solids(self):
        result = {}
        for tag, points in self.local.items():
            if tag.startswith("plate") and not self.plates[int(tag[-1])]:
                continue
            if (
                tag == "tool"
                and self.kind in ("hammer", "flipper", "lift")
                and self.tool_angle > 0.53
            ):
                continue
            v = [add(self.p, rot(p, self.angle)) for p in points]
            result[tag] = (v, box(v), [rot(a, self.angle) for a in self.axes[tag]])
        return result

    def potential(self, tag):
        if (
            tag != "tool"
            or not self.weapon
            or self.energy <= 0
            or self.stun > 0
            or self.cool > 0
            or self.charge < 0.42
            or self.z > 0.12
        ):
            return 0.0
        if self.kind == "lift" and (not self.armed or self.cycle > 0):
            return 0.0
        if self.kind in ("hammer", "flipper") and not (0 < self.cycle < 0.19):
            return 0.0
        if self.kind == "shield" and self.brace <= 0:
            return 0.0
        return self.charge

    def damage(self, p, tag, amount):
        x, y = rot(sub(p, self.p), -self.angle)
        side = int(math.floor(math.atan2(y, x) / (math.pi / 2) + 0.5)) % 4
        if tag.startswith("plate"):
            side = int(tag[-1])
        if tag == "tool":
            side = 0
        blocked = amount * self.brace if side == 0 else 0.0
        raw = amount - blocked
        old = self.plates[side]
        absorb = min(raw * 0.63, old)
        self.plates[side] -= absorb
        res = raw - absorb
        changes = []
        if old > 0 and self.plates[side] == 0:
            changes.append("detach:" + str(side))
        W = wheels(self.d)
        j = min(range(len(W)), key=lambda i: (x - W[i][0]) ** 2 + (y - W[i][1]) ** 2)
        if tag.startswith("wheel"):
            j = int(tag[5:])
        wheel = 0.0
        if tag.startswith("wheel") or (x - W[j][0]) ** 2 + (y - W[j][1]) ** 2 < 0.32**2:
            wheel = min(
                self.wheels[j], res * (0.92 if tag.startswith("wheel") else 0.56)
            )
            self.wheels[j] -= wheel
            if wheel and self.wheels[j] <= 0:
                changes.append("wheel:" + str(j))
        gear = min(
            self.weapon, res * (0.63 if tag == "tool" else 0.36 if side == 0 else 0.06)
        )
        self.weapon -= gear
        if gear and self.weapon <= 0:
            changes.append("tool_off")
            self.charge = self.cycle = 0.0
        loss = min(self.hp, res * 23 / self.frame)
        self.hp -= loss
        if self.hp <= 0 and loss:
            changes.append("structural_ko")
        return dict(
            target=self.i,
            part=tag,
            side=side,
            raw=amount,
            blocked=blocked,
            absorbed=absorb,
            wheel=j,
            wheel_loss=wheel,
            tool_loss=gear,
            loss=loss,
            changes=changes,
        )


class Arena:
    def __init__(self, designs):
        self.bots = [Bot(d, i) for i, d in enumerate(designs)]
        self.tick = 0
        self.events = []
        self.next_contact = 0
        self.wall_lock = [0, 0]
        self.debris = []

    def emit(self, kind, p, **data):
        self.events.append(dict(step=self.tick, kind=kind, point=list(p), **data))
        for change in data.get("changes", []):
            if not change.startswith("detach:"):
                continue
            i = data["target"]
            b = self.bots[i]
            k = data["side"]
            (x, y, z), size = plate(b.d, k)
            source = add(b.p, rot((x, y), b.angle))
            q = min(4.0, data["impulse"])
            toss = add(
                scale(b.v, 0.39),
                scale(unit(b.angle + math.pi * k / 2 + 0.48), q * 0.54),
            )
            self.debris.append(
                dict(
                    owner=i,
                    side=k,
                    p=[*source, b.z + z],
                    v=[*toss, 0.35 + 0.43 * q],
                    yaw=b.angle,
                    spin=q * 1.67,
                    rest=False,
                )
            )

    def scatter(self):
        for piece in self.debris:
            if piece["rest"]:
                continue
            x, y, z = piece["p"]
            vx, vy, vz = piece["v"]
            z0 = plate(self.bots[piece["owner"]].d, piece["side"])[1][2] / 2
            vz -= 9.81 * DT
            z += vz * DT
            xy = (x + vx * DT, y + vy * DT)
            for n, lim in WALLS:
                depth = dot(xy, n) - (lim - 0.32)
                if depth > 0:
                    xy = add(xy, scale(n, -depth))
                    vx, vy = add((vx, vy), scale(n, -1.23 * max(0.0, dot((vx, vy), n))))
            if z <= z0:
                if vz < -0.40:
                    self.emit(
                        "bounce",
                        xy,
                        source=None,
                        owner=piece["owner"],
                        side=piece["side"],
                        impulse=-vz,
                    )
                z = z0
                vz = max(0.0, -vz * 0.28) if vz < -0.4 else 0.0
                vx *= 0.967
                vy *= 0.967
                piece["spin"] *= 0.955
                if vz == 0 and math.hypot(vx, vy) < 0.025:
                    piece["rest"] = True
                    vx = vy = piece["spin"] = 0.0
            piece["p"] = [*xy, z]
            piece["v"] = [vx, vy, vz]
            piece["yaw"] += piece["spin"] * DT

    def contain(self, b, solids):
        # Half spaces for the four walls and the four chamfered corners.
        corners = [(v, tag) for tag, (vs, _, _) in solids.items() for v in vs]
        offset = (0.0, 0.0)
        for n, limit in WALLS[4:] + WALLS[:4] if b.i else WALLS:
            if dot(n, b.p) < limit - 1.38:
                continue
            p, tag = max(corners, key=lambda a: dot(a[0], n))
            p = add(p, offset)
            over = dot(n, p) - limit
            if over <= 0:
                continue
            dx = scale(n, -over)
            b.p = add(b.p, dx)
            offset = add(offset, dx)
            p = add(p, dx)
            arm = cross(sub(p, b.p), n)
            j = (
                1.25
                * max(0.0, dot(b.velocity(p), n))
                / (1 / b.m + arm * arm / b.inertia)
            )
            b.impulse(p, scale(n, -j))
            if j > 0.65 and self.tick >= self.wall_lock[b.i]:
                self.wall_lock[b.i] = self.tick + 24
                damage = b.damage(p, tag, min(6.0, max(0.0, j - 0.94) * 0.85))
                self.emit("wall", p, source=None, impulse=j, **damage)

    def contact(self, A, B, sa, sb):
        if (
            length(sub(A.p, B.p)) > 2.7
            or A.z > B.z + B.d["chassis"]["height"] + 0.05
            or B.z > A.z + A.d["chassis"]["height"] + 0.05
        ):
            return
        hits = []
        for i, a in sa.items():
            for j, b in sb.items():
                u = overlap(a, b)
                if u:
                    hits.append((*u, i, j))
        if not hits:
            return
        depth, n, p, i, j = max(hits, key=lambda h: h[0])
        # Symmetric manifold for equally deep pairs. Never select by entrant iteration order.
        ties = [h for h in hits if depth - h[0] < 1.0e-8]
        if len(ties) > 1:
            p = tuple(math.fsum(h[2][k] for h in ties) / len(ties) for k in range(2))
            avg = tuple(math.fsum(h[1][k] for h in ties) for k in range(2))
            n = (
                scale(avg, 1 / length(avg))
                if length(avg) > 1.0e-7
                else unit(math.atan2(B.p[1] - A.p[1], B.p[0] - A.p[0]))
            )
            i = min(h[3] for h in ties)
            j = min(h[4] for h in ties)
        # Evaluate both attacks from the same pre-impact state, including simultaneous tool contacts.
        pending = []
        for idx, (att, tar) in enumerate(((A, B), (B, A))):
            power = att.potential("tool")
            if not power:
                continue
            choices = [h for h in hits if h[3 + idx] == "tool"]
            if not choices:
                continue
            h = max(choices, key=lambda q: (round(q[0], 8), q[4 - idx]))
            f = unit(att.angle)
            if dot(f, sub(h[2], att.p)) < att.d["chassis"]["length"] * 0.44:
                continue
            kind = att.kind
            lock, thrust, hit, up, side = PROFILE[kind]
            normal_speed = max(0.0, dot(sub(att.velocity(h[2]), tar.velocity(h[2])), f))
            strength = min(1.0, power * 0.8 + min(1.0, normal_speed / 7) * 0.2)
            impulse = 4.6 * thrust * strength
            raw = min(12.0, (2.2 + 9.8 * strength) * hit)
            pending.append(
                (att, tar, h[2], h[4 - idx], lock, impulse, raw, up * strength, side, f)
            )
        closing = max(0.0, dot(sub(A.velocity(p), B.velocity(p)), n))
        inv = (
            1 / A.m
            + 1 / B.m
            + cross(sub(p, A.p), n) ** 2 / A.inertia
            + cross(sub(p, B.p), n) ** 2 / B.inertia
        )
        J = 1.29 * closing / inv
        A.impulse(p, scale(n, -J))
        B.impulse(p, scale(n, J))
        # Share position correction by inverse mass. No accumulated interpenetration bonus.
        A.p = add(A.p, scale(n, -depth * B.m / (A.m + B.m)))
        B.p = add(B.p, scale(n, depth * A.m / (A.m + B.m)))
        if J > 0.72 and self.tick >= self.next_contact:
            self.next_contact = self.tick + 29
            for b, other, tag in ((A, B, i), (B, A, j)):
                damage = b.damage(p, tag, min(4.2, (J - 0.72) * 0.91))
                self.emit("body", p, source=other.i, impulse=J, **damage)
        for att, tar, q, tag, lock, jolt, raw, up, side, f in pending:
            direction = rot(f, side)
            F = scale(direction, jolt)
            att.impulse(q, scale(F, -1))
            tar.impulse(q, F)
            tar.vz += up / tar.m
            tar.pitch_rate += (-1 if up else 1) * jolt
            if att.kind in ("lift", "flipper"):
                tar.stun = max(tar.stun, 0.19 * up)
            if att.kind == "lift" and att.weapon > 0:
                att.cycle = DT
            att.cool = lock
            att.charge = 0.0
            damage = tar.damage(q, tag, raw)
            self.emit(
                "attack",
                q,
                source=att.i,
                mechanism=att.kind,
                impulse=jolt,
                lift=up,
                **damage,
            )

    def step(self, commands):
        self.tick += 1
        self.scatter()
        A, B = self.bots
        for b, u in zip(self.bots, commands):
            b.advance(u)
        sa, sb = A.solids(), B.solids()
        self.contact(A, B, sa, sb)
        for b in (A, B):
            if max(map(abs, b.p)) > 2.43:
                self.contain(b, b.solids())
            b.clamp()
            b.p = tuple(round(v, 9) for v in b.p)
            b.v = tuple(round(v, 9) for v in b.v)
            b.spin = round(b.spin, 9)
            b.vz = round(b.vz, 9)
            b.z = round(b.z, 9)
            if (
                (not any(b.wheels) or b.energy <= 0)
                and length(b.v) < 0.14
                and b.z < 0.01
            ):
                b.still += 1
            else:
                b.still = 0
            if b.hp <= 0:
                b.ended = "structural"
            elif b.still >= 2 * RATE:
                b.ended = "immobile"
            if b.ended:
                self.emit("stop", b.p, source=None, target=b.i, reason=b.ended)
        return bool(A.ended or B.ended)
