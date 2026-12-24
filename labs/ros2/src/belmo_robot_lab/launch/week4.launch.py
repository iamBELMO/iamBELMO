from launch import LaunchDescription
from launch_ros.actions import Node


def generate_launch_description():
    return LaunchDescription([
        Node(package='belmo_robot_lab', executable='distance_sensor',
             parameters=[{'cycle_readings': False, 'fixed_distance': 1.2}], output='screen'),
        Node(package='belmo_robot_lab', executable='obstacle_detector',
             parameters=[{'safety_distance': 0.5, 'enable_reset': True}], output='screen'),
        Node(package='belmo_robot_lab', executable='motion_server', output='screen'),
    ])
