#!/usr/bin/env bash
set -eo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
code . godot/RescueLeader.gd godot/Main.gd skyforge/analytics.py ros_ws/src/skyforge_ros/skyforge_ros/nodes.py
