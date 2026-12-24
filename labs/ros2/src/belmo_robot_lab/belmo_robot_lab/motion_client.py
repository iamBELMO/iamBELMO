"""Send a goal, display feedback, optionally request cancellation."""
import argparse
import time

import rclpy
from rclpy.action import ActionClient
from rclpy.node import Node
from action_msgs.msg import GoalStatus
from belmo_lab_interfaces.action import MoveRobot

NAMES = {GoalStatus.STATUS_SUCCEEDED: 'SUCCEEDED',
         GoalStatus.STATUS_ABORTED: 'ABORTED',
         GoalStatus.STATUS_CANCELED: 'CANCELED'}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--steps', type=int, default=10)
    parser.add_argument('--cancel-after', type=float, default=None)
    parser.add_argument('--expect', choices=NAMES.values())
    args = parser.parse_args()
    rclpy.init(args=[])
    node = Node('motion_client')
    client = ActionClient(node, MoveRobot, '/move_robot')
    try:
        if not client.wait_for_server(timeout_sec=10.0):
            raise SystemExit('Action server not available. Launch Week 4 first.')
        goal = MoveRobot.Goal(steps=args.steps)

        def feedback(msg):
            f = msg.feedback
            print(f'Feedback: {f.progress_percent:.0f}% ({f.completed_steps}/{args.steps})', flush=True)

        future = client.send_goal_async(goal, feedback_callback=feedback)
        rclpy.spin_until_future_complete(node, future, timeout_sec=10)
        if not future.done():
            raise SystemExit('Goal response timeout')
        handle = future.result()
        if not handle.accepted:
            raise SystemExit('Goal rejected')
        print('Goal accepted', flush=True)
        result_future = handle.get_result_async()
        start = time.monotonic()
        sent_cancel = False
        while rclpy.ok() and not result_future.done():
            rclpy.spin_once(node, timeout_sec=0.1)
            elapsed = time.monotonic() - start
            if (args.cancel_after is not None and not sent_cancel
                    and elapsed >= args.cancel_after and not result_future.done()):
                cancel_future = handle.cancel_goal_async()
                sent_cancel = True
                print('Cancel requested', flush=True)
                rclpy.spin_until_future_complete(node, cancel_future, timeout_sec=5)
                if cancel_future.done():
                    print('Cancel accepted:', bool(cancel_future.result().goals_canceling), flush=True)
            if elapsed > max(20, args.steps + 10):
                raise SystemExit('Action result timeout')
        if not result_future.done():
            raise SystemExit('ROS shutdown before result')
        response = result_future.result()
        status = NAMES.get(response.status, str(response.status))
        print(f'Result: success={response.result.success}, completed_steps={response.result.completed_steps}')
        print(f'Message: {response.result.message}')
        print(f'Goal finished with status: {status}')
        if args.expect and status != args.expect:
            raise SystemExit(f'FAIL: expected {args.expect}, got {status}')
    finally:
        client.destroy()
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
