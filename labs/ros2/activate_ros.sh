# Source from Bash. Prefer the ROS2 distribution already activated;
# otherwise use the university's Lyrical or the Jazzy installation.
if [ -n "${ROS_DISTRO:-}" ]; then
    case "$ROS_DISTRO" in
        lyrical|jazzy) ;;
        *) echo "Open a fresh terminal; expected ROS2 Lyrical or Jazzy." >&2; return 1 ;;
    esac
    _lab_ros="$ROS_DISTRO"
elif [ -f /opt/ros/lyrical/setup.bash ]; then
    _lab_ros=lyrical
elif [ -f /opt/ros/jazzy/setup.bash ]; then
    _lab_ros=jazzy
else
    echo "ROS2 Lyrical or Jazzy is not installed in /opt/ros." >&2
    return 1
fi
if [ ! -f "/opt/ros/$_lab_ros/setup.bash" ]; then
    echo "Missing ROS2 setup for $_lab_ros." >&2
    return 1
fi
source "/opt/ros/$_lab_ros/setup.bash" || return 1
unset _lab_ros
