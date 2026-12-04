"""first-look: three toon shapes drop onto pedestals, hop, and group-hop. 8 s, 1080x1920, 30 fps.

Run headless:  blender -b --factory-startup --python build_scene.py -- <out.blend>
Toon shading is applied afterwards with blender-stylized-npr/scripts/toon_setup.py.
"""
import math
import sys

import bmesh
import bpy
from bpy_extras import anim_utils
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1]
FPS, END = 30, 240


def lin(hex_rgb):
    """sRGB hex -> linear RGBA for Principled inputs."""
    c = [int(hex_rgb[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def material(name, hex_rgb, rough=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = lin(hex_rgb)
    bsdf.inputs["Roughness"].default_value = rough
    return m


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_obj(name, build, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    ob = link(bpy.data.objects.new(name, me))
    if mat:
        me.materials.append(mat)
    return ob


# ---------------- scene ----------------
sc = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
sc.frame_start, sc.frame_end = 1, END
sc.render.fps = FPS
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 100
try:
    sc.render.engine = "BLENDER_EEVEE"
except TypeError as e:
    print("engine enum:", e)
sc.eevee.taa_render_samples = 32
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"

BACK = "F1E6FF"  # lilac backdrop
world = bpy.data.worlds.new("World")
sc.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = lin(BACK)
# Low ambient: with toon "scene" lighting, strong ambient lifts shadowed areas over the lit threshold
# and the whole frame goes flat. The backdrop fills the view, so the world is only seen as light.
bg.inputs["Strength"].default_value = 0.12

# Cyclorama: floor -> curved cove -> wall, extruded along X.
def cyc(bm, r=3.0, y0=-14.0, y1=3.0, top=16.0, half=18.0, seg=16):
    prof = [(y0, 0.0), (y1, 0.0)]
    for i in range(1, seg + 1):
        a = (math.pi / 2) * i / seg
        prof.append((y1 + r * math.sin(a), r - r * math.cos(a)))
    prof.append((y1 + r, top))
    left = [bm.verts.new((-half, y, z)) for y, z in prof]
    right = [bm.verts.new((half, y, z)) for y, z in prof]
    for i in range(len(prof) - 1):
        bm.faces.new((left[i], left[i + 1], right[i + 1], right[i]))


mesh_obj("Backdrop", cyc, material("M_Backdrop", BACK, 0.9))

# Pedestals: (name, x, y, height, colour)
# Triangle composition: tall pedestal at the back, two in front, so the cast fills the 9:16 frame vertically.
PEDS = [("Ped_L", -0.95, -0.1, 0.75, "FFFFFF"), ("Ped_M", 0.0, 0.9, 1.8, "FFFFFF"), ("Ped_R", 0.95, 0.15, 1.1, "FFFFFF")]
ped_mat = material("M_Pedestal", "FBF7FF", 0.6)
for name, x, y, h, _ in PEDS:
    def cyl(bm, h=h):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.5, radius2=0.5, depth=h)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    ob = mesh_obj(name, cyl, ped_mat, smooth=False)
    ob.location = (x, y, 0)
    bev = ob.modifiers.new("Bevel", "BEVEL")
    bev.width, bev.segments = 0.04, 3


# Heroes (origin at the bottom so squash keeps them on the pedestal)
def ball(bm):
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=0.45)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.45))


def box(bm):
    bmesh.ops.create_cube(bm, size=0.8)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.4))


def donut(bm):
    R, r, U, V = 0.36, 0.16, 48, 24
    rows = []
    for i in range(U):
        a = 2 * math.pi * i / U
        ring = []
        for j in range(V):
            b = 2 * math.pi * j / V
            # torus standing upright in the XZ plane, facing the camera (-Y)
            x = (R + r * math.cos(b)) * math.cos(a)
            z = (R + r * math.cos(b)) * math.sin(a) + R + r
            y = r * math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        rows.append(ring)
    for i in range(U):
        for j in range(V):
            bm.faces.new((rows[i][j], rows[(i + 1) % U][j], rows[(i + 1) % U][(j + 1) % V], rows[i][(j + 1) % V]))


heroes = {
    "Ball": (ball, "FF6B6B", 0),
    "Box": (box, "2EC4B6", 2),
    "Donut": (donut, "FFC23C", 1),
}
# hero -> pedestal index: Ball on L, Donut on M (back, tallest), Box on R
eye_mat = material("M_Eye", "1B1424", 0.3)
H = {}
for name, (fn, col, pi) in heroes.items():
    ob = mesh_obj(name, fn, material(f"M_{name}", col, 0.45))
    _, px, py, ph, _ = PEDS[pi]
    ob.location = (px, py, ph)
    H[name] = (ob, ph)
    if name == "Box":
        bev = ob.modifiers.new("Bevel", "BEVEL")
        bev.width, bev.segments = 0.14, 5
    # Eyes, parented so they squash with the body
    eye_z = {"Ball": 0.55, "Box": 0.5, "Donut": 0.98}[name]
    eye_y = {"Ball": -0.43, "Box": -0.41, "Donut": -0.15}[name]
    spread = {"Ball": 0.13, "Box": 0.15, "Donut": 0.12}[name]
    for side in (-1, 1):
        def eye(bm):
            bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=0.055)
        e = mesh_obj(f"{name}_Eye{'L' if side < 0 else 'R'}", eye, eye_mat)
        e.scale = (1.0, 0.55, 1.35)
        e.parent = ob
        e.location = (side * spread, eye_y, eye_z)

