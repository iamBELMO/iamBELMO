# Virtual combat rules · 1.0

This is a game expressed entirely in simulation units. All components and forces are virtual. The arena is level and enclosed. The only victory routes are a stoppage or the tiebreak in CHAMPIONSHIP_PROTOCOL.md. There are no edges to fall from and no territory points.

## Common envelope and design language

One independently designed machine per entrant. Local +X is forward, +Y is left and +Z is up. Coordinates, energy, mass, power, impulse and damage are normalized game quantities. Time is in simulation seconds, angles in radians except cosmetic yaw in degrees. All schema endpoints are inclusive. No custom executable geometry, hidden hits, arbitrary force commands, invisible appendages, external models or in-match redesigns.

| Component | Author choices |
|---|---|
| Chassis | Length 0.82–1.28, width 0.56–0.94, height 0.21–0.42, front and rear corner cuts 0.02–0.22, frame 19–36 |
| Differential drive | 1–3 axle pairs, wheel radius 0.115–0.19, tire width 0.075–0.145, grip 0.78–1.18, gearing 0.72–1.18, drive power 22–52 |
| Armor | Front, left, rear, right each 4–28. No side over 60% of the sum |
| Mechanism | One kind, reach 0.26–0.52, span 0.10–0.68, power 12–50, housing 10–22 |
| Battery | 800–1650, no recharge |

The maximum virtual mass is **100**. Use L, W, H for chassis dimensions, N for axle pairs, r and t for wheel radius and tire width, g for grip, D and P for drive and mechanism power, R and S for reach and span, and E for battery capacity.

```text
mass = frame + 15 L W H + 0.39 sum(armor) + 2 N (1.12 + 36 r t)
       + 0.18 D + 8 (g - 0.78) + housing + 0.17 P + 26 R S + 0.008 E
```

The declared deployed envelope cannot exceed **1.87 × 1.26 × 0.86**. Length is L + 0.082 + R. Width is W + 2(t + 0.042). Height is the largest of H + 0.165, 2r and the conservative tool allowance in geometry.dimensions. This includes room for the moving mechanism. Each corner cut leaves at least 0.085 on either side of the centerline. Require 2rN + 0.06 + 0.018(N − 1) ≤ L. One axle requires L ≤ 1.14. Span cannot exceed W. Horizontal discs require S = R within 1e−10. Vertical discs require S ≤ 0.22.

## Visual ownership

The eight chassis vertices come from the two cuts. Wheels are centered along the sides, evenly spaced from rear to front, left then right on each axle. A single axle sits at x = 0. Each armor plate has depth 0.018 + 0.0008 times its starting points. All six front mechanisms share a mounting offset of 0.041 from the nose. rig.py generates these parts from the design. The visual file cannot replace them or alter scale. Diagnostics compare component extents against the physics footprints in the deployed pose.

Choose five RGB hex colors, a finish, hub style and 1–64 raised surface details. Details use chassis-local center x and y, length, width, height, yaw and palette role. Their bases sit on the roof. Every corner of each rotated enclosing rectangle must lie inside the octagon. Compose blocks, vents, bolts, drums and wedges into an original exterior. These surface details have no independent collision or mass effect. Overlaps within the artwork are allowed. Inspect the model export for legibility, clearance and visual coherence. The final renderer may add shared wear, fasteners, lighting, naming and material detail while preserving silhouette, palette, moving parts and events.

## Motion and collisions

The referee advances at 240 Hz. Wall limits along the cardinal normals are 4.16 and along the four diagonal unit normals 4.96. Start centers are (−2.54, 0) and (2.54, 0), facing inward. The engine integrates independent wheel banks, yaw, traction, limited vertical flight, pitch and bounce. Drive targets scale by 5.25 × gearing. Higher gearing reduces force. Wheel-bank condition limits available drive force. A failed wheel stops spinning. Speed, absolute yaw rate and vertical speed cap at 7.5, 8 and 2.65. Gravity is 9.81. Ground contact is required for thrust.

