# Kestrel Valley verification

Test environment: Linux, Godot 4.7.2, software OpenGL for the rendered check.

Run `bash TEST.sh` for the 15 Python unit and integration tests plus the Godot scene check when a native Godot executable is present. The scene check starts a local recorder and exercises 30 distinct fleet selections. It starts with D01 unavailable, checks all reports wait, restores D01, and verifies that 29 distinct field units receive tickets matching their roles. It advances the simulated clock through the visit, checks 29 closures, pauses and resets. The test is deterministic and fast-forwards simulation time.

Seven screenshots in evidence/ are from the application. The rendered check also samples the simulated RGB camera. The JSON receipts record the outcomes of the scene checks.

Aircraft movements are scripted. Task matching, ticket state changes and the recorder execute in the local application. The laboratory experiments use their own synthetic data. ROS 2 Jazzy and the target laptop GPU were unavailable in this environment. With ROS mode running, use tests/ros_acceptance.py in a sourced terminal to check the real endpoints.
