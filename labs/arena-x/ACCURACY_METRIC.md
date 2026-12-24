# Tactical accuracy · revision 2

This is a broadcast diagnostic. It never changes points, torque, priorities or the information delivered to a driver. It measures progress during decision windows. It cannot infer intent or assign credit for who initiated a collision.

## What counts

Each eligible machine opens a window at tick 0, then every 4,800 ticks immediately before the 30 Hz command. A full window covers 15 scheduled decisions, half a second. At opening, choose the closest eligible opponent by planar distance between chassis origins. Break an exact tie by lower entry index. Retain that target through the window. Without a target, open no window. Assess the first applicable objective below using unrounded SI observations from the referee. A controller sees only its normal sensor packet.

| Priority | State at opening | Pass condition at evaluation |
|---|---|---|
| 1 · Recover | Own radius at least 3.10 m | Own radius decreases by at least 0.10 m |
| 2 · Approach | Otherwise, target distance exceeds 1.65 m | Distance to that target decreases by at least 0.20 m, or an adjudicated contact involving this robot and either opponent began in the window with at least 10 N·s |
| 3 · Pressure | Otherwise | Target radial change minus own radial change is at least +0.05 m |

Radius is planar distance to ring center. Change means end minus start. A controller fault in the window forces a miss. Elimination closes an open window immediately as a miss. An incomplete window for a survivor at round end receives no grade. A contact still awaiting adjudication at evaluation cannot count retrospectively. A contact ticked at the next opening follows that opening's command. A passive shove can satisfy an approach objective and a successful tactical retreat away from the edge can still score a miss. These are limitations of a common observable test.

## Display and reconstruction

Start with zero evaluations and zero passes. Display **100% PROVISIONAL** until the first evaluation. Thereafter update at each evaluation using the cumulative passes divided by cumulative evaluations, multiplied by 100 and rounded to the nearest integer with ties to even. Both counters reset each round. Hold the last measurement after elimination. Present a number only, without a bar, line or plot. Between recorded pictures retain the last evaluated state, including during slow motion.

The decisions array stores tick, start, robot, first and last radii, nearest index, opening opponents, range0, final distance called approach, hit, fault, out, task and success. Reapply decision(e, i) in practice_arena.py and accumulate successes by robot in tick order. Each frame carries accuracy with count, won, pct and provisional. The score is 0–100 by construction. Three successes in four windows yield 75%. A fifth successful window raises that to 80%.

## Other recorded quantities

- hp is remaining chassis integrity in percent. wheel_health is the per-wheel percentage. Loss updates at contact adjudication, after onset.
- energy is 100 × joules remaining / 20,000. load is the sum of absolute torque times no-load speed divided by 4,800. It is a command effort proxy.
- force is instantaneous opposing normal load in N. A contact event stores start t, adjudicated time, impulse J, closing velocity v, largest single contact-point normal force peak through adjudication, loss and first point in metres. Force peaks can fall between display samples.
- p and rot are chassis translation in metres and WXYZ orientation. spin and omega are ordered wheel radians and rad/s. speed is planar m/s. out is null while eligible or the elimination time in seconds. The event gives the reason.
- Frames occur at tick index times hz/rate. Pose fields use the solver's cached body transforms for that tick, with integrated wheel angles and updated accounting. The difference is at most one step. The final field retains the round-ending tick even between regular samples. Public practice omits the production slip sampler and leaves its optional values at zero.
