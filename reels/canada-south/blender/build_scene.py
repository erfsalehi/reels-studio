"""canada-south: 'If you go south from Detroit you hit Canada'. 42.5 s, 1080x1920, 30 fps, 5 shots.

Run headless:  blender -b --factory-startup --python-exit-code 1 --python build_scene.py -- <out.blend>

Every scene shares ONE global timeline (shot_02 starts at frame 190, etc.), so animation on shared
data (Canada turning red, lakes popping in, the border twisting) stays continuous across cuts.
Renders land in renders/shot_XX/<global frame>.png and are renumbered from 0001 before the edit.

Two maps, both built from real lon/lat:
  DetailMap  - Detroit River region, 1 unit = 1 km, origin at the river by downtown Detroit.
  Schematic  - US/Canada border coast to coast, 1 unit = 1 degree of latitude, origin at Windsor.
"""
import math
import os
import random
import sys

import bmesh
import bpy

OUT = sys.argv[sys.argv.index("--") + 1]
REEL = os.path.dirname(os.path.dirname(OUT))
FONT = bpy.data.fonts.load("C:/Windows/Fonts/seguibl.ttf")
FPS = 30


def F(t):
    """VO time (s) -> global frame."""
    return int(round(t * FPS)) + 1


SHOTS = [("shot_01", 1, 189), ("shot_02", 190, 459), ("shot_03", 460, 787),
         ("shot_04", 788, 946), ("shot_05", 947, 1275)]


# ---------------------------------------------------------------- projections
def DX(lon):
    return (lon + 83.04) * 82.1


def DY(lat):
    return (lat - 42.325) * 111.0


def D(pts):
    return [(DX(lo), DY(la)) for lo, la in pts]


def SX(lon):
    return (lon + 83.04) * 0.74


def SY(lat):
    return lat - 42.3


def S(pts):
    return [(SX(lo), SY(la)) for lo, la in pts]


# ---------------------------------------------------------------- materials
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


def _nt(m):
    if m.node_tree is None:
        m.use_nodes = True
    return m.node_tree


def sk_(socks, ident):
    return next(x for x in socks if x.identifier == ident)


def bsdf_of(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def mat(name, hexc, rough=0.75, emit=0.0, spec=0.25):
    m = bpy.data.materials.new(name)
    _nt(m)
    b = bsdf_of(m)
    b.inputs["Base Color"].default_value = lin(hexc)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if emit:
        b.inputs["Emission Color"].default_value = lin(hexc)
        b.inputs["Emission Strength"].default_value = emit
    return m


def land_mat(name, hex_a, hex_b=None, noise_scale=0.25):
    """Flat map colour with a faint paper-like noise. hex_b: colour it can be blended to (keyed 'Blend')."""
    m = bpy.data.materials.new(name)
    nt = _nt(m)
    b = bsdf_of(m)
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Specular IOR Level"].default_value = 0.15
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = noise_scale
    nz.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 0.9
    mr.inputs["To Max"].default_value = 1.06
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    sk_(mix.inputs, "A_Color").default_value = lin(hex_a)
    sk_(mix.inputs, "B_Color").default_value = lin(hex_b or hex_a)
    sk_(mix.inputs, "Factor_Float").default_value = 0.0
    mix.name = "Blend"
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    sk_(mul.inputs, "Factor_Float").default_value = 1.0
    nt.links.new(sk_(mix.outputs, "Result_Color"), sk_(mul.inputs, "A_Color"))
    nt.links.new(mr.outputs["Result"], sk_(mul.inputs, "B_Color"))
    nt.links.new(sk_(mul.outputs, "Result_Color"), b.inputs["Base Color"])
    return m


def key_blend(m, f, v):
    n = m.node_tree.nodes["Blend"]
    sk_(n.inputs, "Factor_Float").default_value = v
    sk_(n.inputs, "Factor_Float").keyframe_insert("default_value", frame=f)


def key_color(m, f, hexc, emit=None):
    b = bsdf_of(m)
    b.inputs["Base Color"].default_value = lin(hexc)
    b.inputs["Base Color"].keyframe_insert("default_value", frame=f)
    if emit is not None:
        b.inputs["Emission Color"].default_value = lin(hexc)
        b.inputs["Emission Color"].keyframe_insert("default_value", frame=f)
        b.inputs["Emission Strength"].default_value = emit
        b.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)


CREAM, CREAM2 = "F4ECDC", "EADFC8"
RED, RED_DARK = "D9343F", "C22A35"
NAVY, WHITE, YELLOW, WATER = "14213D", "FFFFFF", "FFD23F", "2D7DD2"

M_US = land_mat("M_US_Land", CREAM)
M_CA = land_mat("M_CA_Land", CREAM2, RED)       # turns red at "...is Canada"
M_WATER = mat("M_Water", WATER, rough=0.55, spec=0.25)
M_WATER_GLOSS = mat("M_WaterGloss", "2F78C4", rough=0.12, spec=0.7)
M_ROAD = mat("M_Road", "FFFFFF", 0.8, emit=0.05)
M_GRID = mat("M_Grid", NAVY, 0.8)
M_PAVE = mat("M_Paving", "B9B2A6", 0.9)
M_TREE = mat("M_Tree", "4F8A3C", 0.9)
M_TRUNK = mat("M_Trunk", "5B4636", 0.9)
M_NAVY = mat("M_Navy", NAVY, 0.6)
M_WHITE = mat("M_White", WHITE, 0.6, emit=0.15)
M_YELLOW = mat("M_Yellow", YELLOW, 0.5, emit=0.9)
M_GLOW = mat("M_Glow", YELLOW, 0.4, emit=2.5)
M_PIN_US = mat("M_PinUS", "2456C8", 0.35, spec=0.6)
M_PIN_CA = mat("M_PinCA", "E01E37", 0.35, spec=0.6)
M_LINE = mat("M_StateLine", "A89F8A", 0.8)
def building_mat(name, wall, glass):
    """Wall colour with a window grid (brick texture in object space, units = km)."""
    m = mat(name, wall, 0.6)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = 140.0
    br.inputs["Mortar Size"].default_value = 0.09
    br.inputs["Brick Width"].default_value = 0.6
    br.inputs["Row Height"].default_value = 0.4
    br.inputs["Color1"].default_value = lin(glass)
    br.inputs["Color2"].default_value = lin(glass)
    br.inputs["Mortar"].default_value = lin(wall)
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], bsdf_of(m).inputs["Base Color"])
    return m


M_DET_BLD = building_mat("M_DetroitBuildings", "C9D3DE", "4A6488")
M_WIN_BLD = building_mat("M_WindsorBuildings", "EFE3D2", "6D7F99")
M_RENCEN = mat("M_RenCen", "3E5470", 0.18, spec=0.9)
M_STEEL = mat("M_Steel", "3C4655", 0.5)

# ---------------------------------------------------------------- mesh helpers


def area2(pts):
    return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1]
               for i in range(len(pts)))


