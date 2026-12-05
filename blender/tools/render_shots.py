"""Render shot scenes in full to renders/<scene>/0001.png ...

blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python blender/tools/render_shots.py -- --reel <reel dir> [--blend <path>] [--scenes shot_01,shot_02] \
    [--quality final|review] [--pct 100]

Render settings are re-applied from the reel's style pack (so output paths always point into this reel).
Prints one line per scene:  SHOT_JSON {"scene": "shot_01", "frames": 75, "dir": "<abs dir>"}
Exits non-zero if any scene fails or writes fewer files than its frame range.
"""
import glob
import json
import os
import sys

import bpy

import reelkit as rk


def main():
    p = rk.paths.parser("Render shot scenes to PNG sequences")
    p.add_argument("--blend")
    p.add_argument("--scenes", help="comma list; default: every shot scene (shot_*)")
    p.add_argument("--quality", choices=rk.render.QUALITIES, default="final")
    p.add_argument("--pct", type=int, default=100)
    a = rk.paths.parse(p)
    reel = os.path.abspath(a.reel) if a.reel else rk.paths.reel_dir()
    blend = os.path.abspath(a.blend or rk.paths.blend_path(reel))
    if not os.path.isfile(blend):
        raise FileNotFoundError(f"no .blend at {blend}")
    bpy.ops.wm.open_mainfile(filepath=blend)
    style = rk.style.load(reel)
    if a.scenes:
        names = [n.strip() for n in a.scenes.split(",") if n.strip()]
    else:
        names = [s.name for s in rk.scene.shot_scenes()] or sorted(s.name for s in bpy.data.scenes if s.name.startswith("shot_"))
    if not names:
        raise RuntimeError(f"no shot scenes in {blend}")
    failed = []
    for name in names:
        sc = bpy.data.scenes.get(name)
        try:
            if sc is None:
                raise KeyError(f"scene '{name}' not in {blend}")
            out = rk.paths.shot_dir(name, reel)
            for old in glob.glob(os.path.join(out, "[0-9][0-9][0-9][0-9].png")):
                os.remove(old)  # a shorter re-render must not leave stale frames behind
            rk.render.apply(sc, style, a.quality, out_dir=out, pct=a.pct)
            files = rk.render.render_animation(sc)
            expected = sc.frame_end - sc.frame_start + 1
            if len(files) != expected:
                raise RuntimeError(f"{name}: wrote {len(files)} frames, expected {expected}")
            print("SHOT_JSON " + json.dumps({"scene": name, "frames": expected, "dir": out}), flush=True)
        except Exception as e:
            print(f"render_shots: {name} failed: {type(e).__name__}: {e}", file=sys.stderr, flush=True)
            failed.append(name)
    if failed:
        print(f"render_shots: failed scenes: {', '.join(failed)}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
