#!/usr/bin/env bash
# Run in a second terminal while Week 4 is active, not Week 3.
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source env.sh
mkdir -p evidence
{
    echo "=== Week 4 test | $(date -Iseconds) ==="
    ros2 node list
    ros2 service type /reset
    ros2 action list -t
    echo "=== Service: reset counters ==="
    ros2 service call /reset std_srvs/srv/Trigger '{}'
    echo "=== Parameter: set safety threshold ==="
    ros2 param set /obstacle_detector safety_distance 0.7
    ros2 param get /obstacle_detector safety_distance
    echo "=== Action: SUCCESS ==="
    ros2 param set /distance_sensor fixed_distance 1.2
    sleep 3
    ros2 run belmo_robot_lab motion_client --steps 10 --expect SUCCEEDED
    echo "=== Action: obstructed path ==="
    ros2 param set /distance_sensor fixed_distance 0.2
    sleep 3
    ros2 run belmo_robot_lab motion_client --steps 10 --expect ABORTED
    echo "=== Action: CANCEL ==="
    ros2 param set /distance_sensor fixed_distance 1.2
    sleep 3
    ros2 run belmo_robot_lab motion_client --steps 20 --cancel-after 2 --expect CANCELED
    echo "=== Restore initial parameters ==="
    ros2 param set /obstacle_detector safety_distance 0.5
    ros2 param set /distance_sensor fixed_distance 1.2
    echo "All three action outcomes matched expectations."
} 2>&1 | tee evidence/week4_test.log
