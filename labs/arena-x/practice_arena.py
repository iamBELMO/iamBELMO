"""Arena X SI rigid body simulation. Local +X forward, +Y left, +Z up."""

import json, math, itertools, sys
from pathlib import Path
from types import SimpleNamespace as NS
import numpy as np
import mujoco as mj
import jsonschema

root = Path(__file__).resolve().parent


def read(path):
    return json.loads(
        Path(path).read_text(),
        parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)),
    )


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def load(folder):
    p = Path(folder)
    d = read(p / "robot_design.json")
    jsonschema.validate(d, read(root / "ROBOT_DESIGN_SCHEMA.json"))
    v = (
        read(p / "robot_visual.json")
        if (p / "robot_visual.json").is_file()
        else dict(finish="satin", panels="split", trim="carbon")
    )
    jsonschema.validate(v, read(root / "ROBOT_VISUAL_SCHEMA.json"))
    check(d["name"].strip() == d["name"] and d["name"].isascii(), "invalid name")
    r = NS(**d)
    r.visual = NS(**v)
    r.nose = NS(**r.nose)
    r.axles = [NS(**a) for a in r.axles]
    a = r.axles
    b = r.nose
    L = r.length / 2
    W = r.beam / 2
    h = r.clearance + r.height
    check(
        sum(s["range"] * s["fov"] for s in r.sensors) <= 1800,
        "sensor degree-metres exceed 1800",
    )
    check(
        0 < sum(x.watts * 2 for x in a) <= 1200,
        "total shaft power must be within (0,1200] W",
    )
    check(
        all(y.x - x.x > x.radius + y.radius + 0.012 for x, y in zip(a, a[1:])),
        "order axles rear to front with 12 mm gap",
    )
    check(
        all(
            abs(x.x) < L - 0.035 and r.clearance + 0.018 < x.radius < h - 0.018
            for x in a
        ),
        "axle mount outside chassis",
    )
    check(
        b.tip <= b.rise
        and b.rise + b.lip <= h
        and b.rise + b.lip > r.clearance + 0.025,
        "invalid nose attachment or tip",
    )
    check(
        all(x.x + x.radius <= L or b.width <= r.beam for x in a),
        "nose intersects wheels",
    )
    check(
        max(L + b.reach, a[-1].x + a[-1].radius) + max(L, a[0].radius - a[0].x) <= 1.8
        and max(x.width for x in a) * 2 + r.beam + 0.04 <= 1.5,
        "envelope exceeded",
    )
    x, y, z = r.ballast_xyz
    check(
        abs(x) <= L - 0.06
        and abs(y) <= W - 0.06
        and r.clearance + 0.06 <= z <= h - 0.06,
        "ballast must fit inside chassis",
    )
    check(
        140 <= r.body_kg / (r.beam * r.length * r.height) <= 1000,
        "body density must be 140–1000 kg/m³",
    )
    r.wheels = []
    for i, t in enumerate(a):
        for s in [1, -1]:
            r.wheels.append(
                NS(
                    **vars(t),
                    mass=1.1 + 160 * math.pi * t.radius**2 * t.width,
                    pos=[t.x, s * (W + 0.02 + t.width / 2), t.radius],
                    s=s,
                )
            )
    r.mass = r.body_kg + r.ballast_kg + 4 + sum(t.mass for t in r.wheels)
    check(
        r.mass <= 86
        and r.mass + len(a) * 6 + sum(12 * (t.grip - 0.7) for t in a) <= 120,
        "86 kg or 120 material credits exceeded",
    )
    return r


def demo():
    return [load(root / "demo" / i) for i in "ABC"]


def vec(a):
    return " ".join(map(str, a))


def nose_vertices(r):
    n = r.nose
    l = r.length / 2
    return [
        (x, y, n.lip + z)
        for y in [-n.width / 2, n.width / 2]
        for x, z in [(l, 0), (l + n.reach, 0), (l + n.reach, n.tip), (l, n.rise)]
    ]


