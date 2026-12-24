"""Self-contained release checks. No official match or contestant assets."""

import io
import json
import math
import tempfile
import unittest
import zipfile
from pathlib import Path

from controller_api import NEUTRAL, RATE, command, observe
from geometry import KINDS, dimensions, mass, outline, root, tool_area
from isolation import Worker
from metrics import summarize, verdict
from neutral import STOP, practice
from organizer import plan
from referee import run, verify_release
from replay import audit
from rig import build, transform
from simulation import Arena
from validation import load, pack, validate


def fixture(kind="vertical"):
    return practice(kind)["design"]


def pair(kind="vertical"):
    return Arena([fixture(kind), fixture("shield")])


def files():
    q = practice("hammer")
    return {
        "robot_design.json": json.dumps(q["design"]).encode(),
        "robot_visual.json": json.dumps(q["visual"]).encode(),
        "STRATEGY_REPORT.md": b"Public test only",
        "controller.py": STOP,
    }


def zipped(items):
    f = io.BytesIO()
    with zipfile.ZipFile(f, "w") as z:
        for n, data in items.items():
            z.writestr(n, data)
    return f.getvalue()


class Rules(unittest.TestCase):
    def test_all_types(self):
        for k in KINDS:
            q = practice(k)
            d = q["design"]
            self.assertLessEqual(mass(d), 100)
            self.assertTrue(
                all(a <= b for a, b in zip(dimensions(d), (1.87, 1.26, 0.86)))
            )
            self.assertEqual(len(outline(d)), 8)
            self.assertAlmostEqual(
                max(x for x, y in tool_area(d)), root(d) + d["weapon"]["reach"]
            )

    def test_design_bounds(self):
        for key, f, val in [
            ("weapon", "kind", "unknown"),
            ("armor", "front", 999),
            ("weapon", "power", float("inf")),
            ("drive", "pairs", True),
            ("drive", "pairs", 3.0),
            ("drive", "power", float("nan")),
            ("drive", "radius", -2),
            ("chassis", "front_cut", 0.34),
            ("weapon", "span", 0.5),
        ]:
            q = practice("vertical")
            q["design"][key][f] = val
            with self.assertRaises(ValueError):
                validate(q["design"], q["visual"])

    def test_mass_budget(self):
        q = practice("shield")
        q["design"]["chassis"]["frame"] = 36
        with self.assertRaisesRegex(ValueError, "mass"):
            validate(q["design"], q["visual"])

    def test_wheel_intersection(self):
        q = practice("hammer")
        q["design"]["drive"].update(radius=0.19, pairs=3, power=22)
        q["design"]["energy"] = 800
        q["design"]["chassis"]["frame"] = 19
        with self.assertRaisesRegex(ValueError, "overlap"):
            validate(q["design"], q["visual"])

    def test_invalid_visual(self):
        for field, value in [
            ("x", 0.61),
            ("yaw", 360),
            ("primitive", "camera"),
            ("material", "transparent"),
        ]:
            q = practice("hammer")
            q["visual"]["details"][0][field] = value
            with self.assertRaises(ValueError):
                validate(q["design"], q["visual"])

    def test_no_cosmetic_footprint(self):
        q = practice("flipper")
        q["visual"]["scale"] = 4
        with self.assertRaises(ValueError):
            validate(q["design"], q["visual"])

    def test_all_mesh_families(self):
        for k in KINDS:
            for n in [1, 2, 3]:
                q = practice(k)
                d = q["design"]
                v = q["visual"]
                d["drive"].update(pairs=n, radius=0.135)
                d["energy"] = 900
                v["details"] = [
                    dict(v["details"][0], primitive=j)
                    for j in ["vent", "drum", "wedge", "bolt", "block"]
                ]
                validate(d, v)
                parts = build(d, v)
                bot = Arena([d, d]).bots[0]
                bot.p = (0, 0)
                s = bot.snapshot()
                self.assertEqual(len(set(tag for tag, *_ in parts)), 6 + 2 * n)
                _, width, h = dimensions(d)
                for tag, m, pts, faces in parts:
                    for pt in pts:
                        x, y, z = transform(tag, pt, d, s, {})
                        self.assertLessEqual(abs(y), width / 2 + 1.0e-7)
                        self.assertTrue(-0.001 <= z <= h + 0.001)
                        self.assertTrue(
                            -d["chassis"]["length"] / 2 - 0.042
                            <= x
                            <= root(d) + d["weapon"]["reach"] + 0.0001
                        )

    def test_archives(self):
        blobs = files()
        self.assertEqual(load(zipped(blobs))["source"], STOP)
        for key, val in [
            ("../file", b"bad"),
            ("extra", b"no"),
            ("controller.py", b"x" * 24577),
            ("STRATEGY_REPORT.md", b"  "),
            ("robot_design.json", b'{"x":1,"x":2}'),
        ]:
            with self.assertRaises(ValueError):
                load(zipped({**blobs, key: val}))
        with tempfile.TemporaryDirectory() as tmp:
            for n, b in blobs.items():
                (Path(tmp) / n).write_bytes(b)
            self.assertEqual(pack(tmp), pack(tmp))

    def test_lock_plan(self):
        a, b = [practice(k) for k in ("hammer", "shield")]
        p = plan("manifest", [a, b])
        self.assertEqual(set(p["seat_labels"]), {"GPT", "Gemini"})
        self.assertIn(p["lot_seat"], (0, 1))
        self.assertEqual(plan("manifest", [a, b]), p)
        with self.assertRaises(ValueError):
            plan("manifest", [a, a])

    def test_manifest_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / "SHA256SUMS").write_text("a" * 64 + "  RULES.md\n")
            (p / "RULES.md").write_text("edited")
            with self.assertRaises(ValueError):
                verify_release(p)


