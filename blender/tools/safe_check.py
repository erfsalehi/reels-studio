"""Report key subjects (objects marked with reelkit.safe.mark) that leave the safe zone.

blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python blender/tools/safe_check.py -- --reel <reel dir> [--blend <path>] [--scenes a,b] [--objects A,B] [--margin 0]

Prints one line per scene:
    SAFE_JSON {"scene": "shot_01", "ok": false, "outside": [{"frame": 5, "object": "Ball", "box": [x0, y0, x1, y1]}, ...]}
box is in px on the 1080x1920 frame (null = behind the camera). Exit code is 0 even when objects are outside:
this is a report, not a gate.
"""
import json
import os

import bpy

import reelkit as rk


def main():
    p = rk.paths.parser("Safe-zone report")
    p.add_argument("--blend")
    p.add_argument("--scenes")
    p.add_argument("--objects", help="comma list of object names; default: objects marked as subjects")
    p.add_argument("--margin", type=float, default=0.0)
    a = rk.paths.parse(p)
    reel = os.path.abspath(a.reel) if a.reel else rk.paths.reel_dir()
    blend = os.path.abspath(a.blend or rk.paths.blend_path(reel))
    bpy.ops.wm.open_mainfile(filepath=blend)
    names = a.scenes.split(",") if a.scenes else [s.name for s in rk.scene.shot_scenes()]
    for name in names:
        sc = bpy.data.scenes[name]
        objs = [sc.objects[n] for n in a.objects.split(",") if n in sc.objects] if a.objects else None
        bad = rk.safe.check_scene(sc, objects=objs, margin=a.margin)
        print("SAFE_JSON " + json.dumps({
            "scene": name, "ok": not bad,
            "outside": [{"frame": f, "object": o, "box": list(b) if b else None} for f, o, b in bad],
        }))


if __name__ == "__main__":
    main()