# ---------------- animation ----------------
def key(ob, f, z=None, s=None, rz=None):
    if z is not None:
        ob.location.z = z
        ob.keyframe_insert("location", index=2, frame=f)
    if s is not None:
        k = 1 / math.sqrt(s)
        ob.scale = (k, k, s)
        ob.keyframe_insert("scale", frame=f)
    if rz is not None:
        ob.rotation_euler.z = rz
        ob.keyframe_insert("rotation_euler", index=2, frame=f)


def set_interp(ob, frames, interp, easing="AUTO"):
    ad = ob.animation_data
    cb = anim_utils.action_ensure_channelbag_for_slot(ad.action, ad.action_slot)
    for fc in cb.fcurves:
        for kp in fc.keyframe_points:
            if int(round(kp.co.x)) in frames:
                kp.interpolation = interp
                kp.easing = easing


def drop(ob, ped_h, start, land, hold_from=1):
    """Fall from above with stretch, squash on impact, small rebound, settle."""
    top = ped_h + 6.0
    if start > hold_from:
        key(ob, hold_from, z=top, s=1.0)
    key(ob, start, z=top, s=1.18)
    key(ob, land - 1, z=ped_h + 0.05, s=1.22)
    key(ob, land + 2, z=ped_h, s=0.62)
    key(ob, land + 7, z=ped_h + 0.32, s=1.1)
    key(ob, land + 12, z=ped_h, s=0.88)
    key(ob, land + 17, z=ped_h, s=1.0)
    set_interp(ob, {start}, "QUAD", "EASE_IN")      # gravity: accelerate into the landing
    set_interp(ob, {land - 1}, "LINEAR")             # impact is instant


def hop(ob, ped_h, f0, height=0.9, spin=0.0, base_rz=0.0):
    """Anticipation squash, jump (optionally spinning), land, settle."""
    key(ob, f0, z=ped_h, s=1.0, rz=base_rz)
    key(ob, f0 + 5, z=ped_h, s=0.7, rz=base_rz)                  # anticipation
    key(ob, f0 + 9, z=ped_h + height * 0.6, s=1.2)
    key(ob, f0 + 15, z=ped_h + height, s=1.0)                    # apex
    key(ob, f0 + 21, z=ped_h + 0.05, s=1.15, rz=base_rz + spin)
    key(ob, f0 + 24, z=ped_h, s=0.7)
    key(ob, f0 + 30, z=ped_h, s=1.0)
    set_interp(ob, {f0 + 9}, "QUAD", "EASE_OUT")                 # decelerate to apex
    set_interp(ob, {f0 + 15}, "QUAD", "EASE_IN")                 # accelerate down


ball_ob, ball_h = H["Ball"]
box_ob, box_h = H["Box"]
don_ob, don_h = H["Donut"]

# Hook: the ball is already falling on frame 1.
ball_ob.location.z = ball_h + 3.2
key(ball_ob, 1, z=ball_h + 3.2, s=1.18)
key(ball_ob, 10, z=ball_h + 0.05, s=1.22)
key(ball_ob, 13, z=ball_h, s=0.62)
key(ball_ob, 18, z=ball_h + 0.32, s=1.1)
key(ball_ob, 23, z=ball_h, s=0.88)
key(ball_ob, 28, z=ball_h, s=1.0)
set_interp(ball_ob, {1}, "QUAD", "EASE_IN")
set_interp(ball_ob, {10}, "LINEAR")

drop(box_ob, box_h, 16, 27)
drop(don_ob, don_h, 32, 43)

# Solo beats so something changes every ~1.5 s
hop(box_ob, box_h, 70, height=1.0, spin=2 * math.pi)        # cube flip-spin
hop(ball_ob, ball_h, 108, height=1.3)                       # ball big hop
# Donut spins on its pedestal like a coin
key(don_ob, 140, rz=0.0)
key(don_ob, 172, rz=2 * math.pi)
set_interp(don_ob, {140}, "SINE", "EASE_IN_OUT")
# Group hop at the end: loops back to a calm frame
for i, (ob, h) in enumerate(((ball_ob, ball_h), (don_ob, don_h), (box_ob, box_h))):
    hop(ob, h, 196 + i * 3, height=0.8, base_rz=ob.rotation_euler.z)

# ---------------- camera ----------------
aim = link(bpy.data.objects.new("Aim", None))
aim.location = (0, 0.35, 1.55)
pivot = link(bpy.data.objects.new("CamPivot", None))
pivot.location = (0, 0.35, 0)
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 50
cam = link(bpy.data.objects.new("Cam", cam_data))
cam.parent = pivot
sc.camera = cam
trk = cam.constraints.new("TRACK_TO")
trk.target, trk.track_axis, trk.up_axis = aim, "TRACK_NEGATIVE_Z", "UP_Y"
cam.location = (0, -8.4, 2.4)
cam.keyframe_insert("location", frame=1)
cam.location = (0, -7.5, 2.1)
cam.keyframe_insert("location", frame=END)
pivot.rotation_euler.z = math.radians(-10)
pivot.keyframe_insert("rotation_euler", index=2, frame=1)
pivot.rotation_euler.z = math.radians(10)
pivot.keyframe_insert("rotation_euler", index=2, frame=END)

# ---------------- light ----------------
sun_data = bpy.data.lights.new("Key", "SUN")
sun_data.energy = 4.0
sun_data.angle = math.radians(3)
if hasattr(sun_data, "shadow_maximum_resolution"):   # finer shadow map = no stair-stepping on band edges
    sun_data.shadow_maximum_resolution = 0.0005
sun = link(bpy.data.objects.new("Key", sun_data))
sun.rotation_euler = (math.radians(48), math.radians(-12), math.radians(-38))

sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SAVED", OUT, "objects:", len(bpy.data.objects))
