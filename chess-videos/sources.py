"""Fetch a puzzle from the public Lichess or Chess.com APIs."""
import hashlib, json, urllib.request
import chess, chess.pgn
import custom

NAMES = ["lichess-daily", "lichess-random", "chesscom-daily", "chesscom-random"]
URLS = {"lichess-daily": "https://lichess.org/api/puzzle/daily",
        "lichess-random": "https://lichess.org/api/puzzle/next",
        "chesscom-daily": "https://api.chess.com/pub/puzzle",
        "chesscom-random": "https://api.chess.com/pub/puzzle/random"}

def from_lichess(data):
    game, info = data["game"], data["puzzle"]
    board = chess.Board()
    moves = game["pgn"].split()[:info["initialPly"] + 1]
    for san in moves[:-1]:
        board.push_san(san)
    fen = board.fen()
    setup = board.push_san(moves[-1]).uci()   # the opponent's move that creates the puzzle
    solved = custom.make(board, info["solution"])
    mate = next((t[-1] for t in info.get("themes", []) if t.startswith("mateIn")), None)
    return {"id": "L" + info["id"], "fen": fen, "setup": setup, "moves": solved["moves"],
            "goal": f"Mate in {mate}" if mate else solved["goal"], "rating": info.get("rating"),
            "credit": f"Puzzle from Lichess: https://lichess.org/training/{info['id']}"}

def from_chesscom(data):
    game = chess.pgn.read_game(__import__("io").StringIO(data["pgn"].replace("\r", "")))
    if not game or game.errors or not list(game.mainline_moves()):
        raise ValueError("Chess.com sent a puzzle that could not be read.")
    puzzle = custom.make(game.board(), [m.uci() for m in game.mainline_moves()])
    puzzle["id"] = "CC" + hashlib.sha1(data["url"].encode()).hexdigest()[:8]
    puzzle["credit"] = f"Puzzle from Chess.com: {data['url']}"
    puzzle["source"] = "Chess.com"
    return puzzle

def fetch(name):
    # Chess.com refuses requests that do not say who is asking.
    req = urllib.request.Request(URLS[name], headers={
        "User-Agent": "MyChess64-video-kit (https://www.mychess64.com)", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    return from_lichess(data) if name.startswith("lichess") else from_chesscom(data)
