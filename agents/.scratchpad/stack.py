"""Command. Stacks images vertically into one file. Usage: stack.py a.png b.png ... out.png"""
import sys
from PIL import Image

paths, out = sys.argv[1:-1], sys.argv[-1]
images = [Image.open(p) for p in paths]
sheet = Image.new("RGB", (max(i.width for i in images), sum(i.height for i in images)))
y = 0
for image in images:
    sheet.paste(image, (0, y))
    y += image.height
sheet.save(out)
