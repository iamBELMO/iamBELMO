# BELMO LABS

[Profile](../README.md) · [Portfolio](https://iambelmo.github.io/)

Explore the source behind my robotics experiments and engineering reels. Each folder includes a starting command and the inputs used by the demo.

## Robotics and perception

| Project | Experiment | Tools |
|---|---|---|
| [SKYFORGE 2.0](skyforge/) | Explore flood relief missions in a procedural Godot valley. Compare dispatch strategies and inspect simulated drone telemetry. | Python · Godot · ROS 2 |
| [BELMO ESP Studio](esp/) | Plan a circuit, inspect wiring and export Arduino sketches. Review the board pinout before connecting hardware. | Expo · TypeScript · Arduino |
| [ROS 2 practical lab](ros2/) | Trace a simulated robot through topics, services, parameters and cancellable actions. | ROS 2 · Python |
| [Driver drowsiness](drowsiness/) | Estimate eyelid closure from webcam landmarks. Educational demo only. Never rely on it while driving. | OpenCV · MediaPipe |

## Agents and simulations

| Project | Experiment | Tools |
|---|---|---|
| [Blind chess](blind-chess/) | Compare Aurora, Aurora II and PHANTOM V2 under partial observation. | Python |
| [VECTOR air hockey](air-hockey/) | Test a predictive controller against a stationary baseline with a repeatable seed. | Python |
| [ARENA X](arena-x/) | Run the neutral three-robot simulation with supplied fixtures. See [setup](arena-x/START_HERE.md) for Linux requirements. | Python · MuJoCo |
| [ARENA X Unleashed](unleashed/) | Inspect the two-player simulator, collision model and replay tools on Linux. | Python |
| [Escape and Crystal Heist](escape/) | Replay two submitted routes through the original judges. Open BELMO_ESCAPE_ARENA.html for the viewer. | Python · HTML |

## Search and numerical models

| Project | Experiment | Tools |
|---|---|---|
| [The Impossible Labyrinth](labyrinth/) | Find a shortest route through a 51 × 51 grid and check it using reverse Dijkstra and pixel validation. | Python · Pillow |
| [Earthquake optimizer](earthquake/) | Explore a synthetic building model and verify a candidate design against three waveforms. | Python · NumPy · C++ |
| [Bridge challenge](bridge/) | Compare baseline and candidate trusses against a moving load in a simplified numerical model. | Python · NumPy |

## Applications and data

| Project | Scope | Tools |
|---|---|---|
| [BMOX](bmox/) | Bilingual recruitment and project marketplace, milestone 17 | Expo · Supabase |
| [NFL Big Data Bowl](nfl-starter/) | Data audit, Parquet conversion and baseline | Python · Polars |

## Reproducing a run

Clone the repository and enter the experiment folder. Use a separate environment for each project. Run trusted controllers only. The arena folders include public practice kits. Simulation outputs and edited reels do not establish official match results.

```bash
git clone https://github.com/iamBELMO/iamBELMO.git
cd iamBELMO/labs/air-hockey
python3 public_tests.py
```
