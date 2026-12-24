import unittest
from controller_api import canonical, parse_reply, seats, squares
from referee import Game, geometry, initial, validate_start, view


def play(game,move,ms=0):
    return game.submit(canonical({"move":move}),ms)


class Rules(unittest.TestCase):
    def test_opening(self):
        g=Game()
        validate_start(g.board,g.turn)
        self.assertEqual(g.board["e4"],"P")
        self.assertEqual(len(g.board),32)
        self.assertEqual(len(g.request()["legal"]),20)
        self.assertIn("1.e4",g.request()["opening"])
        with self.assertRaises(ValueError):
            validate_start(g.board,"w")
        with self.assertRaises(ValueError):
            validate_start(dict(g.board,a1="K"),"b")

    def test_geometry(self):
        for piece,count in zip("rnbqk",[14,8,13,27,8]):
            for side,p in [("b",piece),("w",piece.upper())]:
                seen,moves=geometry({"d4":p},side)
                self.assertEqual(len(moves),count)
                self.assertEqual(len(seen),count+1)
        self.assertEqual(len(geometry({"h8":"N"},"w")[1]),2)
        self.assertEqual(len(geometry({"a1":"k"},"b")[1]),3)

    def test_rays(self):
        for p,enemy,behind,friend in [("R","d6","d7","a4"),("B","f6","g7","b2"),
                                       ("Q","f6","g7","d6")]:
            seen,moves=geometry({"d4":p,enemy:"p",behind:"k",friend:"P"},"w")
            self.assertIn("d4"+enemy,moves)
            self.assertNotIn("d4"+friend,moves)
            self.assertNotIn(behind,seen)
            self.assertNotIn("d4"+behind,moves)

    def test_pawns(self):
        for p,side,s,r,f,enemy in [("P","w","2","3","4","p"),("p","b","7","6","5","P")]:
            src="c"+s
            board={src:p}
            seen,moves=geometry(board,side)
            self.assertEqual(set(moves),{src+"c"+r,src+"c"+f})
            self.assertEqual(seen,{src,"c"+r,"c"+f,"b"+r,"d"+r})
            board["c"+r]=enemy
            board["b"+r]=enemy
            seen,moves=geometry(board,side)
            self.assertEqual(moves,[src+"b"+r])
            self.assertNotIn("c"+r,seen)
            self.assertNotIn("c"+f,seen)
        self.assertNotIn("d5e6",geometry({"d5":"P","e5":"p"},"w")[1])

    def test_promotion(self):
        for side,p,src,dst,victim in [("w","P","b7","c8","r"),("b","p","b2","c1","R")]:
            for choice in "qrbn":
                g=Game({src:p,dst:victim,"h1":"K","h8":"k"},side)
                self.assertNotIn(src+dst,g.request()["legal"])
                self.assertIn(src+"b"+dst[1]+choice,g.request()["legal"])
                self.assertEqual(play(g,src+dst+choice)["capture"],victim)
                self.assertEqual(g.board[dst],choice.upper() if side=="w" else choice)

    def test_king(self):
        g=Game({"e1":"K","h1":"R","e3":"k"},"w")
        self.assertNotIn("e1g1",g.request()["legal"])
        self.assertFalse(play(g,"e1e2")["fault"])
        self.assertEqual(play(g,"e3e2")["capture"],"K")
        self.assertEqual(g.result,{"winner":"b","reason":"king capture"})
        with self.assertRaises(ValueError):
            g.request()

    def test_fog(self):
        g=Game()
        v=squares(g.request()["view"])
        self.assertEqual(v["e4"],"?")
        self.assertEqual(v["e5"],".")
        self.assertEqual(v["b8"],"n")
        self.assertEqual(len(v),64)
        self.assertEqual(set(g.request()),{"side","opening","history","view","legal","ply"})

    def test_indistinguishable_histories(self):
        a,b=Game(),Game()
        for g,move in [(a,"c7c6"),(b,"b7b6")]:
            play(g,"g8f6")
            play(g,"g1f3")
            play(g,move)
        self.assertNotEqual(a.board,b.board)
        self.assertEqual(canonical(a.request()),canonical(b.request()))
        req=a.request()
        self.assertEqual(len(req["history"]),1)
        self.assertEqual(req["history"][0]["move"],"g1f3")
        req["history"][0].clear()
        self.assertEqual(a.request(),b.request())

    def test_strict(self):
        for bad in ['{"move":"d7d5","move":"d7d5"}','{"move":"d7d5","x":0}',
                    '[]','null','{"move":"D7d5"}','{"move":1}','{}',' '*257]:
            with self.assertRaises(ValueError):
                parse_reply(bad)
        g=Game()
        self.assertEqual(play(g,"e2e4")["fault"],"illegal")
        self.assertEqual(g.board,initial())
        self.assertEqual(g.result["winner"],"w")
        self.assertEqual(Game().submit("{}",0,"timeout")["stats"]["players"]["b"]["invalid"],1)

    def test_repetition(self):
        g=Game()
        for move in "g8f6 g1f3 f6g8 f3g1".split()*2:
            self.assertFalse(g.result)
            play(g,move)
        self.assertEqual(g.result,dict(winner=None,reason="threefold repetition"))

    def test_limits(self):
        g=Game()
        g.quiet=99
        play(g,"g8f6")
        self.assertEqual(g.result["reason"],"100 quiet plies")
        g=Game()
        g.quiet=99
        g.ply=199
        play(g,"a7a6")
        self.assertEqual(g.quiet,0)
        self.assertEqual(g.result["reason"],"200 ply limit")
        g=Game({"a1":"K","a2":"P","b1":"P","b2":"P","h8":"k"},"b")
        # Block every file occupied by a pawn up to the promotion edge.
        g.board.update({f+str(r):"P" for r in range(3,9) for f in "ab"})
        play(g,"h8g8")
        self.assertEqual(g.result["reason"],"no legal moves")

    def test_stats(self):
        g=Game()
        s=g.stats()["players"]
        self.assertEqual(s["b"]["percent"],50)
        self.assertEqual(s["w"]["percent"],59.375)
        self.assertEqual(s["w"]["hidden"],16)
        play(g,"d7d5",72)
        self.assertEqual(g.stats()["players"]["w"]["hidden"],15)
        s=play(g,"e4d5",61)["stats"]
        self.assertEqual((s["advantage"],s["move"],s["ply"]),(1,2,2))
        self.assertEqual(s["players"]["w"]["captured"],"p")
        self.assertEqual(s["players"]["b"]["remaining"],15)
        s=play(g,"d8d5",34)["stats"]
        self.assertEqual(s["players"]["b"]["time_ms"],106)
        self.assertEqual(s["advantage"],0)
        for side in "wb":
            self.assertEqual(s["players"][side]["percent"],(64-view(g.board,side).count("?"))*100/64)

    def test_fairness(self):
        self.assertEqual(seats(1),dict(w="GPT",b="Gemini"))
        self.assertEqual(seats(2),dict(b="GPT",w="Gemini"))
        self.assertEqual(Game().request(),Game().request())


if __name__=="__main__":
    unittest.main(verbosity=2)