def prism_mesh(name, pts, z0, z1, origin=(0.0, 0.0)):
    if area2(pts) < 0:
        pts = pts[::-1]
    ox, oy = origin
    bm = bmesh.new()
    top = [bm.verts.new((x - ox, y - oy, z1)) for x, y in pts]
    bot = [bm.verts.new((x - ox, y - oy, z0)) for x, y in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def obj(name, data, coll, mats=(), loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, data)
    coll.objects.link(ob)
    for m in mats:
        data.materials.append(m)
    ob.location = loc
    return ob


def prism(name, pts, z0, z1, coll, m, centered=False):
    o = (0.0, 0.0)
    if centered:
        o = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    ob = obj(name, prism_mesh(name, pts, z0, z1, o), coll, [m])
    ob.location = (o[0], o[1], 0)
    return ob


def ribbon(pts, widths):
    if not isinstance(widths, (list, tuple)):
        widths = [widths] * len(pts)
    L, R = [], []
    last = (1.0, 0.0)
    for i, (x, y) in enumerate(pts):
        ds = []
        if i > 0:
            ds.append((x - pts[i - 1][0], y - pts[i - 1][1]))
        if i < len(pts) - 1:
            ds.append((pts[i + 1][0] - x, pts[i + 1][1] - y))
        tx = ty = 0.0
        for dx, dy in ds:
            ln = math.hypot(dx, dy)
            if ln > 1e-9:
                tx, ty = tx + dx / ln, ty + dy / ln
        ln = math.hypot(tx, ty)
        if ln < 1e-9:
            tx, ty = last
        else:
            tx, ty = tx / ln, ty / ln
            last = (tx, ty)
        nx, ny = -ty, tx
        w = widths[i] / 2
        L.append((x + nx * w, y + ny * w))
        R.append((x - nx * w, y - ny * w))
    return L + R[::-1]


def box(name, coll, m, size, loc):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, size[2] / 2), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return obj(name, me, coll, [m], loc)


def cylinder(name, coll, m, r, h, loc, seg=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = abs(p.normal.z) < 0.5
    return obj(name, me, coll, [m], loc)


def label(name, body, size, x, y, coll, m, z=None, align="CENTER", rz=0.0, extrude=None):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = FONT
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.space_line = 0.85
    cu.extrude = size * 0.05 if extrude is None else extrude
    cu.materials.append(m)
    ob = bpy.data.objects.new(name, cu)
    coll.objects.link(ob)
    ob.location = (x, y, size * 0.12 if z is None else z)
    ob.rotation_euler.z = rz
    return ob


def pin(name, coll, m, h, x, y):
    """Map pin: tip at the origin, head on top. White dot child."""
    r = h * 0.26
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.0005 * h, radius2=r * 0.62, depth=h - r)
    bmesh.ops.translate(bm, vec=(0, 0, (h - r) / 2), verts=bm.verts)
    sph = bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r)
    bmesh.ops.translate(bm, vec=(0, 0, h - r * 0.6), verts=sph["verts"])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = obj(name, me, coll, [m], (x, y, 0))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r * 0.42)
    me2 = bpy.data.meshes.new(name + "_dot")
    bm.to_mesh(me2)
    bm.free()
    me2.shade_smooth()
    dot = obj(name + "_Dot", me2, coll, [M_WHITE], (0, 0, h - r * 0.6 + r * 0.72))
    dot.parent = ob
    return ob


# ---------------------------------------------------------------- animation helpers
def kloc(ob, f, **axes):
    for ax, v in axes.items():
        i = "xyz".index(ax)
        ob.location[i] = v
        ob.keyframe_insert("location", index=i, frame=f)


def kscale(ob, f, s):
    ob.scale = s if isinstance(s, (tuple, list)) else (s, s, s)
    ob.keyframe_insert("scale", frame=f)


def pop(ob, f, s=1.0, dur=9):
    kscale(ob, f, 0.001)
    kscale(ob, f + int(dur * 0.6), s * 1.18)
    kscale(ob, f + dur, s)


def pulse(ob, f, s=1.0, amt=1.22):
    kscale(ob, f, s)
    kscale(ob, f + 5, s * amt)
    kscale(ob, f + 13, s)


def drop(ob, f, h):
    """Pin falls in from 3h above, squashes on landing, settles."""
    kscale(ob, f - 1, 0.001)
    kscale(ob, f, (0.85, 0.85, 1.2))
    kloc(ob, f, z=h * 3.0)
    kloc(ob, f + 7, z=0.0)
    kscale(ob, f + 7, (0.85, 0.85, 1.2))
    kscale(ob, f + 9, (1.25, 1.25, 0.72))
    kloc(ob, f + 12, z=h * 0.18)
    kscale(ob, f + 12, (0.95, 0.95, 1.06))
    kloc(ob, f + 16, z=0.0)
    kscale(ob, f + 18, 1.0)


def cam_key(cam, f, cx, cy, d, tilt=25.0, lens=None):
    t = math.radians(tilt)
    cam.location = (cx, cy - d * math.sin(t), d * math.cos(t))
    cam.rotation_euler = (t, 0.0, 0.0)
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
    if lens:
        cam.data.lens = lens
        cam.data.keyframe_insert("lens", frame=f)


def new_cam(name, coll, lens=30.0, clip=(0.3, 3000.0)):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = "AUTO"
    cd.clip_start, cd.clip_end = clip
    return obj(name, cd, coll)


def compass(cam, coll, lens=30.0, px=912):
    """North arrow pinned to the top-right of the frame (inside the safe zone)."""
    dist = 1.0
    hh = 18.0 / lens * dist                 # half frame height at dist (36 mm sensor on the long side)
    hw = hh * 1080 / 1920
    py, rad = 400, 58                       # pixel centre, radius
    root = bpy.data.objects.new("Compass_" + cam.name, None)
    coll.objects.link(root)
    root.parent = cam
    root.location = ((px - 540) / 540 * hw, (960 - py) / 960 * hh, -dist)
    s = rad / 960 * hh
    root.scale = (s, s, s)
    disc = cylinder("CompassDisc_" + cam.name, coll, M_WHITE, 1.0, 0.05, (0, 0, -0.1), seg=48)
    rim = cylinder("CompassRim_" + cam.name, coll, M_NAVY, 1.12, 0.05, (0, 0, -0.14), seg=48)
    rim.parent = root
    rim.visible_shadow = False
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in ((0, 0.78, 0), (-0.32, -0.15, 0), (0, 0.0, 0), (0.32, -0.15, 0))]
    bm.faces.new(v)
    me = bpy.data.meshes.new("CompassNeedle")
    bm.to_mesh(me)
    bm.free()
    needle = obj("CompassNeedle_" + cam.name, me, coll, [M_PIN_CA], (0, -0.12, 0.0))
    n = label("CompassN_" + cam.name, "N", 0.62, 0, -0.52, coll, M_NAVY, z=0.0, extrude=0.0)
    for o in (disc, needle, n):
        o.parent = root
        o.visible_shadow = False
    disc.location.z = -0.06
    return root


# ---------------------------------------------------------------- scenes
sc0 = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)