def model(robots, order, dt):
    assets = ""
    bodies = ""
    act = ""
    # A mesh platter gives the wheel cylinders a continuous planar contact patch.
    vertices = [
        v
        for theta in np.arange(256) * np.pi / 128
        for z in [-0.5, 0]
        for v in [3.9 * np.cos(theta), 3.9 * np.sin(theta), z]
    ]
    assets += f'<mesh name="deck" vertex="{vec(vertices)}"/>'
    for i, r in enumerate(robots):
        a = math.pi / 2 + order[i] * math.tau / 3
        assets += f'<mesh name="n{i}" inertia="convex" vertex="{vec(np.ravel(nose_vertices(r)))}"/>'
        bodies += f'''<body name="r{i}" pos="{2.51 * math.cos(a)} {2.51 * math.sin(a)} .001" euler="0 0 {a + math.pi}"><freejoint/>
  <geom type="box" size="{r.length / 2} {r.beam / 2} {r.height / 2}" pos="0 0 {r.clearance + r.height / 2}" mass="{r.body_kg}"/>
  <geom type="mesh" mesh="n{i}" mass="4"/>
  <geom type="box" size=".06 .06 .06" pos="{vec(r.ballast_xyz)}" contype="0" conaffinity="0" mass="{r.ballast_kg}"/>'''
        for j, w in enumerate(r.wheels):
            name = f"w{i}_{j}"
            bodies += f'''<body name="{name}" pos="{vec(w.pos)}"><joint name="{name}" axis="0 1 0" damping=".012" frictionloss=".09" armature=".004"/>
   <geom type="cylinder" size="{w.radius} {w.width / 2}" euler="1.57079632679 0 0" mass="{w.mass}" priority="1" solref=".008 1" solimp=".85 .95 .002" friction="{w.grip} .002 .001" condim="4"/></body>'''
            act += f'<motor joint="{name}"/>'
        bodies += "</body>"
    xml = f'''<mujoco><compiler angle="radian"/><option timestep="{dt}" integrator="implicitfast" cone="elliptic" impratio="2" iterations="75" tolerance="1e-9"/>
 <default><geom friction=".45 .003 .001" solref=".005 1" solimp=".92 .98 .002"/></default>
 <asset>{assets}</asset><worldbody><geom type="mesh" mesh="deck"/><geom type="plane" size="20 20 .1" pos="0 0 -.59"/>{bodies}</worldbody><actuator>{act}</actuator></mujoco>'''
    return mj.MjModel.from_xml_string(xml)


def torque(w, u, s):
    return 4 * w.watts / w.speed * max(-1.0, min(1.0, u - s / w.speed))


def damage(impulse, closing):
    return (
        min(100, max(0, impulse - 10) * min(1, closing / 1.5) * 0.21)
        if closing > 0.55
        else 0
    )


def accuracy(state):
    count = state["evaluated"]
    return dict(
        count=count,
        won=state["won"],
        pct=round(100 * state["won"] / count) if count else 100,
        provisional=not count,
    )


def decision(e, i):
    a, b = e["first"], e["last"]
    if a[i] >= 3.10:
        task = "recover"
        success = b[i] <= a[i] - 0.10
    elif e["range0"] > 1.65:
        task = "approach"
        success = e["approach"] <= e["range0"] - 0.2 or e["hit"]
    else:
        task = "pressure"
        j = e["nearest"]
        success = b[j] - a[j] - (b[i] - a[i]) >= 0.05
    return task, bool(success and not e["fault"] and not e["out"])


def neutral(o):
    targets = o["targets"]
    s = o["side"]
    if o["edge"] < 0.34 and abs(o["outward"]) < 1.1:
        return [-0.83] * len(s)
    if not targets:
        return [0.31 + 0.22 * k for k in s]
    x, y = min(targets, key=lambda p: math.hypot(*p))
    a = math.atan2(y, x)
    return [max(-1, min(1, 0.85 * max(0, math.cos(a)) - k * 0.74 * a)) for k in s]


def scores(out):
    best = max(out)
    w = [int(x == best) for x in out]
    return [3 * x for x in w] if sum(w) == 1 else w


