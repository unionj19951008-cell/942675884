"""Cut the historical map scans into the crops used by the video.

Run from the project folder:  PYTHONPATH=.tools/py python3 sources/make_crops.py

Reads sources/source/ (fetch_sources.sh). Outputs (sources/crops/):
  <name>.jpg      the scan crop, for direct use ("this is the real map")
  <name>-ink.png  white lines with alpha taken from darkness, so the engine can
                  tint the real map in any ink (graphite / white / cyan)
  ../preview/crops-contact-sheet.jpg  all crops side by side with labels
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent
SRC, OUT, PREV = ROOT / "source", ROOT / "crops", ROOT / "preview"
OUT.mkdir(exist_ok=True)
PREV.mkdir(exist_ok=True)
MAX_W = 2400  # 2.2x the 1080 px frame, enough for slow push-ins

# Boxes are in preview-pixel coordinates (the 1400/1920 px wide previews)
# and are scaled to the full-resolution scan.
CROPS = [
    # name, source file, preview width, (left, top, right, bottom), ink threshold (0 = no ink version)
    ("snow-full", "snow-1854-map-original.jpg", 1400, (0, 0, 1400, 1313), 40),
    ("snow-cluster", "snow-1854-map-original.jpg", 1400, (450, 320, 1110, 900), 40),
    ("snow-pump", "snow-1854-map-original.jpg", 1400, (700, 500, 880, 735), 40),
    ("snow-brewery", "snow-1854-map-original.jpg", 1400, (770, 520, 970, 780), 40),
    ("inquiry-full", "snow-1855-inquiry-map-wellcome.jpg", 1400, (22, 14, 1378, 1290), 0),
    ("inquiry-boundary", "snow-1855-inquiry-map-wellcome.jpg", 1400, (430, 300, 1130, 920), 0),
    ("reynolds-soho-hampstead", "reynolds-1862-london.jpg", 1920, (380, 0, 900, 680), 120),
    ("reynolds-soho", "reynolds-1862-london.jpg", 1920, (560, 375, 940, 875), 0),
    ("daily-table-september", "inquiry-1855-daily-table.jpg", 2537, (1000, 280, 1500, 1310), 60),
    ("john-snow-portrait", "john-snow-1856-portrait-wellcome.jpg", 2609, (0, 0, 2609, 4092), 0),
]


# Landmarks in the same preview coordinates, checked against zoomed crops.
# Written to crops/positions.json as 0-1 fractions inside every crop that contains them.
LANDMARKS = {
    "snow-1854-map-original.jpg": {
        "broad_st_pump": (786, 600),   # the PUMP dot on Broad Street
        "brewery": (898, 596),         # BREWERY block, no death bars
        "workhouse": (680, 465),       # WORK HOUSE block
    },
    "snow-1855-inquiry-map-wellcome.jpg": {
        "broad_st_pump": (797, 597),
    },
    "reynolds-1862-london.jpg": {
        "soho_broad_st": (752, 606),   # approximate: Broad St sits between Great Marlborough St and Berwick St
        "belsize_park": (446, 85),     # Hampstead is just beyond the top edge, north-west of here
    },
}


def ink(img, lo=40):
    """Dark lines -> opaque white, paper -> transparent."""
    g = ImageOps.autocontrast(img.convert("L"), cutoff=1)
    alpha = ImageOps.invert(g).point(lambda v: 0 if v < lo else min(255, int((v - lo) * 255 / (255 - lo))))
    out = Image.new("RGBA", g.size, (255, 255, 255, 0))
    out.putalpha(alpha)
    return out


import json

positions = {}
cache, thumbs = {}, []
for name, src, pw, box, ink_lo in CROPS:
    l, t_, r, b = box
    positions[name] = {
        k: [round((x - l) / (r - l), 4), round((y - t_) / (b - t_), 4)]
        for k, (x, y) in LANDMARKS.get(src, {}).items()
        if l <= x <= r and t_ <= y <= b
    }
    if src not in cache:
        cache[src] = Image.open(SRC / src)
    im = cache[src]
    s = im.width / pw
    c = im.crop(tuple(round(v * s) for v in box))
    if c.width > MAX_W:
        c = c.resize((MAX_W, round(c.height * MAX_W / c.width)), Image.LANCZOS)
    c.save(OUT / f"{name}.jpg", quality=92)
    if ink_lo:
        ink(c, ink_lo).save(OUT / f"{name}-ink.png", optimize=True)
    print(f"{name:26s} {c.width}x{c.height}")
    t = c.convert("RGB")
    t.thumbnail((480, 480))
    dt = ImageDraw.Draw(t)
    for fx, fy in positions[name].values():  # red rings to check landmark positions
        x, y = fx * t.width, fy * t.height
        dt.ellipse((x - 9, y - 9, x + 9, y + 9), outline=(220, 0, 0), width=3)
    thumbs.append((name, t))

(OUT / "positions.json").write_text(json.dumps(positions, indent=2))

# contact sheet
cols, cw, ch = 4, 500, 540
sheet = Image.new("RGB", (cols * cw, ((len(thumbs) + cols - 1) // cols) * ch), "white")
d = ImageDraw.Draw(sheet)
for i, (name, t) in enumerate(thumbs):
    x, y = (i % cols) * cw + 10, (i // cols) * ch + 10
    sheet.paste(t, (x, y))
    d.text((x, y + t.height + 8), name, fill="black")
sheet.save(PREV / "crops-contact-sheet.jpg", quality=88)
