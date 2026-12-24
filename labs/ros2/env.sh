# Source this file in each new terminal.
LAB_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$LAB_ROOT/activate_ros.sh" || return 1
if [ ! -f "$LAB_ROOT/install/setup.bash" ]; then
    echo "Run bash 01_build.sh first." >&2
    return 1
fi
source "$LAB_ROOT/install/setup.bash"
