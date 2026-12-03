"""Command. Tiles screenshots into one contact sheet so many slides can be reviewed at once.
Usage: python montage.py <dir> <out.png> [glob]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
pattern = sys.argv[3] if len(sys.argv) > 3 else "s??.png"
files = sorted(glob.glob(os.path.join(d, pattern)))
COLS, W = 3, 960
H = W * 9 // 16
rows = (len(files) + COLS - 1) // COLS
sheet = Image.new("RGB", (COLS * W, rows * H), "black")
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((W, H))
    ImageDraw.Draw(im).text((8, 8), os.path.basename(f), fill="yellow")
    sheet.paste(im, ((i % COLS) * W, (i // COLS) * H))
sheet.save(out)
print(out, len(files), "images")