class Match:
    def __init__(self, rs, order=(0, 1, 2), hz=9600):
        self.rs = rs
        self.hz = hz
        self.m = m = model(rs, order, 1 / hz)
        self.d = d = mj.MjData(m)
        self.actions = []
        self.judgments = []
        self.tactical = [
            dict(won=0, evaluated=0, ref=None, opened=None, fault=False) for _ in rs
        ]
        self.slip = []
        self.wheel_ids = {}
        self.events = []
        self.t = 0
        self.live = {}
        self.owner = {}
        self.info = []
        for i, r in enumerate(rs):
            b = m.body("r" + str(i)).id
            ws = [m.body(f"w{i}_{j}").id for j in range(len(r.wheels))]
            for j, v in enumerate(ws):
                self.wheel_ids[v] = (i, j)
            for v in [b] + ws:
                self.owner[v] = i
            js = m.body_jntadr[ws]
            vel = m.jnt_dofadr[js]
            self.info.append(
                NS(
                    b=b,
                    ws=ws,
                    vel=vel,
                    q=m.jnt_qposadr[js],
                    e=20000.0,
                    hp=100.0,
                    wear=np.zeros(len(ws)),
                    u=np.zeros(len(ws)),
                    load=0.0,
                    force=0.0,
                    out=None,
                    flip=0,
                    still=0,
                )
            )
        mj.mj_forward(m, d)
        for r, s in zip(rs, self.info):
            c = d.xmat[s.b].reshape(3, 3).T @ (d.subtree_com[s.b] - d.xpos[s.b])
            check(
                abs(m.body_subtreemass[s.b] - r.mass) < 1e-5
                and min(m.body_inertia[s.b]) > 0,
                "mass/inertia mismatch",
            )
            check(
                r.axles[0].x + 0.04 < c[0] < r.axles[-1].x - 0.04
                and abs(c[1]) < r.beam / 2 - 0.04,
                "insufficient static stability margin",
            )
        for _ in range(hz // 4):
            mj.mj_step(m, d)
        self.min_depth = 0
        self.max_speed = 0

    def pose(self, i):
        s = self.info[i]
        d = self.d
        return (
            d.xpos[s.b],
            d.xmat[s.b].reshape(3, 3),
            d.qvel[self.m.jnt_dofadr[self.m.body_jntadr[s.b]] :][:6],
        )

    def observe(self, i):
        p, R, v = self.pose(i)
        s = self.info[i]
        r = self.rs[i]
        targets = []
        for j, t in enumerate(self.info):
            if j == i or t.out is not None:
                continue
            x, y, z = R.T @ (self.pose(j)[0] - p)
            a = np.degrees(np.arctan2(y, x))
            if any(
                abs((a - sen["yaw"] + 180) % 360 - 180) <= sen["fov"] / 2
                and math.hypot(x, y) <= sen["range"]
                for sen in r.sensors
            ):
                targets.append([round(x, 2), round(y, 2)])
        xy = R.T @ np.r_[p[:2], 0.0]
        return dict(
            time=round(self.t, 4),
            targets=sorted(targets),
            up=R[2].round(3).tolist(),
            velocity=(R.T @ v[:3]).round(2).tolist(),
            gyro=v[3:].round(2).tolist(),
            edge=round(3.9 - np.linalg.norm(p[:2]), 2),
            outward=round(math.atan2(xy[1], xy[0]), 3),
            side=[w.s for w in r.wheels],
            omega=self.d.qvel[s.vel].round(1).tolist(),
            contact=round(s.force),
            energy=round(s.e / 200, 2),
            health=round(s.hp, 2),
            wheel_health=(100 - s.wear).round(1).tolist(),
        )

    def frame(self):
        d = self.d
        return [
            dict(
                p=d.xpos[s.b].tolist(),
                rot=d.xquat[s.b].tolist(),
                spin=d.qpos[s.q].tolist(),
                omega=d.qvel[s.vel].tolist(),
                speed=float(np.linalg.norm(self.pose(i)[2][:2])),
                load=s.load,
                energy=s.e / 200,
                hp=s.hp,
                force=s.force,
                out=s.out,
                accuracy=accuracy(self.tactical[i]),
                wheel_health=(100 - s.wear).tolist(),
                slip=getattr(s, "slip", 0.0),
            )
            for i, s in enumerate(self.info)
        ]

    def judge(self, i, k, eliminated=False):
        a = self.tactical[i]
        old = a["ref"]
        if old is None and eliminated:
            return
        now = [float(np.linalg.norm(self.pose(j)[0][:2])) for j in range(3)]
        if old is not None:
            hit = any(
                e["event"] == "contact"
                and i in e["pair"]
                and e["J"] >= 10
                and a["opened"] / self.hz <= e["t"]
                for e in self.events
            )
            opponents = a["others"]
            j = a["nearest"]
            evidence = dict(
                first=old,
                last=now,
                nearest=j,
                others=opponents,
                hit=hit,
                approach=float(np.linalg.norm((self.pose(j)[0] - self.pose(i)[0])[:2])),
                range0=a["range0"],
                fault=a["fault"],
                out=eliminated,
            )
            label, ok = decision(evidence, i)
            a["evaluated"] += 1
            a["won"] += int(ok)
            self.judgments.append(
                dict(
                    tick=k,
                    robot=i,
                    start=a["opened"],
                    task=label,
                    success=bool(ok),
                    **evidence,
                )
            )
        a["fault"] = False
        a["ref"] = None
        if eliminated:
            return
        others = [j for j, bot in enumerate(self.info) if j != i and bot.out is None]
        if others:
            distance = lambda j: float(
                np.linalg.norm((self.pose(j)[0] - self.pose(i)[0])[:2])
            )
            j = min(others, key=distance)
            a.update(ref=now, opened=k, others=others, nearest=j, range0=distance(j))

    def step(self, k, controllers):
        m, d, h = self.m, self.d, self.hz
        self.t = k / h
        if k % (h // 30) == 0:
            for i, s in enumerate(self.info):
                if s.out is not None:
                    continue
                if k % (h // 2) == 0:
                    self.judge(i, k)
                o = self.observe(i)
                try:
                    u = controllers[i](o)
                    check(
                        type(u) == list
                        and len(u) == len(s.ws)
                        and all(type(x) in [int, float] and -1 <= x <= 1 for x in u),
                        "invalid action",
                    )
                    s.u = np.array(u)
                except Exception as e:
                    self.tactical[i]["fault"] = True
                    s.u[:] = 0
                    self.events.append(
                        dict(t=self.t, event="fault", robot=i, why=str(e)[:120])
                    )
            self.actions.append(
                [k, [s.u.tolist() if s.out is None else None for s in self.info]]
            )
        off = 0
        for i, (s, r) in enumerate(zip(self.info, self.rs)):
            speed = d.qvel[s.vel]
            n = len(speed)
            tau = d.ctrl[off : off + n]
            off += n
            for j, w in enumerate(r.wheels):
                tau[j] = (
                    torque(w, s.u[j], speed[j]) * s.hp * 0.01 * (1 - s.wear[j] * 0.01)
                    if s.e > 0 and s.out is None
                    else 0
                )
            s.load = sum(abs(tau[j]) * w.speed for j, w in enumerate(r.wheels)) / 4800
            s.e = max(
                0,
                s.e
                - (
                    6
                    + sum(
                        max(0, x * y) / 0.86 + 0.02 * x * x for x, y in zip(tau, speed)
                    )
                )
                / h,
            )
            s.force = 0
        pre = d.qvel.copy()
        mj.mj_step(m, d)
        cf = np.zeros(6)
        for j, c in enumerate(d.contact):
            a, b = m.geom_bodyid[c.geom]
            self.min_depth = min(self.min_depth, c.dist)
            if not a or not b:
                continue
            i, l = sorted((self.owner[a], self.owner[b]))
            if i == l:
                continue
            mj.mj_contactForce(m, d, j, cf)
            f = cf[0]
            self.info[i].force += f
            self.info[l].force += f
            if (i, l) not in self.live:
                # Pre-solve approach on the line of mass centers avoids face-normal discontinuities.
                delta = d.subtree_com[self.info[l].b] - d.subtree_com[self.info[i].b]

                def incoming(idx):
                    j = m.jnt_dofadr[m.body_jntadr[self.info[idx].b]]
                    return pre[j : j + 3]

                closing = max(
                    0,
                    float((incoming(i) - incoming(l)) @ delta)
                    / max(1e-6, np.linalg.norm(delta)),
                )
                self.live[i, l] = NS(
                    start=self.t, v=closing, J=0, peak=0.0, done=False, pos=c.pos.copy()
                )
            e = self.live[i, l]
            e.last = self.t
            e.peak = max(e.peak, float(f))
            if self.t - e.start <= 0.055:
                e.J += f / h
        for pair, e in list(self.live.items()):
            if not e.done and (self.t - e.start >= 0.055 or self.t - e.last > 0.02):
                e.done = True
                loss = damage(e.J, e.v)
                for i in pair:
                    s = self.info[i]
                    s.hp = max(0, s.hp - loss)
                    j = np.argmin(np.linalg.norm(d.xpos[s.ws] - e.pos, axis=1))
                    s.wear[j] = min(100, s.wear[j] + loss * 1.42)
                self.events.append(
                    dict(
                        t=e.start,
                        adjudicated=self.t,
                        peak=e.peak,
                        event="contact",
                        pair=pair,
                        J=e.J,
                        v=e.v,
                        loss=loss,
                        point=e.pos.tolist(),
                    )
                )
            if self.t - e.last > 0.12:
                del self.live[pair]
        for i, s in enumerate(self.info):
            if s.out is not None:
                continue
            p, R, v = self.pose(i)
            speed = math.hypot(*v[:2])
            self.max_speed = max(self.max_speed, speed)
            s.flip = s.flip + 1 if R[2, 2] < 0 else 0
            s.still = s.still + 1 if speed < 0.035 and abs(v[5]) < 0.08 else 0
            reason = (
                "ring-out"
                if d.subtree_com[s.b, 2] < -0.025
                or math.hypot(*d.subtree_com[s.b, :2]) > 3.9
                else "inverted"
                if s.flip >= 2 * h
                else "immobile"
                if s.still >= 6 * h or s.hp <= 0
                else None
            )
            if reason:
                self.judge(i, k, True)
                s.out = self.t
                self.events.append(dict(event=reason, robot=i, t=self.t))

    def run(
        self,
        seconds=60,
        controllers=(neutral,) * 3,
        record=True,
        post=0,
        rate=60,
        sample=None,
    ):
        check(rate in (60, 240) and self.hz % rate == 0, "invalid recording rate")
        check(
            seconds > 0 and int(seconds * self.hz) > 0,
            "round must contain at least one tick",
        )
        frames = []
        end = None
        for k in range(int(seconds * self.hz)):
            self.step(k, controllers)
            if record and k % (self.hz // rate) == 0:
                if sample:
                    sample(self, k)
                frames.append(self.frame())
            if end is None and sum(s.out is None for s in self.info) <= 1:
                end = self.t
                self.events.append(dict(event="end", t=end))
            if end is not None and self.t >= end + post:
                break
        return dict(
            last_tick=k,
            final=self.frame(),
            actions=self.actions,
            rate=rate,
            slip=self.slip,
            decisions=self.judgments,
            hz=self.hz,
            frames=frames,
            events=self.events,
            points=scores(
                [
                    s.out if s.out is not None and (end is None or s.out <= end) else 61
                    for s in self.info
                ]
            ),
            min_depth=self.min_depth,
            max_speed=self.max_speed,
        )


def practice(folders, seconds=60):
    from isolation import Worker

    check(len(folders) <= 3, "provide at most three folders")
    rs = demo()
    ctrl = [neutral] * 3
    workers = []
    try:
        for i, p in enumerate(folders):
            rs[i] = load(p)
            ctrl[i] = Worker(Path(p) / "controller.py")
            workers.append(ctrl[i])
        return Match(rs).run(seconds=seconds, controllers=ctrl)
    finally:
        for w in workers:
            w.close()


if __name__ == "__main__":
    result = practice(sys.argv[1:])
    Path("practice.json").write_text(json.dumps(result))
    print(result["points"], len(result["frames"]) / 60, result["events"][:8])
