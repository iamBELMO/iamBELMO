#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if [[ ! -f /opt/ros/jazzy/setup.bash ]]; then
  echo 'ROS 2 Jazzy was not found at /opt/ros/jazzy. Standalone: bash RUN.sh'; exit 1
fi
source /opt/ros/jazzy/setup.bash
command -v colcon >/dev/null || { echo 'colcon is required.'; exit 1; }
# Canonical source stays in skyforge/analytics.py; install a generated copy in ROS.
cp skyforge/analytics.py ros_ws/src/skyforge_ros/skyforge_ros/lab_algorithms.py
cd ros_ws
colcon build --symlink-install --packages-select skyforge_interfaces skyforge_ros
echo 'Build complete. Return to the project root and run: bash RUN_ROS.sh'