world = bpy.data.worlds.new("World")
_nt(world)
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = lin("EEF1F4")      # neutral fill light
bg.inputs["Strength"].default_value = 0.4
# Camera rays see a sky gradient (only visible in the street shot); lighting stays neutral.
wnt = world.node_tree
w_out = next(n for n in wnt.nodes if n.type == "OUTPUT_WORLD")
w_tc = wnt.nodes.new("ShaderNodeTexCoord")
w_sep = wnt.nodes.new("ShaderNodeSeparateXYZ")
wnt.links.new(w_tc.outputs["Generated"], w_sep.inputs["Vector"])
w_ramp = wnt.nodes.new("ShaderNodeValToRGB")
w_ramp.color_ramp.elements[0].position = 0.0
w_ramp.color_ramp.elements[0].color = lin("EAF2FA")
w_ramp.color_ramp.elements[1].position = 0.35
w_ramp.color_ramp.elements[1].color = lin("74AEE6")
wnt.links.new(w_sep.outputs["Z"], w_ramp.inputs["Fac"])
w_sky = wnt.nodes.new("ShaderNodeBackground")
w_sky.inputs["Strength"].default_value = 1.0
wnt.links.new(w_ramp.outputs["Color"], w_sky.inputs["Color"])
w_lp = wnt.nodes.new("ShaderNodeLightPath")
w_mix = wnt.nodes.new("ShaderNodeMixShader")
wnt.links.new(w_lp.outputs["Is Camera Ray"], w_mix.inputs["Fac"])
wnt.links.new(bg.outputs["Background"], w_mix.inputs[1])
wnt.links.new(w_sky.outputs["Background"], w_mix.inputs[2])
wnt.links.new(w_mix.outputs["Shader"], w_out.inputs["Surface"])

scenes = {}
for i, (name, f0, f1) in enumerate(SHOTS):
    sc = sc0 if i == 0 else bpy.data.scenes.new(name)
    sc.name = name
    sc.frame_start, sc.frame_end = f0, f1
    sc.render.fps = FPS
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 100
    try:
        sc.render.engine = "BLENDER_EEVEE"
    except TypeError as e:
        print("engine enum:", e)
    sc.eevee.taa_render_samples = 32
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.filepath = f"//../renders/{name}/"
    sc.world = world
    try:
        sc.view_settings.view_transform = "Standard"
    except TypeError as e:
        print("view transform enum:", e)
    sc.view_settings.look = "None"
    scenes[name] = sc
scenes["shot_04"].eevee.use_raytracing = True
scenes["shot_04"].render.use_motion_blur = True
scenes["shot_05"].render.use_motion_blur = True


def coll(name, *scene_names):
    c = bpy.data.collections.new(name)
    for s in scene_names:
        scenes[s].collection.children.link(c)
    return c


C_LIGHT = coll("Lights", *[s[0] for s in SHOTS])
C_MAP = coll("DetailMap", "shot_01", "shot_03", "shot_04")
C_MAPW = coll("MapWater", "shot_01", "shot_03")
C_SKY = coll("Skyline", "shot_04")
C_SCH = coll("Schematic", "shot_02", "shot_05")
C1 = coll("S1_FX", "shot_01")
C2 = coll("S2_FX", "shot_02")
C3 = coll("S3_FX", "shot_03")
C4 = coll("S4_FX", "shot_04")
C5 = coll("S5_FX", "shot_05")

sun_d = bpy.data.lights.new("Sun", "SUN")
sun_d.energy = 2.9
sun_d.color = (1.0, 0.97, 0.92)
sun_d.angle = math.radians(2.5)
sun = obj("Sun", sun_d, C_LIGHT)
sun.rotation_euler = (math.radians(42), 0.0, math.radians(215))   # light from the north-west

# ================================================================ DETAIL MAP (km)
EXT = [(-84.5, 43.3), (-84.5, 41.2), (-81.5, 41.2), (-81.5, 43.3)]
BORDER = [(-82.30, 43.30), (-82.42, 43.00), (-82.45, 42.90), (-82.47, 42.80), (-82.47, 42.70),
          (-82.52, 42.62), (-82.56, 42.57), (-82.62, 42.52), (-82.72, 42.45), (-82.85, 42.38),
          (-82.91, 42.36), (-82.95, 42.343), (-82.98, 42.336), (-83.01, 42.330), (-83.04, 42.324),
          (-83.06, 42.317), (-83.075, 42.310), (-83.095, 42.298), (-83.115, 42.278), (-83.125, 42.25),
          (-83.13, 42.20), (-83.14, 42.15), (-83.13, 42.10), (-83.125, 42.06), (-83.13, 42.02),
          (-83.05, 41.95), (-82.70, 41.68), (-82.42, 41.68), (-81.50, 42.00)]
US_POLY = [(-84.5, 43.3), (-84.5, 41.2), (-81.5, 41.2)] + BORDER[::-1]
CA_POLY = BORDER + [(-81.5, 43.3)]

RIVER = BORDER[10:25]
RIVER_W = [1.4, 1.0, 1.0, 0.85, 0.8, 0.8, 0.8, 0.9, 1.1, 1.5, 2.2, 2.6, 2.2, 2.0, 2.6]
RIVER_KM = D(RIVER)
RIVER_KM[-1] = (RIVER_KM[-1][0], RIVER_KM[-1][1] - 3.0)          # run on into Lake Erie
STCLAIR_RIVER = [(-82.42, 43.03), (-82.45, 42.90), (-82.47, 42.80), (-82.47, 42.70), (-82.52, 42.62), (-82.57, 42.57)]
HURON = [(-82.44, 42.99), (-82.40, 42.99), (-82.20, 43.10), (-81.75, 43.40), (-82.56, 43.40), (-82.50, 43.10)]
LAKE_STCLAIR = [(-82.60, 42.62), (-82.52, 42.60), (-82.45, 42.55), (-82.41, 42.47), (-82.44, 42.38),
                (-82.53, 42.33), (-82.68, 42.31), (-82.82, 42.33), (-82.90, 42.35), (-82.93, 42.38),
                (-82.88, 42.46), (-82.85, 42.53), (-82.78, 42.62), (-82.70, 42.64)]
ERIE = [(-83.15, 42.04), (-83.25, 42.00), (-83.35, 41.92), (-83.43, 41.82), (-83.47, 41.72), (-83.40, 41.67),
        (-83.20, 41.62), (-83.00, 41.55), (-82.85, 41.52), (-82.70, 41.45), (-82.50, 41.38), (-82.25, 41.40),
        (-82.00, 41.46), (-81.70, 41.49), (-81.40, 41.55), (-81.40, 42.40), (-81.85, 42.27), (-82.10, 42.15),
        (-82.30, 42.08), (-82.45, 42.00), (-82.51, 41.91), (-82.56, 41.97), (-82.62, 42.03), (-82.80, 42.03),
        (-82.95, 42.01), (-83.08, 42.02), (-83.12, 42.04)]
PELEE = [(-82.70, 41.80), (-82.62, 41.81), (-82.61, 41.75), (-82.66, 41.72), (-82.69, 41.74)]

