"""Render review keyframes: blender -b scene.blend --python review.py -- <outdir> <round> <pct> f1 f2 ..."""
import sys, time, bpy
a = sys.argv[sys.argv.index("--") + 1:]
out, rnd, pct, frames = a[0], a[1], int(a[2]), [int(x) for x in a[3:]]
sc = bpy.context.scene
sc.render.resolution_percentage = pct
for f in frames:
    t = time.time()
    sc.frame_set(f)
    sc.render.filepath = f"{out}/{rnd}_{f:04d}.png"
    bpy.ops.render.render(write_still=True)
    print(f"REVIEW frame {f} {time.time() - t:.1f}s")
