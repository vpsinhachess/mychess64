"""Checks that run before every workflow. They never contact YouTube."""
import json, unittest
import chess
import custom, make_short, sources

SMOTHER = "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1"

class KitTests(unittest.TestCase):
    def test_every_stored_puzzle_is_legal(self):
        for p in json.load(open("puzzles.json")):
            with self.subTest(p["id"]):
                board = chess.Board(p["fen"])
                if p.get("setup"):
                    board.push_uci(p["setup"])
                for san in p["moves"]:
                    board.push_san(san)

    def test_fen_finds_the_mate(self):
        self.assertEqual(custom.from_fen(SMOTHER)["moves"], ["Nf7#"])

    def test_pgn_ending_in_mate(self):
        puzzle = custom.from_pgn("1. f3 e5 2. g4 Qh4# 0-1")
        self.assertEqual(puzzle["moves"], ["Qh4#"])

    def test_bad_input_is_rejected(self):
        for bad in ("not a fen", "8/8/8/8/8/8/8/8 w - - 0 1"):
            with self.assertRaises(ValueError):
                custom.from_fen(bad)

    def test_every_design_and_size_draws(self):
        board = chess.Board(SMOTHER)
        for template in make_short.TEMPLATES:
            for size, layout in make_short.SIZES.items():
                img = make_short.frame(board, False, "Test", "White to move", template, size)
                self.assertEqual(img.size, layout["canvas"])

    def test_lichess_reply(self):
        pgn = ("c4 Nf6 Nf3 g6 Nc3 Bg7 g3 d5 Bg2 dxc4 Qa4+ Nc6 Qxc4 O-O O-O a6 d4 e6 Bf4 Nd5 Ne5 Nxe5 "
               "Bxe5 c6 Bxg7 Kxg7 e4 Nxc3 bxc3 Qe7 e5 Bd7 Rab1 Rab8 Rb6 c5 Rxb7")
        puzzle = sources.from_lichess({"game": {"pgn": pgn}, "puzzle": {"id": "i1Al4", "initialPly": 36,
            "solution": ["b8b7", "g2b7", "d7b5", "c4c5", "e7b7"], "themes": ["long"]}})
        self.assertEqual(len(puzzle["moves"]), 5)

    def test_chesscom_reply(self):
        puzzle = sources.from_chesscom({"url": "https://www.chess.com/daily/x",
            "pgn": '[FEN "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1"]\r\n\r\n1. Nf7# 1-0'})
        self.assertEqual((puzzle["moves"], puzzle["goal"]), (["Nf7#"], "Mate in 1"))

    def test_website_list_pulls_public_videos(self):
        import os, tempfile, youtube
        class Fake:
            def __init__(self, reply=None): self.reply = reply
            def __getattr__(self, name):
                replies = {"channels": {"items": [{"contentDetails": {"relatedPlaylists": {"uploads": "U"}}}]},
                           "playlistItems": {"items": [{"contentDetails": {"videoId": i}} for i in "ab"]},
                           "videos": {"items": [
                               {"id": "a", "snippet": {"title": "Game", "publishedAt": "2027-01-01"}, "status": {"privacyStatus": "public"}},
                               {"id": "b", "snippet": {"title": "Hidden"}, "status": {"privacyStatus": "private"}}]}}
                return lambda: Fake(replies[name])
            def list(self, **_): return self
            def execute(self): return self.reply
        here, real = os.getcwd(), youtube.client
        with tempfile.TemporaryDirectory() as tmp:
            os.chdir(tmp)
            youtube.client = Fake
            try:
                youtube.sync()
                self.assertEqual([v["id"] for v in json.load(open("videos.json"))], ["a"])
            finally:
                os.chdir(here)
                youtube.client = real

if __name__ == "__main__":
    unittest.main()