us_land = prism("US_Land", D(US_POLY), -0.1, 0.0, C_MAP, M_US)
ca_land = prism("CA_Land", D(CA_POLY), -0.1, 0.0, C_MAP, M_CA)
C_CUT = coll("Cutters", "shot_01")
cutters = [
    prism("Cut_Huron", D(HURON), -0.04, 0.5, C_CUT, M_WATER),
    prism("Cut_StClairRiver", ribbon(D(STCLAIR_RIVER), 0.8), -0.04, 0.5, C_CUT, M_WATER),
    prism("Cut_LakeStClair", D(LAKE_STCLAIR), -0.04, 0.5, C_CUT, M_WATER),
    prism("Cut_DetroitRiver", ribbon(RIVER_KM, RIVER_W), -0.04, 0.5, C_CUT, M_WATER),
    prism("Cut_Erie", D(ERIE), -0.04, 0.5, C_CUT, M_WATER),
]
for c in cutters:
    c.data.materials.clear()
dg = bpy.context.evaluated_depsgraph_get()
for land in (us_land, ca_land):
    for c in cutters:
        md = land.modifiers.new("Cut_" + c.name, "BOOLEAN")
        md.operation = "DIFFERENCE"
        try:
            md.solver = "EXACT"
        except TypeError as e:
            print("bool solver enum:", e)
        md.object = c
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = land.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    land.modifiers.clear()
    keep = land.data.materials[0]
    land.data = me
    me.materials.clear()
    me.materials.append(keep)
    for poly in me.polygons:
        poly.material_index = 0
    print("LAND", land.name, "faces", len(me.polygons), "mats", [m.name for m in me.materials])
for c in cutters:
    bpy.data.objects.remove(c, do_unlink=True)
bpy.data.collections.remove(C_CUT)

prism("Pelee_Island", D(PELEE), -0.1, 0.0, C_MAP, M_CA)
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=200.0)
water_me = bpy.data.meshes.new("Water")
bm.to_mesh(water_me)
bm.free()
obj("Water", water_me, C_MAPW, [M_WATER], (0, -30, -0.02))
obj("WaterStreet", water_me, C_SKY, [M_WATER_GLOSS], (0, -30, -0.003))
prism("MI_OH_Line", ribbon(D([(-84.5, 41.70), (-83.47, 41.73)]), 0.25), -0.01, 0.0015, C_MAP, M_LINE)


ROADS_MAJOR = [
    [(-83.35, 42.32), (-83.20, 42.35), (-83.08, 42.365), (-83.00, 42.39), (-82.92, 42.46), (-82.89, 42.55)],   # I-94
    [(-83.55, 41.70), (-83.40, 41.90), (-83.25, 42.15), (-83.15, 42.27), (-83.09, 42.32), (-83.055, 42.34),
     (-83.06, 42.38), (-83.11, 42.46), (-83.15, 42.55)],                                                     # I-75
    [(-83.08, 42.33), (-83.15, 42.36), (-83.25, 42.39), (-83.35, 42.41)],                                    # I-96
    [(-83.05, 42.22), (-82.90, 42.24), (-82.70, 42.255), (-82.45, 42.30), (-82.20, 42.38)],                  # Hwy 401
    [(-83.10, 42.27), (-83.03, 42.272), (-82.95, 42.28), (-82.87, 42.30)],                                   # E.C. Row
]
ROADS_MINOR = [
    [(-83.0466, 42.3314), (-83.06, 42.36), (-83.085, 42.40), (-83.115, 42.445), (-83.15, 42.49)],          # Woodward
    [(-83.0466, 42.3314), (-83.03, 42.345), (-82.99, 42.38), (-82.95, 42.42), (-82.92, 42.46)],            # Gratiot
    [(-83.0466, 42.3314), (-83.08, 42.33), (-83.13, 42.327), (-83.20, 42.32), (-83.30, 42.30)],            # Michigan Ave
    [(-83.0466, 42.3314), (-83.075, 42.35), (-83.12, 42.375), (-83.18, 42.405), (-83.26, 42.44)],          # Grand River
    [(-83.045, 42.329), (-83.00, 42.341), (-82.95, 42.357), (-82.925, 42.38), (-82.915, 42.40)],            # Jefferson
    [(-83.0466, 42.3314), (-83.08, 42.315), (-83.13, 42.28), (-83.17, 42.22), (-83.20, 42.15)],            # Fort St
    [(-83.35, 42.446), (-82.93, 42.446)],                                                                    # 8 Mile
    [(-83.037, 42.3175), (-83.033, 42.295), (-83.028, 42.26)],                                              # Ouellette
    [(-83.072, 42.306), (-83.067, 42.28), (-83.06, 42.245), (-83.05, 42.22)],                               # Huron Church
    [(-83.09, 42.295), (-83.03, 42.297), (-82.95, 42.305), (-82.88, 42.315)],                               # Tecumseh
    [(-82.99, 42.328), (-82.985, 42.25), (-82.98, 42.20)],                                                  # Walker
    [(-83.065, 42.307), (-83.035, 42.316), (-82.98, 42.329), (-82.93, 42.343)],                             # Riverside
    [(-83.05, 42.22), (-82.90, 42.12), (-82.75, 42.06), (-82.60, 42.06)],                                   # Hwy 3
]
for i, rd in enumerate(ROADS_MAJOR):
    prism(f"Road_Major_{i}", ribbon(D(rd), 0.2), -0.01, 0.0018, C_MAP, M_ROAD)
for i, rd in enumerate(ROADS_MINOR):
    prism(f"Road_Minor_{i}", ribbon(D(rd), 0.11), -0.01, 0.0012, C_MAP, M_ROAD)


def river_y(x):
    """River centreline Y (km) at X, from the Detroit River polyline."""
    pts = D(RIVER)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if min(x0, x1) <= x <= max(x0, x1):
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    raise ValueError(x)


# Downtown skylines (stylised; heights exaggerated about 1.5x so they read from the riverfront)
rng = random.Random(7)
RC = (0.02, river_y(0.02) + 0.47)
cylinder("RenCen_Core", C_SKY, M_RENCEN, 0.026, 0.23, (RC[0], RC[1], 0))
for dx, dy in ((0.06, 0.045), (-0.06, 0.045), (0.06, -0.035), (-0.06, -0.035)):
    cylinder("RenCen_Tower", C_SKY, M_RENCEN, 0.019, 0.16, (RC[0] + dx, RC[1] + dy, 0))
box("RenCen_Podium", C_SKY, M_RENCEN, (0.2, 0.15, 0.02), (RC[0], RC[1], 0))
n = 0
while n < 34:
    x = rng.uniform(-1.1, 0.75)
    y = river_y(max(min(x, 0.85), -1.0)) + rng.uniform(0.5, 1.5)
    if math.hypot(x - RC[0], y - RC[1]) < 0.16:
        continue
    if math.hypot(x + 0.29, y - river_y(-0.25) - 0.434) < 0.34:     # keep the street-shot sightline clear
        continue
    near = math.exp(-(((x + 0.35) / 0.55) ** 2 + ((y - 0.9) / 0.5) ** 2))
    h = 0.02 + 0.15 * near * rng.uniform(0.5, 1.0)
    w = rng.uniform(0.04, 0.08)
    box(f"Det_Bld_{n:02d}", C_SKY, M_DET_BLD, (w, w * rng.uniform(0.7, 1.3), h), (x, y, 0))
    n += 1
