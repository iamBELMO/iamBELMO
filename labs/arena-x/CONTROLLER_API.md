# Controller contract

Implement control(observation) in controller.py. The sole argument is an ordinary JSON-compatible dictionary. CONTROLLER_API.py lists the fields and units. Module state persists within one round. The math module and Python built-ins are already available. Avoid imports, I/O, randomness, clock access and output. Read RULES.md for all timing and resource limits.

- time is simulated seconds rounded to four decimal places. The first call is at zero. Call frequency is 30 Hz.
- targets is a lexicographically sorted list of anonymous local forward and left coordinates in metres. It can be empty. There are no stable opponent IDs. Sensor fields form a union. Opponents out of play are excluded.
- velocity, gyro and up are three-element local vectors. edge is the signed gap between the chassis origin and the ring edge in metres. outward is the bearing to the outward radius, measured from forward toward left in radians.
- side, omega and wheel_health use the design axle order. Each left wheel precedes its right partner. contact is the latest total opponent normal force in newtons. energy and health use percent.
- Return a list containing one finite numerical command per wheel, including passive wheels. The inclusive range is −1 to +1. Positive means forward drive. Zero requests dynamic braking on powered wheels. Supplying a command cannot power a passive wheel.

The referee sends no competitor source, hidden identifier, world pose, event feed or tactical score. Reproduce on the pinned environment. Scheduling deadlines and floating-point differences can affect controller runs on other hosts. Logs record the applied commands and faults for replay.
