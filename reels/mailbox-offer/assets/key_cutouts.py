"""Chroma-key the generated character frames into transparent PNG cutouts.

Background = pixels that are strongly green AND connected to the image border, so green
inside the character (cash, stickers) is kept. Edges get a soft alpha and green despill.
Run from the studio root: python reels/mailbox-offer/assets/key_cutouts.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

REEL = Path(__file__).resolve().parents[1]
NAMES = ["maya_front", "collector", "maya_back"]


def key(src: Path, dst: Path) -> None:
    rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    greenness = g - np.maximum(r, b)          # bg is ~ +125
    cand = greenness > 60
    lab, _ = ndimage.label(cand)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    # enclosed pockets of pure chroma (between arm and body, inside handles, hair gaps)
    bg |= greenness > 95
    fg = ~bg
    fg = ndimage.binary_opening(fg, iterations=2)          # drop speckles
    lab2, n = ndimage.label(fg)                              # keep the main figure(s) only
    if n > 1:
        sizes = ndimage.sum(fg, lab2, range(1, n + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s > 0.02 * sizes.max()]
        fg = np.isin(lab2, keep)
    # edge band (fg pixels within 2 px of bg): alpha from how green the pixel still is
    edge = fg & ndimage.binary_dilation(~fg, iterations=2)
    soft = np.clip(1 - (greenness - 20) / 80, 0, 1)
    alpha = np.where(edge, soft, fg.astype(np.float32))
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    # despill: clamp green to max(r,b) near edges
    near = ndimage.binary_dilation(~fg, iterations=4)
    g2 = np.where(near, np.minimum(g, np.maximum(r, b) * 1.05 + 8), g)
    out = np.dstack([r, g2, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, "RGBA")
    im = im.crop(im.getbbox())
    im.save(dst)
    print(dst.name, im.size)


if __name__ == "__main__":
    for n in NAMES:
        key(REEL / "frames" / f"{n}.png", REEL / "assets" / "cutouts" / f"{n}.png")
