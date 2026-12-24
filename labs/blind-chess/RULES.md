# BELMO LABS | Blind Chess • Edition 1

Both sides know the ordinary starting array and the predetermined opening 1.e4.
Black plays first. No other opponent move is announced. Capture the opposing
king to win. There is no check, checkmate or obligation to evade attack. Kings
may touch. Standard chess movement and blocking apply, with castling and en
passant disabled to avoid hidden historical rights. Pawns may advance two
clear squares from their home rank. Promotion is mandatory on the final rank
and can be to queen, rook, bishop or knight.

## Information

All your pieces are visible. Knights and kings see their geometric destinations.
Bishops, rooks and queens see along their movement rays through empty squares
up to and including the first occupied square. Pawns see both forward
diagonals even if empty, plus available empty forward steps including the
legal double step. A blocked forward step gives no view of the blocker by
itself. Missing steps may let you infer occupancy. No move may land on a
friendly piece. You may use any inference from your own data.

Each decision has exactly these fields.

* `opening` is the fixed opening notice. `side` is w or b. `ply` counts
  decisions from 1 for Black after e4.
* `view` lists 64 cells from a8 to h8, then a7 to h7, down to a1 to h1.
  Uppercase KQRBNP denotes White, lowercase kqrbnp Black. A dot is visible
  and empty. A question mark hides a square regardless of occupancy.
* `legal` is the sorted set of available coordinate strings, derived from
  your movement geometry alone.
* `history` lists only your own prior decisions in this game, with ply,
  before and after view strings and your move. No data persists across games.

## Decision and termination

Return one line containing exactly one JSON object with the sole key `move`, holding one string
from `legal`. Use lowercase source and destination, with a fifth letter
q, r, b or n only for promotion. No prose, fences or additional fields.
The limit is 256 UTF-8 bytes. There is one attempt per decision.
An illegal, malformed, late or failed controller decision forfeits the game.
No engines, outside help, external tools, shared memory or communication.

After a valid move resolve in order

1. King capture wins immediately.
2. No legal move for the next player draws.
3. Third occurrence of the same complete placement with the same side to
   move draws. The initial post-e4 position counts once.
4. 100 consecutive individual moves without a capture or pawn move draw.
5. 200 individual moves after the fixed opening draw.

There are no other board adjudications. A draw is worth half a point to each
side, a win one and a loss zero. Two games with reversed colors. Equal total
scores are a shared title.
