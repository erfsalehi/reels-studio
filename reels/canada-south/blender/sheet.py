"""Contact sheet with safe-zone guides: python sheet.py <dir> <prefix> <out.jpg>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
d, pre, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
ims = sorted(d.glob(pre + "*.png"))
tiles = []
for p in ims:
    im = Image.open(p).convert("RGB")
    w, h = im.size
    k = h / 1920
    dr = ImageDraw.Draw(im)
    for y in (250, 1420):
        dr.line([(0, y * k), (w, y * k)], fill=(0, 255, 0), width=2)
    for x in (90, 990):
        dr.line([(x * k, 0), (x * k, h)], fill=(0, 255, 0), width=1)
    dr.text((6, 6), p.stem, fill=(255, 0, 255))
    tiles.append(im)
w, h = tiles[0].size
sheet = Image.new("RGB", (w * len(tiles) + 8 * (len(tiles) - 1), h), (30, 30, 30))
for i, t in enumerate(tiles):
    sheet.paste(t, (i * (w + 8), 0))
sheet.save(out, quality=90)
print(out, sheet.size)
