"""Authoritative variant. Only detached JSON data may leave for a player."""
from collections import Counter
from controller_api import OPENING, parse_reply

FILES = "abcdefgh"
CELLS = tuple(f+r for r in "87654321" for f in FILES)
ORTH = ((1, 0), (-1, 0), (0, 1), (0, -1))
DIAG = tuple((x, y) for x in (-1, 1) for y in (-1, 1))
JUMPS = tuple((x, y) for x in (-2, -1, 1, 2) for y in (-2, -1, 1, 2)
              if abs(x) != abs(y))
VALUE = dict(p=1, n=3, b=3, r=5, q=9, k=0)


def other(side):
    return {"w": "b", "b": "w"}[side]


def owner(piece):
    return "w" if piece.isupper() else "b"


def offset(square, dx, dy):
    x = FILES.index(square[0]) + dx
    y = int(square[1]) + dy
    if 0 <= x < 8 and 1 <= y <= 8:
        return FILES[x] + str(y)


def geometry(board, side):
    seen, moves = set(), set()
    for src, piece in board.items():
        if owner(piece) != side:
            continue
        seen.add(src)
        kind = piece.lower()
        if kind == "p":
            step, home = (1, "2") if side == "w" else (-1, "7")
            for dx in (-1, 1, 0):
                dst = offset(src, dx, step)
                if not dst:
                    continue
                if dx:
                    seen.add(dst)
                    if dst not in board or owner(board[dst]) == side:
                        continue
                elif dst in board:
                    continue
                else:
                    seen.add(dst)
                    far = offset(src, 0, 2*step)
                    if src[1] == home and far not in board:
                        seen.add(far)
                        moves.add(src+far)
                for suffix in ("qrbn" if dst[1] in "18" else [""]):
                    moves.add(src+dst+suffix)
            continue
        rays = {"k": ORTH+DIAG, "q": ORTH+DIAG, "b": DIAG,
                "r": ORTH, "n": JUMPS}[kind]
        for dx, dy in rays:
            dst = offset(src, dx, dy)
            while dst:
                seen.add(dst)
                if dst not in board or owner(board[dst]) != side:
                    moves.add(src+dst)
                if dst in board or kind in "kn":
                    break
                dst = offset(dst, dx, dy)
    return seen, sorted(moves)


def initial():
    normal = "rnbqkbnrpppppppp" + "."*32 + "PPPPPPPPRNBQKBNR"
    board = {s: p for s, p in zip(CELLS, normal) if p != "."}
    if "e2e4" not in geometry(board, "w")[1]:
        raise RuntimeError("Opening illegal")
    board["e4"] = board.pop("e2")
    validate_start(board, "b")
    return board


def validate_start(board, turn):
    expected = "rnbqkbnr/pppppppp/......../......../....P.../......../PPPP.PPP/RNBQKBNR"
    if (turn != "b" or len(board) != 32 or
            "".join(board.get(s, ".") for s in CELLS) != expected.replace("/", "")):
        raise ValueError("Expected exactly 1.e4")


def view(board, side):
    seen, _ = geometry(board, side)
    return "".join(board.get(s, ".") if s in seen else "?" for s in CELLS)


class Game:
    def __init__(self, board=None, turn="b"):
        self.board = initial() if board is None else dict(board)
        self.turn, self.ply, self.quiet = turn, 0, 0
        self.history = {"w": [], "b": []}
        self.events, self.result = [], None
        self.repetitions = Counter([self.key()])

    def key(self):
        return self.turn, tuple(sorted(self.board.items()))

    def request(self):
        if self.result:
            raise ValueError("Game over")
        side = self.turn
        return dict(opening=OPENING, side=side, ply=self.ply+1,
                    view=view(self.board, side), legal=geometry(self.board, side)[1],
                    history=[dict(h) for h in self.history[side]])

    def stats(self):
        out = {}
        for side in "wb":
            seen, _ = geometry(self.board, side)
            pieces = [p for p in self.board.values() if owner(p) == side]
            actions = [e for e in self.events if e["side"] == side]
            out[side] = dict(
                remaining=len(pieces), material=sum(VALUE[p.lower()] for p in pieces),
                captured="".join(e["capture"] for e in actions if e["capture"]),
                visible=len(seen), percent=len(seen)*100/64,
                hidden=sum(s not in seen and owner(p) != side for s, p in self.board.items()),
                invalid=sum(bool(e["fault"]) for e in actions),
                time_ms=sum(e["ms"] for e in actions),
                last_ms=actions[-1]["ms"] if actions else None)
        return dict(players=out, advantage=out["w"]["material"]-out["b"]["material"],
                    ply=self.ply, move=(self.ply+2)//2, result=self.result)

    def submit(self, raw, ms=0, fault=None):
        req = self.request()
        side, enemy = self.turn, other(self.turn)
        if type(ms) != int or ms < 0 or fault not in (None, "timeout", "resource", "transport"):
            raise ValueError("Bad telemetry")
        move = capture = None
        if not fault:
            try:
                candidate = parse_reply(raw)
                if candidate in req["legal"]:
                    move = candidate
                else:
                    fault = "illegal"
            except (ValueError, RecursionError):
                fault = "malformed"
        if fault:
            self.result = dict(winner=enemy, reason=fault)
        else:
            src, dst = move[:2], move[2:4]
            piece = self.board.pop(src)
            capture = self.board.get(dst)
            self.board[dst] = (piece if len(move) == 4 else
                               move[4].upper() if side == "w" else move[4])
            self.ply += 1
            self.quiet = 0 if capture or piece.lower() == "p" else self.quiet+1
            self.history[side].append(dict(ply=self.ply, before=req["view"], move=move,
                                           after=view(self.board, side)))
            self.turn = enemy
            key = self.key()
            self.repetitions[key] += 1
            if capture and capture.lower() == "k":
                self.result = dict(winner=side, reason="king capture")
            elif not geometry(self.board, enemy)[1]:
                self.result = dict(winner=None, reason="no legal moves")
            elif self.repetitions[key] >= 3:
                self.result = dict(winner=None, reason="threefold repetition")
            elif self.quiet >= 100:
                self.result = dict(winner=None, reason="100 quiet plies")
            elif self.ply >= 200:
                self.result = dict(winner=None, reason="200 ply limit")
        event = dict(side=side, move=move, capture=capture, fault=fault, ms=ms)
        self.events.append(event)
        return dict(event, stats=self.stats())
