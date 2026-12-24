"""Run in a SECOND sourced terminal while RUN_ROS.sh is active.

Uses actual ROS discovery, service calls, action feedback, success, rejection
and cancellation. This is not a mock. ROS runtime is required.
"""
import json
import time
import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from action_msgs.msg import GoalStatus
from std_msgs.msg import String
from std_srvs.srv import SetBool,Trigger
from skyforge_interfaces.action import RunExperiment


def main():
    rclpy.init()
    node=Node('skyforge_acceptance_check')
    observations=[]
    node.create_subscription(String,'/skyforge/d01/state',lambda msg:observations.append(json.loads(msg.data)),10)
    end=time.monotonic()+12
    while time.monotonic()<end and not observations:
        rclpy.spin_once(node,timeout_sec=.2)
    assert observations,'No real per-agent telemetry received'
    assert observations[-1]['id']=='D01'
    names={(ns.rstrip('/')+'/'+name) for name,ns in node.get_node_names_and_namespaces()}
    assert '/skyforge_telemetry' in names
    mirrors=[name for name in names if name.endswith('/status_mirror')]
    assert len(mirrors)==30, f'Expected 30 mirrors, observed {len(mirrors)}'

    def complete(future,timeout=8):
        rclpy.spin_until_future_complete(node,future,timeout_sec=timeout)
        assert future.done(),'ROS operation timed out'
        return future.result()

    pause=node.create_client(SetBool,'/skyforge/pause_demo')
    assert pause.wait_for_service(timeout_sec=5)
    req=SetBool.Request()
    req.data=True
    assert complete(pause.call_async(req)).success
    req=SetBool.Request()
    req.data=False
    assert complete(pause.call_async(req)).success
    export=node.create_client(Trigger,'/skyforge/export_report')
    assert export.wait_for_service(timeout_sec=5)
    exported=complete(export.call_async(Trigger.Request()))
    assert exported.success,exported.message

    client=ActionClient(node,RunExperiment,'/skyforge/run_experiment')
    assert client.wait_for_server(timeout_sec=5)
    bad=RunExperiment.Goal()
    bad.seed=42
    bad.trials=0
    assert not complete(client.send_goal_async(bad)).accepted
    feedback=[]
    goal=RunExperiment.Goal()
    goal.seed=42
    goal.trials=8
    handle=complete(client.send_goal_async(goal,feedback_callback=lambda msg:feedback.append(msg.feedback.completed_trials)))
    assert handle.accepted
    result=complete(handle.get_result_async())
    assert result.status==GoalStatus.STATUS_SUCCEEDED
    assert result.result.success and feedback
    assert json.loads(result.result.report_json)['trials']==8
    goal.trials=200
    handle=complete(client.send_goal_async(goal))
    assert handle.accepted
    canceled=complete(handle.cancel_goal_async())
    assert canceled.goals_canceling
    result=complete(handle.get_result_async())
    assert result.status==GoalStatus.STATUS_CANCELED
    print('ROS_ACCEPTANCE PASSED: 30 mirrors, live telemetry, services, action success/rejection/feedback/cancellation')
    client.destroy()
    node.destroy_node()
    rclpy.shutdown()


if __name__=='__main__':main()
