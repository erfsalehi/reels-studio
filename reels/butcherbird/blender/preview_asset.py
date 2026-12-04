"""Turntable preview of an imported asset: blender -b --factory-startup -P preview_asset.py -- <in.glb> <out_dir>
Renders 4 views (front 3/4, side, back 3/4, front) at 768x768 in EEVEE with a warm key + rim, and prints mesh stats."""
import math
import os
import sys

import bpy
from mathutils import Vector

src, out = sys.argv[sys.argv.index("--") + 1:][:2]
os.makedirs(out, exist_ok=True)
if src.lower().endswith(".blend"):
    bpy.ops.wm.open_mainfile(filepath=src)
else:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
size = hi - lo
print("STATS objects", len(meshes), "tris", tris, "size", tuple(round(v, 3) for v in size),
      "materials", sorted({s.material.name for o in meshes for s in o.material_slots if s.material}))
centre = (lo + hi) / 2
h = max(size)

sc = bpy.context.scene
try:
    sc.render.engine = "BLENDER_EEVEE"
except TypeError:
    sc.render.engine = "BLENDER_EEVEE_NEXT"
sc.render.resolution_x = sc.render.resolution_y = 768
sc.eevee.taa_render_samples = 32
sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("W")
sc.world = w
bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.55, 0.68, 0.85, 1)
bg.inputs["Strength"].default_value = 0.6


def sun(name, rot, col, e):
    L = bpy.data.lights.new(name, "SUN")
    L.color, L.energy, L.angle = col, e, math.radians(4)
    o = bpy.data.objects.new(name, L)
    o.rotation_euler = [math.radians(a) for a in rot]
    sc.collection.objects.link(o)


sun("Key", (55, 0, 40), (1.0, 0.8, 0.6), 4.0)
sun("Rim", (70, 0, 200), (1.0, 0.85, 0.65), 3.0)

cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
sc.collection.objects.link(cam)
cam.data.lens = 60
sc.camera = cam
tgt = bpy.data.objects.new("T", None)
sc.collection.objects.link(tgt)
tgt.location = centre
c = cam.constraints.new("TRACK_TO")
c.target, c.track_axis, c.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
d = h * 2.6
for i, ang in enumerate((-35, -90, 145, 0)):
    a = math.radians(ang)
    cam.location = centre + Vector((math.sin(a) * d, -math.cos(a) * d, h * 0.25))
    sc.render.filepath = os.path.join(out, f"view{i}.png")
    bpy.ops.render.render(write_still=True)
print("PREVIEW done", out)