n = 0
while n < 34:
    x = rng.uniform(-1.2, 1.0)
    y = river_y(max(min(x, 0.85), -1.0)) - rng.uniform(0.55, 1.2)
    h = rng.uniform(0.03, 0.09)
    w = rng.uniform(0.04, 0.08)
    box(f"Win_Bld_{n:02d}", C_SKY, M_WIN_BLD, (w, w * rng.uniform(0.7, 1.3), h), (x, y, 0))
    n += 1
box("Win_Casino", C_SKY, M_WIN_BLD, (0.08, 0.06, 0.15), (0.42, river_y(0.42) - 0.6, 0))
box("Win_Tower2", C_SKY, M_WIN_BLD, (0.05, 0.05, 0.085), (-0.55, river_y(-0.55) - 0.62, 0))

# Ambassador Bridge (simple suspension silhouette)
bx = DX(-83.0747)
by = river_y(bx)
box("Bridge_Deck", C_SKY, M_STEEL, (0.03, 1.4, 0.008), (bx, by, 0.045))
for s in (-0.28, 0.28):
    box("Bridge_Tower", C_SKY, M_STEEL, (0.035, 0.012, 0.12), (bx, by + s, 0))

# ================================================================ SCHEMATIC (degrees)
SB_REAL = [(-123.3, 49.0), (-95.15, 49.0), (-94.6, 48.7), (-93.0, 48.6), (-91.0, 48.2), (-89.6, 48.0),
           (-88.4, 48.3), (-84.8, 46.9), (-84.4, 46.5), (-83.9, 46.1), (-83.6, 46.0), (-82.5, 45.3),
           (-82.15, 43.6), (-82.42, 43.0), (-82.5, 42.6), (-82.95, 42.35), (-83.08, 42.30), (-83.12, 42.05),
           (-82.7, 41.68), (-81.2, 42.2), (-79.8, 42.5), (-79.05, 42.9), (-79.2, 43.45), (-78.0, 43.6),
           (-76.6, 43.6), (-76.2, 44.2), (-74.7, 45.0), (-71.5, 45.0), (-71.1, 45.3), (-70.3, 45.9),
           (-70.0, 46.7), (-69.2, 47.45), (-68.2, 47.35), (-67.8, 47.0), (-67.8, 45.7), (-66.0, 44.9)]
SB_FLAT = [(lo, 49.0) for lo, _ in SB_REAL]
NB = len(SB_REAL)
WEST, EAST, NORTH, SOUTH = -125.0, -66.0, 72.0, 30.0


def morph_slab(name, real_pts, flat_pts, border_idx, z0, z1, m):
    """Prism whose border vertices morph from flat (basis) to real (shape key 'Real')."""
    me = prism_mesh(name, S(flat_pts), z0, z1)
    # prism_mesh may reverse the order for CCW; recover by matching positions
    ob = obj(name, me, C_SCH, [m])
    ob.shape_key_add(name="Basis")
    sk = ob.shape_key_add(name="Real")
    sk.slider_max = 1.5
    flat = S(flat_pts)
    real = S(real_pts)
    n = len(flat)
    ccw = area2(flat) >= 0
    for k in range(n):
        src = k if ccw else n - 1 - k                # polygon index for vertex k (top) and k+n (bottom)
        for vi in (k, k + n):
            sk.data[vi].co.x, sk.data[vi].co.y = real[src]
    return ob, sk


BC_COAST = [(EAST, NORTH), (-131.0, NORTH), (-131.0, 54.5), (-127.5, 50.8), (-125.0, 49.6), (-124.0, 49.2)]
PAC_COAST = [(-124.7, 48.4), (-124.1, 46.9), (-124.0, 46.25), (-124.1, 44.5), (-124.5, 42.8), (-124.2, 42.0),
             (-124.4, 40.4), (-123.8, 39.8), (-123.3, 38.5), (-122.5, 37.8), (-121.9, 36.6), (-120.6, 34.6),
             (-118.5, 34.0), (-117.1, 32.5), (-116.0, SOUTH)]
ca_real = SB_REAL + BC_COAST
ca_flat = SB_FLAT + BC_COAST
us_real = [(EAST, SOUTH)] + SB_REAL[::-1] + PAC_COAST
us_flat = [(EAST, SOUTH)] + SB_FLAT[::-1] + PAC_COAST
M_SCH_CA = land_mat("M_Sch_CA", RED, noise_scale=0.8)
M_SCH_US = land_mat("M_Sch_US", CREAM, noise_scale=0.8)
_, sk_ca = morph_slab("Sch_Canada", ca_real, ca_flat, None, 0.0, 0.15, M_SCH_CA)
_, sk_us = morph_slab("Sch_USA", us_real, us_flat, None, 0.0, 0.15, M_SCH_US)

# Border line: ribbon with the same morph
rb_flat = ribbon(S(SB_FLAT), 0.12)
rb_real = ribbon(S(SB_REAL), 0.12)
bm = bmesh.new()
vs = [bm.verts.new((x, y, 0.17)) for x, y in rb_flat]
nr = len(vs) // 2
for i in range(nr - 1):
    bm.faces.new((vs[i], vs[i + 1], vs[len(vs) - 2 - i], vs[len(vs) - 1 - i]))
me = bpy.data.meshes.new("Sch_Border")
bm.to_mesh(me)
bm.free()
border_ob = obj("Sch_Border", me, C_SCH, [M_YELLOW])
border_ob.shape_key_add(name="Basis")
sk_b = border_ob.shape_key_add(name="Real")
sk_b.slider_max = 1.5
for i, (x, y) in enumerate(rb_real):
    sk_b.data[i].co.x, sk_b.data[i].co.y = x, y

f_tw = F(13.45)
for sk in (sk_ca, sk_us, sk_b):
    for f, v in ((f_tw, 0.0), (f_tw + 26, 1.07), (f_tw + 34, 0.97), (f_tw + 42, 1.0)):
        sk.value = v
        sk.keyframe_insert("value", frame=f)

bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=400.0)
me = bpy.data.meshes.new("Ocean")
bm.to_mesh(me)
bm.free()
obj("Ocean", me, C_SCH, [M_WATER], (0, 0, -0.02))

LAKES = {
    "Superior": [(-92.1, 46.7), (-90.5, 46.6), (-88.0, 47.2), (-86.5, 46.5), (-84.6, 46.5), (-84.6, 47.0),
                 (-85.0, 47.9), (-86.5, 48.7), (-88.3, 48.8), (-89.6, 48.1), (-91.5, 47.3)],
    "Michigan": [(-87.8, 41.6), (-86.6, 41.8), (-86.2, 43.5), (-86.4, 44.6), (-85.6, 45.2), (-85.0, 45.8),
                 (-86.5, 45.9), (-87.0, 45.4), (-87.6, 44.6), (-87.9, 43.0), (-87.8, 42.2)],
    "Huron": [(-84.7, 45.85), (-83.4, 46.1), (-81.7, 45.9), (-80.4, 45.4), (-80.0, 44.6), (-81.3, 44.9),
              (-81.7, 44.4), (-81.7, 43.6), (-82.4, 43.0), (-82.6, 43.6), (-83.4, 43.9), (-83.3, 44.5),
              (-83.4, 45.1), (-84.4, 45.7)],
    "Erie": [(-83.45, 41.7), (-82.6, 41.45), (-81.5, 41.5), (-80.4, 41.95), (-79.0, 42.5), (-79.1, 42.85),
             (-80.5, 42.6), (-81.6, 42.55), (-82.5, 41.95), (-83.1, 42.05)],
    "Ontario": [(-79.8, 43.25), (-79.0, 43.25), (-77.6, 43.25), (-76.3, 43.5), (-76.2, 44.1), (-77.2, 44.0),
                (-78.5, 43.9), (-79.4, 43.65)],
}
for i, (nm, pts) in enumerate(LAKES.items()):
    lk = prism("Lake_" + nm, S(pts), 0.0, 0.2, C_SCH, M_WATER, centered=True)
    pop(lk, F(10.95) + i * 5, dur=10)

