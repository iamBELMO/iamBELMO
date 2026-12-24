import math, random, unittest
from controller_api import *
from physics import *
from practice_arena import *

def idle(o):
    return Action(ZERO),'ok'

class PhysicsTests(unittest.TestCase):
    def step(self,pos,v):
        t=Table(Body(pos,v))
        return t,t.step([ZERO,ZERO])

    def test_wall(self):
        t,e=self.step((0.,.567),(0.,8.))
        self.assertLess(t.puck.vel[1],-7.8)
        self.assertEqual(e[0][0],'rail')

    def test_impact(self):
        for side in [0,1]:
            t,e=self.step(rotate((-.86,0),side),rotate((-8.,0),side))
            self.assertIn(('hit',e[0][1],side),e)
            self.assertGreater(local(t.puck,side).vel[0],7.6)

    def test_goal_lip(self):
        for sign in (1,-1):
            t,e=self.step((1.18*sign,.13),(sign*8,0))
            self.assertEqual(e[-1][0],'goal')
            t,e=self.step((1.165*sign,.18),(sign*8,0))
            self.assertEqual(e[0][0],'post')
            self.assertLess(sign*t.puck.vel[0],0)
            t,e=self.step((1.165*sign,.25),(sign*8,0))
            self.assertEqual(e[0][0],'end')

    def test_tunneling(self):
        for j in range(100):
            t=Table(((.84+j*.0003,.04),(8.,0.)))
            t.pads[1]=Body((.96,0.),(-3.,0.))
            events=sum([t.step([ZERO,(3.,0.)]) for _ in range(3)],[])
            self.assertIn('hit',[e[0] for e in events])
            self.assertLess(t.puck.pos[0],t.pads[1].pos[0])
            self.assertLessEqual(math.hypot(*t.puck.vel),8.00000001)

    def test_limits(self):
        rng=random.Random(7)
        b=Body((-.96,0.),ZERO)
        for n in range(30000):
            if n%110==0:
                target=cap(rng.uniform(-10,10),rng.uniform(-10,10),3)
            v=drive(b,target,0)
            self.assertLessEqual(math.hypot(*v),3.0000001)
            self.assertLessEqual(math.dist(v,b.vel)/DT,18.000001)
            b=Body(tuple(p+q*DT for p,q in zip(b.pos,v)),v)
            for p,lo,hi in zip(b.pos,BOUNDS[::2],BOUNDS[1::2]):
                self.assertTrue(lo-1e-10<=p<=hi+1e-10)

    def test_mirror(self):
        for seed in range(10):
            a,b=[Table(serve(seed,i)) for i in (0,1)]
            for tick in range(1200):
                cmd=[(1.,math.cos(tick/64)),(-1.,-.3)]
                ea,eb=a.step(cmd),b.step(cmd[::-1])
                self.assertEqual(local(a.puck,1),b.puck)
                self.assertEqual(list(map(lambda p:local(p,1),a.pads)),b.pads[::-1])
                if any(e[0] in ('goal','reset') for e in ea): break

    def test_stall(self):
        t=Table(((.2,.35),ZERO))
        for _ in range(C.hz): e=t.step([ZERO,ZERO])
        self.assertEqual(e[-1][2],'slow')
        t=Table(((.2,.35),(0.,2.)))
        for _ in range(6*C.hz): e=t.step([ZERO,ZERO])
        self.assertEqual(e[-1][2],'hold')
        t=Table(((.88,.5),(2.,0.)))
        t.age=12*C.hz-1
        self.assertEqual(t.step([ZERO,ZERO])[-1][2],'clock')

    def test_accuracy(self):
        m=stats()
        self.assertIsNone(report(m)['accuracy'])
        for p in [(.08,0),(.081,0),None,ZERO]: measure(m,p,ZERO)
        self.assertEqual(report(m)['accuracy'],50)
        self.assertAlmostEqual(report(m)['mean_error'],.161/3)

    def test_missing_and_void(self):
        rows=[]
        m=play([idle,idle],lambda n:serve(n,0),0,rows.append,61)['metrics'][0]
        self.assertEqual(m['valid'],1)
        self.assertEqual(rows[59]['errors'],[None,None])
        self.assertEqual(m['accuracy'] if 'accuracy' in m else report(m)['accuracy'],0)
        rows=[]
        m=play([idle,idle],lambda n:((1.19,.1),(4.,0.)),0,rows.append,10)
        self.assertEqual(m['metrics'][0]['valid'],0)
        self.assertEqual(m['metrics'][0]['goals'],5)

    def test_deterministic(self):
        def run():
            rows=[]
            play([idle,idle],lambda n:serve(n,n%2),0,rows.append,1500)
            return rows
        self.assertEqual(run(),run())

if __name__=='__main__': unittest.main()
