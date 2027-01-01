"""Turn one puzzle into an MP4. Usage: python make_short.py p001 [seconds] [template] [size]"""
import json, os, subprocess, sys, tempfile
import chess
from PIL import Image, ImageDraw, ImageFont

SITE = "mychess64.com"
FONTS = "/usr/share/fonts/truetype/dejavu/"
HERE = os.path.dirname(os.path.abspath(__file__))
GLYPH = {1: "\u265f", 2: "\u265e", 3: "\u265d", 4: "\u265c", 5: "\u265b", 6: "\u265a"}

# background (top, bottom), text, accent, light square, dark square, last-move highlight
TEMPLATES = {
    "brand":    ("#0a1f55", "#061130", "#ffffff", "#ffb319", "#e8f1ff", "#2f7ae5", "#ffd34d"),
    "light":    ("#ffffff", "#dce9ff", "#0b1d36", "#0a6cf0", "#eef4ff", "#6c9ad8", "#ffc933"),
    "classic":  ("#14231d", "#14231d", "#ffffff", "#f6e669", "#eeeed2", "#769656", "#f6e669"),
    "wood":     ("#4a2c17", "#24130a", "#fff4e0", "#ffc15e", "#f0d9b5", "#b58863", "#f7e06e"),
    "midnight": ("#050505", "#1b1033", "#ffffff", "#00e5ff", "#d9d4ee", "#6d5aa8", "#00e5ff"),
}
# canvas, board corner and square, then positions: logo (centre x, top, width),
# headline (x, y, max width), clock (x, y, radius), bar (x, y, width), footer and site (x, y)
SIZES = {
    "shorts":   dict(canvas=(1080, 1920), board=(36, 450), sq=126, logo=(540, 24, 460),
                     hook=(540, 268, 1000), clock=(540, 372, 62), bar=(36, 1490, 1008),
                     foot=(540, 1580), site=(540, 1700)),
    "youtube":  dict(canvas=(1920, 1080), board=(36, 36), sq=126, logo=(1482, 50, 620),
                     hook=(1482, 390, 800), clock=(1482, 570, 100), bar=(1112, 720, 740),
                     foot=(1482, 830), site=(1482, 990)),
    "facebook": dict(canvas=(1080, 1350), board=(92, 250), sq=112, logo=(540, 14, 340),
                     hook=(540, 205, 1000), clock=(964, 90, 62), bar=(92, 1166, 896),
                     foot=(540, 1232), site=(540, 1305)),
}

def font(size, bold=True):
    return ImageFont.truetype(FONTS + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), size)

def fitted(d, xy, text, size, width, fill):
    while d.textlength(text, font=font(size)) > width:
        size -= 2
    d.text(xy, text, font=font(size), fill=fill, anchor="mm")