# Pacific Northwest states (raised plates on the US slab)
WA = [(-124.7, 48.4), (-123.3, 49.0), (-117.03, 49.0), (-117.03, 46.0), (-119.0, 46.0),
      (-121.0, 45.65), (-122.8, 45.6), (-123.4, 46.2), (-124.05, 46.27), (-124.1, 47.0)]
OR = [(-124.05, 46.25), (-123.4, 46.2), (-122.8, 45.6), (-121.0, 45.65), (-119.0, 46.0), (-117.04, 46.0),
      (-116.47, 45.6), (-116.9, 44.3), (-117.03, 44.0), (-117.03, 42.0), (-124.2, 42.0), (-124.5, 42.8),
      (-124.1, 44.5)]
CA = [(-124.2, 42.0), (-120.0, 42.0), (-120.0, 38.5), (-123.3, 38.5), (-123.8, 39.8), (-124.4, 40.4)]
M_WA = mat("M_WA", "E2D5BA", 0.8)
M_OR = mat("M_OR", "E2D5BA", 0.8)
M_CAL = mat("M_CAL", "D6CBB3", 0.8)
wa = prism("State_WA", S(WA), 0.0, 0.22, C_SCH, M_WA)
orr = prism("State_OR", S(OR), 0.0, 0.215, C_SCH, M_OR)
prism("State_CA", S(CA), 0.0, 0.2, C_SCH, M_CAL)
# navy outlines so the two states stay separate once both are lit
for nm, pts in (("WA", WA), ("OR", OR)):
    ring = S(pts) + [S(pts)[0]]
    for i in range(len(ring) - 1):
        prism(f"Edge_{nm}_{i}", ribbon([ring[i], ring[i + 1]], 0.07), 0.0, 0.225, C_SCH, M_NAVY).parent = \
            (wa if nm == "WA" else orr)
for ob, m, t, hexc in ((orr, M_OR, 38.3, YELLOW), (wa, M_WA, 40.3, "FFB02E")):
    f = F(t)
    key_color(m, f - 2, "E2D5BA", emit=0.0)
    key_color(m, f + 4, hexc, emit=0.35)
    kloc(ob, f - 2, z=0.0)
    kloc(ob, f + 4, z=0.12)
    kloc(ob, f + 9, z=0.06)
wl = label("Lbl_WA", "WASHINGTON", 0.62, SX(-120.8), SY(47.4), C_SCH, M_NAVY, z=0.24)
ol = label("Lbl_OR", "OREGON", 0.62, SX(-120.6), SY(44.3), C_SCH, M_NAVY, z=0.24)
wl.parent, ol.parent = wa, orr
wl.location.z = ol.location.z = 0.24

lbl_ca = label("Lbl_Canada", "CANADA", 1.6, SX(-100.5), SY(52.0), C_SCH, M_WHITE, z=0.17)
lbl_us = label("Lbl_USA", "UNITED\nSTATES", 1.15, SX(-100.5), SY(45.6), C_SCH, M_NAVY, z=0.17)
# graticule: every 5 deg of latitude, 10 deg of longitude
bsdf_of(M_GRID).inputs["Alpha"].default_value = 0.16
for la in (35, 40, 45, 50, 55, 60):
    prism(f"Grat_Lat_{la}", ribbon(S([(WEST, la), (EAST, la)]), 0.035), 0.15, 0.152, C_SCH, M_GRID)
for lo in range(-120, -65, 10):
    prism(f"Grat_Lon_{-lo}", ribbon(S([(lo, SOUTH), (lo, NORTH)]), 0.035), 0.15, 0.152, C_SCH, M_GRID)
pop(lbl_ca, 191, dur=8)
pop(lbl_us, 195, dur=8)
pulse(lbl_ca, F(7.2))
pulse(lbl_us, F(9.5))

# ================================================================ SHOT 1: hook (0-6.3 s)
cam1 = new_cam("Cam_S1", C1, lens=30)
scenes["shot_01"].camera = cam1
compass(cam1, C1)
cam_key(cam1, 1, -0.54, 0.25, 4.6, tilt=24)
cam_key(cam1, F(4.9), -0.54, 0.0, 5.6, tilt=24)
cam_key(cam1, 189, -0.54, -1.55, 9.8, tilt=24)

DET = (DX(-83.0466), DY(42.3314))       # Campus Martius, downtown Detroit
p1 = pin("Pin_Detroit_S1", C1, M_PIN_US, 0.9, *DET)
drop(p1, -4, 0.9)
l1 = label("Lbl_Detroit_S1", "DETROIT", 0.42, DET[0], DET[1] + 0.95, C1, M_NAVY)
pop(l1, 5)
kscale(l1, F(4.9), 1.0)
kscale(l1, 189, 1.35)

# Arrow (shaft scales from its top; head rides the tip)
TOP = DET[1] - 0.10
PAUSE_L = TOP - (river_y(DET[0]) + 0.40) - 0.03     # tip rests just on the north bank
bm = bmesh.new()
vs = [bm.verts.new(p) for p in ((-0.11, 0, 0), (0.11, 0, 0), (0.11, -1, 0), (-0.11, -1, 0))]
bm.faces.new(vs[::-1])
f = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
bmesh.ops.translate(bm, vec=(0, 0, 0.04), verts=[e for e in f["geom"] if isinstance(e, bmesh.types.BMVert)])
me = bpy.data.meshes.new("ArrowShaft")
bm.to_mesh(me)
bm.free()
shaft = obj("ArrowShaft", me, C1, [M_YELLOW], (DET[0], TOP, 0.02))
HEAD_L = 0.32
head = prism("ArrowHead", [(-0.26, HEAD_L), (0.26, HEAD_L), (0.0, 0.0)], 0.0, 0.04, C1, M_YELLOW)
head.location.x, head.location.z = DET[0], 0.02


def arrow(f, length):
    kscale(shaft, f, (1 if length > 0.05 else 0.001, max(length - HEAD_L, 0.001), 1))
    kloc(head, f, y=TOP - length)
    kscale(head, f, 1.0 if length > 0.05 else 0.001)


arrow(F(1.35), 0.001)
arrow(F(1.35) + 1, 0.06)
arrow(F(2.6), PAUSE_L)                 # stops at the river's edge: "...the very first foreign country..."
arrow(F(4.95), PAUSE_L)
kscale(head, F(2.6), 1.0)
kscale(head, F(2.6) + 2, 1.18)
kscale(head, F(2.6) + 5, 1.0)
arrow(F(5.4), 2.55)                 # punches across the river into Canada
arrow(F(5.4) + 4, 2.35)
arrow(F(5.4) + 9, 2.45)
key_blend(M_CA, F(5.25), 0.0)
key_blend(M_CA, F(5.55), 1.0)
lca = label("Lbl_Canada_S1", "CANADA", 0.95, DET[0], TOP - 3.2, C1, M_WHITE)
pop(lca, F(5.45), dur=8)

