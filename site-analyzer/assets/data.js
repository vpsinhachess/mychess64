/* MyChess64 Site Analyzer - competitor and feature data. Edit freely. */
window.MC = window.MC || {};
MC.SITES = ["MyChess64", "Chess.com", "Lichess", "Chessable", "ChessKid", "Chess-Results"];
/* [feature, [scores per site 0-3], regex used to detect the feature in your crawled pages (url + title + h1)] */
MC.F = [
 ["Live online play", [1,3,3,0,2,0], "/play|live"],
 ["Play vs engine", [1,3,3,0,3,0], "computer|engine|\\bbot"],
 ["Puzzles", [2,3,3,1,2,0], "puzzle|tactic"],
 ["Structured lessons", [1,3,2,3,3,0], "lesson|basics|learn|course|academy|rules"],
 ["Opening training", [2,2,2,3,0,0], "opening|repertoire"],
 ["Engine game analysis", [1,3,3,1,1,0], "analys"],
 ["PGN / FEN utilities", [3,1,2,0,0,1], "pgn|\\bfen\\b|notation|diagram|scanner|lens"],
 ["Coach and academy tools", [3,1,1,1,1,0], "coach|student|report|batch|schedule|tracker|academy"],
 ["Pairing tools", [2,1,2,0,0,3], "pairing|swiss|round"],
 ["Tournament results and calendar", [2,3,3,0,1,3], "tournament|calendar|event"],
 ["Rating and FIDE tools", [3,1,1,0,0,3], "rating|fide|\\belo\\b|performance"],
 ["Kids and gamification", [1,2,0,1,3,0], "\\bkids?\\b|junior|child|beginner"],
 ["Mobile apps", [1,3,3,3,3,1], "\\bapp\\b|download|install"],
 ["Community and clubs", [1,3,3,2,2,0], "community|\\bclubs?\\b|forum"],
 ["Multi-language", [0,3,3,2,2,2], "/(hi|ta|te|bn|mr|gu|kn|ur|ml|pa)/"],
 ["Coach / arbiter directory", [2,1,2,0,0,0], "/coach/?$|/arbiters|directory"]
];
MC.AUD = {
 Everyone: MC.F.map(function () { return 1; }),
 Student:  [1,2,3,3,2,2,0,0,0,1,0,2,2,2,2,0],
 Player:   [3,3,3,1,2,3,1,0,0,2,2,0,3,3,2,0],
 Coach:    [0,1,2,3,2,3,2,3,0,0,1,1,2,1,1,2],
 Arbiter:  [0,0,0,0,0,0,2,0,3,2,3,0,1,1,1,2],
 Organiser:[0,0,0,0,0,0,1,1,3,3,2,0,1,2,1,2]
};
