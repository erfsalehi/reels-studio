"""Render review stills: blender -b scene.blend -P review.py -- <outdir> <pct> shot_01:1,90,180 shot_02:200 ..."""
import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:]
outdir, pct = args[0], int(args[1])
os.makedirs(outdir, exist_ok=True)
for spec in args[2:]:
    name, frames = spec.split(":")
    sc = bpy.data.scenes[name]
    sc.render.resolution_percentage = pct
    sc.eevee.taa_render_samples = 16
    for f in frames.split(","):
        sc.frame_set(int(f))
        sc.render.filepath = os.path.join(outdir, f"{name}_{int(f):04d}.png")
        with bpy.context.temp_override(scene=sc):
            bpy.ops.render.render(write_still=True, scene=sc.name)
        print("REVIEW", sc.render.filepath)
