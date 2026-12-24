# Controller contract

Implement exactly one public entry point named `control(obs)` in controller.py. It takes a fresh JSON-compatible dictionary and returns a Python list of three finite numbers in the order **left, right, tool**. Each wheel-bank demand ranges from −1 (full reverse) to +1 (full forward). The tool command is in [0,1]. The referee rejects booleans and out-of-range values and rounds valid commands to nine decimals. The referee requests 20 decisions per simulated second and holds each command for 12 physics steps. There is no additional command channel.

At tick k the two observations are prepared from one state before either response is applied. The referee alternates call order. The coordinate frame is global. Yaw is in radians counterclockwise from +X. All measurements are exact game state with no synthetic noise. The rival's public motion is visible anywhere in the enclosure.

| Key | Type and meaning |
|---|---|
| tick | Zero-based decision number. Official maximum 1199 |
| time, remaining | k / 20 and 60 − k / 20 in seconds |
| self, rival | Both have x, y, z (position), vx, vy (planar velocity), yaw and turn (angular velocity) |
| self.hp, self.energy | Current structure and remaining energy |
| self.plates | Remaining points in front, left, rear, right order |
| self.wheels | Remaining points from rear axle to front, left then right per axle |
| self.weapon | Tool health points. Starting value is 2.35 × housing |
| self.charge | Available tool charge in [0,1] |
| self.cycle | Elapsed seconds in current arm cycle, zero at rest |
| self.ready_in | Remaining cooldown seconds. Contact and other gates still apply |

The referee sends no opponent code, design, resources, private state, commands, scores, identity, clock readings or files. Your own design constants must be included in controller.py. Local state can persist across calls via module variables. Each worker starts fresh. Imports, input/output, external modules, classes, async functions, context managers, pattern matching and double-underscore names are unavailable. Use plain functions, conditionals, loops, data structures and comprehensions. Do not write to math. The preloaded math module allows its public attributes. Other permitted attribute names are get, items, keys, values, copy, append, extend, pop, clear, insert, remove, sort, reverse, count and index.

Available builtins are abs, all, any, bool, dict, divmod, enumerate, filter, float, int, len, list, map, max, min, pow, range, reversed, round, sorted, sum, tuple, zip, Exception, ArithmeticError, ValueError, IndexError, KeyError, TypeError and ZeroDivisionError. Use deterministic data order. Avoid unordered iteration. A local deterministic sequence is permitted. Only controller-owned memory and the observations may guide actions.

## Resource enforcement

Both workers run as separate isolated CPython subprocesses with an empty environment, fixed working directory, closed inherited file descriptors apart from private pipes and discarded stderr. A Linux libseccomp allowlist is installed before reading or compiling the source. It permits basic memory management, stream I/O on existing descriptors, timing, synchronization and exit. Opening files, network operations, new processes and access to other processes are outside the allowlist. Unsupported isolation fails startup. Source is syntax-checked inside the worker. Only bounded JSON returns cross back. The parent rechecks every command and never imports competitor Python.

Each worker has 96 MiB virtual address space, 30 CPU seconds for its lifetime, a 2-second startup exchange, 50 ms wall time per exchange and at most 1024 response bytes including newline. Wall time includes communication and scheduling. Keep decisions well below the limit. A startup failure prevents a valid seal. An exception, invalid output, resource exhaustion or timeout in a duel terminates that worker. Its current and future commands become [0,0,0]. Earlier physical motion and charge remain subject to the same physics. No automatic structural damage is added. A fault and elapsed time are recorded.

These controls are defense in depth within the stated host model. They are not a proof against every runtime defect, side channel or malicious host. Use an offline, unprivileged, dedicated Linux environment with the verified kit, no personal files and no other compute load. Treat the supplied observation channel as the complete permission boundary.
