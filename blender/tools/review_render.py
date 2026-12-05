"""Render review stills of one scene.

blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python blender/tools/review_render.py -- --reel <reel dir> [--blend <path>] --scene shot_01 \
    --frames auto|1,40,75 --round 1 [--pct 50] [--samples N]

Writes renders/<scene>/review/r<round>_<frame:04d>.png and prints exactly one line:
    REVIEW_JSON {"files": ["<abs path>", ...]}
"""
import json
import os
import sys

import bpy

import reelkit as rk


def main():
    p = rk.paths.parser("Render review frames of one scene")
    p.add_argument("--blend", help="default: <reel>/blender/scene.blend")
    p.add_argument("--scene", required=True)
    p.add_argument("--frames", default="auto", help="comma list of local frames, or 'auto' (first, middle, last)")
    p.add_argument("--round", type=int, default=1)
    p.add_argument("--pct", type=int, default=50)
    p.add_argument("--samples", type=int)
    a = rk.paths.parse(p)
    reel = os.path.abspath(a.reel) if a.reel else rk.paths.reel_dir()
    blend = os.path.abspath(a.blend or rk.paths.blend_path(reel))
    if not os.path.isfile(blend):
        raise FileNotFoundError(f"no .blend at {blend}")
    bpy.ops.wm.open_mainfile(filepath=blend)
    sc = bpy.data.scenes.get(a.scene)
    if sc is None:
        raise KeyError(f"scene '{a.scene}' not in {blend} (have: {', '.join(s.name for s in bpy.data.scenes)})")
    frames = None if a.frames == "auto" else [int(x) for x in a.frames.split(",") if x.strip()]
    files = rk.review.render_frames(sc, frames, a.round, a.pct, a.samples, reel=reel)
    print("REVIEW_JSON " + json.dumps({"files": files}))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"review_render failed: {type(e).__name__}: {e}", file=sys.stderr)
        raise
