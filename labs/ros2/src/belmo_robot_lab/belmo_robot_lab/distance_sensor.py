import rclpy
from rclpy.node import Node
from rcl_interfaces.msg import SetParametersResult
from std_msgs.msg import Float32
from .logic import DEMO_DISTANCES, valid_distance


class DistanceSensor(Node):
    def __init__(self):
        super().__init__('distance_sensor')
        self.declare_parameter('cycle_readings', True)
        self.declare_parameter('fixed_distance', 1.2)
        self.add_on_set_parameters_callback(self.validate)
        self.publisher = self.create_publisher(Float32, '/distance', 10)
        self.index = 0
        self.timer = self.create_timer(1.0, self.publish_distance)
        self.get_logger().info('Virtual distance sensor ready (meters)')

    def validate(self, parameters):
        for p in parameters:
            if p.name == 'fixed_distance' and not valid_distance(p.value):
                return SetParametersResult(successful=False, reason='Distance must be finite and nonnegative')
        return SetParametersResult(successful=True)

    def publish_distance(self):
        if self.get_parameter('cycle_readings').value:
            distance = DEMO_DISTANCES[self.index % len(DEMO_DISTANCES)]
            self.index += 1
        else:
            distance = self.get_parameter('fixed_distance').value
        self.publisher.publish(Float32(data=float(distance)))
        self.get_logger().info(f'Distance: {distance:.2f} m')


def main(args=None):
    rclpy.init(args=args)
    node = DistanceSensor()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()