# ================================================================ SHOT 2: mental model -> twist (6.3-15.3 s)
cam2 = new_cam("Cam_S2", C2, lens=30, clip=(0.05, 500))
scenes["shot_02"].camera = cam2
compass(cam2, C2)
cam_key(cam2, 190, SX(-101.0), SY(48.3), 18.0, tilt=28)
cam_key(cam2, F(10.5), SX(-100.0), SY(48.3), 15.5, tilt=28)
cam_key(cam2, F(12.9), SX(-83.0), SY(45.2), 18.5, tilt=30)
cam_key(cam2, 459, SX(-82.8), SY(44.3), 17.5, tilt=30)

# ================================================================ SHOT 3: the river (15.3-26.25 s)
cam3 = new_cam("Cam_S3", C3, lens=30)
scenes["shot_03"].camera = cam3
compass(cam3, C3, px=170)
cam_key(cam3, 460, 6.0, -25.0, 92.0, tilt=14)
cam_key(cam3, F(20.9), 5.0, -26.0, 86.0, tilt=14)
cam_key(cam3, F(23.2), DET[0], -1.35, 9.5, tilt=22)
cam_key(cam3, 787, DET[0], -1.45, 8.8, tilt=22)

# Glowing trace of the river from Lake St. Clair to Lake Erie
flow_pts = D([(-82.80, 42.40)]) + D(RIVER)          # ends at the river mouth
cu = bpy.data.curves.new("RiverFlow", "CURVE")
cu.dimensions = "3D"
sp = cu.splines.new("POLY")
sp.points.add(len(flow_pts) - 1)
for p, (x, y) in zip(sp.points, flow_pts):
    p.co = (x, y, 0.02, 1.0)
sp_s = cu.splines[0]
cu.bevel_depth = 0.32
cu.bevel_resolution = 2
cu.use_fill_caps = True
cu.materials.append(M_GLOW)
flow = obj("RiverFlow", cu, C3)
cu.bevel_factor_end = 0.0
cu.keyframe_insert("bevel_factor_end", frame=F(15.9))
cu.bevel_factor_end = 1.0
cu.keyframe_insert("bevel_factor_end", frame=F(18.9))
cu.keyframe_insert("bevel_depth", frame=F(21.0))
cu.bevel_depth = 0.0
cu.keyframe_insert("bevel_depth", frame=F(22.6))

lr = label("Lbl_DetroitRiver", "DETROIT\nRIVER", 3.0, -4.0, -15.5, C3, M_WHITE, align="LEFT")
pop(lr, F(16.2), dur=10)
lsc = label("Lbl_LakeStClair", "LAKE\nST. CLAIR", 3.4, 23.5, 11.0, C3, M_WHITE)
pop(lsc, F(19.2), dur=10)
le = label("Lbl_LakeErie", "LAKE ERIE", 3.4, 11.0, -39.0, C3, M_WHITE)
pop(le, F(20.2), dur=10)
lus = label("Lbl_USA_S3", "USA", 3.6, -13.0, 2.0, C3, M_NAVY)
lcan = label("Lbl_CAN_S3", "CANADA", 3.6, 18.0, -6.0, C3, M_WHITE)
pop(lus, 462, dur=8)
pop(lcan, 464, dur=8)

WIN = (DET[0], DET[1] - 3.2)
p3d = pin("Pin_Detroit_S3", C3, M_PIN_US, 0.85, *DET)
drop(p3d, F(21.4), 0.85)
l3d = label("Lbl_Detroit_S3", "DETROIT", 0.5, DET[0] + 0.4, DET[1] + 0.17, C3, M_NAVY, align="LEFT")
pop(l3d, F(21.8))
p3w = pin("Pin_Windsor_S3", C3, M_PIN_CA, 0.85, *WIN)
drop(p3w, F(22.35), 0.85)
l3w = label("Lbl_Windsor_S3", "WINDSOR", 0.49, WIN[0] + 0.4, WIN[1] + 0.12, C3, M_WHITE, align="LEFT")
pop(l3w, F(22.5))
l3o = label("Lbl_Ontario_S3", "ONTARIO", 0.3, WIN[0] + 0.42, WIN[1] - 0.33, C3, M_WHITE, align="LEFT")
pop(l3o, F(22.95))
# Due-south connector
bm = bmesh.new()
vs = [bm.verts.new(p) for p in ((-0.05, 0, 0), (0.05, 0, 0), (0.05, -1, 0), (-0.05, -1, 0))]
bm.faces.new(vs[::-1])
me = bpy.data.meshes.new("SouthLine")
bm.to_mesh(me)
bm.free()
sline = obj("SouthLine", me, C3, [M_GLOW], (DET[0], DET[1] - 0.1, 0.03))
sl_len = 3.2 - 0.2
kscale(sline, F(24.55), (1, 0.001, 1))
kscale(sline, F(25.2), (1, sl_len, 1))
lds = label("Lbl_DueSouth", "DUE\nSOUTH", 0.3, DET[0] - 0.2, DET[1] - 1.95, C3, M_WHITE, align="RIGHT")
pop(lds, F(25.0))

# ================================================================ SHOT 4: street level (26.25-31.55 s)
cam4 = new_cam("Cam_S4", C4, lens=24, clip=(0.0003, 200))
scenes["shot_04"].camera = cam4
CX = -0.25
CY = river_y(CX) + 0.43
cam4.rotation_mode = "XYZ"


def cam4_key(f, x, y, z, pitch, yaw, lens):
    cam4.location = (x, y, z)
    cam4.rotation_euler = (math.radians(90 + pitch), 0, math.radians(yaw))
    cam4.keyframe_insert("location", frame=f)
    cam4.keyframe_insert("rotation_euler", frame=f)
    cam4.data.lens = lens
    cam4.data.keyframe_insert("lens", frame=f)


_dx, _dy = RC[0] - (CX - 0.04), RC[1] + 0.02 - (CY + 0.004)
YAW0 = math.degrees(math.atan2(-_dx, _dy))
cam4_key(788, CX - 0.04, CY + 0.004, 0.0018, 24, YAW0 + 3, 22)
cam4_key(F(28.25), CX, CY, 0.0022, 19, YAW0 - 6, 23)
cam4_key(F(28.95), CX, CY, 0.0028, 1.0, -180, 46)
cam4_key(946, CX, CY - 0.004, 0.0028, 1.6, -180, 54)

# Riverfront promenade, railing and trees (foreground scale cues)
bank_n = river_y(CX) + 0.40
prism("Promenade", [(CX - 0.6, bank_n - 0.002), (CX + 0.6, bank_n - 0.002), (CX + 0.6, bank_n + 0.22),
                    (CX - 0.6, bank_n + 0.22)], -0.01, 0.0002, C4, M_PAVE)