def frame(board, flip, heading, footer, template, size, last=None, bar=0, clock=None):
    top, bottom, ink, accent, light, dark, mark = TEMPLATES[template]
    L = SIZES[size]
    w, h = L["canvas"]
    mask = Image.linear_gradient("L").resize((w, h))
    img = Image.composite(Image.new("RGB", (w, h), bottom), Image.new("RGB", (w, h), top), mask)
    d = ImageDraw.Draw(img)

    cx, y, lw = L["logo"]  # logo on a white card so it reads on every background
    logo = Image.open(os.path.join(HERE, "assets", "logo.png"))
    logo = logo.resize((lw, round(lw * logo.height / logo.width)))
    d.rounded_rectangle([cx - lw // 2 - 14, y, cx + lw // 2 + 14, y + logo.height + 16], 22, fill="white")
    img.paste(logo, (cx - lw // 2, y + 8))

    hx, hy, hw = L["hook"]
    fitted(d, (hx, hy), heading, 60, hw, ink)
    if clock is not None:
        x, y, r = L["clock"]
        d.ellipse([x - r, y - r, x + r, y + r], outline=accent, width=8)
        d.text((x, y), str(clock), font=font(r), fill=ink, anchor="mm")

    x0, y0 = L["board"]
    sqs = L["sq"]
    for sq in chess.SQUARES:
        f, r = chess.square_file(sq), chess.square_rank(sq)
        col, row = (7 - f, r) if flip else (f, 7 - r)
        x, y = x0 + col * sqs, y0 + row * sqs
        colour = light if (f + r) % 2 else dark
        if last and sq in (last.from_square, last.to_square):
            colour = mark
        d.rectangle([x, y, x + sqs - 1, y + sqs - 1], fill=colour)
        p = board.piece_at(sq)
        if p:
            d.text((x + sqs / 2, y + sqs / 2), GLYPH[p.piece_type], font=font(int(sqs * .82), False),
                   anchor="mm", fill="white" if p.color else "black",
                   stroke_width=3, stroke_fill="black" if p.color else "white")
    if bar:
        x, y, bw = L["bar"]
        d.rounded_rectangle([x, y, x + int(bw * bar), y + 24], 12, fill=accent)
    fitted(d, L["foot"], footer, 56, hw, accent)
    d.text(L["site"], SITE, font=font(40), fill=ink, anchor="mm")
    return img

def render(puzzle, out, timer=10, template="brand", size="shorts", fmt="video"):
    """fmt: video, image, gif or all. Returns the files written."""
    board = chess.Board(puzzle["fen"])
    if not board.is_valid():
        raise ValueError(f"{puzzle['id']}: invalid position")
    last = None
    if puzzle.get("setup"):
        last = board.parse_uci(puzzle["setup"])
        board.push(last)
    flip = board.turn == chess.BLACK
    side = "White" if board.turn else "Black"
    goal = puzzle.get("goal", "Mate in 1")
    style = (template, size)
    hook = f"{timer} second challenge: {goal}"
    frames = [(frame(board, flip, hook, f"{side} to move", *style, last, n / timer, n), 1)
              for n in range(timer, 0, -1)]
    for san in puzzle["moves"]:
        last = board.parse_san(san)  # raises on an illegal move
        board.push(last)
        frames.append((frame(board, flip, "Solution", san, *style, last), 2))
    if puzzle["moves"][-1].endswith("#") and not board.is_checkmate():
        raise ValueError(f"{puzzle['id']}: marked as mate but is not")
    # the last screen carries the credit when the source asks for one
    closing = f"Puzzle: {puzzle['source']}" if puzzle.get("source") else "Comment your first move"
    frames.append((frame(board, flip, "Did you get it?", closing, *style, last), 3))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    base, made = os.path.splitext(out)[0], []
    if fmt in ("image", "all"):  # the question and the answer as two pictures
        for name, (img, _) in (("puzzle", frames[0]), ("solution", frames[-1])):
            img.save(f"{base}-{name}.png")
            made.append(f"{base}-{name}.png")
    if fmt in ("gif", "all"):  # half size keeps the file small
        small = [img.resize((img.width // 2, img.height // 2)) for img, _ in frames]
        small[0].save(base + ".gif", save_all=True, append_images=small[1:], loop=0,
                      duration=[seconds * 1000 for _, seconds in frames])
        made.append(base + ".gif")
    if fmt in ("video", "all"):
        save_video(frames, out, timer)
        made.append(out)
    return made

def save_video(frames, out, timer):
    with tempfile.TemporaryDirectory() as tmp:
        n = 0
        for img, seconds in frames:
            for _ in range(seconds):
                img.save(os.path.join(tmp, f"{n:03}.png"))
                n += 1
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "1",
            "-i", os.path.join(tmp, "%03d.png"), "-f", "lavfi", "-i",
            # one short tick for each second of the countdown
            f"aevalsrc='0.25*sin(2*PI*1000*t)*lt(t,{timer})*lt(mod(t,1),0.06)':s=44100",
            "-shortest", "-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", out], check=True)

if __name__ == "__main__":
    puzzles = {p["id"]: p for p in json.load(open("puzzles.json"))}
    a = sys.argv[1:] + [None] * 3
    render(puzzles[a[0]], f"out/{a[0]}.mp4", int(a[1] or 10), a[2] or "brand", a[3] or "shorts")
