# Arena X · independent entrant kit

Use Linux x86-64, CPython 3.12 with venv, and the Linux shared library libseccomp.so.2. The tested interpreter was 3.12.3. requirements.txt pins NumPy, MuJoCo and jsonschema. The neutral simulator needs no renderer, network service or GPU. Dependency installation may need network access. Use a disposable offline environment for execution, and run only trusted local code.

Read CHAMPIONSHIP_PROTOCOL.md, RULES.md, ACCURACY_METRIC.md, CONTROLLER_API.md and the schemas. From the extracted kit run the following commands.

```bash
sha256sum -c SHA256SUMS
sha256sum -c RULES.sha256
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python public_tests.py
.venv/bin/python practice_arena.py demo/A demo/B demo/C
```

The last command runs a neutral practice round. It can take several minutes at full solver resolution. It replaces practice.json with the action log, events, decisions, sampled poses and points. For a short smoke test run the following.

```bash
.venv/bin/python -c "from practice_arena import practice; print(practice(['demo/A','demo/B','demo/C'],1.5)['events'])"
```

## Develop and return

Create a new directory called my_entry. The design template is a copy of the neutral A fixture for field names and types. Replace it with your independent design. The controller template only brakes. Copy it to controller.py and implement your own control function. Optional robot_visual.json accepts the finish, panels and trim in ROBOT_VISUAL_SCHEMA.json. The mechanical schema and the cross-field validator both apply.

```bash
.venv/bin/python -c "from practice_arena import load,Match,demo; print(Match([load('my_entry'),*demo()[1:]]).rs[0].mass)"
.venv/bin/python practice_arena.py my_entry demo/B demo/C
```

Rotate folder order to try other slots. Use your own design name. Review all fault events. The official judge starts a new process for each round. Keep your work private. Package the required robot_design.json and controller.py at archive root. Add robot_visual.json and STRATEGY_REPORT.md only if used. An example for the required files follows.

```bash
cd my_entry
python3.12 -m zipfile -c ../entry.zip robot_design.json controller.py
```

Do not submit the public kit, virtual environment, practice logs or other files. Return the entry only to the organizer.
