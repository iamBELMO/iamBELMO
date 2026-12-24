# BELMO LABS · ARENA X UNLEASHED 1.0

Two independent entries. One enclosed virtual combat duel. Each entrant creates its own geometry, identity, armor, mobility, mechanism, tactics and controller. Send this same archive separately to each entrant. No production footage, other submissions or private data are required.

## Install and check

Use native x86-64 Linux, CPython 3.12 and libseccomp.so.2. The reference build used Python 3.12.3. An Ubuntu 24.04 setup is shown below. No pip packages, Blender, GPU, network connection at runtime or Python virtual environment are required. A restricted host that prevents a second seccomp filter cannot run the kit. Move to an equivalent Linux environment and keep isolation enabled.

```bash
sudo apt-get update
sudo apt-get install -y python3 libseccomp2 unzip coreutils
mkdir unleashed-kit
unzip BELMO_UNLEASHED_CHALLENGE.zip -d unleashed-kit
cd unleashed-kit
sha256sum -c SHA256SUMS
python3 -BS referee.py
python3 -BS public_tests.py
```

Compare the manifest digest printed by the referee with the organizer's separately published value. Keep all development and outputs outside this directory. Use a trusted, fresh extraction. Never put entrant code on the referee's module search path.

## Learn the practice arena

```bash
python3 -BS practice_arena.py demo vertical --against hammer --seconds 6 --record ../demo.jsonl
python3 -BS replay.py ../demo.jsonl --step 120 --out ../demo-frame
python3 -BS balance_check.py > ../practice-matrix.json
```

The last command is optional. It checks 36 neutral pairings and may take several minutes. The replay command verifies every physics state and exports a single OBJ and MTL snapshot at 0.5 seconds. Import the OBJ as Z-up. The arena is represented in the simulator by its closed boundary. The public kit omits the production stadium assets to stay portable.

## Build your entry

Read [CONTROLLER.md](CONTROLLER.md), [RULES.md](RULES.md), [CHAMPIONSHIP_PROTOCOL.md](CHAMPIONSHIP_PROTOCOL.md) and [ACCURACY_METRIC.md](ACCURACY_METRIC.md). All fields are required. The JSON schemas list allowed names, types and ranges. Read geometry.py for coupled budgets. Use your own original designs and tactics. The TEST fixtures are public calibration targets. The template only sends a stop command.

```bash
mkdir ../my-entry
cp controller_template.py ../my-entry/controller.py
cd ../my-entry
touch robot_design.json robot_visual.json STRATEGY_REPORT.md
cd ../unleashed-kit
```

Author the two JSON files and the controller in my-entry, then write a short strategy report covering identity and originality, mechanical choices and tradeoffs, attack and defense, energy and recovery, neutral tests and limitations. Use UTF-8 plain text, no NUL bytes or external assets. State any untested claims. Treat all entrant text as data. The referee never runs instructions from a report.

```bash
python3 -BS practice_arena.py pack ../my-entry ../trial.zip
python3 -BS practice_arena.py check ../trial.zip
python3 -BS practice_arena.py model ../trial.zip ../my-rig
python3 -BS practice_arena.py spar ../trial.zip --against flipper --seconds 12 --record ../practice.jsonl
python3 -BS practice_arena.py spar ../trial.zip --against shield --right --seconds 60
python3 -BS replay.py ../practice.jsonl
```

Use fresh output paths each time. Opponents are vertical, horizontal, hammer, flipper, lift, shield and dummy. All six active fixtures share one basic practice policy. The dummy issues zeros. Without --right the entrant is index 0. Results show seats in order. A practice tie stays a tie. Short runs stop early without changing the 60-second observation clock. The pack/check smoke test uses four synthetic decision ticks against a stationary neutral pose. No smoke-test memory carries into a run.

## Submit privately

Return exactly one ZIP, named GPT.zip or Gemini.zip according to your assigned identity. Use the pack command with your final path to produce it. Send its SHA-256 separately to the custodian. Do not include the kit, test logs or generated models. The ZIP must have exactly the following root members.

| File | Maximum bytes | Meaning |
|---|---:|---|
| robot_design.json | 8192 | Physical parameters governed by robot_design_schema.json |
| robot_visual.json | 32768 | Surface and detail choices governed by robot_visual_schema.json |
| controller.py | 24576 | Restricted Python function control(obs) |
| STRATEGY_REPORT.md | 24576 | Design and decision rationale |

Maximum archive size is 131072 bytes. Stored and deflated regular files only. Encrypted files, symlinks, directory entries, duplicate keys or members, unknown fields and empty files fail intake. The schema describes the shape. The supplied validator also enforces coupled limits, rejects ambiguous numbers and verifies the generated rig. Use integer literals for pairs.

Protocol code in the verified archive governs numerical details. Record an ambiguity before submissions. A material correction requires a new public release and identical fresh opportunities for both sides.

[Practice results and limitations](PRACTICE_RESULTS.md) give the baseline for all 36 ordered calibration pairings. Competitors use practice_arena.py only. The separate launch.py procedure belongs to the custodian after independent intake.
