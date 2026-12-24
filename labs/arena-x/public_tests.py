"""Public regression tests. Run with python public_tests.py from the package root."""

from practice_arena import *
from isolation import Worker
import tempfile, unittest


class Rules(unittest.TestCase):
    def setUp(self):
        self.rs = demo()

    def test_examples(self):
        self.assertEqual([len(r.wheels) for r in self.rs], [4, 6, 4])
        self.assertEqual(len(set(r.mass for r in self.rs)), 3)

    def test_reject(self):
        with tempfile.TemporaryDirectory() as d:
            for field, value in [
                ("beam", 2),
                ("ballast_xyz", [0, 0, 0]),
                ("x", False),
                ("sensors", []),
                ("name", ""),
                ("length", -1),
                ("body_kg", 1000),
                ("axles", []),
            ]:
                r = read(root / "demo/A/robot_design.json")
                r[field] = value
                Path(d, "robot_design.json").write_text(json.dumps(r))
                with self.assertRaises((ValueError, jsonschema.ValidationError)):
                    load(d)

    def test_motor_limits(self):
        for r in self.rs:
            for w in r.wheels:
                self.assertAlmostEqual(torque(w, 1, w.speed), 0)
                for speed in np.linspace(-65, 65, 101):
                    self.assertLessEqual(torque(w, 1, speed) * speed, w.watts + 1e-8)
                    self.assertLessEqual(
                        abs(torque(w, -1, speed)), 4 * w.watts / w.speed + 1e-8
                    )

    def test_mass_and_inertia(self):
        m = Match(self.rs)
        for s, r in zip(m.info, self.rs):
            assert np.all(m.m.body_inertia[s.b] > 0)
            self.assertAlmostEqual(r.mass, m.m.body_subtreemass[s.b])
            for j, w in zip(s.ws, r.wheels):
                self.assertAlmostEqual(
                    max(m.m.body_inertia[j]),
                    max(
                        0.5 * w.mass * w.radius**2,
                        w.mass * (3 * w.radius**2 + w.width**2) / 12,
                    ),
                )
                self.assertAlmostEqual(
                    float(m.m.geom_friction[m.m.body_geomadr[j], 0]), w.grip
                )

    def test_symmetry_and_observation(self):
        m = Match(self.rs)
        for i in range(3):
            o = m.observe(i)
            self.assertEqual(o["edge"], 1.39)
            self.assertEqual(len(o["targets"]), 2)
            self.assertEqual(
                set(o),
                {
                    "time",
                    "up",
                    "velocity",
                    "gyro",
                    "edge",
                    "outward",
                    "side",
                    "omega",
                    "contact",
                    "energy",
                    "health",
                    "wheel_health",
                    "targets",
                },
            )
            self.assertAlmostEqual(
                np.linalg.norm(m.pose(i)[0] - m.pose((i + 1) % 3)[0]),
                2.51 * np.sqrt(3),
                places=3,
            )
        self.rs[0].sensors[0]["range"] = 2
        self.assertEqual(len(m.observe(0)["targets"]), 0)

    def test_drive(self):
        m = Match(self.rs)
        a = m.run(0.5)
        for i in range(3):
            r = a["frames"][-1][i]
            self.assertTrue(0 < r["energy"] < 100)
            self.assertGreater(r["speed"], 1.0)
            self.assertLess(r["speed"], 5.2)
            self.assertLess(abs(r["p"][2]), 0.01)

    def test_contact(self):
        a = Match(self.rs).run(1.36)
        self.assertTrue(any(e["J"] > 10 for e in a["events"]))
        self.assertLess(min(t["hp"] for t in a["frames"][-1]), 100)
        self.assertGreater(a["min_depth"], -0.012)

    def test_scoring(self):
        self.assertEqual(scores([61, 61, 61]), [1, 1, 1])
        self.assertEqual(scores([8, 8, 1]), [1, 1, 0])
        self.assertEqual(scores([4, 9, 61]), [0, 0, 3])

    def test_damage(self):
        self.assertEqual(damage(200, 0.2), 0)
        self.assertEqual(damage(6, 2), 0)
        self.assertAlmostEqual(damage(110, 2), 21)
        self.assertEqual(damage(500, 5), 100)

    def test_ringout(self):
        m = Match(self.rs)
        m.d.qpos[1] = 4.3
        mj.mj_forward(m.m, m.d)
        m.step(0, [neutral] * 3)
        self.assertEqual(m.events[0]["event"], "ring-out")

    def test_fault(self):
        a = Match(self.rs).run(0.1, [lambda o: [2], neutral, neutral])
        self.assertEqual(len(a["events"]), 3)

    def test_selected_controllers(self):
        r = practice([root / "demo" / i for i in "ABC"], 0.1)
        self.assertEqual(r["events"], [])
        actions = r["actions"][0][1]
        self.assertEqual(actions[:2], [[0] * 4, [0] * 6])
        self.assertGreater(sum(actions[2]), 0)

    def test_template(self):
        w = Worker(root / "controller_template.py")
        try:
            self.assertEqual(w({"side": [1, -1]}), [0, 0])
        finally:
            w.close()

    def test_metric(self):
        self.assertEqual(
            accuracy(dict(won=0, evaluated=0)),
            dict(won=0, count=0, pct=100, provisional=True),
        )
        self.assertEqual(accuracy(dict(won=3, evaluated=4))["pct"], 75)
        e = dict(
            first=[2.4, 1.0, 2.0],
            last=[2.4, 1.1, 2.0],
            range0=1.5,
            approach=1.49,
            hit=False,
            nearest=1,
            fault=False,
            out=False,
        )
        self.assertEqual(decision(e, 0), ("pressure", True))
        e.update(range0=2.4)
        self.assertEqual(decision(e, 0), ("approach", True))
        e.update(approach=2.4)
        self.assertEqual(decision(e, 0), ("approach", False))
        e.update(hit=True)
        self.assertEqual(decision(e, 0), ("approach", True))
        e.update(first=[3.2, 1, 2], last=[3.0, 1, 2])
        self.assertEqual(decision(e, 0), ("recover", True))
        self.assertFalse(decision(dict(e, out=True), 0)[1])
        self.assertFalse(decision(dict(e, fault=True), 0)[1])

    def test_caps_and_schema(self):
        for f in ["ROBOT_DESIGN_SCHEMA.json", "ROBOT_VISUAL_SCHEMA.json"]:
            schema = read(root / f)
            jsonschema.validators.validator_for(schema).check_schema(schema)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            template = read(root / "robot_design_template.json")
            (p / "robot_design.json").write_text(json.dumps(template))
            self.assertEqual(load(p).mass, self.rs[0].mass)
            for prop, value in [("watts", 400), ("x", 0.26)]:
                data = read(root / "robot_design_template.json")
                data["axles"][0][prop] = value
                (p / "robot_design.json").write_text(json.dumps(data))
                with self.assertRaises(ValueError):
                    load(p)
            template["sensors"][0]["range"] = 8
            (p / "robot_design.json").write_text(json.dumps(template))
            with self.assertRaises(ValueError):
                load(p)

    def test_identity_independent_limits(self):
        m = Match(self.rs)
        self.assertEqual(m.hz, 9600)
        self.assertEqual([s.e for s in m.info], [20000] * 3)
        self.assertEqual([s.hp for s in m.info], [100] * 3)
        self.assertEqual([s["evaluated"] for s in m.tactical], [0] * 3)
        spec = read(root / "COMPONENT_CATALOG.json")
        self.assertEqual(spec["physics_Hz"], m.hz)
        for r in self.rs:
            self.assertLessEqual(sum(w.watts for w in r.wheels), spec["power_W"])
            self.assertLessEqual(r.mass, spec["mass_limit"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
