"""Render review stills: blender -b scene.blend -P review.py -- <outdir> <pct> <samples> f1,f2,..."""
import os, sys, time
import bpy
a = sys.argv[sys.argv.index("--") + 1:]
outdir, pct, spp = a[0], int(a[1]), int(a[2])
os.makedirs(outdir, exist_ok=True)
sc = bpy.context.scene
sc.render.resolution_percentage = pct
sc.eevee.taa_render_samples = spp
for f in a[3].split(","):
    t = time.time()
    sc.frame_set(int(f))
    sc.render.filepath = os.path.join(outdir, f"f{int(f):04d}.png")
    bpy.ops.render.render(write_still=True)
    print("REVIEW", sc.render.filepath, sc.camera.name, round(time.time() - t, 1), "s")
