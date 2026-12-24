#!/usr/bin/env bash
set -eo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
source env.sh
exec ros2 run rqt_graph rqt_graph