class Boundary(unittest.TestCase):
    def test_observations(self):
        s = pair()
        o = observe(*s.bots, 0)
        self.assertEqual(set(o["rival"]), {"x", "y", "z", "vx", "vy", "turn", "yaw"})
        o["self"]["plates"][0] = 1
        self.assertEqual(s.bots[0].plates[0], 12)

    def test_invalid_command(self):
        for c in [
            [],
            [0, 0],
            {},
            [1, True, 1],
            [0, float("nan"), 0],
            [2, 0, 0],
            [0, 0, -1],
            [0.2, 0.4, 0.5, 0.7],
        ]:
            with self.assertRaises(ValueError):
                command(c)

    def test_separate_memory(self):
        raw = b"counter=0\ndef control(o):\n global counter\n counter+=1\n return [counter,0,math.sin(0)]"
        a = Worker(raw)
        b = Worker(raw)
        try:
            self.assertEqual(a({}), b({}))
            self.assertEqual(a({})[0], 2)
        finally:
            a.close()
            b.close()

    def test_rejected_capabilities(self):
        for pre in [
            b"import socket",
            b"import os",
            b'open("RULES.md")',
            b'eval("1")',
            b"global_state=globals()",
        ]:
            with self.assertRaises(Exception):
                Worker(pre + b"\n" + STOP)

    def test_timeout(self):
        w = Worker(b"def control(o):\n while True: pass")
        with self.assertRaises(TimeoutError):
            w({})
        self.assertIsNone(w.process)

    def test_fail_closed(self):
        a, b = practice("dummy"), practice("dummy")
        a["source"] = b"def control(o):return [20,1,0]"
        r = run([a, b], 1)
        x, y = r["metrics"]
        self.assertEqual(
            (x["faults"], x["decisions"], y["faults"], y["decisions"]), (1, 1, 0, 20)
        )
        self.assertEqual(x["dealt"], 0)
        self.assertEqual(x["integrity"], 100)


