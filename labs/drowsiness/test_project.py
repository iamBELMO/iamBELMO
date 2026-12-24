import unittest
import numpy as np
from main import eye_aspect_ratio, DrowsinessState

class Tests(unittest.TestCase):
    def test_ear_open(self):
        self.assertAlmostEqual(eye_aspect_ratio(np.array([[0,0],[2,2],[8,2],[10,0],[8,-2],[2,-2]])), .4)
    def test_ear_closed(self):
        self.assertEqual(eye_aspect_ratio(np.array([[0,0],[2,0],[8,0],[10,0],[8,0],[2,0]])), 0)
    def test_open(self):
        self.assertEqual(DrowsinessState().update(.3,0), ('EYES OPEN',0))
    def test_blink(self):
        s=DrowsinessState(); s.update(.1,0); self.assertEqual(s.update(.1,.2)[0],'EYES CLOSED'); self.assertEqual(s.update(.3,.3)[0],'EYES OPEN')
    def test_alarm(self):
        s=DrowsinessState(); s.update(.1,0); self.assertEqual(s.update(.1,2),('DROWSINESS ALERT!',2))
    def test_recovery(self):
        s=DrowsinessState(); s.update(.1,0); s.update(.1,3); self.assertEqual(s.update(.3,4),('EYES OPEN',0)); self.assertEqual(s.update(.1,5),('EYES CLOSED',0))
    def test_face_loss(self):
        s=DrowsinessState(); s.update(.1,0); self.assertEqual(s.update(None,3),('NO FACE',0)); self.assertEqual(s.update(.1,4),('EYES CLOSED',0))
    def test_custom_threshold(self):
        s=DrowsinessState(.25,1); s.update(.23,0); self.assertEqual(s.update(.23,1)[0],'DROWSINESS ALERT!')
if __name__=='__main__': unittest.main()
