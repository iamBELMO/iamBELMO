"""34 real ROS nodes: 30 telemetry mirrors and four lab nodes.

No flight controller, radio model or real-drone transport is implemented.
"""
import json
import threading
import time
from urllib.request import Request, urlopen
from urllib.error import URLError
import rclpy
from rclpy.node import Node
from rclpy.action import ActionServer, GoalResponse, CancelResponse
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor
from rcl_interfaces.msg import ParameterDescriptor
from std_msgs.msg import String
from std_srvs.srv import Trigger, SetBool
from diagnostic_msgs.msg import DiagnosticArray, DiagnosticStatus, KeyValue
from skyforge_interfaces.action import RunExperiment
from .lab_algorithms import benchmark_trial, summarize_trials

API = 'http://127.0.0.1:8877'

def call(path, body=None):
    request = Request(API+path, data=None if body is None else json.dumps(body).encode(),
                      headers={'Content-Type':'application/json'})
    with urlopen(request, timeout=.7) as r:
        return json.load(r)

def string_message(value):
    msg=String()
    msg.data=json.dumps(value, allow_nan=False)
    return msg


class Telemetry(Node):
    def __init__(self):
        super().__init__('skyforge_telemetry')
        self.declare_parameter('api_url',API,ParameterDescriptor(read_only=True))
        self.fleet=self.create_publisher(String,'/skyforge/fleet',10)
        self.health=self.create_publisher(DiagnosticArray,'/skyforge/diagnostics',10)
        self.create_service(SetBool,'/skyforge/pause_demo',self.pause)
        self.create_service(Trigger,'/skyforge/export_report',self.export)
        self.create_timer(.5,self.tick)

    def tick(self):
        diag=DiagnosticArray()
        diag.header.stamp=self.get_clock().now().to_msg()
        s=DiagnosticStatus(name='skyforge/simulation_link',hardware_id='synthetic_visual_demo')
        try:
            state=call('/state')
            live=state['simulation_connected']
            s.level=DiagnosticStatus.OK if live else DiagnosticStatus.WARN
            s.message='Synthetic simulator online' if live else 'Waiting for Godot frames'
            if live:
                self.fleet.publish(string_message(state['snapshot']))
            s.values=[KeyValue(key='aircraft_interface',value='NONE'),
                      KeyValue(key='simulation_connected',value=str(live))]
        except (URLError, OSError, ValueError, KeyError) as e:
            s.level=DiagnosticStatus.ERROR
            s.message='Recorder unavailable: '+str(e)
        diag.status=[s]
        self.health.publish(diag)

    def pause(self,request,response):
        try:
            result=call('/command',{'name':'pause' if request.data else 'resume'})
            response.success=result.get('accepted',False)
            response.message='Queued local demonstration pause state; no aircraft control'
        except (URLError,OSError,ValueError) as e:
            response.success=False
            response.message=str(e)
        return response

    def export(self,request,response):
        try:
            response.message=call('/export',{})['path']
            response.success=True
        except (URLError,OSError,ValueError,KeyError) as e:
            response.success=False
            response.message=str(e)
        return response


class AgentMirror(Node):
    def __init__(self,index):
        super().__init__('status_mirror',namespace=f'/skyforge/d{index:02}')
        self.agent_id=f'D{index:02}'
        self.publisher=self.create_publisher(String,'state',10)
        self.create_subscription(String,'/skyforge/fleet',self.on_fleet,10)

    def on_fleet(self,msg):
        try:
            fleet=json.loads(msg.data)
            agent=next((a for a in fleet.get('agents',[]) if a['id']==self.agent_id),None)
            if agent is not None:
                self.publisher.publish(string_message(agent))
        except (ValueError,KeyError,TypeError):
            self.get_logger().warning('Invalid synthetic fleet frame')


