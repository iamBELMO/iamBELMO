# BELMO LABS • Official rules 1.0

These rules apply to both entrants and are fixed before registration. The shipped Python implementation specifies numeric details and event ordering. Corrections require a new version distributed to both entrants before a fresh lock. A single SHA-256 commitment to the exact private seed file is recorded before receiving either entry. Its digest and file hashes are available in the referee's COMMITMENT.json. Compare that record against the revealed bytes after evaluation. No rerolls or winner-dependent seed selection.

## Title and schedule

First to two match wins takes the title. A match ends immediately on the fifth goal or after 21,600 ticks (90 simulated seconds). Rank tied scores at the cap by more on-target shots, then more legal shots, then the precommitted match coin. No prediction, timing or aggregate rating affects the result.

Seat 0 defends the negative end. Astra starts in seat 0 and Gemini in seat 1. Swap every match. The first receiver is selected from the first match seed. Its physical seat stays fixed so the receiving identity alternates between matches. Within each match alternate receiver after every goal or reset. Centre starts and prior history are reset. Both paddles return to rest 0.96 m from the midline. Calls resume at rally age zero. No time is added. Controller memory persists through rallies and is erased between matches.

Private UTF-8 JSON contains three independent featured seeds and twelve independent evaluation seeds, each 32 random bytes represented as lowercase hex. Define H(k) as the big-endian integer SHA-256 of the UTF-8 seed string, slash, then k. Initial receiver and tie seat use H(first) mod 2 and H(coin) mod 2. For zero-based rally n use H(decimal n) as the integer seed to CPython random.Random. In receiver coordinates take successive uniform draws for y in [−0.26, 0.26], negative vx magnitude in [1.45, 2.55] and vy in [−2.1, 2.1]. Start x at zero.

The independent consistency suite reuses each evaluation seed twice with identities swapped, identical physical serves and tie seat, and its own first receiver bit. Report the two match outcomes per seed, each player's pooled counts and rates, and the mean and population standard deviation of Astra's paired win shares (0, 0.5 or 1). Gemini's share is the complement. These 24 matches have no title weight.

## Geometry and motion

Use IEEE double precision and SI units. Local x runs from your goal at −1.20 m to the opponent goal at +1.20 m. Width is 1.20 m, centred on y=0. Seat 1 rotates both axes 180 degrees. Each goal is 0.38 m wide. The puck radius is 0.032 m and each striker radius is 0.048 m. Only centre positions count for movement commands. Your striker centre stays inside x ∈ [−1.152, −0.048], y ∈ [−0.552, +0.552].

At 240 Hz, slew toward target velocity by at most 18/240 m/s, cap speed at 3 m/s and enforce a conservative per-axis braking envelope with 18/√2 m/s² available on each axis. The vector acceleration bound applies after projection too. Integrate eight equal microsteps per tick. Maximum relative travel is 5.73 mm per microstep. Each microstep multiplies puck velocity by exp(−0.09/1920). Normal restitution is 0.98 on rails and rounded goal lips and 0.96 relative to a driven striker. Tangential velocity is preserved before the puck speed cap of 8 m/s. A legal goal requires the puck centre to reach the end plane through the opening after lip resolution, at |y| ≤ 0.158 m. Credit the opposite end even on an own goal.

An unresolved overlap or simultaneous pinch rolls back the tick's motion and resets without points. A full second below 0.12 m/s, six seconds continuously in one half or twelve seconds in a rally also force a fresh serve. A terminal event consumes the tick. Regulation time runs through resets. There is no subjective camping call.

## Controller contract

Use one UTF-8 source file ≤65,536 bytes. Define `Controller()` with `act(self, obs: Observation) -> Action`. CPython 3.12 creates separate fresh workers per match. Use deterministic, self-contained code. No I/O, processes, networking, introspection, code generation, interpreter tricks, random sources, hidden state access or interference. Only import math and controller_api. Access only published public members. Attribute names starting with underscore and variable references starting with double underscores are rejected. Allowlisted builtins are

```
abs all any bool dict divmod enumerate filter float frozenset int isinstance
len list map max min object pow range reversed round set slice sorted str sum
tuple zip Exception ValueError ArithmeticError ZeroDivisionError IndexError KeyError
```

Each worker gets 128 MiB address space, 45 CPU seconds per match, 500 ms for source transfer and initialization after interpreter bootstrap and 10 ms wall time per serialized request through reply including IPC. Keep ample margin for scheduling. Registration requires successful initialization. A timeout or worker death deactivates that worker through the match. Count the original timeout once. Subsequent unavailable calls are failures. A caught call exception is a failure for that call. An unavailable, failed or malformed command requests zero velocity. The physical slew still applies. A missing forecast cannot cancel an opportunity. The referee may reject attempts to violate isolation before lock.

Inputs are immutable named tuples from controller_api.py. All positions and velocities are local pairs of floats. Score and impacts are integer pairs (self, opponent). Time is elapsed match seconds as a float. Bounds are (xmin, xmax, ymin, ymax). Constants are C. History is up to eight previous Sample values from this rally, oldest first. Rally is a zero-based integer. Impacts counts contacts since the preceding call. Both players see the same pre-motion instant every four ticks starting at each serve (60 Hz). The referee applies both outputs only after collecting them. Commands persist through those four ticks unless play stops.

Return Action with desired velocity and optional prediction. Use finite numeric pairs of built-in ints or floats, tuple or list. Velocity norm must be ≤3 m/s (roundoff allowance 1e−10). Forecast components outside ±100 m are invalid. A malformed field is discarded independently when possible. Unrequested predictions are ignored.

## Forecasts and statistics

Both players must forecast when the boolean predict flag is true. Request at rally age 0 and every 60 ticks, plus the first scheduled call following one or more paddle impacts in a surviving rally. Coincident requests merge. All impulses against an approaching paddle qualify. Contacts in a terminal interval have no next call in that rally. Predictions freeze before that call's movement. Compare against the actual centre exactly 60 ticks later, including any intervening collisions. A goal or reset on or before the endpoint voids the opportunity for both players. Match end voids unfinished intervals only.

- Euclidean error is the square root of the sum of squared coordinate differences in metres. Correct means error ≤0.08 m. Missing, malformed or failed forecasts are incorrect on valid intervals. Accuracy is 100 × correct / valid. Mean error is summed error / finite accepted forecasts on valid intervals. Missing values have no distance. Show N/A for empty denominators. Recompute after every measurement.
- Goals and conceded count legal entries into the other and own end. Contacts count approaching paddle impulses. A legal shot is the first outward midfield crossing after the shooter's most recent unconsumed contact with no intervening opponent touch. Only one shot per contact. A shot is on target if, without paddles, its next end encounter inside 24 s is a goal before any post or end rail. Side banks count. Shot accuracy is 100 × on target / shots.
- Faced counts opposing on-target shots. A save is the defending paddle's first intercept of that threat before another hit, midfield crossing or rally termination. A blocked shot may lead to a new goal later. Save rate is 100 × saves / faced.
- Invalid actions count malformed outputs per call. Omitting an optional forecast alone adds no action fault. Timeouts, other failures and scheduled calls are counted separately. Mean controller time is total measured request-to-reply or failure time divided by dispatched requests, in milliseconds. Exclude initialization and already disabled calls. Timing is stored separately from deterministic state.
- A match victory is one win by score or the stated timeout procedure. Pool numerators and denominators before computing series rates.

## Seed commitment

SHA-256 of the exact private JSON bytes including final LF

`c53eb04b9a2d129c8c2e834a34b9a8bb46d49e45c34515d90500fe2e6920c645`
