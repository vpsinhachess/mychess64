"""Build a puzzle from a pasted FEN or an uploaded PGN."""
import hashlib, io, re
import chess, chess.pgn

def mating_line(board, n):
    """Moves (SAN) that force mate in n, showing one defence; None if there is none."""
    for move in list(board.legal_moves):
        san = board.san(move)
        board.push(move)
        line = None
        if board.is_checkmate():
            line = [san]
        elif n > 1 and not board.is_game_over():
            for reply in list(board.legal_moves):
                reply_san = board.san(reply)
                board.push(reply)
                rest = mating_line(board, n - 1)
                board.pop()
                if not rest:
                    line = None
                    break
                if line is None:
                    line = [san, reply_san, *rest]
        board.pop()
        if line:
            return line
    return None

def make(board, moves):
    fen = board.fen()
    b = board.copy()
    san = []
    for text in moves:
        try:
            move = b.parse_san(text)
        except ValueError:
            move = b.parse_uci(text)  # raises if the move is illegal
        san.append(b.san(move))
        b.push(move)
    goal = f"Mate in {(len(san) + 1) // 2}" if b.is_checkmate() else "Find the best move"
    return {"id": "C" + hashlib.sha1((fen + " ".join(san)).encode()).hexdigest()[:8],
            "fen": fen, "moves": san, "goal": goal}

def from_fen(fen, moves=""):
    board = chess.Board(fen.strip())
    if not board.is_valid():
        raise ValueError("That FEN is not a legal position.")
    line = re.sub(r"\d+\.+", " ", moves).split()
    if not line:
        line = mating_line(board, 1) or mating_line(board, 2)
        if not line:
            raise ValueError("No mate in 1 or 2 found. Type the solution moves as well.")
    return make(board, line)

def from_pgn(text):
    game = chess.pgn.read_game(io.StringIO(text))
    if not game or game.errors or not list(game.mainline_moves()):
        raise ValueError("Could not read that PGN.")
    moves = list(game.mainline_moves())
    if "FEN" in game.headers and len(moves) <= 6:  # puzzle-style PGN
        return make(game.board(), [m.uci() for m in moves])
    end = game.end().board()
    if not end.is_checkmate():
        raise ValueError("A full game must end in checkmate.")
    for plies, n in ((1, 1), (3, 2)):
        if len(moves) >= plies:
            board = end.copy()
            for _ in range(plies):
                board.pop()
            # prefer mate in 2 when that position has no quicker mate
            if plies == 3 and not mating_line(board, 1):
                line = mating_line(board, 2)
                if line:
                    return make(board, line)
    board = end.copy()
    last = board.pop()
    return make(board, [last.uci()])
