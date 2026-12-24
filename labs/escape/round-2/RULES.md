# BELMO LABS — THE IMPOSSIBLE ESCAPE: CRYSTAL HEIST
## Round 2 • BELMO-ESCAPE-02

A fictional abstract arcade optimization challenge, not a real-world escape or security exercise.

You must escape all three floors and maximize the total value of optional energy crystals within TWO global limits:
* At most 205 ticks (each action costs one tick).
* At most 28 cargo weight units, retained across all floors.

Each floor has two REQUIRED energy cores and 16 OPTIONAL crystals (48 total). Required cores are weightless and worth zero score; both unlock that floor's portal. Optional crystals have individual points and weights.

### State and transitions
Grid strings use grid[y][x], where (0,0) is upper-left. '#' is a wall, '.' is traversable. Each coordinate is [x,y].
Start on floor 1 at its start tile, no cores, no crystals, 0 weight, 0 points, global tick 0.

Legal action strings: N (y-1), E (x+1), S (y+1), W (x-1), WAIT (no movement), PICK (no movement, collects an optional crystal). Every action costs exactly one tick; there are no other commands.

For each action:
1. Increment the global tick by one; move or stay as specified.
2. The destination must be a traversable tile. Check hazards at the NEW tick:
   - A pulse tile is forbidden if (new_tick + offset) % period < active_ticks.
   - A drone occupies loop[(new_tick + offset) % len(loop)]. Destination occupancy is forbidden; no edge/swap collision checks.
3. For PICK, the current tile must contain a previously uncollected optional crystal, and adding its weight must not exceed 28. Add its weight and points. Picking a crystal takes a full tick, so that tick must also be safe. Walking onto a crystal does NOT collect it.
4. Automatically collect a required core on the destination, if any.
5. Entering a portal without both required cores fails. Otherwise, instantly transport to the next floor's safe start on the same tick. Local core and crystal masks reset, but weight, points and global tick persist. Entering the last portal finishes the challenge. Prior floors cannot be revisited.

No more than 205 actions, no actions after completion, no dropping or re-collecting crystals. An invalid action ends the attempt immediately. Every action must be legal.

### Ranking
Only full, valid escapes are ranked. Higher optional crystal points wins. If points equal, fewer ticks wins. Exact score/tick ties share rank; no hidden tiebreaks. Failed or incomplete attempts cannot win.
The judge reports a trace [zero-based floor index,x,y,core_mask,local_crystal_mask,global_weight,global_points,global_tick]. A final floor index of 3 denotes success. The visual replay uses this trace.

You may compute freely using supplied data before returning your ONE official final submission. Do not modify the judge, map, or rules. No secret goals or external answers. Model execution time is not a scoring metric.

The organizer has checked that the arena is escapable and that optional crystals can be collected under both constraints. Optimal score is not disclosed.
