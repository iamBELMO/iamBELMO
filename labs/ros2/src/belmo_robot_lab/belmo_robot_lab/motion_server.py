"""An action that simulates movement; no physical motor commands are sent."""
import threading
import time

import rclpy
from rclpy.action import ActionServer, GoalResponse, CancelResponse
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor, ExternalShutdownException
from rclpy.node import Node
from std_msgs.msg import String
from belmo_lab_interfaces.action import MoveRobot
from .logic import motion_allowed, progress


class MotionServer(Node):
    def __init__(self):
        super().__init__('motion_server')
        self.group = ReentrantCallbackGroup()
        self.lock = threading.Lock()
        self.status = 'UNKNOWN'
        self.last_status = float('-inf')
        self.busy = False
        self.subscription = self.create_subscription(
            String, '/safety_status', self.on_safety, 10,
            callback_group=self.group)
        self.server = ActionServer(
            self, MoveRobot, '/move_robot', self.execute,
            goal_callback=self.on_goal, cancel_callback=self.on_cancel,
            callback_group=self.group)
        self.get_logger().info('Action /move_robot ready; virtual motion only')

    def on_safety(self, msg):
        with self.lock:
            self.status = msg.data
            self.last_status = time.monotonic()

    def on_goal(self, request):
        with self.lock:
            if self.busy or not 1 <= request.steps <= 100:
                return GoalResponse.REJECT
            self.busy = True
        return GoalResponse.ACCEPT

    def on_cancel(self, goal_handle):
        return CancelResponse.ACCEPT

    def execute(self, goal_handle):
        total = goal_handle.request.steps
        completed = 0
        result = MoveRobot.Result()
        try:
            while completed < total:
                if goal_handle.is_cancel_requested:
                    goal_handle.canceled()
                    result.message = 'Mission canceled by client'
                    break
                with self.lock:
                    safe = motion_allowed(
                        self.status, time.monotonic() - self.last_status)
                if not safe:
                    goal_handle.abort()
                    result.message = 'Mission aborted: danger or missing safety data'
                    break
                completed += 1
                feedback = MoveRobot.Feedback()
                feedback.completed_steps = completed
                feedback.progress_percent = progress(completed, total)
                goal_handle.publish_feedback(feedback)
                self.get_logger().info(f'Virtual movement: {feedback.progress_percent:.0f}%')
                if completed < total:
                    time.sleep(0.5)
            else:
                goal_handle.succeed()
                result.success = True
                result.message = 'Virtual target reached'
            result.completed_steps = completed
            self.get_logger().info(result.message)
            return result
        finally:
            with self.lock:
                self.busy = False


def main(args=None):
    rclpy.init(args=args)
    node = MotionServer()
    executor = MultiThreadedExecutor(num_threads=4)
    executor.add_node(node)
    try:
        executor.spin()
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        executor.shutdown()
        node.server.destroy()
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