The demand per step is 1.5 + D/2 × (abs(left) × left bank + abs(right) × right bank) + P × tool, after disabled commands are removed. The common electrical limit is 72. Excess demand scales proportionally, also limited by remaining energy. Energy decreases by actual power / 240 each step. Brake forces dissipate motion. Zero battery disables powered action. A stopped contestant may still coast or be pushed.

The planar hull, tire rectangles, plate rectangles and deployed tool footprints use separating axes. A horizontal disc uses a 24-sided approximation. Raised arms above 0.53 radians leave the planar footprint. Contact uses the deepest manifold with symmetric treatment of equal depths. The body impulse uses 1.29 times positive closing speed divided by effective inverse mass including rotation. The wall multiplier is 1.25. Translational inertia uses mass / 85. Wall hits above impulse 0.65 can cause up to 6 raw damage at intervals of 24 steps per machine. Body hits above 0.72 can cause up to 4.2 raw damage to each at intervals of 29 steps. Lesser contacts still resolve movement. Damage has no camera or sound input.

## Mechanism tradeoffs

| kind | Cooldown s | Impulse factor | Damage factor | Upward impulse | Side angle |
|---|---:|---:|---:|---:|---:|
| vertical | .54 | .80 | .94 | 1.24 | 0 |
| horizontal | .62 | .79 | .84 | 0 | .34 |
| hammer | .64 | .64 | 1.00 | 0 | 0 |
| flipper | .54 | 1.00 | .89 | 2.32 | 0 |
| lift | .52 | .92 | .90 | 1.64 | .16 |
| shield | .63 | .78 | .70 | 0 | 0 |

Charge is bounded to [0,1]. Its rate is effective tool power / 12 less leakage of 0.8 when command is below 0.05 or 0.1 otherwise. At less than half housing health effective tool power decreases linearly. A charged spinner can coast. Hammer and flipper begin a 0.36 s cycle at command ≥ 0.35 and charge ≥ 0.52, with a 0.14 s outbound stroke. Their strike gate is the first 0.19 s, restricted to the deployed volume. Lift uses those same command and charge thresholds but holds the forks down until physical contact triggers the stroke. The hammer swings down. Lift and flipper elevate the target and interrupt control for 0.19 times the delivered upward impulse. The shield is a powered defensive ram. It reduces frontal raw damage by min(0.29, effective tool power / 104) while powered.

An attack requires an actual tool overlap in front, charge ≥ 0.42, tool health, energy, height ≤ 0.12, no stun and no cooldown. Both candidates are captured before either applies damage. Strength is min(1, 0.8 × charge + 0.2 × min(1, positive closing speed / 7)). Each powered contact consumes charge and starts cooldown. Its impulse is 4.6 × impulse factor × strength. Its raw damage is capped at 12 and equals (2.2 + 9.8 × strength) × damage factor below the cap. Position, attack direction, rotation, recoil and launch affect subsequent contacts. No mechanism awards an automatic win.

## Failure model

The struck side is determined from the local contact sector, with direct plate and tool hits assigned to that plate and the front respectively. After shield mitigation, the installed plate absorbs up to 63% limited by its remaining points. When spent, it leaves the collision set and becomes a recorded loose body. Structure starts at 100 and loses remaining damage × 23 / frame, capped at the remaining HP. Component losses below use the same transmitted load and are diagnostic consequences, not additional structural points.

* The nearest wheel within 0.32 loses 56% of the transmitted load. A direct wheel hit instead applies 92% to that wheel. The 54 wheel points are split equally across all wheels. Each wheel contributes full capacity down to half health, then proportionally down to zero.
* Tool health starts at 2.35 × housing. Loss is 63% on a direct tool contact, 36% on other frontal hits and 6% elsewhere. At zero the tool cannot attack or brace.
* Every damaging event records the source, target, time step, point, impulse, struck component, raw amount, mitigation, losses and failure flags. Loose plates use event-derived velocity, gravity, wall constraints and floor damping with recorded bounce events. They stay on the deck without further contact against machines.

This simplified model has planar proxies, a bounded vertical response and no stress solver, full inversions or individual tire suspension. Brief visual gaps and intersections can occur. The neutral tests measure consistency within this model. They cannot establish equal outcomes for arbitrary designs or tactics.
