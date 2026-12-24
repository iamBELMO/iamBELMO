#!/usr/bin/env bash
# Run while Week 3 is active.
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source env.sh
mkdir -p evidence
{
    echo "=== Week 3 inspection | $(date -Iseconds) ==="
    ros2 node list
    ros2 node info /distance_sensor
    ros2 node info /obstacle_detector
    ros2 topic list -t
    ros2 topic info /distance
    ros2 topic info /safety_status
    echo "=== /distance (9 seconds) ==="
    timeout 9s ros2 topic echo /distance || [ "$?" -eq 124 ]
    echo "=== /safety_status (9 seconds) ==="
    timeout 9s ros2 topic echo /safety_status || [ "$?" -eq 124 ]
} 2>&1 | tee evidence/week3_test.log
