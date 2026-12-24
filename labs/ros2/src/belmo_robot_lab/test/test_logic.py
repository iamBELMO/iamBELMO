import unittest
from belmo_robot_lab.logic import classify, valid_distance, motion_allowed, progress, DEMO_DISTANCES

class LabLogicTests(unittest.TestCase):
    def test_clear_path(self):
        self.assertEqual(classify(1.2, 0.5), 'SAFE')
    def test_obstacle(self):
        self.assertEqual(classify(0.3, 0.5), 'DANGER')
    def test_boundary(self):
        self.assertEqual(classify(0.5, 0.5), 'DANGER')
    def test_parameter_effect(self):
        self.assertEqual(classify(0.6, 0.5), 'SAFE')
        self.assertEqual(classify(0.6, 0.7), 'DANGER')
    def test_invalid_distance(self):
        for x in (-0.2, float('nan'), float('inf')):
            self.assertFalse(valid_distance(x))
            self.assertEqual(classify(x, 0.5), 'DANGER')
    def test_demo_both_statuses(self):
        self.assertEqual({classify(d, 0.5) for d in DEMO_DISTANCES}, {'SAFE', 'DANGER'})
    def test_safe_fresh(self):
        self.assertTrue(motion_allowed('SAFE', 0.8))
    def test_blocked_or_stale(self):
        for status, age in [('DANGER', 0.2), ('UNKNOWN', 0.2), ('SAFE', 3.0), ('SAFE', -1.0)]:
            self.assertFalse(motion_allowed(status, age))
    def test_progress(self):
        self.assertEqual(progress(2, 10), 20.0)
        self.assertEqual(progress(10, 10), 100.0)

if __name__ == '__main__':
    unittest.main()
