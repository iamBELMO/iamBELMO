# THE IMPOSSIBLE ESCAPE | Official rules

A virtual arcade puzzle. Three levels, each a 15 x 11 orthogonal grid. Grid strings are indexed grid[y][x]; (0,0) is top left. '#' = wall, '.' = walkable. Positions are [x,y]. Each floor has two energy cores, a starting tile and a portal. These are game abstractions.

- Start: first floor at its start tile, zero cores, global tick 0.
- Actions: N (y-1), E (x+1), S (y+1), W (x-1), WAIT (stay).
- Every action increments global tick by exactly 1, including WAIT. No diagonal moves.
- Check the destination at the **new tick**. A wall or out-of-bounds destination is immediate failure.
- Pulse tile: forbidden when (new_tick + offset) modulo period < active_ticks.
- Arcade drone occupies loop[(new_tick + offset) modulo length(loop)]. A destination occupied by a drone at the new tick is immediate failure. Only destination occupancy is checked, not crossing trajectories. All clocks continue globally between levels.
- On a legal destination, automatically collect any core there. A core is permanent for that level (two-bit mask).
- Stepping onto a portal without both cores fails. With both cores, it instantly transports to the next level's start, resetting the local core mask. That transport costs no extra tick. Start tiles are safe. The final portal completes the challenge.
- 500 tick maximum. No actions after completion.
- Submission format is described in PROMPT.txt. The official judge returns a trace of [zero-based floor index,x,y,core_bitmask,global_tick]. A floor index of 3 means escaped; final x,y remain the third portal coordinate.
- Successful exits rank first by fewest ticks. Exact ties share rank. Incomplete and failed entries are not eligible to win. The organizer has verified that at least one valid full solution exists. Solver/solution is not supplied.
- Any visual animation is illustrative of this game simulation; authoritative results come from judge.py and arena.json. This is not a real-world escape exercise.