ry = bank_n + 0.001
for i in range(15):
    box("Rail_Post", C4, M_STEEL, (0.00012, 0.00012, 0.0011), (CX - 0.014 + i * 0.002, ry, 0))
box("Rail_Top", C4, M_STEEL, (0.03, 0.0002, 0.00012), (CX, ry, 0.0011))


def tree(x, y, s=1.0):
    cylinder("Trunk", C_SKY, M_TRUNK, 0.0006 * s, 0.004 * s, (x, y, 0), seg=8)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.0045 * s)
    me = bpy.data.meshes.new("Crown")
    bm.to_mesh(me)
    bm.free()
    obj("Crown", me, C_SKY, [M_TREE], (x, y, 0.0065 * s))


for i in range(70):
    x = -1.2 + i * 0.032 + rng.uniform(-0.008, 0.008)
    tree(x, river_y(max(min(x, 0.85), -1.0)) - 0.43 - rng.uniform(0.0, 0.05), rng.uniform(0.8, 1.3))
for i in range(40):
    x = -1.0 + i * 0.045 + rng.uniform(-0.01, 0.01)
    if abs(x - CX) > 0.05:
        tree(x, river_y(max(min(x, 0.85), -1.0)) + 0.45 + rng.uniform(0.0, 0.04), rng.uniform(0.8, 1.2))
# Windsor riverfront flag (screen right of centre, so the CANADA title can rise behind the skyline)
FX = CX - 0.09
FY = river_y(FX) - 0.46
cylinder("Flag_Pole", C4, M_STEEL, 0.0012, 0.075, (FX, FY, 0), seg=12)
flag_img = bpy.data.images.load(os.path.join(REEL, "assets", "flag_ca.png"))
M_FLAG = bpy.data.materials.new("M_Flag")
_nt(M_FLAG)
b = bsdf_of(M_FLAG)
tex = M_FLAG.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = flag_img
M_FLAG.node_tree.links.new(tex.outputs["Color"], b.inputs["Base Color"])
b.inputs["Roughness"].default_value = 0.8
bm = bmesh.new()
bm.loops.layers.uv.new("UVMap")
bmesh.ops.create_grid(bm, x_segments=40, y_segments=20, size=0.5, calc_uvs=True)
bmesh.ops.scale(bm, vec=(1.0, 0.5, 1.0), verts=bm.verts)
bmesh.ops.translate(bm, vec=(0.5, 0, 0), verts=bm.verts)        # hoist edge at x=0
me = bpy.data.meshes.new("Flag")
bm.to_mesh(me)
bm.free()
flag = obj("Flag", me, C4, [M_FLAG], (FX, FY, 0.075 - 0.013))
flag.scale = (0.05, 0.05, 0.05)
flag.rotation_euler = (math.radians(90), 0, math.radians(180))      # faces north, toward Detroit
wv = flag.modifiers.new("Wave", "WAVE")
wv.use_normal = False
wv.use_x, wv.use_y = True, False
wv.use_cyclic = True
wv.height = 0.05
wv.width = 0.3
wv.narrowness = 1.0
wv.speed = 0.035
wv.start_position_x = -1.0
wv.time_offset = 0
wv.falloff_radius = 0.0
canada_sky = label("Lbl_Canada_Sky", "CANADA", 0.11, CX + 0.04, FY - 1.3, C4, M_PIN_CA, z=0.0, extrude=0.012)
canada_sky.rotation_euler = (math.radians(90), 0, math.radians(180))
kloc(canada_sky, F(29.4), z=-0.12)
kloc(canada_sky, F(30.15), z=0.29)
kloc(canada_sky, F(30.15) + 5, z=0.275)

# ================================================================ SHOT 5: latitude (31.55-42.5 s)
cam5 = new_cam("Cam_S5", C5, lens=30, clip=(0.05, 500))
scenes["shot_05"].camera = cam5
compass(cam5, C5)
cam_key(cam5, 947, 0.35, -0.6, 7.5, tilt=28)
cam_key(cam5, F(35.4), 0.2, -0.45, 6.6, tilt=28)
cam_key(cam5, F(37.7), SX(-120.6), SY(43.3), 12.0, tilt=28)
cam_key(cam5, 1275, SX(-120.6), SY(43.3), 11.2, tilt=28)

WS = (SX(-83.03), SY(42.31))
p5 = pin("Pin_Windsor_S5", C5, M_PIN_CA, 0.6, *WS)
p5.location.z = 0.15
drop(p5, 943, 0.6)
l5 = label("Lbl_Windsor_S5", "WINDSOR", 0.42, WS[0] + 0.32, WS[1] + 0.3, C5, M_WHITE, z=0.2, align="LEFT")
pop(l5, 944)
pulse(l5, F(32.9))
l5b = label("Lbl_Lat_S5", "42.3°N", 0.36, WS[0] + 0.34, WS[1] - 0.12, C5, M_WHITE, z=0.2, align="LEFT")
pop(l5b, 946)
kscale(l5b, F(35.5), 1.0)
kscale(l5b, F(35.75), 0.001)

bm = bmesh.new()
vs = [bm.verts.new(p) for p in ((-1, -0.045, 0), (0, -0.045, 0), (0, 0.045, 0), (-1, 0.045, 0))]
bm.faces.new(vs)
me = bpy.data.meshes.new("LatLine")
bm.to_mesh(me)
bm.free()
M_LAT = mat("M_LatLine", "FF2D4B", 0.4, emit=1.6)
latl = obj("LatLine", me, C5, [M_LAT], (WS[0], WS[1], 0.32))
latl.visible_shadow = False
full = WS[0] - SX(-125.5)
kscale(latl, F(33.6), (0.001, 1, 1))
kscale(latl, F(34.2), (1.3, 1, 1))
kscale(latl, F(35.55), (1.3, 1, 1))
kscale(latl, F(37.6), (full, 1, 1))
# travelling tag rides just behind the line's leading end
l5c = label("Lbl_Lat_Run", "42.3°N", 0.68, WS[0] + 0.3, SY(42.3) + 0.42, C5, M_NAVY, z=0.4)
l5c.visible_shadow = False
kscale(l5c, F(35.55), 0.001)
kscale(l5c, F(35.75), 1.0)
for fr, sc in ((F(35.55), 1.3), (F(37.6), full)):
    kloc(l5c, fr, x=WS[0] - sc + 1.6)

# drop() keys z from 0; the Windsor pin sits on the slab top in shot 5
for o in (p5,):
    ad = o.animation_data
    try:
        from bpy_extras import anim_utils
        cb = anim_utils.action_ensure_channelbag_for_slot(ad.action, ad.action_slot)
        fcs = cb.fcurves
    except Exception:
        fcs = ad.action.fcurves
    for fc in fcs:
        if fc.data_path == "location" and fc.array_index == 2:
            for kp in fc.keyframe_points:
                kp.co.y += 0.15
                kp.handle_left.y += 0.15
                kp.handle_right.y += 0.15

for name, *_ in SHOTS:
    scenes[name].frame_set(scenes[name].frame_start)
bpy.context.window_manager  # noqa
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SAVED", OUT, "objects:", len(bpy.data.objects), "scenes:", [s.name for s in bpy.data.scenes])
