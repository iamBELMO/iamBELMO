#!/usr/bin/env bash
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source env.sh
exec ros2 launch belmo_robot_lab week3.launch.py
