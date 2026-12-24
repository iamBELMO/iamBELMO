#!/usr/bin/env bash
# Source this helper; do not install or replace any engine automatically.
find_godot() {
  if [[ -n "${GODOT_BIN:-}" ]]; then
    GODOT_CMD=("$GODOT_BIN")
  elif command -v godot4 >/dev/null 2>&1; then
    GODOT_CMD=(godot4)
  elif command -v godot >/dev/null 2>&1; then
    GODOT_CMD=(godot)
  elif command -v flatpak >/dev/null 2>&1 && flatpak info org.godotengine.Godot >/dev/null 2>&1; then
    GODOT_CMD=(flatpak run org.godotengine.Godot)
  else
    echo 'Godot 4 is required. Reuse the engine from BELMO CITY if available:'
    echo 'GODOT_BIN=/absolute/path/to/Godot bash RUN.sh'
    echo 'Or install Godot 4 from https://godotengine.org/download/linux/'
    return 1
  fi
  local version
  version="$("${GODOT_CMD[@]}" --version)"
  if [[ "$version" != 4.* ]]; then
    echo "Expected Godot 4; found: $version"; return 1
  fi
}
