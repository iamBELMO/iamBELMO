#!/usr/bin/env bash
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source activate_ros.sh
if ! command -v colcon >/dev/null; then
    echo "colcon is missing; ask the lab administrator." >&2
    exit 1
fi
echo "Building for ROS2 $ROS_DISTRO"
colcon build --symlink-install
source install/setup.bash
ros2 pkg prefix belmo_robot_lab
ros2 pkg prefix belmo_lab_interfaces
ros2 interface show belmo_lab_interfaces/action/MoveRobot
echo "Build complete. Run bash 03_week4.sh."
