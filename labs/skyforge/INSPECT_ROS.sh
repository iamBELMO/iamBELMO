#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
source /opt/ros/jazzy/setup.bash
source ros_ws/install/setup.bash
ros2 node list
ros2 topic list -t
ros2 service list -t
ros2 action list -t
ros2 topic info /skyforge/fleet --verbose
