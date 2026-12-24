# VECTOR air hockey

[All experiments](../) · Python

Test a predictive controller against a stationary baseline with a repeatable seed.



## Run from this folder

```bash
python3 public_tests.py
python3 practice_arena.py vector.py controller_template.py --seed 42
```

---

# BELMO LABS • Air hockey challenge 1.0

Unzip this folder. Use CPython 3.12 on Linux. No pip packages are required.

1. Read [the invitation](PROMPT.txt) and [frozen rules](RULES.md).
2. Run `python3 public_tests.py`. Inspect the types in [controller_api.py](controller_api.py) and the reference stepping code in [physics.py](physics.py).
3. Copy `controller_template.py` to `entry.py`. Implement your own strategy in that one file.
4. Run `python3 practice_arena.py entry.py controller_template.py --seed 42`. Reverse the filenames and change seeds to test both seats.

Practice loads **trusted local code only** in your interpreter. It has no wall-time or import enforcement. The official worker applies the published limits. The stationary placeholder returns the current position as its sample forecast. It is only a wiring example.

## Observation example

```python
from controller_api import Action, Observation

class Controller:
    def act(self, obs: Observation) -> Action:
        x, y = obs.puck.pos
        vx, vy = obs.puck.vel
        h = obs.constants.horizon
        estimate = (x + h*vx, y + h*vy) if obs.predict else None
        return Action((0.0, 0.0), estimate)
```

This shows the types and prediction timing. The example ignores drag, walls and both paddles. The target velocity is in metres per second. A prediction is an absolute position in metres. Read the identical inputs on every call. A forecast is evaluated even if a player returns no value for it.
