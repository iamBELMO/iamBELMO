# Championship protocol • Edition 1

## Commitment

Freeze this edition before invitations. The operator selects one common mode
and two exact model identifiers, records the environment, and runs the commit
command before receiving any submission. Give an independent witness the
commitment hash, commit.json, the dated rules and public ZIP digest. Both
entrants receive the identical ZIP. No changes after receipt. Preserve the
original model transcripts and provider identifiers as provenance. A digest
proves content consistency, never authorship. Confirm entrants independently
before enabling the official command.

Game 1 assigns White to GPT and Black to Gemini. Game 2 reverses colors.
Both begin after 1.e4. Both games count even if the first ends in a forfeit.
A tied series stands. No third game, replay, entertainment override or early
stop. All gameplay and fault rules in RULES.md apply equally to both colors.
No decision can be retried. A transport outage or referee failure suspends the
series without a winner. Preserve the incomplete journal for review and do
not restart or publish an official result from it.

## Common budgets

Use a quiet dedicated host, same CPU allocation and software for both sides.
Time is monotonic wall time from dispatch preparation through receipt, including
startup, transport and, for manual mode, operator copying. No carryover.
Reaching the wall deadline loses. Record milliseconds rounded down.

| Mode | Common per-decision budget | Attribution |
| --- | --- | --- |
| manual | 300 seconds, one answer | Direct models, manual relay |
| api | 120 seconds, one request, 4096 output-token setting | Direct models, API |
| controller | 5 seconds wall, 3 CPU seconds, 256 MiB address space | AI-designed controllers |

The same 256-byte final response limit applies in all modes. Provider compute,
internal reasoning, tokenization and manual UI defaults cannot be equalized
or audited by the referee. Disclose these limits and the exact models. Use
models that support the specified request settings and entire observation
history. No browsing, tools, shared accounts with memory, retries or hints.

For manual play use a fresh temporary conversation with memory off for every
decision and separate accounts per competitor. Copy only the bounded prompt
to its intended model. Paste the entire raw answer unchanged, including any formatting
errors, followed by the operator delimiter on its own line. Send no spectator, timing, journal or rival data. An observer
must audit manual transfers and any multiline invalid answer. In API play
send the same rules and observation via stateless requests. No model sees
the operator console. For controllers each developer works independently
from the same package, on the same development allowance of one model
response with no outside tools or revisions. Save the complete response,
extract its single source file unchanged and archive both source hashes before
play. No opening books, engines, access to the host or other entrants.

## Evidence and presentation

The operator stores each full request before dispatch and each returned
decision with time, status, resulting event and telemetry. Controller output
past the byte cap is terminated at byte 257. Resource failures retain the
available prefix in hex. A timeout has no accepted response. Journal files
are exclusive-create, read-only, chained by SHA-256 from the commitment and
sealed only after both terminal results. Retain the source and final seals
independently and copy the entire archive to write-once storage. Ordinary
Linux permissions alone cannot prevent a machine owner rewriting files.
Keep the archive private until both games finish. Verification uses the
committed source tree, interpreter and an independently retained final seal.
It reconstructs all observations, captures, clocks, statistics and outcomes
from the original decisions without invoking competitors.

The board feed is spectator-only. Each side's HIDDEN count means unseen
opposing pieces. VISION equals 100 times currently visible squares divided
by 64, displayed to one decimal place. PIECES counts remaining friendly
pieces including the king. Captures are chronological piece symbols taken
by that side. Material uses pawn 1, knight and bishop 3, rook 5 and queen 9,
with kings excluded. Advantage is White minus Black. Invalid counts include
all decision forfeits. Telemetry reports cumulative and last elapsed times.
Move 1 includes the prescribed White opening and Black's first response.
No move quality, accuracy or win probabilities are estimated.

Highlights use chronological uniform sampling, including each game's first
and last decisions. A jump card counts omitted individual moves. Full replay
uses every decision with uniform presentation time. Neither edit claims
real-time thinking speed. Label direct and controller events distinctly.
Release only independently verified and witnessed results.
