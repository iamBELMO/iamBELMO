#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
[[ -f ros_ws/install/setup.bash ]] || { echo 'Run bash BUILD_ROS.sh first.'; exit 1; }
source /opt/ros/jazzy/setup.bash
source ros_ws/install/setup.bash
ros2 launch skyforge_ros lab.launch.py &
ros_pid=$!
cleanup() {
  kill -INT "$ros_pid" 2>/dev/null || true
  wait "$ros_pid" 2>/dev/null || true
}
trap cleanup EXIT
bash RUN.sh "$@"
