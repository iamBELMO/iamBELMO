# What the referee measures

All aggregates are retrospective. The complete ordered JSON Lines tape is authoritative. No metric is an estimate of intelligence, autonomous ability outside this task or real-world mechanical performance. Only the victory rules in CHAMPIONSHIP_PROTOCOL.md decide the outcome.

| Metric | Definition |
|---|---|
| integrity | Remaining structural points, initially 100. Fractional precision is retained |
| dealt | Sum of the opponent's actual structural losses credited to this machine's attack or body events |
| taken | All structural losses sustained, including wall loss. Equals 100 minus current integrity within floating-point rounding |
| wall_loss | Uncredited damage from enclosure contacts. It explains the difference between one side's dealt and the other's taken |
| powered_events | Number of referee-confirmed powered attack events, excluding chassis and wall contacts |
| successful_attacks | Powered events removing at least 1.0 structural point after armor and remaining-HP limits |
| energy_spent | Initial battery minus current battery. The tape includes actual aggregate power at each physics step |
| weapon_health, weapon_functional | Remaining housing points and whether the mechanism still has health, battery and an operational chassis. Temporary cooldown, lack of charge and stun are separate |
| live_wheels, mobility | Number above zero and mean bank capacity. A wheel contributes min(1, twice current / starting health). Each bank averages its wheels. Mobility reads zero on shutdown or depletion. It measures drive capacity, not speed or steering success |
| decisions, faults | Number of measured exchanges and terminal controller faults. There is no extra sample for each fallback command |
| median_ns, p95_ns | Median and nearest-rank 95th percentile of parent elapsed nanoseconds from the start of each exchange through response validation or fault handling. Includes serialization, IPC and scheduling. Not CPU-only time and never a scoring tiebreak |
| status | Running, structural knockout or immobility. A running machine at time expiry may still lose the decision |

## Tactical effectiveness

Partition actual simulated time into one-second windows. For a run of S completed physics steps, N = ceil(S / 240). Step s belongs to window floor((s − 1) / 240). A window counts once if at least one successful attack by this robot occurs in it. Let W be the number of such windows. Effectiveness = W / N, reported with both counts. When N is zero the value is null. Both machines use the same windows, including the last partial window, defensive activity, inactivity, resource loss and controller faults. Multiple contacts in one window cannot multiply its credit.

For example, two qualifying impacts in the first second and none in a final partial second give 1 / 2. This is an attack coverage measure. It does not infer intent, count unsuccessful swings, value defense or measure the probability of hitting a chosen target. It can favor rapid engagements. It is descriptive only. No fabricated accuracy score is used.
