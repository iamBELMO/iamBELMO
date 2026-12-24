# Neutral calibration results

These fixtures exercise pose tracking and use their mechanism continuously at short range. They share a fixed body, 12 points on each side and a single simple practice policy. Only the mechanism family and its compatible span vary. Neither fixture nor policy is a contestant submission. They cannot stand in for independent tactical designs.

Each cell is the row fixture from seat 0 against the column fixture in seat 1, under the 60-second cap. W means row prevailed, L means column prevailed, and = means an unresolved practice tie. No official lot is applied. Both seat orders are included, so opposing cells are paired checks, not independent samples.

| Row / column | Vertical | Horizontal | Hammer | Flipper | Lift | Shield |
|---|---|---|---|---|---|---|
| Vertical | = | W | L | W | W | W |
| Horizontal | L | = | W | W | L | L |
| Hammer | W | L | = | L | L | L |
| Flipper | L | L | W | = | L | L |
| Lift | L | W | W | W | = | L |
| Shield | L | W | W | W | W | = |

The sweep checks swapped integrity to the four decimals used for decisions, elapsed steps, powered contact counts, result orientation and controller faults. Straight frontal engagement favors some mechanisms. The observed spread is one to four wins out of five unlike opponents. Every family has at least one favorable and one unfavorable pairing. This limited set does not measure a general win probability or guarantee balance across every design. Entrants are free to change geometry, drive, allocation, recovery and timing. Test both sides.

Reproduce with `python3 -BS balance_check.py`. On an otherwise idle multicore machine, use `--jobs 4` to run four distinct neutral trials concurrently. A host under load can cause deadline faults. This check has no access to official submissions.
