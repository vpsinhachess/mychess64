# MyChess64 video kit

Makes chess challenge videos, images and GIFs, uploads videos to YouTube and lists them on your website.

## 1. Upload to GitHub
Create a **public** repository and add every file, keeping these folders: `.github/workflows/`, `assets/`, `inbox/`.

## 2. Test without YouTube
Actions > **YouTube puzzle Short** > Run workflow > task `preview`. Download `videos` from the finished run.

## 3. Connect YouTube (once)
1. Google Cloud Console: create a project, enable **YouTube Data API v3**, set the OAuth consent screen to **In production**.
2. Create an OAuth client of type **Desktop app** and download it as `client_secret.json`.
3. On a computer: `pip install -r requirements.txt`, then `python get_token.py` and choose your channel.
4. Repository Settings > Secrets and variables > Actions: add the three printed values as secrets. Never upload `client_secret.json`.

## 4. Post
Run workflow with task `post`. Check the private video in YouTube Studio, then make it public.
A scheduled run posts one a day at 12:30 UTC.

## 5. Website
In `videos.html` replace `OWNER/REPO` and add the file to your website. Task `sync` (also part of daily runs)
lists your channel's public videos, newest first (from the latest 50 uploads).

## Options
| Option | Choices | Variable for daily runs |
|---|---|---|
| timer | 10, 20, 30 seconds | `TIMER` |
| challenge | any, checkmate | `CHALLENGE` |
| template | rotate, brand, light, classic, wood, midnight | `TEMPLATE` |
| size | shorts, youtube, facebook (download only) | `SIZE` |
| source | saved, lichess-daily, lichess-random, chesscom-daily, chesscom-random | `SOURCE` |
| format | video, image, gif, all (image and gif are download only) | `FORMAT` |
| fen, moves | paste a position; moves optional for mate in 1 or 2 | |

For daily runs keep `SIZE` as shorts or youtube and `FORMAT` as video or all.
Variable `AUTO_PUBLISH_HOURS` (e.g. 24) makes uploads public after that delay.

## Your own files (`inbox/`)
- `.mp4` or `.webm`: uploaded as is; the file name becomes the title. For videos from
  https://www.mychess64.com/tools/chess-gif-video-maker/
- `.pgn`: a game ending in checkmate, or a puzzle with a FEN header (up to 6 half-moves).
- `.fen`: FEN on line 1, moves on line 2.
- A file that cannot be read is renamed to `.error`.
- With size `facebook` or format `image`/`gif`, PGN and FEN files become downloads and leave the inbox.

## Notes
- `puzzles.json` refills from the Lichess database when fewer than 7 puzzles are left.
- The repository is public, so puzzle answers are visible.
- Chess.com asks for a visible link to its puzzles. Check its terms before earning money from them.
