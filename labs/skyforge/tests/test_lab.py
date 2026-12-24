import json
import math
import random
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer
from skyforge.analytics import (cluster_points,robust_outliers,bayes_probability,
                               linear_fit,pareto_indices,make_jobs,schedule,laboratory)
from skyforge.server import State, handler_for


class Algorithms(unittest.TestCase):
    def test_density_connected_cluster_and_noise(self):
        points=[(0,0),(0,.2),(.2,0),(4,4),(4,4.2),(4.2,4),(20,20)]
        labels=cluster_points(points,.4,3)
        self.assertEqual(len(set(labels)-{-1}),2)
        self.assertEqual(labels[-1],-1)
        self.assertEqual(labels[:3],[0,0,0])

    def test_previously_noise_point_can_become_border(self):
        labels=cluster_points([(0,0),(1,0),(1.1,0),(1.2,0)],1.01,4)
        self.assertEqual(len(set(labels)),1)
        self.assertNotIn(-1,labels)

    def test_outlier_and_constant_baseline(self):
        self.assertEqual(robust_outliers([4,4,4,40]),[3])
        self.assertEqual(robust_outliers([4,4,4]),[])
        self.assertEqual(robust_outliers([]),[])

    def test_bayesian_evidence_direction(self):
        self.assertAlmostEqual(bayes_probability(.2,0,0),.2)
        self.assertGreater(bayes_probability(.2,1,0),.2)
        self.assertLess(bayes_probability(.2,0,1),.2)
        self.assertLessEqual(bayes_probability(.2,10000,0),1)

    def test_regression_recovers_known_line(self):
        fit=linear_fit([0,1,2,3],[2,5,8,11])
        self.assertAlmostEqual(fit['slope'],3)
        self.assertAlmostEqual(fit['intercept'],2)
        self.assertAlmostEqual(fit['rmse'],0)

    def test_pareto_minimization(self):
        self.assertEqual(pareto_indices([(1,5),(3,3),(5,1),(6,6)]),[0,1,2])

    def test_priority_selects_waiting_urgent_request(self):
        jobs=[dict(id=0,arrival=0,duration=5,priority=3,deadline=20),
              dict(id=1,arrival=1,duration=5,priority=3,deadline=20),
              dict(id=2,arrival=2,duration=1,priority=1,deadline=20)]
        fifo=schedule(jobs,'fifo',1)
        priority=schedule(jobs,'priority',1)
        self.assertEqual([r['id'] for r in priority['records']],[0,2,1])
        self.assertLess(priority['urgent_wait'],fifo['urgent_wait'])
        self.assertEqual(priority['records'][0]['finish'],5) # Non-preemption.

    def test_service_capacity_never_exceeded(self):
        for policy in ('fifo','priority'):
            rows=schedule(make_jobs(9),policy,3)['records']
            self.assertEqual(len(rows),90)
            for r in rows:
                count=sum(x['start']<=r['start']<x['finish'] for x in rows)
                self.assertLessEqual(count,3)
                self.assertGreaterEqual(r['start'],r['arrival'])

    def test_seed_reproducibility_and_trial_limits(self):
        self.assertEqual(laboratory(42,3),laboratory(42,3))
        self.assertNotEqual(laboratory(42,3)['dbscan'],laboratory(43,3)['dbscan'])
        with self.assertRaises(ValueError):laboratory(42,0)

    def test_confidence_interval_contains_sample_mean(self):
        lab=laboratory(42,8)
        for p in lab['monte_carlo'].values():
            for v in p.values():
                self.assertLessEqual(v['ci95'][0],v['mean'])
                self.assertGreaterEqual(v['ci95'][1],v['mean'])


class Recorder(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.state=State(self.temp.name)
        self.server=ThreadingHTTPServer(('127.0.0.1',0),handler_for(self.state))
        self.worker=threading.Thread(target=self.server.serve_forever,daemon=True)
        self.worker.start()
        self.url=f'http://127.0.0.1:{self.server.server_port}'

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.worker.join()
        self.temp.cleanup()

    def post(self,path,data):
        request=Request(self.url+path,data=json.dumps(data).encode(),
                        headers={'Content-Type':'application/json'})
        with urlopen(request) as r:return json.load(r)

    def frame(self):
        return dict(agents=[dict(id=f'D{i:02}',role='SURVEY',state='READY',x=i,y=0,z=0,battery=100)
                            for i in range(1,31)],events=[dict(id=1,time=0,message='ready')])

    def test_real_link_and_stale_ros_state(self):
        self.assertFalse(self.state.status()['simulation_connected'])
        response=self.post('/frame',self.frame())
        self.assertFalse(response['ros_connected'])
        self.assertTrue(self.state.status()['simulation_connected'])
        self.post('/ros',dict(nodes=['/actual_node']))
        self.assertTrue(self.state.status()['ros_connected'])
        self.state.last_ros-=4
        self.assertFalse(self.state.status()['ros_connected'])

    def test_frame_validation_rejects_wrong_count_and_nan(self):
        frame=self.frame()
        frame['agents'].pop()
        with self.assertRaises(HTTPError):self.post('/frame',frame)
        frame=self.frame()
        frame['agents'][0]['x']=float('nan')
        with self.assertRaises(HTTPError):self.post('/frame',frame)

    def test_commands_delivered_once_and_events_deduplicated(self):
        self.post('/command',dict(name='pause'))
        self.assertEqual(self.post('/frame',self.frame())['commands'],[dict(name='pause')])
        self.assertEqual(self.post('/frame',self.frame())['commands'],[])
        self.assertEqual(len(self.state.events),1)

    def test_export_has_real_rows_and_limitations(self):
        self.post('/frame',self.frame())
        folder=Path(self.post('/export',{})['path'])
        self.assertEqual(len((folder/'agents.csv').read_text().splitlines()),31)
        report=json.loads((folder/'report.json').read_text())
        self.assertIn('scripted',report['limitations'][0])
        self.assertTrue((folder/'events.csv').exists())

    def test_unknown_command_and_experiment_limits(self):
        with self.assertRaises(HTTPError):self.post('/command',dict(name='fly_real_drone'))
        with self.assertRaises(HTTPError):self.post('/lab',dict(trials=1000))
        self.assertEqual(self.post('/lab',dict(seed=7,trials=2))['seed'],7)


if __name__=='__main__':unittest.main()
