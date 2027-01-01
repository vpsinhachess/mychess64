"""Top up puzzles.json from the free (CC0) Lichess puzzle database. CSV arrives on stdin."""
import csv, json, random, sys
import chess

WANTED = {"mateIn1": "Mate in 1", "mateIn2": "Mate in 2", "fork": "Win with a fork",
          "pin": "Use the pin", "skewer": "Find the skewer"}

def convert(row):
    themes = row["Themes"].split()
    goal = next((WANTED[t] for t in WANTED if t in themes), None)
    ok = goal and 800 <= int(row["Rating"]) <= 1700 and int(row["Popularity"]) >= 90 and int(row["NbPlays"]) >= 1000
    moves = row["Moves"].split()
    if not ok or len(moves) > 6:
        return None
    board = chess.Board(row["FEN"])
    setup = moves[0]                     # the opponent's move that creates the puzzle
    board.push_uci(setup)
    san = []
    for uci in moves[1:]:
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            return None
        san.append(board.san(move))
        board.push(move)
    return {"id": "L" + row["PuzzleId"], "fen": row["FEN"], "setup": setup, "moves": san,
            "goal": goal, "rating": int(row["Rating"])}

def main(count=30):
    puzzles = json.load(open("puzzles.json"))
    have = {p["id"] for p in puzzles}
    pool = []
    for row in csv.DictReader(sys.stdin):
        p = convert(row)
        if p and p["id"] not in have:
            pool.append(p)
        if len(pool) >= 500:
            break
    if not pool:
        sys.exit("No puzzles found. Check the download.")
    puzzles += random.sample(pool, min(count, len(pool)))
    json.dump(puzzles, open("puzzles.json", "w"), indent=1)
    print("Added", min(count, len(pool)))

if __name__ == "__main__":
    main()