class InspectionLab(Node):
    def __init__(self):
        super().__init__('skyforge_inspection_lab')
        self.publisher=self.create_publisher(String,'/skyforge/lab_results',10)
        self.create_subscription(String,'/skyforge/fleet',self.on_fleet,10)
        self.fleet_count=0
        self.create_timer(2.,self.tick)

    def on_fleet(self,msg):
        try:
            self.fleet_count=len(json.loads(msg.data).get('agents',[]))
        except ValueError:
            pass

    def tick(self):
        try:
            state=call('/state')
            self.publisher.publish(string_message(dict(lab=state['lab'],
                                                      observed_visual_agents=self.fleet_count)))
        except (URLError,OSError,ValueError,KeyError):
            pass


class Experiments(Node):
    def __init__(self):
        super().__init__('skyforge_experiments')
        self.guard=threading.Lock()
        self.busy=False
        self.results=self.create_publisher(String,'/skyforge/experiment_result',10)
        self.server=ActionServer(self,RunExperiment,'/skyforge/run_experiment',self.execute,
                                goal_callback=self.goal,cancel_callback=self.cancel,
                                callback_group=ReentrantCallbackGroup())

    def goal(self,request):
        if not 1 <= request.trials <= 200:
            return GoalResponse.REJECT
        with self.guard:
            if self.busy:
                return GoalResponse.REJECT
            self.busy=True
        return GoalResponse.ACCEPT

    def cancel(self,handle):
        return CancelResponse.ACCEPT

    def execute(self,handle):
        result=RunExperiment.Result()
        trials=[]
        try:
            for i in range(handle.request.trials):
                if handle.is_cancel_requested:
                    handle.canceled()
                    result.success=False
                    result.report_json=json.dumps(dict(canceled=True,completed=len(trials)))
                    return result
                trials.append(benchmark_trial(handle.request.seed+i))
                fb=RunExperiment.Feedback()
                fb.completed_trials=i+1
                fb.total_trials=handle.request.trials
                fb.progress=(i+1)/handle.request.trials
                handle.publish_feedback(fb)
                time.sleep(.04)  # Gives cancellation callbacks a useful observation window.
            if handle.is_cancel_requested:
                handle.canceled()
                result.success=False
                result.report_json=json.dumps(dict(canceled=True,completed=len(trials)))
                return result
            report=dict(seed=handle.request.seed,trials=len(trials),
                        data_source='synthetic depot queue; not flight performance',
                        summary=summarize_trials(trials))
            result.success=True
            result.report_json=json.dumps(report)
            self.results.publish(string_message(report))
            handle.succeed()
            return result
        except Exception as e:
            self.get_logger().error(str(e))
            handle.abort()
            result.success=False
            result.report_json=json.dumps(dict(error=str(e)))
            return result
        finally:
            with self.guard:
                self.busy=False


class GraphMonitor(Node):
    def __init__(self):
        super().__init__('skyforge_graph_monitor')
        self.create_timer(1.,self.tick)

    def tick(self):
        nodes=sorted(set((ns.rstrip('/')+'/'+name) for name,ns in self.get_node_names_and_namespaces()
                         if name.startswith('skyforge') or ns.startswith('/skyforge/')))
        edges=[]
        for topic in ['/skyforge/fleet','/skyforge/lab_results','/skyforge/d01/state',
                      '/skyforge/experiment_result']:
            def names(infos):
                return sorted(set(x.node_namespace.rstrip('/')+'/'+x.node_name for x in infos))
            edges.append(dict(topic=topic,publishers=names(self.get_publishers_info_by_topic(topic)),
                              subscribers=names(self.get_subscriptions_info_by_topic(topic))))
        try:
            call('/ros',dict(nodes=nodes,edges=edges,source='actual rclpy graph introspection'))
        except (URLError,OSError,ValueError):
            pass


def main(args=None):
    rclpy.init(args=args)
    executor=MultiThreadedExecutor(num_threads=6)
    nodes=[Telemetry(),InspectionLab(),Experiments(),GraphMonitor()]
    nodes += [AgentMirror(i) for i in range(1,31)]
    for node in nodes:
        executor.add_node(node)
    try:
        executor.spin()
    except KeyboardInterrupt:
        pass
    finally:
        executor.shutdown()
        for node in nodes:
            node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
