"""python youtube.py preview | post | inbox | sync"""
import glob, json, os, sys, time
import chess
from datetime import datetime, timedelta, timezone
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from make_short import render, TEMPLATES
import custom, sources

TIMER = int(os.environ.get("TIMER") or 10)
TEMPLATE = os.environ.get("TEMPLATE") or "rotate"
SIZE = os.environ.get("SIZE") or "shorts"
FORMAT = os.environ.get("FORMAT") or "video"
SOURCE = os.environ.get("SOURCE") or "saved"
PREVIEW = False

def summary(text):
    """Print, and show the same line on the GitHub run page."""
    print(text)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write(text + "\n\n")

def load(path):
    return json.load(open(path)) if os.path.exists(path) else []

def save(path, data):
    json.dump(data, open(path, "w"), indent=1)

def client():
    creds = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"],
        client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"],
        token_uri="https://oauth2.googleapis.com/token")
    return build("youtube", "v3", credentials=creds)

TOOL = "https://www.mychess64.com/tools/chess-gif-video-maker/"

def upload(path, title, extra="", tags=()):
    body = {"snippet": {"title": title[:100],
                        "description": f"More chess: https://www.mychess64.com\nMake your own chess video: {TOOL}\n{extra}#chess",
                        "categoryId": "20", "tags": ["chess", "chess puzzle", "chess tactics", "MyChess64", *tags]},
            # Change to True if your videos are aimed at children.
            "status": {"privacyStatus": "private", "selfDeclaredMadeForKids": False}}
    hours = int(os.environ.get("AUTO_PUBLISH_HOURS") or 0)
    if hours:  # goes public by itself unless you delete or unschedule it first
        body["status"]["publishAt"] = (datetime.now(timezone.utc) + timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")
    res = client().videos().insert(part="snippet,status", body=body,
                                   media_body=MediaFileUpload(path, resumable=True)).execute(num_retries=5)
    summary("Uploaded privately: https://studio.youtube.com/video/%s/edit" % res["id"])
    return res["id"]

def publish_puzzle(puzzle):
    done = sum("puzzle" in p for p in load("posted.json"))
    template = list(TEMPLATES)[done % len(TEMPLATES)] if TEMPLATE == "rotate" else TEMPLATE
    out = f"out/{puzzle['id']}-{template}-{SIZE}.mp4"
    made = render(puzzle, out, TIMER, template, SIZE, FORMAT)
    if PREVIEW or SIZE == "facebook" or FORMAT in ("image", "gif"):  # download only
        summary("Ready to download, nothing uploaded: " + ", ".join(made))
        return
    goal, rating = puzzle.get("goal", "Mate in 1"), puzzle.get("rating")
    level = "" if not rating else "Beginner " if rating < 1200 else "Intermediate " if rating < 1800 else "Advanced "
    side = chess.Board(puzzle["fen"]).turn
    if puzzle.get("setup"):
        side = not side
    colour = "White" if side else "Black"
    number = sum("puzzle" in p for p in load("posted.json")) + 1
    name = "Checkmate Challenge" if goal.startswith("Mate") else "Chess Challenge"
    credit = puzzle.get("credit") or ("Puzzle from the Lichess open database (CC0)." if puzzle["id"].startswith("L") else "")
    credit = credit + "\n" if credit else ""
    video = upload(out, f"{TIMER} Second {name}: {goal}, {colour} to move | {level}Puzzle #{number}" + (" #Shorts" if SIZE == "shorts" else ""),
                   f"{colour} to move. {goal}. You have {TIMER} seconds. Comment your first move.\n{credit}#chesspuzzle " + ("#checkmate " if goal.startswith("Mate") else "#chesstactics "),
                   (goal, name, f"{TIMER} second chess challenge"))
    save("posted.json", load("posted.json") + [{"puzzle": puzzle["id"], "video": video, "wide": SIZE == "youtube"}])

def inbox():
    """Upload every file in inbox/: videos as they are, PGN and FEN files as new challenges."""
    files = sorted(f for f in glob.glob("inbox/*") if f.lower().endswith((".mp4", ".webm", ".pgn", ".fen")))
    done = 0
    for path in files:
        try:
            kind = path.lower().rsplit(".", 1)[1]
            if kind == "pgn":
                publish_puzzle(custom.from_pgn(open(path, encoding="utf-8-sig").read()))
            elif kind == "fen":  # line 1: FEN, line 2 (optional): solution moves
                lines = open(path, encoding="utf-8-sig").read().strip().splitlines()
                publish_puzzle(custom.from_fen(lines[0], " ".join(lines[1:])))
            else:
                title = os.path.splitext(os.path.basename(path))[0].replace("_", " ").replace("<", "").replace(">", "")
                video = upload(path, title, "Piece artwork by Cburnett (CC BY-SA 3.0).\n")
                save("posted.json", load("posted.json") + [{"file": os.path.basename(path), "video": video}])
            os.remove(path)
            done += 1
        except (ValueError, IndexError) as error:  # a bad file is set aside so it cannot block later posts
            print(f"::error::{path}: {error}")
            os.replace(path, path + ".error")
    return done

def pick():
    """The next puzzle from the pasted FEN, the chosen website, or puzzles.json."""
    if os.environ.get("FEN", "").strip():
        return custom.from_fen(os.environ["FEN"], os.environ.get("MOVES", ""))
    done = {p.get("puzzle") for p in load("posted.json")}
    mate_only = os.environ.get("CHALLENGE") == "checkmate"
    def wanted(p):
        return p["id"] not in done and (not mate_only or p.get("goal", "Mate").startswith("Mate"))
    if SOURCE == "saved":
        return next((p for p in load("puzzles.json") if wanted(p)), None)
    for attempt in range(1 if SOURCE.endswith("daily") else 5):
        if attempt:
            time.sleep(16)  # random puzzles are cached briefly
        puzzle = sources.fetch(SOURCE)
        if wanted(puzzle):
            return puzzle

def post():
    if not os.environ.get("FEN", "").strip() and inbox():
        return
    puzzle = pick()
    if not puzzle:
        return summary("No new puzzle that matches. Nothing posted.")
    publish_puzzle(puzzle)

def preview():
    """Make the next one without uploading or recording it. Needs no YouTube secrets."""
    global PREVIEW
    PREVIEW = True
    puzzle = pick()
    if not puzzle:
        return summary("No new puzzle that matches.")
    publish_puzzle(puzzle)

def sync():
    """Pull the newest public videos from the channel into videos.json for the website."""
    yt = client()
    channel = yt.channels().list(part="contentDetails", mine=True).execute()
    uploads = channel["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    items = yt.playlistItems().list(part="contentDetails", playlistId=uploads, maxResults=50).execute()
    ids = [i["contentDetails"]["videoId"] for i in items.get("items", [])]
    made = {p["video"]: p for p in load("posted.json")}
    public = []
    if ids:
        for v in yt.videos().list(part="snippet,status", id=",".join(ids)).execute()["items"]:
            if v["status"]["privacyStatus"] != "public":
                continue
            title = v["snippet"]["title"]
            wide = made[v["id"]].get("wide", False) if v["id"] in made else "#shorts" not in title.lower()
            public.append({"id": v["id"], "title": title, "date": v["snippet"].get("publishedAt"), "wide": wide})
    save("videos.json", sorted(public, key=lambda v: v["date"] or "", reverse=True))
    summary(f"Website list updated: {len(public)} public videos.")

if __name__ == "__main__":
    {"post": post, "inbox": inbox, "sync": sync, "preview": preview}[sys.argv[1]]()
