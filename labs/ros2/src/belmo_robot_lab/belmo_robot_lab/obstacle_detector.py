import rclpy
from rclpy.node import Node
from rcl_interfaces.msg import SetParametersResult
from std_msgs.msg import Float32, String
from std_srvs.srv import Trigger
from .logic import classify, valid_distance


class ObstacleDetector(Node):
    def __init__(self):
        super().__init__('obstacle_detector')
        self.declare_parameter('safety_distance', 0.5)
        self.declare_parameter('enable_reset', False)
        self.add_on_set_parameters_callback(self.validate)
        self.count = 0
        self.danger_count = 0
        self.publisher = self.create_publisher(String, '/safety_status', 10)
        self.subscription = self.create_subscription(
            Float32, '/distance', self.on_distance, 10)
        if self.get_parameter('enable_reset').value:
            self.reset_service = self.create_service(Trigger, '/reset', self.reset)
        self.get_logger().info('Obstacle detector ready')

    def validate(self, parameters):
        for p in parameters:
            if p.name == 'safety_distance' and (
                not valid_distance(p.value) or p.value <= 0
            ):
                return SetParametersResult(successful=False, reason='Safety distance must be positive and finite')
        return SetParametersResult(successful=True)

    def on_distance(self, msg):
        threshold = self.get_parameter('safety_distance').value
        status = classify(msg.data, threshold)
        self.count += 1
        if status == 'DANGER':
            self.danger_count += 1
        self.publisher.publish(String(data=status))
        self.get_logger().info(
            f'{msg.data:.2f} m | limit={threshold:.2f} m | {status} | readings={self.count} danger={self.danger_count}')

    def reset(self, request, response):
        previous = self.count
        self.count = 0
        self.danger_count = 0
        response.success = True
        response.message = f'Counters reset (previous readings: {previous}); safety check remains active'
        self.get_logger().info(response.message)
        return response


def main(args=None):
    rclpy.init(args=args)
    node = ObstacleDetector()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
