"""Public wire format. No board or process handles cross this interface."""
import json
import re

OPENING = "Predetermined 1.e4, Black to move"
PLAYERS = ("GPT", "Gemini")
WALL = {"manual": 300, "api": 120, "controller": 5}
CPU = 3
MEMORY = 256
OUTPUT = 256
TOKENS = 4096
SOURCE = 65536


def seats(game):
    if game not in (1, 2):
        raise ValueError("Only games 1 and 2")
    return dict(zip("wb", PLAYERS if game == 1 else PLAYERS[::-1]))


def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), allow_nan=False)


def parse_reply(raw):
    def unique(pairs):
        if len(pairs) != 1:
            raise ValueError("Expected a single field")
        return dict(pairs)

    if not isinstance(raw, str) or len(raw.encode()) > OUTPUT:
        raise ValueError("Reply too long")
    if "\n" in raw or "\r" in raw:
        raise ValueError("Expected one line")
    obj = json.loads(raw, object_pairs_hook=unique)
    if not isinstance(obj, dict) or not isinstance(obj.get("move"), str):
        raise ValueError("Expected move string")
    if not re.fullmatch("[a-h][1-8][a-h][1-8][qrbn]?", obj["move"]):
        raise ValueError("Invalid coordinate format")
    return obj["move"]


def squares(view):
    if len(view) != 64:
        raise ValueError("Expected 64 cells")
    return dict(zip((f+r for r in "87654321" for f in "abcdefgh"), view))