class Physics(unittest.TestCase):
    def test_absorption(self):
        b = pair().bots[0]
        hit = b.damage(b.p, "plate0", 10)
        self.assertAlmostEqual(hit["absorbed"], 6.3)
        self.assertAlmostEqual(hit["loss"], 3.7 * 23 / 25)
        self.assertEqual(b.plates[0], 5.7)

    def test_detachment_and_bounce(self):
        s = pair()
        b = s.bots[1]
        e = b.damage(b.p, "plate0", 24)
        s.emit("body", b.p, source=0, impulse=3, **e)
        self.assertNotIn("plate0", b.solids())
        for _ in range(900):
            s.step([NEUTRAL] * 2)
        self.assertTrue(s.debris[0]["rest"])
        self.assertTrue(any(e["kind"] == "bounce" for e in s.events))
        self.assertEqual(len(s.debris), 1)
        self.assertEqual(b.plates[0], 0)

    def test_reduced_thrust(self):
        s = pair()
        b = s.bots[0]
        b.damage(b.p, "wheel0", 45)
        self.assertEqual(b.wheels[0], 0)
        self.assertLess(b.bank()[0], 1)
        clean = pair().bots[0]
        for _ in range(30):
            b.advance((1, 1, 0))
            clean.advance((1, 1, 0))
        self.assertLess(b.v[0], clean.v[0])
        self.assertNotEqual(b.spin, 0)
        self.assertEqual(b.roll[0], 0)

    def test_tool_failure(self):
        for k in KINDS:
            b = pair(k).bots[0]
            b.damage((b.p[0] + 0.5, 0), "tool", 73)
            self.assertEqual(b.weapon, 0)
            for _ in range(150):
                b.advance((0, 0, 1))
            self.assertEqual(b.potential("tool"), 0)
            self.assertEqual(b.charge, 0)

    def test_energy_stop(self):
        s = pair()
        b = s.bots[0]
        b.energy = 0.01
        for _ in range(RATE * 2 + 1):
            if s.step([(1, 1, 1), NEUTRAL]):
                break
        self.assertEqual(b.ended, "immobile")
        self.assertEqual(b.energy, 0)
        self.assertEqual(verdict(s.bots)["index"], 1)

    def test_power_ceiling(self):
        b = pair().bots[0]
        b.d["weapon"]["power"] = 50
        initial = b.energy
        for _ in range(240):
            b.advance((1, 1, 1))
        self.assertAlmostEqual(initial - b.energy, 72)
        self.assertLessEqual(math.hypot(*b.v), 7.5)

    def test_structural_knockout(self):
        s = pair()
        a, b = s.bots
        a.damage(a.p, "hull", 400)
        self.assertTrue(s.step([NEUTRAL] * 2))
        self.assertEqual(a.hp, 0)
        self.assertEqual(verdict(s.bots), dict(index=1, basis="structural"))

    def test_tie(self):
        s = pair()
        self.assertIsNone(verdict(s.bots)["index"])
        self.assertEqual(verdict(s.bots, 0)["index"], 0)
        s.bots[1].plates[1] = 4
        self.assertEqual(verdict(s.bots, 1)["basis"], "reserves")

    def test_barrier(self):
        s = pair()
        a = s.bots[0]
        a.p = (-3.49, 0)
        a.v = (-7, 0)
        for _ in range(25):
            s.step([NEUTRAL] * 2)
        self.assertTrue(any(e["kind"] == "wall" for e in s.events))
        self.assertTrue(
            all(x >= -4.161 for tag in a.solids().values() for x, y in tag[0])
        )

    def test_simultaneous(self):
        s = Arena([fixture(), fixture()])
        a, b = s.bots
        a.p = (-0.92, 0)
        b.p = (0.92, 0)
        a.charge = b.charge = 1
        s.step([(1, 1, 1)] * 2)
        self.assertEqual(
            [e["source"] for e in s.events if e["kind"] == "attack"], [0, 1]
        )
        self.assertAlmostEqual(a.hp, b.hp)

    def test_all_mechanisms(self):
        for k in KINDS:
            r = run([practice(k), practice("dummy")], 4)
            self.assertGreater(r["metrics"][0]["successful_attacks"], 0, k)
            self.assertEqual(r["metrics"][0]["faults"], 0)

    def test_count_denominator(self):
        s = pair()
        s.tick = 241
        for t in [2, 60, 241]:
            s.events.append(
                dict(
                    kind="attack",
                    step=t,
                    source=0,
                    target=1,
                    loss=1 if t != 241 else 0.4,
                )
            )
        m = summarize(s, [])[0]
        self.assertEqual(
            (m["successful_attacks"], m["eligible_windows"], m["effectiveness"]),
            (2, 2, 0.5),
        )

    def test_lift_requires_contact(self):
        s = pair("lift")
        a, b = s.bots
        for _ in range(300):
            s.step([(0, 0, 1), NEUTRAL])
        self.assertEqual(a.cycle, 0)
        self.assertEqual(a.charge, 1)
        a.p = (-0.92, 0)
        b.p = (0.92, 0)
        s.step([(0, 0, 1), NEUTRAL])
        self.assertGreater(a.cycle, 0)
        self.assertGreater(b.vz, 0)
        self.assertEqual(a.charge, 0)

    def test_both_wheel_banks_failed(self):
        s = pair()
        a = s.bots[0]
        for i in range(len(a.wheels)):
            for _ in range(4):
                if a.wheels[i] > 0:
                    a.damage(a.p, "wheel" + str(i), 10)
        self.assertTrue(a.hp > 0 and not any(a.wheels))
        for _ in range(RATE * 2):
            s.step([(1, 1, 0), NEUTRAL])
        self.assertEqual(a.ended, "immobile")

    def test_defense_is_bounded(self):
        a = pair("shield").bots[0]
        a.advance((0, 0, 1))
        hit = a.damage(a.p, "tool", 10)
        self.assertGreater(hit["blocked"], 0)
        self.assertLessEqual(hit["blocked"], 2.91)
        self.assertGreater(hit["loss"], 0)

    def test_full_clock(self):
        a = practice("dummy")
        b = practice("dummy")
        r = run([a, b], 60)
        self.assertEqual(r["steps"], 14400)
        self.assertEqual(r["metrics"][1]["decisions"], 1200)
        self.assertEqual(r["metrics"][0]["eligible_windows"], 60)
        self.assertEqual(r["verdict"]["basis"], "tie")

    def test_tape(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp) / "test.jsonl"
            with t.open("wb") as f:
                r = run([practice("vertical"), practice("shield")], 3, stream=f)
            self.assertEqual(audit(t, 240, Path(tmp) / "mesh"), r)
            for m in r["metrics"]:
                self.assertAlmostEqual(100 - m["integrity"], m["taken"])
            t.write_bytes(t.read_bytes().replace(b'"hp":100.0', b'"hp":900.0', 1))
            with self.assertRaisesRegex(ValueError, "state mismatch"):
                audit(t)


if __name__ == "__main__":
    unittest.main(verbosity=2)
