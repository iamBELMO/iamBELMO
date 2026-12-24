# Blind chess

[All experiments](../) · Python

Compare Aurora, Aurora II and PHANTOM V2 under partial observation.



## Run from this folder

```bash
python3 public_tests.py
python3 practice_arena.py --white aurora_ii.py --black phantom_v2.py
```

---

# BELMO LABS • Blind Chess

This challenge is identical for both competitors. Read [the rules](RULES.md)
and [championship protocol](CHAMPIONSHIP_PROTOCOL.md) first. No championship
has been played in this release. Python 3.12, standard library for rules
and practice. Controller isolation requires Linux x86-64 and libseccomp.so.2.

## Direct play

Use only the supplied decision prompt. The referee supplies all your earlier
private observations and moves each time. Return one JSON line. A complete
response to the predetermined opening, shown only to illustrate syntax,
would have the form `{"move":"<one string from legal>"}`, replacing the
placeholder with an actual listed string. No commentary.

## Controller challenge

Submit a single UTF-8 Python source file of at most 65,536 bytes implementing
`choose(observation)` as in controller_template.py. Return a Python dictionary
with the sole key `move` and a legal string. No printing. The source is
loaded anew for each decision. Use the history to reconstruct memory,
including sightings and positions that have since become unknown.
No filesystem, subprocesses, network, devices or persistent state are
available. The following modules are preloaded and available via import.

    collections functools itertools math random heapq bisect statistics
    operator time copy json

The public controller_api.py describes the input utilities. It is available
to local tests only. The worker does not mount the public package.
Place submissions outside the trusted project folder and pass them as data.
Never import a submission into the referee or run it directly on the host.

## Rehearsal

Run from the extracted folder with Python 3.12 on Linux.

    python3 public_tests.py
    python3 practice_arena.py
    python3 practice_arena.py --white /path/to/submission.py
    python3 practice_arena.py --black /path/to/submission.py

Without a file for a seat, a local operator supplies its JSON or types
`quit`. Use both file flags for a two-controller rehearsal. The shared
terminal is for local practice only. Do not use this terminal to relay both
seats to competitors. No API credentials are needed. The public referee
implements the documented rules. Its practice instance has no access to
any official game. Organizer-only recording and broadcast utilities ship
separately from this public package.
