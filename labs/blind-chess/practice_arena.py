"""Local human-controlled rehearsal. Never creates championship records."""
import argparse
from pathlib import Path
from controller_api import canonical, SOURCE
from model_exchange import decide
from referee import Game


def practice(white=None,black=None):
    entries = {"w":white,"b":black}
    game = Game()
    while not game.result:
        obs = game.request()
        code = entries[game.turn]
        if code is None:
            print(canonical(obs))
            raw = input('Reply JSON or quit > ')
            if raw=="quit":
                return
            out = game.submit(raw)
        else:
            reply = decide("controller",game.turn,code,obs)
            out = game.submit(reply["raw"],reply["ms"],reply["fault"])
        if out["fault"]:
            print(out["fault"])
    print("PRACTICE",game.result)


if __name__=="__main__":
    p = argparse.ArgumentParser()
    for side in ("white","black"):
        p.add_argument("--"+side,type=Path)
    args = p.parse_args()
    practice(*(path.read_text() if path else None for path in (args.white,args.black)))
