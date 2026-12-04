"""Draw a Canadian flag texture (2:1, red-white-red, stylised maple leaf) -> assets/flag_ca.png."""
from pathlib import Path

from PIL import Image, ImageDraw

W, H = 1024, 512
RED, WHITE = (216, 6, 33), (255, 255, 255)
im = Image.new("RGB", (W, H), WHITE)
d = ImageDraw.Draw(im)
d.rectangle([0, 0, W // 4, H], fill=RED)
d.rectangle([W * 3 // 4, 0, W, H], fill=RED)

# Right half of a stylised leaf in unit coords (x right, y up), top tip -> stem.
half = [(0.00, 1.00), (0.14, 0.70), (0.30, 0.80), (0.25, 0.32), (0.50, 0.58), (0.57, 0.44),
        (0.86, 0.50), (0.77, 0.22), (0.90, 0.15), (0.47, -0.20), (0.55, -0.36), (0.05, -0.30),
        (0.05, -0.78)]
pts = half + [(-x, y) for x, y in reversed(half)]
cx, cy, s = W / 2, H / 2 + 8, H * 0.40
d.polygon([(cx + x * s, cy - y * s) for x, y in pts], fill=RED)

out = Path(__file__).resolve().parents[1] / "assets" / "flag_ca.png"
im.save(out)
print(out)
