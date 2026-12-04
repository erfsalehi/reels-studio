"""butcherbird: 'The Butcherbird' (shrike) reel. 44.5 s, 1080x1920, 30 fps, one scene, 16 camera cuts.

Run headless:  blender -b --factory-startup --python-exit-code 1 --python build_scene.py -- <out.blend>

Layout: seven sets on one meadow, spaced 40 m apart along X, every camera looks roughly +Y.
  A x=0    hook / meet the shrike / loop tail      E x=160  thorn as anchor
  B x=40   thorn bush gallery                       F x=200  pantry + courtship
  C x=80   barbed-wire fence                        G x=240  lubber grasshopper + sun timelapse
  D x=120  no talons
Timing comes from the Whisper word timings of audio/vo.wav (see beats.md). F(t) maps seconds to frames.
Birds and prey are rigid-part toon models (empties as joints), coloured with vertex colours.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

OUT = sys.argv[sys.argv.index("--") + 1]
REEL = os.path.dirname(os.path.dirname(os.path.abspath(OUT)))
FPS = 30
random.seed(7)


def F(t):
    return int(round(t * FPS)) + 1


END_T = 44.5
CUTS = [("cam1", 0.0), ("cam2a", 3.7), ("cam2b", 6.6), ("cam3a", 9.5), ("cam3b", 12.0), ("cam4a", 14.2),
        ("cam4b", 17.8), ("cam5a", 20.2), ("cam5b", 22.8), ("cam6", 25.6), ("cam7a", 29.6), ("cam7b", 32.0),
        ("cam8a", 34.8), ("cam8b", 37.5), ("cam8c", 40.6), ("cam9", 42.5)]
SET = {k: Vector((40.0 * i, 0, 0)) for i, k in enumerate("ABCDEFG")}

# ---------------------------------------------------------------- scene reset
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
SC = bpy.context.scene
ROOTCOL = SC.collection


def coll(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in ROOTCOL.children:
        ROOTCOL.children.link(c)
    return c


CUR = [coll("ENV")]


# ---------------------------------------------------------------- colours / materials
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


def bsdf_of(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def setin(node, name, val):
    if name in node.inputs:
        node.inputs[name].default_value = val


def mat_solid(name, hexc, rough=0.5, metal=0.0, emit=0.0, coat=0.0, sheen=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    b = bsdf_of(m)
    c = lin(hexc)
    setin(b, "Base Color", (*c, 1))
    setin(b, "Roughness", rough)
    setin(b, "Metallic", metal)
    setin(b, "Coat Weight", coat)
    setin(b, "Sheen Weight", sheen)
    if emit:
        setin(b, "Emission Color", (*c, 1))
        setin(b, "Emission Strength", emit)
    if alpha < 1:
        setin(b, "Alpha", alpha)
    m.diffuse_color = (*c, 1)
    return m


def mat_vcol(name, rough=0.6, coat=0.0, sheen=0.0, emit=0.0, bump=0.0, bump_scale=60.0, sss=0.0, stretch=None):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = bsdf_of(m)
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    nt.links.new(vc.outputs["Color"], b.inputs["Base Color"])
    if emit:
        nt.links.new(vc.outputs["Color"], b.inputs["Emission Color"])
        setin(b, "Emission Strength", emit)
    setin(b, "Roughness", rough)
    setin(b, "Coat Weight", coat)
    setin(b, "Sheen Weight", sheen)
    setin(b, "Sheen Roughness", 0.35)
    if sss:
        setin(b, "Subsurface Weight", sss)
        setin(b, "Subsurface Radius", (0.06, 0.04, 0.03))
        setin(b, "Subsurface Scale", 0.05)
    if bump:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        vin = tc.outputs["Object"]
        if stretch:  # feather streaks: noise stretched along one axis
            mp = nt.nodes.new("ShaderNodeMapping")
            mp.inputs["Scale"].default_value = stretch
            nt.links.new(vin, mp.inputs["Vector"])
            vin = mp.outputs["Vector"]
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = bump_scale
        nz.inputs["Detail"].default_value = 6.0
        nt.links.new(vin, nz.inputs["Vector"])
        bp_ = nt.nodes.new("ShaderNodeBump")
        bp_.inputs["Strength"].default_value = bump
        bp_.inputs["Distance"].default_value = 0.02
        nt.links.new(nz.outputs["Fac"], bp_.inputs["Height"])
        nt.links.new(bp_.outputs["Normal"], b.inputs["Normal"])
    return m


M_FEATHER = mat_vcol("M_Feather", rough=0.82, sheen=0.7, bump=0.28, bump_scale=55, sss=0.18, stretch=(1.0, 3.0, 1.0))
M_MATTE = mat_vcol("M_ClayMatte", rough=0.55, bump=0.06, bump_scale=40, sss=0.08)
M_GLOSS = mat_vcol("M_ClayGloss", rough=0.18, coat=0.6)
M_GRASS = mat_vcol("M_Grass", rough=0.7)
M_FAR = mat_vcol("M_Far", rough=0.9)
M_BEAK = mat_solid("M_Beak", "#1c1c1e", rough=0.5, coat=0.0)
M_LEG = mat_solid("M_Leg", "#34302c", rough=0.6)
M_THORN = mat_solid("M_Thorn", "#8a3f2c", rough=0.45)
M_POST = mat_solid("M_Post", "#7a5a3c", rough=0.85)
M_WIRE = mat_solid("M_Wire", "#7b6656", rough=0.4, metal=0.6)
M_NOTE = mat_solid("M_Note", "#ffffff", rough=0.3, emit=0.8)
M_HEART = mat_solid("M_Heart", "#ff4f86", rough=0.3, emit=1.2, coat=0.6)
M_CATCH = mat_solid("M_Catch", "#ffffff", emit=4.0)
M_SUN = mat_solid("M_Sun", "#ffd35a", emit=12.0)
M_CLOUD = mat_solid("M_Cloud", "#ffffff", rough=0.9, emit=0.35)


def mat_bark():
    m = bpy.data.materials.new("M_Bark")
    nt = m.node_tree
    b = bsdf_of(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 9.0
    nz.inputs["Detail"].default_value = 8.0
    nz.inputs["Distortion"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*lin("#3a2016"), 1)
    ramp.color_ramp.elements[1].color = (*lin("#8a5034"), 1)
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nz2 = nt.nodes.new("ShaderNodeTexNoise")
    nz2.inputs["Scale"].default_value = 45.0
    nz2.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], nz2.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.7
    bump.inputs["Distance"].default_value = 0.03
    nt.links.new(nz2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    setin(b, "Roughness", 0.8)
    return m


M_BARK = mat_bark()


def mat_ground():
    m = bpy.data.materials.new("M_Ground")
    nt = m.node_tree
    b = bsdf_of(m)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.08
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*lin("#7f9a3e"), 1)
    ramp.color_ramp.elements[1].color = (*lin("#cdbf6a"), 1)
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    setin(b, "Roughness", 0.95)
    return m


def mat_glow():
    m = bpy.data.materials.new("M_ToxicGlow")
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED":
            nt.nodes.remove(n)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.3
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin("#7dff3a"), 1)
    em.inputs["Strength"].default_value = 4.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    # facing camera -> transparent, mid-angles -> glow, silhouette fades out (soft halo, no hard dome edge)
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(lw.outputs["Facing"], m1.inputs[0])
    nt.links.new(inv.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new("ShaderNodeMath")
    m2.operation = "MULTIPLY"
    m2.inputs[1].default_value = 1.6
    nt.links.new(m1.outputs[0], m2.inputs[0])
    nt.links.new(m2.outputs[0], mix.inputs["Fac"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    m.surface_render_method = "BLENDED"
    return m, em


M_GROUND = mat_ground()
M_GLOW, GLOW_EMIT = mat_glow()
M_PUFF = mat_solid("M_Puff", "#86ff4a", rough=0.5, emit=2.5)
M_PUFFEYE = mat_solid("M_PuffEye", "#13300c", rough=0.5)


# ---------------------------------------------------------------- object helpers
def link(ob):
    CUR[0].objects.link(ob)
    return ob


def empty(name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), size=0.1):
    e = link(bpy.data.objects.new(name, None))
    e.empty_display_size = size
    e.parent = parent
    e.location = loc
    e.rotation_euler = [math.radians(a) for a in rot]
    return e


def R(rot):
    return Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()


def align_z(d):
    return Vector(d).normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()


class Builder:
    """Accumulates primitives into one bmesh with a vertex colour layer and material indices."""

    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.verts.layers.float_color.new("Col")

    def _finish(self, verts, color, mat, paint=None, local=None):
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            f.material_index = mat
        for v in verts:
            if paint is not None:
                c = paint(local[v])
            else:
                c = color
            c = lin(c) if isinstance(c, str) else Vector(c)
            v[self.col] = (c[0], c[1], c[2], 1.0)

    def ellipsoid(self, radii, loc=(0, 0, 0), rot=(0, 0, 0), color="#ffffff", mat=0, paint=None, seg=32, rings=16):
        r = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=1.0)
        vs = r["verts"]
        local = {v: Vector((v.co.x, v.co.y, v.co.z)) for v in vs}
        M = Matrix.Translation(loc) @ R(rot) @ Matrix.Diagonal((*radii, 1))
        for v in vs:
            v.co = M @ v.co
        self._finish(vs, color, mat, paint, local)
        return vs

    def seg(self, p0, p1, r0, r1, color="#ffffff", mat=0, n=12, cap=True):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        L = d.length
        r = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=n, radius1=r0, radius2=max(r1, 0.0), depth=L,
                                  matrix=Matrix.Translation(p0) @ align_z(d) @ Matrix.Translation((0, 0, L / 2)))
        self._finish(r["verts"], color, mat)
        return r["verts"]

    def chain(self, pts, r0, r1, color, mat=0, n=10, joints=True):
        k = len(pts) - 1
        for i in range(k):
            ra = r0 + (r1 - r0) * i / k
            rb = r0 + (r1 - r0) * (i + 1) / k
            self.seg(pts[i], pts[i + 1], ra, rb, color, mat, n)
            if joints and i > 0:
                self.ellipsoid((ra, ra, ra), pts[i], color=color, mat=mat, seg=n, rings=6)

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0), color="#000000", mat=0):
        r = bmesh.ops.create_cube(self.bm, size=1.0,
                                  matrix=Matrix.Translation(loc) @ R(rot) @ Matrix.Diagonal((*size, 1)))
        self._finish(r["verts"], color, mat)

    def build(self, name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), mats=(M_MATTE,), smooth=True):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        if smooth:
            me.shade_smooth()
        for m in mats:
            me.materials.append(m)
        ob = link(bpy.data.objects.new(name, me))
        ob.parent = parent
        ob.location = loc
        ob.rotation_euler = [math.radians(a) for a in rot]
        return ob


def xeyes(b, center, normal, size=0.03, mat=0):
    """Two crossed bars (cartoon 'dead' eye) lying on a surface."""
    n = Vector(normal).normalized()
    up = Vector((0, 0, 1))
    t1 = (up - n * up.dot(n))
    if t1.length < 1e-3:
        t1 = Vector((1, 0, 0))
    t1.normalize()
    t2 = n.cross(t1)
    c = Vector(center) + n * size * 0.12
    for a in (t1 + t2, t1 - t2):
        a = a.normalized()
        b.seg(c - a * size * 0.5, c + a * size * 0.5, size * 0.13, size * 0.13, "#111111", mat, n=6)


def live_eye(b, center, normal, r=0.02):
    n = Vector(normal).normalized()
    c = Vector(center)
    b.ellipsoid((r, r, r), c, color="#f4f4f0", mat=1, seg=12, rings=8)
    b.ellipsoid((r * 0.6, r * 0.6, r * 0.6), c + n * r * 0.6, color="#0e0e0e", mat=1, seg=12, rings=8)


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def mixc(a, b, t):
    a, b = (lin(a) if isinstance(a, str) else a), (lin(b) if isinstance(b, str) else b)
    return a.lerp(b, t)


# ---------------------------------------------------------------- keyframes
def K(ob, path, t, val, frame=None):
    f = frame if frame is not None else F(t)
    if path == "rotation_euler":
        val = [math.radians(a) for a in val]
    setattr(ob, path, val)
    ob.keyframe_insert(path, frame=f)


def KS(sock, t, val, frame=None):
    sock.default_value = val
    sock.keyframe_insert("default_value", frame=frame if frame is not None else F(t))


def Kval(idblock, path, t, val, frame=None):
    setattr(idblock, path, val)
    idblock.keyframe_insert(path, frame=frame if frame is not None else F(t))


# ---------------------------------------------------------------- the shrike
PAL_MALE = dict(grey="#8f8b86", grey2="#b4afa8", white="#f1ece3", black="#1d1c1e", wingw="#f4efe6")
PAL_FEMALE = dict(grey="#a29d96", grey2="#c2bcb4", white="#f3eee6", black="#3a3836", wingw="#f4efe6")


def build_bird(name, pal, loc, yaw):
    root = empty(name, loc=loc, rot=(0, 0, yaw), size=0.3)
    bp = empty(name + "_BodyPivot", root, (0, 0, 0.12))

    def body_paint(n):
        w = smooth(-0.12, 0.18, n.x * 0.75 - n.z * 0.75 - 0.08)
        return mixc(pal["grey"], pal["white"], w)

    b = Builder()
    b.ellipsoid((0.31, 0.28, 0.34), paint=body_paint, seg=48, rings=28)
    # soft chest-feather tufts along the grey/white boundary
    body = b.build(name + "_Body", bp, (0, 0, 0.31), (0, 20, 0), mats=(M_FEATHER,))

    def ruff_paint(n):
        return mixc(pal["grey"], pal["white"], smooth(-0.25, 0.15, n.x * 0.85 - n.z * 0.3))


    hp = empty(name + "_HeadPivot", bp, (0.10, 0, 0.44))

    def head_paint(n):
        zc = 0.08 + 0.12 * n.x
        band = smooth(0.27, 0.19, abs(n.z - zc)) * smooth(-0.6, -0.4, n.x)
        throat = smooth(zc - 0.19, zc - 0.29, n.z) * smooth(-0.35, -0.1, n.x)
        top = smooth(0.55, 0.95, n.z)
        c = mixc(pal["grey"], pal["grey2"], top * 0.6)
        c = c.lerp(lin(pal["white"]), throat)
        return c.lerp(lin(pal["black"]), band)

    b = Builder()
    b.ellipsoid((0.275, 0.27, 0.27), paint=head_paint, seg=48, rings=28)
    # crest tuft at the back of the crown
    for k, (x, z, r) in enumerate(((-0.12, 0.22, 0.08), (-0.19, 0.18, 0.065), (-0.06, 0.25, 0.07))):
        b.ellipsoid((r * 1.3, r * 0.9, r * 0.7), (x, 0, z), (0, 25 + 10 * k, 0),
                    paint=lambda n: mixc(pal["grey"], pal["grey2"], smooth(-0.2, 0.8, n.z) * 0.6), seg=16, rings=10)
    # eyes: dark glossy iris with a pupil cap, plus a catch-light
    for s in (1, -1):
        d = Vector((0.55, 0.72 * s, 0.15)).normalized()
        c = d * 0.215
        re = 0.07
        q = d.to_track_quat("Z", "Y")
        r = bmesh.ops.create_uvsphere(b.bm, u_segments=20, v_segments=12, radius=re)
        loc_ = {v: v.co.copy() / re for v in r["verts"]}
        for v in r["verts"]:
            v.co = q.to_matrix() @ v.co + c
        b._finish(r["verts"], None, 1,
                  lambda n: "#050505" if n.z > 0.80 else ("#4a2410" if n.z > 0.45 else "#120c0a"), loc_)
        cl = c + (d + Vector((0.35, 0, 0.55))).normalized() * re * 0.95
        b.ellipsoid((0.014, 0.014, 0.014), cl, color="#ffffff", mat=2, seg=8, rings=6)
    head = b.build(name + "_Head", hp, (0.02, 0, 0.17), mats=(M_FEATHER, M_GLOSS, M_CATCH))

    # beak: upper hooked cone + hinged lower jaw
    b = Builder()
    r = bmesh.ops.create_cone(b.bm, cap_ends=True, segments=20, radius1=0.078, radius2=0.0, depth=0.23,
                              matrix=R((0, 90, 0)) @ Matrix.Translation((0, 0, 0.115)))
    for v in r["verts"]:
        t = v.co.x / 0.23
        if t > 0.45:
            v.co.z -= 0.22 * (t - 0.45) ** 2
        v.co.z *= 0.85
    b._finish(r["verts"], "#1c1c1e", 0)
    beak = b.build(name + "_Beak", head, (0.24, 0, -0.012), mats=(M_BEAK,))
    tip = empty(name + "_BeakTip", beak, (0.2, 0, -0.045), size=0.03)
    jaw = empty(name + "_Jaw", head, (0.235, 0, -0.045))
    b = Builder()
    r = bmesh.ops.create_cone(b.bm, cap_ends=True, segments=16, radius1=0.052, radius2=0.0, depth=0.15,
                              matrix=R((0, 95, 0)) @ Matrix.Translation((0, 0, 0.075)))
    for v in r["verts"]:
        v.co.z *= 0.7
    b._finish(r["verts"], "#1c1c1e", 0)
    b.build(name + "_LowerBeak", jaw, mats=(M_BEAK,))
    # open-mouth interior (pink), hidden when the jaw is closed
    b = Builder()
    b.ellipsoid((0.05, 0.03, 0.012), (0.04, 0, -0.012), color="#e07a86")
    b.build(name + "_Mouth", jaw, mats=(M_MATTE,))

    wings = []
    for s in (1, -1):
        wp = empty(name + ("_WingPivotL" if s > 0 else "_WingPivotR"), bp, (0.04, 0.21 * s, 0.48))

        def wing_paint(n, s=s):
            patch = smooth(-0.35, -0.2, n.x) * smooth(0.2, 0.05, n.x) * smooth(0.1, -0.15, n.z) * smooth(-0.2, 0.3, n.y * s)
            cov = smooth(0.35, 0.65, n.z)
            c = mixc(pal["black"], pal["grey"], cov)
            return c.lerp(lin(pal["wingw"]), patch)

        def prim_paint(n, k=0):
            edge = smooth(-0.55, -0.8, n.z)
            patch = smooth(0.15, 0.45, n.x) if k < 2 else 0.0
            return mixc(pal["black"], pal["wingw"], max(edge * 0.9, patch))

        b = Builder()
        b.ellipsoid((0.27, 0.06, 0.16), paint=wing_paint, seg=32, rings=16)
        # covert row (grey scallops) along the top of the wing
        for k in range(4):
            b.ellipsoid((0.075, 0.03, 0.05), (0.12 - 0.075 * k, 0.04 * s, 0.1 - 0.012 * k), (0, -10, 0),
                        paint=lambda n: mixc(pal["grey"], pal["grey2"], smooth(-0.4, 0.8, n.z) * 0.5), seg=14, rings=8)
        # layered black primaries with white edges, fanning past the wing tip
        for k in range(4):
            b.ellipsoid((0.2, 0.016, 0.048), (-0.12 - 0.05 * k, (0.045 - 0.006 * k) * s, -0.05 - 0.028 * k),
                        (0, -6 - 4 * k, 2 * s), paint=lambda n, k=k: prim_paint(n, k), seg=20, rings=10)
        b.build(name + ("_WingL" if s > 0 else "_WingR"), wp, (-0.15, 0.035 * s, -0.08), (0, -35, 8 * s),
                mats=(M_FEATHER,))
        wings.append(wp)

    tp = empty(name + "_TailPivot", bp, (-0.18, 0, 0.12))
    b = Builder()
    for k, (y, yaw) in enumerate(((0.0, 0), (0.045, 7), (-0.045, -7), (0.08, 13), (-0.08, -13))):
        L = 0.32 - 0.02 * abs(k - 0) // 2
        b.ellipsoid((L, 0.04, 0.022), (0, y, 0.004 * k), (0, 0, yaw),
                    paint=lambda n, y=y: mixc(pal["black"], pal["wingw"], smooth(0.7, 0.95, abs(n.y)) * (1 if abs(y) > 0.06 else 0) + smooth(-0.85, -0.97, n.x) * 0.8),
                    seg=24, rings=10)
    b.build(name + "_Tail", tp, (-0.20, 0, -0.13), (0, -45, 0), mats=(M_FEATHER,))

    legs = []
    for s in (1, -1):
        lp = empty(name + ("_LegL" if s > 0 else "_LegR"), root, (0.02, 0.075 * s, 0.2))
        b = Builder()
        foot = Vector((-0.01, 0, -0.2))
        b.seg((0, 0, 0.02), foot, 0.027, 0.021, "#2e2a27", n=12)
        b.ellipsoid((0.028, 0.028, 0.022), foot, color="#2e2a27", seg=12, rings=8)
        for a in (-28, 0, 28):
            d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
            p1 = foot + d * 0.07 + Vector((0, 0, 0.004))
            p2 = p1 + d * 0.022 + Vector((0, 0, -0.035))
            b.chain([foot, p1, p2], 0.018, 0.008, "#2e2a27", n=10)
        b.chain([foot, foot + Vector((-0.055, 0, 0.0)), foot + Vector((-0.07, 0, -0.03))], 0.016, 0.008, "#2e2a27", n=10)
        b.build(name + ("_LegMeshL" if s > 0 else "_LegMeshR"), lp, mats=(M_LEG,))
        legs.append(lp)

    return dict(root=root, body=bp, head=hp, jaw=jaw, tip=tip, wl=wings[0], wr=wings[1], tail=tp,
                ll=legs[0], lr=legs[1], yaw=yaw)


def P(bd, t, root=None, rot=None, body=None, bscale=None, head=None, jaw=None, wings=None, tail=None,
      ll=None, lr=None, llz=None, lrz=None):
    """Key a bird pose at time t. head=(pitch,yaw[,roll]), wings=open degrees, rot=(roll,pitch,yaw_extra)."""
    if root is not None:
        K(bd["root"], "location", t, root)
    if rot is not None:
        K(bd["root"], "rotation_euler", t, (rot[0], rot[1], bd["yaw"] + rot[2]))
    if body is not None:
        K(bd["body"], "rotation_euler", t, (body[0], body[1], 0))
    if bscale is not None:
        K(bd["body"], "scale", t, bscale if hasattr(bscale, "__len__") else (bscale,) * 3)
    if head is not None:
        roll = head[2] if len(head) > 2 else 0
        K(bd["head"], "rotation_euler", t, (roll, head[0], head[1]))
    if jaw is not None:
        K(bd["jaw"], "rotation_euler", t, (0, jaw, 0))
    if wings is not None:
        w = wings if hasattr(wings, "__len__") else (wings, 0)
        K(bd["wl"], "rotation_euler", t, (w[0], w[1], -w[1] * 0.3))
        K(bd["wr"], "rotation_euler", t, (-w[0], w[1], w[1] * 0.3))
    if tail is not None:
        K(bd["tail"], "rotation_euler", t, (0, tail, 0))
    if ll is not None:
        K(bd["ll"], "rotation_euler", t, (0, ll, 0))
    if lr is not None:
        K(bd["lr"], "rotation_euler", t, (0, lr, 0))
    if llz is not None:
        K(bd["ll"], "location", t, (0.02, 0.075, 0.2 + llz))
    if lrz is not None:
        K(bd["lr"], "location", t, (0.02, -0.075, 0.2 + lrz))


def rest(bd, t, **kw):
    P(bd, t, head=kw.get("head", (0, 0)), jaw=0, wings=0, tail=0, body=(0, 0), bscale=kw.get("bscale", 1.0))


def sing(bd, t0, t1, period=0.24, pitch=-12):
    t = t0
    i = 0
    while t < t1 - 1e-6:
        o = i % 2 == 0
        P(bd, t, jaw=32 if o else 5, head=(pitch - (4 if o else 0), 4 if o else -4, 3 if o else -3))
        t += period
        i += 1


def flap(bd, t0, t1, period=0.1, amp=70):
    t = t0
    i = 0
    while t < t1 - 1e-6:
        P(bd, t, wings=(amp if i % 2 == 0 else 10, -15 if i % 2 == 0 else 10))
        t += period / 2
        i += 1


def world_of(ob, t):
    SC.frame_set(F(t))
    bpy.context.view_layer.update()
    return ob.matrix_world.copy()


# ---------------------------------------------------------------- prey builders
def prey_beetle(name, dead=True, s=1.0, green=True):
    b = Builder()
    shell = "#3f8a2e" if green else "#2a2320"

    def shell_paint(n):
        seam = smooth(0.08, 0.02, abs(n.y)) * smooth(0.0, 0.3, n.z)
        return mixc(shell, "#14240f", seam * 0.8).lerp(lin("#9fdc6a" if green else "#5a4a40"), smooth(0.75, 1.0, n.z) * 0.35)

    b.ellipsoid((0.12 * s, 0.085 * s, 0.065 * s), (0, 0, 0.0), paint=shell_paint, mat=1, seg=24, rings=12)
    b.ellipsoid((0.05 * s, 0.06 * s, 0.04 * s), (0.11 * s, 0, 0.0), color="#1c2a17", mat=1, seg=16, rings=8)
    hc = Vector((0.155 * s, 0, 0.0))
    b.ellipsoid((0.04 * s, 0.045 * s, 0.035 * s), hc, color="#1a1a1a", mat=1, seg=16, rings=8)
    for side in (1, -1):
        b.chain([hc + Vector((0.02, 0.02 * side, 0.015)) * s, hc + Vector((0.07, 0.05 * side, 0.06)) * s,
                 hc + Vector((0.11, 0.07 * side, 0.075)) * s], 0.006 * s, 0.004 * s, "#1a1a1a", n=6)
        ec = hc + Vector((0.025, 0.03 * side, 0.012)) * s
        en = Vector((0.6, 0.75 * side, 0.3))
        if dead:
            xeyes(b, ec, en, 0.028 * s, mat=0)
        else:
            live_eye(b, ec, en, 0.013 * s)
        for k, x in enumerate((0.06, 0.0, -0.06)):
            p0 = Vector((x, 0.06 * side, -0.02)) * s
            if dead:  # legs curled up in the air
                p1 = p0 + Vector((0.01, 0.05 * side, 0.03)) * s
                p2 = p1 + Vector((0.0, 0.01 * side, 0.05)) * s
            else:
                p1 = p0 + Vector((0.01 * (1 - k), 0.06 * side, 0.0)) * s
                p2 = p1 + Vector((0.01 * (1 - k), 0.02 * side, -0.06)) * s
            b.chain([p0, p1, p2], 0.008 * s, 0.005 * s, "#1a1a1a", n=6)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


def prey_lizard(name, s=1.0):
    b = Builder()
    g, dg, belly = "#7cc242", "#4f8f2a", "#c9e68a"

    def bp(n):
        return mixc(belly, g, smooth(-0.5, 0.1, n.z)).lerp(lin(dg), smooth(0.6, 1.0, n.z) * 0.5)

    b.ellipsoid((0.17 * s, 0.065 * s, 0.055 * s), paint=bp, seg=24, rings=12)
    hc = Vector((0.21 * s, 0, 0.012 * s))
    b.ellipsoid((0.085 * s, 0.055 * s, 0.042 * s), hc, paint=bp, seg=20, rings=10)
    tail = [Vector((-0.13, 0, 0)), Vector((-0.26, 0.03, -0.02)), Vector((-0.38, 0.0, -0.06)),
            Vector((-0.47, -0.05, -0.12)), Vector((-0.5, -0.06, -0.19))]
    b.chain([p * s for p in tail], 0.05 * s, 0.006 * s, g, n=12)
    for x, side in ((0.09, 1), (0.09, -1), (-0.09, 1), (-0.09, -1)):
        p0 = Vector((x, 0.05 * side, -0.01)) * s
        p1 = p0 + Vector((0.02, 0.07 * side, -0.02)) * s
        p2 = p1 + Vector((0.03, 0.02 * side, -0.04)) * s
        b.chain([p0, p1, p2], 0.016 * s, 0.009 * s, g, n=8)
    for side in (1, -1):
        xeyes(b, hc + Vector((0.025, 0.038 * side, 0.02)) * s, (0.3, side, 0.5), 0.032 * s)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


def prey_mouse(name, s=1.0):
    b = Builder()
    fur, pink = "#9b97a0", "#f0a3ad"
    b.ellipsoid((0.14 * s, 0.095 * s, 0.09 * s), color=fur, seg=24, rings=12)
    hc = Vector((0.15 * s, 0, 0.035 * s))
    b.ellipsoid((0.08 * s, 0.065 * s, 0.062 * s), hc, (0, -8, 0), color=fur, seg=20, rings=10)
    b.ellipsoid((0.018 * s,) * 3, hc + Vector((0.08, 0, -0.005)) * s, color=pink, mat=1, seg=10, rings=6)
    for side in (1, -1):
        b.ellipsoid((0.045 * s, 0.012 * s, 0.05 * s), hc + Vector((-0.02, 0.05 * side, 0.065)) * s,
                    (0, -10, 20 * side), color="#d88d99", seg=16, rings=8)
        xeyes(b, hc + Vector((0.035, 0.048 * side, 0.02)) * s, (0.5, side, 0.35), 0.03 * s)
        for x in (0.08, -0.08):
            b.ellipsoid((0.025 * s, 0.015 * s, 0.012 * s), Vector((x, 0.06 * side, -0.08)) * s, color=pink, seg=10,
                        rings=6)
    tail = [Vector((-0.13, 0, -0.01)), Vector((-0.22, 0.02, -0.06)), Vector((-0.26, -0.02, -0.15)),
            Vector((-0.24, -0.05, -0.24))]
    b.chain([p * s for p in tail], 0.012 * s, 0.005 * s, pink, n=8)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


def prey_sparrow(name, s=1.0):
    b = Builder()

    def bp(n):
        return mixc("#e8dccb", "#8a6440", smooth(-0.3, 0.25, n.z - n.x * 0.4))

    b.ellipsoid((0.15 * s, 0.12 * s, 0.13 * s), paint=bp, seg=24, rings=12)
    hc = Vector((0.14 * s, 0, 0.08 * s))
    b.ellipsoid((0.085 * s,) * 3, hc, paint=lambda n: mixc("#d8cab8", "#7a5434", smooth(-0.2, 0.3, n.z)),
                seg=20, rings=10)
    b.seg(hc + Vector((0.07, 0, 0)) * s, hc + Vector((0.13, 0, -0.01)) * s, 0.022 * s, 0.0, "#c9a36a", n=10)
    for side in (1, -1):
        b.ellipsoid((0.12 * s, 0.025 * s, 0.065 * s), Vector((-0.02, 0.1 * side, 0.02)) * s, (0, -20, 0),
                    paint=lambda n: mixc("#5a3a22", "#a8784a", smooth(-0.6, 0.6, n.x)), seg=16, rings=8)
        xeyes(b, hc + Vector((0.03, 0.065 * side, 0.02)) * s, (0.4, side, 0.2), 0.03 * s)
        b.chain([Vector((0.0, 0.04 * side, -0.11)) * s, Vector((0.02, 0.05 * side, -0.07)) * s,
                 Vector((0.04, 0.05 * side, -0.02)) * s], 0.008 * s, 0.005 * s, "#7a5a40", n=6)
    b.ellipsoid((0.13 * s, 0.05 * s, 0.018 * s), Vector((-0.2, 0, -0.04)) * s, (0, -25, 0), color="#5a3a22",
                seg=16, rings=8)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


def prey_grasshopper(name, s=1.0, lubber=False):
    b = Builder()
    if lubber:
        def bp(n):
            band = 0.5 + 0.5 * math.sin(n.x * 15.0)
            c = mixc("#f2c230", "#151515", smooth(0.55, 0.8, band) * smooth(-0.9, -0.3, n.x * -1 - 0.2))
            return c.lerp(lin("#e3532d"), smooth(0.85, 1.0, n.z) * 0.6)
        body, leg, head_c = bp, "#e8b52a", "#f0c03a"
    else:
        body, leg, head_c = "#6fae3a", "#5d9a30", "#7cbd45"
    b.ellipsoid((0.17 * s, 0.06 * s, 0.065 * s), paint=body if callable(body) else None,
                color=None if callable(body) else body, seg=28, rings=14)
    hc = Vector((0.18 * s, 0, 0.02 * s))
    b.ellipsoid((0.055 * s, 0.05 * s, 0.065 * s), hc, (0, 20, 0), color=head_c, seg=20, rings=10)
    if lubber:
        for side in (1, -1):
            b.ellipsoid((0.12 * s, 0.02 * s, 0.035 * s), Vector((-0.02, 0.045 * side, 0.05)) * s, (0, -6, 0),
                        color="#c8402e", mat=1, seg=16, rings=8)
            b.seg(hc + Vector((0.0, 0.02 * side, 0.05)) * s, hc + Vector((0.05, 0.09 * side, 0.16)) * s,
                  0.006 * s, 0.004 * s, "#151515", n=6)
    for side in (1, -1):
        xeyes(b, hc + Vector((0.02, 0.042 * side, 0.025)) * s, (0.3, side, 0.3), 0.032 * s)
        # big hind leg: femur up, tibia down
        p0 = Vector((-0.02, 0.055 * side, 0.0)) * s
        p1 = Vector((-0.17, 0.08 * side, 0.12)) * s
        p2 = Vector((-0.24, 0.08 * side, -0.05)) * s
        b.chain([p0, p1], 0.03 * s, 0.018 * s, leg, n=10)
        b.chain([p1, p2], 0.012 * s, 0.008 * s, "#151515" if lubber else leg, n=8)
        for x in (0.1, 0.04):
            b.chain([Vector((x, 0.04 * side, -0.03)) * s, Vector((x + 0.02, 0.07 * side, -0.07)) * s,
                     Vector((x + 0.03, 0.08 * side, -0.11)) * s], 0.008 * s, 0.006 * s, leg, n=6)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


def note_obj(name):
    b = Builder()
    b.ellipsoid((0.07, 0.03, 0.05), (0, 0, 0), (0, -25, 0), color="#ffffff", seg=16, rings=8)
    b.seg((0.06, 0, 0.0), (0.06, 0, 0.26), 0.011, 0.011, "#ffffff", n=8)
    b.ellipsoid((0.06, 0.012, 0.025), (0.1, 0, 0.21), (0, 40, 0), color="#ffffff", seg=12, rings=6)
    ob = b.build(name, mats=(M_NOTE,))
    ob.rotation_mode = "XYZ"
    return ob


def heart_obj(name):
    b = Builder()
    for side in (1, -1):
        b.ellipsoid((0.085, 0.05, 0.085), (0.06 * side, 0, 0.03), color="#ff4f86", seg=20, rings=12)
        b.seg((0.075 * side, 0, 0.02), (0.0, 0, -0.15), 0.07, 0.008, "#ff4f86", n=16)
    return b.build(name, mats=(M_HEART,))


def skull_puff(name):
    b = Builder()
    b.ellipsoid((0.07, 0.06, 0.065), color="#86ff4a", seg=16, rings=10)
    b.ellipsoid((0.045, 0.04, 0.03), (0, 0, -0.06), color="#86ff4a", seg=12, rings=8)
    for side in (1, -1):
        b.ellipsoid((0.017, 0.012, 0.02), (0.024 * side, -0.055, 0.005), color="#13300c", mat=1, seg=10, rings=6)
    return b.build(name, mats=(M_PUFF, M_PUFFEYE))


def talon_obj(name):
    b = Builder()
    yel, claw = "#c9902e", "#0e0c0b"
    b.seg((0, 0, 5.0), (0, 0, 1.6), 0.32, 0.3, "#4a3424", n=20)  # feathered leg, out of frame
    b.seg((0, 0, 0.85), (0, 0, 1.6), 0.11, 0.3, "#4a3424", n=20)
    b.seg((0, 0, 1.0), (0, 0, 0.12), 0.1, 0.085, yel, n=16)
    for z in (0.25, 0.4, 0.55, 0.7, 0.85):
        b.ellipsoid((0.108, 0.108, 0.03), (0, 0, z), color="#a87424", seg=16, rings=6)
    b.ellipsoid((0.12, 0.12, 0.1), (0, 0, 0.1), color=yel, seg=16, rings=8)
    for a in (-30, 0, 30, 180):
        d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
        p0 = Vector((0, 0, 0.1))
        p1 = p0 + d * 0.3 + Vector((0, 0, -0.03))
        p2 = p1 + d * 0.16 + Vector((0, 0, -0.1))
        b.chain([p0, p1, p2], 0.065, 0.045, yel, n=12)
        c1 = p2 + d * 0.1 + Vector((0, 0, -0.08))
        c2 = c1 + d * 0.02 + Vector((0, 0, -0.14))
        c3 = c2 + d * -0.06 + Vector((0, 0, -0.08))
        b.chain([p2, c1, c2, c3], 0.042, 0.003, claw, mat=1, n=12)
    return b.build(name, mats=(M_MATTE, M_GLOSS))


# ---------------------------------------------------------------- branches, thorns, grass
def branch(name, pts, r0, r1, origin):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 5
    cu.resolution_u = 16
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    n = len(pts) - 1
    for i, (bpnt, p) in enumerate(zip(sp.bezier_points, pts)):
        bpnt.co = Vector(p)
        bpnt.handle_left_type = bpnt.handle_right_type = "AUTO"
        bpnt.radius = r0 + (r1 - r0) * i / n
    cu.materials.append(M_BARK)
    ob = link(bpy.data.objects.new(name, cu))
    ob.location = origin
    return ob


def on_branch(pts, r0, r1, u):
    """Point and radius at parameter u (0..1, by segment) along a polyline approximation of the branch."""
    n = len(pts) - 1
    x = max(0.0, min(n - 1e-6, u * n))
    i = int(x)
    f = x - i
    p = Vector(pts[i]).lerp(Vector(pts[i + 1]), f)
    return p, r0 + (r1 - r0) * x / n


def thorn_mesh(name, thorns, origin):
    """thorns: list of (base, dir, length, base_radius)."""
    b = Builder()
    for base, d, L, rb in thorns:
        d = Vector(d).normalized()
        p0 = Vector(base)
        p1 = p0 + d * L * 0.55
        bend = (d + Vector((0, 0, 0.35))).normalized()  # thorns curve slightly upward, like hawthorn
        p2 = p1 + bend * L * 0.45
        b.seg(p0, p1, rb, rb * 0.45, "#7a3424", n=12)
        b.ellipsoid((rb * 0.45,) * 3, p1, color="#7a3424", seg=10, rings=6)
        b.seg(p1, p2, rb * 0.45, 0.0, "#9a4a32", n=12)
    ob = b.build(name, mats=(M_THORN,))
    ob.location = origin
    return ob


def random_thorns(pts, r0, r1, count, seed, lmin=0.17, lmax=0.32, avoid=()):
    rnd = random.Random(seed)
    out = []
    count = int(count * 1.5)
    for k in range(count):
        u = (k + rnd.uniform(0.2, 0.8)) / count
        p, r = on_branch(pts, r0, r1, u)
        if any((p - Vector(a)).length < 0.18 for a in avoid):
            continue
        ang = rnd.uniform(0, 2 * math.pi)
        d = Vector((math.cos(ang) * 0.6, math.sin(ang) * 0.6, rnd.uniform(-0.2, 1.0)))
        out.append((p, d, r + rnd.uniform(lmin, lmax), r * 0.72))
    return out


def impale(prey, origin, base, d, dist, protrude, rot=(0, 0, 0), thorn_r=0.038):
    """Put prey on a thorn growing from base along d. Returns the thorn tuple (for thorn_mesh)."""
    d = Vector(d).normalized()
    prey.location = origin + Vector(base) + d * dist
    prey.rotation_euler = [math.radians(a) for a in rot]
    return (Vector(base), d, dist + protrude + 0.1, thorn_r)


def wobble(ob, t0, t1, amp=4, period=1.2, axis=0, phase=0.0):
    base = [math.degrees(a) for a in ob.rotation_euler]
    t = t0
    i = 0
    while t <= t1 + 1e-6:
        v = list(base)
        v[axis] += amp * math.sin(2 * math.pi * (t - t0) / period + phase)
        K(ob, "rotation_euler", t, v)
        t += period / 4
        i += 1


def grass(name, origin, rect, n, hmin, hmax, seed, near=None):
    rnd = random.Random(seed)
    b = Builder()
    bm = b.bm
    zones = [(rect, n, hmin, hmax)] + ([near] if near else [])
    for (x0, x1, y0, y1), cnt, h0, h1 in zones:
        for _ in range(cnt):
            x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
            h = rnd.uniform(h0, h1)
            w = rnd.uniform(0.03, 0.06) * (0.6 + h)
            yaw = rnd.uniform(0, 2 * math.pi)
            bend = Vector((math.cos(yaw + 1.3), math.sin(yaw + 1.3), 0)) * rnd.uniform(0.1, 0.45) * h
            side = Vector((math.cos(yaw), math.sin(yaw), 0))
            base_c = mixc("#4a6a22", "#6b8a2c", rnd.random())
            tip_c = mixc("#b9c65e", "#e6d686", rnd.random())
            vs = []
            segs = 4
            for i in range(segs + 1):
                t = i / segs
                c = Vector((x, y, h * t)) + bend * t * t
                ww = w * (1 - t) * 0.5
                if i < segs:
                    vs.append((bm.verts.new(c - side * ww), t))
                    vs.append((bm.verts.new(c + side * ww), t))
                else:
                    vs.append((bm.verts.new(c), t))
            for v, t in vs:
                col = base_c.lerp(tip_c, t)
                v[b.col] = (col[0], col[1], col[2], 1)
            vv = [v for v, _ in vs]
            for i in range(segs - 1):
                bm.faces.new((vv[2 * i], vv[2 * i + 1], vv[2 * i + 3], vv[2 * i + 2]))
            bm.faces.new((vv[2 * segs - 2], vv[2 * segs - 1], vv[2 * segs]))
    # daisies
    for i in range(n // 25):
        x, y = rnd.uniform(rect[0], rect[1]), rnd.uniform(rect[2], rect[3])
        z = rnd.uniform(0.15, 0.55)
        petal = "#fbf8f0" if i % 3 else "#f6d24a"
        b.seg((x, y, 0), (x, y, z), 0.006, 0.005, "#5d8a2c", n=5)
        b.ellipsoid((0.05, 0.05, 0.012), (x, y, z), (rnd.uniform(-25, 25), rnd.uniform(-25, 25), 0),
                    color=petal, seg=12, rings=6)
        b.ellipsoid((0.018, 0.018, 0.014), (x, y, z + 0.01), color="#f2b230", seg=8, rings=4)
    ob = b.build(name, mats=(M_GRASS,))
    ob.location = origin
    return ob


def IDS(socks, ident):
    return next(x for x in socks if x.identifier == ident)


# ---------------------------------------------------------------- world, ground, scenery
def build_world():
    w = bpy.data.worlds.new("World")
    SC.world = w
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.05
    mr.inputs["From Max"].default_value = 0.4
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*lin("#f6d6a8"), 1)
    el[1].position, el[1].color = 1.0, (*lin("#4a82cc"), 1)
    e = el.new(0.1)
    e.color = (*lin("#a9cbec"), 1)
    e = el.new(0.4)
    e.color = (*lin("#6f9fdc"), 1)
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    dusk = nt.nodes.new("ShaderNodeMix")
    dusk.data_type = "RGBA"
    IDS(dusk.inputs, "B_Color").default_value = (*lin("#f08a4b"), 1)
    nt.links.new(ramp.outputs["Color"], IDS(dusk.inputs, "A_Color"))
    night = nt.nodes.new("ShaderNodeMix")
    night.data_type = "RGBA"
    IDS(night.inputs, "B_Color").default_value = (*lin("#0d1633"), 1)
    nt.links.new(IDS(dusk.outputs, "Result_Color"), IDS(night.inputs, "A_Color"))
    nt.links.new(IDS(night.outputs, "Result_Color"), bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.75
    nt.links.new(bg.outputs[0], out.inputs["Surface"])
    IDS(dusk.inputs, "Factor_Float").default_value = 0.0
    IDS(night.inputs, "Factor_Float").default_value = 0.0
    return dict(dusk=IDS(dusk.inputs, "Factor_Float"), night=IDS(night.inputs, "Factor_Float"), strength=bg.inputs["Strength"])


def build_scenery():
    CUR[0] = coll("ENV")
    me = bpy.data.meshes.new("Ground")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=500)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M_GROUND)
    g = link(bpy.data.objects.new("Ground", me))
    g.location = (120, 200, 0)

    rnd = random.Random(11)
    b = Builder()
    for _ in range(110):  # distant trees
        x = rnd.uniform(-40, 300)
        y = rnd.uniform(55, 130)
        h = rnd.uniform(4, 9)
        b.seg((x, y, 0), (x, y, h * 0.6), 0.35, 0.25, "#5a3e2a", n=8)
        base = mixc("#3f6e2e", "#6a9a3c", rnd.random())
        for _ in range(rnd.randint(3, 5)):
            r = rnd.uniform(1.6, 3.0)
            b.ellipsoid((r, r, r * 0.9), (x + rnd.uniform(-1.5, 1.5), y + rnd.uniform(-1, 1), h * 0.65 + rnd.uniform(0, 2.5)),
                        color=base * rnd.uniform(0.85, 1.1), seg=12, rings=8)
    for _ in range(26):  # hills
        r = rnd.uniform(60, 120)
        b.ellipsoid((r, r * 0.6, r * 0.22), (rnd.uniform(-120, 380), rnd.uniform(170, 260), -r * 0.05),
                    color=mixc("#7fa86a", "#9fbf8a", rnd.random()), seg=24, rings=12)
    b.build("FarScenery", mats=(M_FAR,))

    b = Builder()
    for _ in range(28):  # clouds
        cx, cy, cz = rnd.uniform(-160, 420), rnd.uniform(330, 420), rnd.uniform(70, 150)
        for _ in range(rnd.randint(5, 8)):
            r = rnd.uniform(9, 18)
            b.ellipsoid((r * 1.4, r, r * 0.8), (cx + rnd.uniform(-22, 22), cy + rnd.uniform(-5, 5), cz + rnd.uniform(-4, 6)),
                        color="#ffffff", seg=16, rings=10)
    b.build("Clouds", mats=(M_CLOUD,))

    for k, o in SET.items():
        grass(f"Grass_{k}", o, (-5, 5, -1.0, 12), 8000, 0.3, 0.85, seed=ord(k) * 13,
              near=((-4.5, 4.5, -3.6, -1.0), 1300, 0.5, 1.0))


def build_lights():
    CUR[0] = coll("ENV")
    lights = {}
    # golden hour: low warm key from behind-left (rim glow), soft warm front fill, cool sky fill
    for name, d, col, en, ang in (("KeySun", (0.75, -0.55, -0.38), "#ffaa5e", 6.0, 3.0),
                                  ("RimSun", (-0.35, -1.0, -0.3), "#ffcf8a", 3.6, 5.0),
                                  ("FillSun", (0.45, 1.0, -0.45), "#ffe4c8", 1.6, 25.0)):
        ld = bpy.data.lights.new(name, "SUN")
        ld.energy = en
        ld.color = lin(col)
        ld.angle = math.radians(ang)
        ob = link(bpy.data.objects.new(name, ld))
        ob.rotation_euler = Vector(d).normalized().to_track_quat("-Z", "Y").to_euler()
        lights[name] = ld
    lights["FillSun"].use_shadow = False
    return lights


# ---------------------------------------------------------------- cameras
CAMS = {}


TELE = 1.6  # telephoto look: longer lens, camera pulled back by the same factor -> same framing, creamier bokeh


def camera(name, lens, keys, fstop=2.4, set_key="A", tele=None):
    o = SET[set_key]
    m = TELE if tele is None else tele
    keys = [(t, Vector(look) + (Vector(pos) - Vector(look)) * m, look) for t, pos, look in keys]
    lens = lens * m
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = "AUTO"
    cd.sensor_width = 36
    cd.clip_start = 0.05
    cd.clip_end = 1200
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop * 0.2
    cam = link(bpy.data.objects.new(name, cd))
    tgt = empty(name + "_Aim", size=0.05)
    c = cam.constraints.new("TRACK_TO")
    c.target = tgt
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    cd.dof.focus_object = tgt
    for t, pos, look in keys:
        K(cam, "location", t, o + Vector(pos))
        K(tgt, "location", t, o + Vector(look))
    CAMS[name] = cam
    return cam, tgt


def shake(cam, t, amp=0.03, n=6):
    base = cam.location.copy()
    SC.frame_set(F(t))
    base = cam.location.copy()
    rnd = random.Random(3)
    for i in range(n):
        K(cam, "location", None, base + Vector((rnd.uniform(-amp, amp), 0, rnd.uniform(-amp, amp))) * (1 - i / n),
          frame=F(t) + i)
    K(cam, "location", None, base, frame=F(t) + n)


# ---------------------------------------------------------------- music notes, hearts, puffs
def spawn_note(name, tip_obj, t0, life=1.3, drift=(0.35, 0, 0.75)):
    n = note_obj(name)
    SC.frame_set(F(t0))
    bpy.context.view_layer.update()
    p0 = tip_obj.matrix_world.translation + Vector((0.05, -0.03, 0.08))
    d = Vector(drift)
    K(n, "location", t0, p0)
    K(n, "scale", t0, (0, 0, 0))
    K(n, "rotation_euler", t0, (0, -10, 0))
    K(n, "scale", t0 + 0.18, (1.15, 1.15, 1.15))
    K(n, "scale", t0 + 0.3, (1, 1, 1))
    K(n, "location", t0 + life * 0.5, p0 + d * 0.55 + Vector((0.06, 0, 0)))
    K(n, "rotation_euler", t0 + life * 0.5, (0, 12, 0))
    K(n, "scale", t0 + life - 0.25, (1, 1, 1))
    K(n, "location", t0 + life, p0 + d)
    K(n, "rotation_euler", t0 + life, (0, -12, 0))
    K(n, "scale", t0 + life, (0, 0, 0))
    return n


def pop(ob, t, s=1.0, hold_from=None):
    """Hidden (scale 0) until t, then pop to s with overshoot."""
    K(ob, "scale", None, (0, 0, 0), frame=F(t) - 1 if hold_from is None else F(hold_from))
    if hold_from is not None:
        K(ob, "scale", None, (0, 0, 0), frame=F(t) - 1)
    K(ob, "scale", None, (s * 0.4,) * 3, frame=F(t))
    K(ob, "scale", t + 0.13, (s * 1.18,) * 3)
    K(ob, "scale", t + 0.27, (s * 0.95,) * 3)
    K(ob, "scale", t + 0.37, (s,) * 3)


# ================================================================= SET A: hook, meet the shrike, loop
def set_A():
    CUR[0] = coll("SET_A")
    o = SET["A"]
    pts = [(-1.9, 0.45, 0.15), (-0.95, 0.22, 0.6), (0.0, 0.05, 0.94), (0.75, -0.05, 1.13), (1.35, -0.12, 1.32)]
    branch("BranchA", pts, 0.085, 0.035, o)
    bird = build_bird("ShrikeA", PAL_MALE, o + Vector((0, 0.05, 1.0)), -30)
    beetle = prey_beetle("BeetleA", s=1.15)
    th = [impale(beetle, o, (0.72, -0.05, 1.13), (0.22, -0.4, 0.9), 0.36, 0.17, rot=(-20, -55, -20), thorn_r=0.038)]
    th += random_thorns(pts, 0.085, 0.035, 9, 1, avoid=[(0, 0.05, 0.94), (0.72, -0.05, 1.13)])
    thorn_mesh("ThornsA", th, o)
    wobble(beetle, 0.0, 9.6, amp=3, period=1.6, axis=1)
    wobble(beetle, 42.4, 44.6, amp=3, period=1.6, axis=1)

    b = bird
    # 0-2.5 s singing (also the loop pose), 2.6 head snaps to camera on 'serial killer'
    rest(b, 0.0, head=(-12, 0))
    P(b, 0.0, jaw=22)
    sing(b, 0.0, 2.5, period=0.25)
    P(b, 2.62, head=(4, -58, 6), jaw=0, body=(0, 8))
    P(b, 2.75, head=(6, -62, 8))
    P(b, 3.45, head=(6, -60, 8), body=(0, 8))
    P(b, 3.75, head=(-4, 0, 0), body=(0, 0), bscale=1.0)
    # 'Meet the shrike': puff, hop
    P(b, 4.3, bscale=1.0, wings=0)
    P(b, 4.6, bscale=1.17, wings=12, head=(-8, -10, 0))
    P(b, 4.8, bscale=1.12, wings=8)
    P(b, 5.25, root=o + Vector((0, 0.05, 1.0)), bscale=(1.12, 1.12, 1.12))
    P(b, 5.35, bscale=(1.18, 1.18, 0.95))
    P(b, 5.55, root=o + Vector((0, 0.05, 1.2)), bscale=(1.05, 1.05, 1.2), wings=40)
    P(b, 5.75, root=o + Vector((0, 0.05, 1.0)), bscale=(1.2, 1.2, 0.92), wings=8)
    P(b, 6.0, bscale=1.08, wings=0, head=(-6, 8, 6))
    P(b, 6.5, head=(-8, 0, 0))
    sing(b, 6.7, 9.3, period=0.26)
    P(b, 9.45, jaw=0, head=(0, 0, 0), bscale=1.0)
    # loop tail 42.5-44.5 ends on the frame-1 pose
    P(b, 42.3, jaw=0, head=(0, 0, 0), bscale=1.0, wings=0, body=(0, 0))
    sing(b, 42.5, 44.5, period=0.25)
    P(b, 44.5, jaw=22, head=(-12, 0, 0))
    for i, t in enumerate((-0.65, 0.15, 0.95, 1.75, 7.0, 7.7, 8.35, 8.95, 42.55, 43.25, 43.85)):
        spawn_note(f"NoteA_{i:02d}", b["tip"], t)

    camera("cam1", 50, [(0.0, (0.25, -4.75, 1.58), (0.28, 0, 1.3)), (3.7, (0.32, -3.15, 1.7), (0.3, 0, 1.52))], 2.2)
    camera("cam2a", 50, [(3.7, (1.6, -2.9, 1.5), (0.1, 0, 1.38)), (6.6, (-0.9, -3.3, 1.45), (0.0, 0, 1.38))], 2.4)
    camera("cam2b", 58, [(6.6, (1.25, -3.8, 1.35), (0.12, 0, 1.45)), (9.5, (1.0, -3.3, 1.45), (0.12, 0, 1.48))], 2.4)
    camera("cam9", 50, [(42.5, (-0.4, -5.5, 1.48), (0.2, 0, 1.28)), (44.5, (0.25, -4.75, 1.58), (0.28, 0, 1.3))], 2.2)


# ================================================================= SET B: thorn-bush gallery
def set_B():
    CUR[0] = coll("SET_B")
    o = SET["B"]
    limbs = {
        "trunk": ([(0, 0, 0), (0.06, 0.02, 0.9), (0.0, 0.04, 1.65), (0.05, 0.05, 2.75)], 0.13, 0.05),
        "left": ([(0.02, 0.03, 0.95), (-0.45, 0.05, 1.35), (-0.95, 0.08, 1.62), (-1.35, 0.15, 2.05)], 0.07, 0.025),
        "right": ([(0.02, 0.03, 1.25), (0.45, 0.0, 1.55), (0.95, 0.02, 1.78), (1.3, 0.1, 2.25)], 0.065, 0.025),
        "low": ([(0.05, 0.02, 0.45), (0.4, -0.02, 0.62), (0.75, 0.05, 0.75)], 0.05, 0.02),
    }
    th = []
    for nm, (pts, r0, r1) in limbs.items():
        branch("Bush_" + nm, pts, r0, r1, o)
        th += random_thorns(pts, r0, r1, 8 if nm != "low" else 4, len(nm) * 7 + ord(nm[0]), 0.14, 0.26,
                            avoid=[(-0.75, 0.06, 1.5), (0.7, 0.0, 1.68), (0.4, -0.02, 0.62)])
    rnd = random.Random(5)
    b = Builder()
    for c in ((-1.3, 0.55, 2.15), (1.25, 0.55, 2.35), (0.0, 0.7, 2.95), (-0.6, 0.8, 2.6), (0.65, 0.8, 2.75)):
        for _ in range(7):
            r = rnd.uniform(0.25, 0.42)
            b.ellipsoid((r, r, r * 0.85), Vector(c) + Vector((rnd.uniform(-0.35, 0.35), rnd.uniform(0, 0.3), rnd.uniform(-0.2, 0.2))),
                        color=mixc("#5f8f3a", "#86b24a", rnd.random()), seg=16, rings=10)
    fol = b.build("BushFoliage", mats=(M_MATTE,))
    fol.location = o
    bird = build_bird("ShrikeB", PAL_MALE, o + Vector((0.05, 0.05, 2.79)), -35)
    liz = prey_lizard("LizardB", s=1.8)
    th.append(impale(liz, o, (-0.75, 0.06, 1.5), (0.05, -0.35, 0.95), 0.12, 0.2, rot=(10, 8, -12)))
    bee = prey_beetle("BeetleB", s=1.7, green=False)
    th.append(impale(bee, o, (0.7, 0.0, 1.68), (0.1, -0.4, 0.92), 0.12, 0.17, rot=(-15, -40, 10)))
    mou = prey_mouse("MouseB", s=1.7)
    th.append(impale(mou, o, (0.4, -0.02, 0.62), (0.05, -0.5, 0.85), 0.13, 0.2, rot=(5, 15, -25)))
    thorn_mesh("ThornsB", th, o)
    for i, ob in enumerate((liz, bee, mou)):
        wobble(ob, 9.3, 14.4, amp=4, period=1.4 + 0.2 * i, axis=0, phase=i)
    b = bird
    rest(b, 9.3)
    P(b, 9.9, head=(10, -30, 0))
    P(b, 10.6, head=(30, -20, 8))
    P(b, 11.6, head=(30, 20, -8))
    P(b, 12.4, head=(25, -40, 0))
    P(b, 13.4, head=(5, -10, 0), bscale=1.1)
    P(b, 14.3, head=(0, 0, 0))
    camera("cam3a", 45, [(9.5, (0.45, -2.8, 3.15), (0.1, 0, 3.15)), (12.0, (0.2, -7.3, 2.1), (-0.05, 0, 1.85))], 2.6, "B")
    camera("cam3b", 40, [(12.0, (-0.7, -2.6, 1.75), (-0.75, 0, 1.45)), (13.0, (0.55, -2.6, 1.85), (0.68, 0, 1.6)),
                         (14.2, (0.35, -2.5, 0.95), (0.4, 0, 0.7))], 2.2, "B")


# ================================================================= SET C: barbed-wire fence
def set_C():
    CUR[0] = coll("SET_C")
    o = SET["C"]
    ang = math.radians(28)
    ax = Vector((math.cos(ang), math.sin(ang), 0))

    def S(s, z):
        return ax * s + Vector((0, 0, z))

    b = Builder()
    posts = [-3.2, 0.0, 3.2, 6.4, 9.6]
    for s in posts:
        p = S(s, 0)
        b.seg(p, p + Vector((0, 0, 1.7)), 0.095, 0.085, "#7a5a3c", n=14)
        b.ellipsoid((0.085, 0.085, 0.03), p + Vector((0, 0, 1.7)), color="#8f6c4a", seg=14, rings=6)
    b.build("FencePosts", mats=(M_POST,)).location = o
    wire = Builder()
    for z in (0.8, 1.28):
        for a, c in zip(posts[:-1], posts[1:]):
            pts = []
            for i in range(13):
                s = a + (c - a) * i / 12
                sag = 0.06 * math.sin(math.pi * i / 12)
                pts.append(S(s, z - sag) + Vector((0, -0.1, 0)))
            wire.chain(pts, 0.009, 0.009, "#7b6656", n=6, joints=False)
            for i in range(1, 12, 2):
                p = pts[i]
                for k in range(2):
                    d = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))).normalized() * 0.07
                    wire.seg(p - d, p + d, 0.006, 0.0, "#6b5646", n=5)
    wire.build("BarbedWire", mats=(M_WIRE,)).location = o
    spar = prey_sparrow("SparrowC", s=1.35)
    spar.location = o + S(-1.6, 1.28 - 0.05) + Vector((0, -0.12, -0.02))
    spar.rotation_euler = [math.radians(a) for a in (15, 30, 200)]
    bee = prey_beetle("BeetleC", s=1.2)
    bee.location = o + S(1.5, 1.28 - 0.055) + Vector((0, -0.12, -0.0))
    bee.rotation_euler = [math.radians(a) for a in (-25, -30, 150)]
    gh = prey_grasshopper("HopperC", s=1.2)
    gh.location = o + S(-0.9, 0.8 - 0.05) + Vector((0, -0.12, 0.0))
    gh.rotation_euler = [math.radians(a) for a in (10, -20, 205)]
    # barbs through the prey
    tb = Builder()
    for ob, d in ((spar, (0.2, -0.6, 0.6)), (bee, (0.3, -0.5, 0.7)), (gh, (0.2, -0.6, 0.6))):
        c = ob.location - o
        dv = Vector(d).normalized()
        tb.seg(c - dv * 0.12, c + dv * 0.2, 0.008, 0.0, "#6b5646", n=6)
    tb.build("BarbsThroughPrey", mats=(M_WIRE,)).location = o
    for i, ob in enumerate((spar, bee, gh)):
        wobble(ob, 14.0, 18.0, amp=5, period=1.3 + 0.25 * i, axis=0, phase=i)
    bird = build_bird("ShrikeC", PAL_MALE, o + S(0, 1.73), -25)
    b = bird
    rest(b, 14.0)
    P(b, 17.6, head=(0, 10, 0))
    P(b, 18.4, head=(-6, 15, 0))
    P(b, 19.15, head=(-4, 10, 0), bscale=1.0)
    P(b, 19.4, head=(6, -60, 10), bscale=1.16, wings=10)
    P(b, 19.55, bscale=1.1)
    P(b, 20.3, head=(8, -62, 12), bscale=1.1)
    c0 = S(0, 0)
    camera("cam4a", 30, [(14.2, c0 + S(-2.6, 1.3) + Vector((0, -2.6, 0.1)), c0 + S(-1.6, 1.25)),
                         (15.8, c0 + S(-0.9, 1.5) + Vector((0, -3.1, 0.25)), c0 + S(-0.6, 1.7)),
                         (17.8, c0 + S(1.2, 1.4) + Vector((0, -2.6, 0.1)), c0 + S(1.4, 1.35))], 2.4, "C")
    camera("cam4b", 45, [(17.8, c0 + Vector((0.35, -3.5, 1.05)), c0 + Vector((0.05, 0, 1.95))),
                         (20.2, c0 + Vector((0.25, -2.8, 1.5)), c0 + Vector((0.05, 0, 2.1)))], 2.4, "C")


# ================================================================= SET D: no talons
def set_D():
    CUR[0] = coll("SET_D")
    o = SET["D"]
    pts = [(-2.2, 0.1, 0.92), (-1.0, 0.05, 0.98), (0.0, 0.0, 1.0), (1.0, 0.0, 1.04), (2.2, 0.05, 1.1)]
    br = 0.07
    branch("BranchD", pts, br, 0.04, o)
    thorn_mesh("ThornsD", random_thorns(pts, br, 0.04, 10, 4, avoid=[(-0.25, 0, 1.0), (0.55, 0, 1.02), (0.0, 0, 1.0), (0.3, 0, 1.0)]), o)
    root_z = 1.0 + 0.062
    bird = build_bird("ShrikeD", PAL_MALE, o + Vector((-0.25, 0.0, root_z)), -22)
    tal = talon_obj("Talon")
    tal.location = o + Vector((0.72, -0.15, 1.0 + 0.3 + 4.2))
    tal.rotation_euler = (0, 0, math.radians(-90))
    tal.scale = (1.6, 1.6, 1.6)
    up = o + Vector((0.85, -0.2, 1.3 + 5.5))
    down = o + Vector((0.85, -0.2, 1.3))
    K(tal, "location", 20.2, up)
    K(tal, "location", 21.15, up)
    K(tal, "location", 21.4, down - Vector((0, 0, 0.03)))
    K(tal, "location", 21.55, down)
    K(tal, "location", 22.35, down)
    K(tal, "location", 22.8, up)
    shake(CAMS.get("cam5a") or camera("cam5a", 32, [(20.2, (0.25, -3.7, 1.05), (0.25, 0, 1.6)),
                                                   (22.8, (0.2, -3.2, 1.05), (0.2, 0, 1.6))], 2.6, "D")[0], 21.4, 0.05)
    live = prey_beetle("BeetleLive", dead=False, s=0.95)
    b = bird
    rest(b, 20.0)
    P(b, 21.35, head=(0, 0, 0), bscale=1.0, body=(0, 0))
    P(b, 21.5, bscale=(1.12, 1.12, 0.88), head=(-15, 40, 0), body=(0, -10), wings=30)
    P(b, 21.75, bscale=1.0, wings=5)
    P(b, 22.05, head=(-20, 45, -6))
    P(b, 22.35, head=(40, 10, 8), body=(0, 8))  # looks down at its own feet
    P(b, 22.75, head=(40, 10, 8))
    # feet close-up: try to pin a live beetle, it squirts away
    bl = o + Vector((0.06, -0.06, 1.0 + 0.056 + 0.05))
    K(live, "rotation_euler", 22.8, (0, 0, 180))
    K(live, "location", 22.8, bl + Vector((0.22, 0, 0)))
    K(live, "location", 23.35, bl - Vector((0.18, 0, 0)))
    P(b, 22.85, lr=0, lrz=0)
    P(b, 23.15, lr=-55, lrz=0.12, body=(0, -6), head=(35, 20, 0))
    P(b, 23.45, lr=-28, lrz=0.07, body=(0, 4))
    P(b, 24.05, lr=-26, lrz=0.075)
    for i, t in enumerate((23.5, 23.6, 23.7, 23.8, 23.9, 24.0, 24.1)):
        K(live, "rotation_euler", t, (8 * (-1) ** i, 0, 180 + 10 * (-1) ** i))
    K(live, "location", 24.1, bl - Vector((0.18, 0, 0)))
    K(live, "location", 24.35, bl + Vector((0.45, 0, 0.05)))
    K(live, "rotation_euler", 24.35, (0, 0, 0))
    K(live, "location", 25.0, bl + Vector((1.2, 0, 0)))
    P(b, 24.2, lr=0, lrz=0, rot=(0, 0, 0))
    P(b, 24.4, rot=(16, 0, 0), wings=55, head=(-10, 30, -10))
    P(b, 24.6, rot=(-12, 0, 0), wings=15)
    P(b, 24.8, rot=(8, 0, 0), wings=45)
    P(b, 25.05, rot=(-4, 0, 0), wings=10)
    P(b, 25.4, rot=(0, 0, 0), wings=0, head=(0, 40, 0))
    camera("cam5b", 42, [(22.8, (0.1, -1.95, 0.98), (0.0, 0, 1.15)), (25.6, (0.18, -1.7, 1.0), (0.1, 0, 1.16))], 2.8, "D", tele=1.0)


# ================================================================= SET E: thorn as an anchor
def set_E():
    CUR[0] = coll("SET_E")
    o = SET["E"]
    pts = [(-2.4, 0.08, 0.93), (-1.2, 0.03, 0.97), (0.0, 0.0, 1.02), (1.2, 0.0, 1.07), (2.4, 0.05, 1.12)]
    branch("BranchE", pts, 0.07, 0.045, o)
    root_z = 1.02 + 0.06
    land = o + Vector((0.0, 0.0, root_z))
    bird = build_bird("ShrikeE", PAL_MALE, o + Vector((-0.95, 0.25, 1.85)), -15)
    b = bird
    carried = prey_beetle("BeetleCarried", s=1.0)
    carried.parent = b["tip"]
    carried.location = (0.02, 0, -0.02)
    carried.rotation_euler = (math.radians(90), 0, math.radians(90))
    # flight in
    P(b, 25.6, root=o + Vector((-0.95, 0.25, 1.85)), rot=(0, 15, 0), head=(-10, 0, 0), jaw=8, body=(0, 0), bscale=1.0)
    flap(b, 25.6, 26.25, period=0.12)
    P(b, 26.05, root=o + Vector((-0.45, 0.1, 1.5)), rot=(0, 5, 0))
    P(b, 26.3, root=land + Vector((0, 0, 0.03)), rot=(0, -8, 0), wings=(55, 10), bscale=(1.12, 1.12, 0.9))
    P(b, 26.45, root=land, rot=(0, 0, 0), wings=0, bscale=1.0)
    P(b, 26.65, body=(0, 0), head=(-10, 0, 0))
    P(b, 26.95, body=(0, 28), head=(48, 0, 0))     # jam it onto the thorn
    P(b, 27.05, body=(0, 32), head=(52, 0, 0))
    t_imp = 27.05
    M = world_of(carried, t_imp)
    K(carried, "scale", None, (1, 1, 1), frame=F(t_imp) - 1)
    K(carried, "scale", None, (0, 0, 0), frame=F(t_imp))
    stat = prey_beetle("BeetleImpaled", s=1.0)
    stat.matrix_world = M
    SC.frame_set(F(t_imp))
    cpos = M.translation - o
    base = Vector((cpos.x + 0.02, 0.0, 1.02 + 0.03 * cpos.x / 1.2))
    d = (cpos - base).normalized()
    thorns = [(base, d, (cpos - base).length + 0.26, 0.034)]
    thorns += random_thorns(pts, 0.07, 0.045, 10, 9, avoid=[(0.0, 0, 1.02), (cpos.x, 0, 1.02)])
    thorn_mesh("ThornsE", thorns, o)
    K(stat, "scale", None, (0, 0, 0), frame=F(t_imp) - 1)
    K(stat, "scale", None, (1, 1, 1), frame=F(t_imp))
    rb = [math.degrees(a) for a in stat.rotation_euler]
    chunk = Builder()
    chunk.ellipsoid((0.035, 0.03, 0.025), color="#3f8a2e", mat=0, seg=12, rings=8)
    ch = chunk.build("BeetleBite", b["tip"], (0.02, 0, -0.015), mats=(M_GLOSS,))
    K(ch, "scale", None, (0, 0, 0), frame=F(25.0))
    P(b, 27.4, body=(0, 0), head=(-5, 0, 0))
    P(b, 27.8, head=(5, -25, 0))  # glance at camera
    P(b, 28.05, head=(45, 0, 0), body=(0, 25))
    P(b, 28.3, head=(-15, 0, 0), body=(0, -12), rot=(0, 0, 0))
    K(stat, "rotation_euler", 28.05, rb)
    K(stat, "rotation_euler", 28.3, (rb[0], rb[1] - 18, rb[2]))
    K(stat, "rotation_euler", 28.5, (rb[0], rb[1] + 6, rb[2]))
    K(stat, "rotation_euler", 28.7, rb)
    K(ch, "scale", None, (0, 0, 0), frame=F(28.25))
    K(ch, "scale", 28.35, (1.2, 1.2, 1.2))
    K(ch, "scale", 28.45, (1, 1, 1))
    P(b, 28.6, head=(40, 0, 0), body=(0, 22))
    P(b, 28.85, head=(-18, 0, 0), body=(0, -10))
    K(stat, "rotation_euler", 28.85, (rb[0], rb[1] - 14, rb[2]))
    K(stat, "rotation_euler", 29.05, rb)
    P(b, 29.15, head=(-35, 0, 0), bscale=1.0, jaw=20)
    K(ch, "scale", 29.15, (1, 1, 1))
    K(ch, "scale", 29.3, (0, 0, 0))
    P(b, 29.3, head=(-30, 0, 0), jaw=0, bscale=(1.12, 1.12, 1.05))
    P(b, 29.6, head=(0, -20, 0), bscale=1.0)
    camera("cam6", 42, [(25.6, (-0.4, -3.3, 1.55), (-0.3, 0, 1.4)), (27.0, (0.1, -3.0, 1.55), (0.15, 0, 1.45)), (29.6, (0.25, -2.6, 1.55), (0.22, 0, 1.45))], 2.4, "E")


# ================================================================= SET F: pantry + courtship
def set_F():
    CUR[0] = coll("SET_F")
    o = SET["F"]
    pts = [(-2.9, 0.1, 1.05), (-1.5, 0.05, 1.1), (0.0, 0.0, 1.15), (1.5, 0.0, 1.2), (2.9, 0.05, 1.25)]
    branch("BranchF", pts, 0.075, 0.045, o)

    def zb(x):
        return 1.05 + 0.2 * (x + 2.9) / 5.8

    th = []
    items = [("BeetleF", prey_beetle("BeetleF", s=1.2), -2.3, (-20, -40, 20)),
             ("MouseF", prey_mouse("MouseF", s=1.25), -1.7, (5, 15, -20)),
             ("HopperF", prey_grasshopper("HopperF", s=1.2), -1.15, (10, -20, 15)),
             ("LizardF", prey_lizard("LizardF", s=1.6), 1.25, (8, 10, 165))]
    for nm, ob, x, rot in items:
        th.append(impale(ob, o, (x, 0.0, zb(x)), (0.05, -0.32, 0.95), 0.16, 0.2, rot=rot, thorn_r=0.032))
    th += random_thorns(pts, 0.075, 0.045, 14, 21, avoid=[(x, 0, zb(x)) for _, _, x, _ in items] + [(0.4, 0, zb(0.4)), (-0.6, 0, zb(-0.6))])
    thorn_mesh("ThornsF", th, o)
    for i, (_, ob, _, _) in enumerate(items):
        wobble(ob, 29.4, 35.0, amp=3, period=1.5 + 0.2 * i, axis=0, phase=i)
    male = build_bird("ShrikeF_M", PAL_MALE, o + Vector((0.42, 0.0, zb(0.42) + 0.07)), 200)
    fem = build_bird("ShrikeF_F", PAL_FEMALE, o + Vector((-2.8, 0.4, 2.8)), -20)
    m = male
    rest(m, 29.4)
    P(m, 31.9, head=(0, 0, 0), bscale=1.0, wings=0)
    P(m, 32.25, bscale=1.18, head=(-10, 170, 0))   # look at the big lizard behind him
    P(m, 32.4, bscale=1.13, wings=(60, -10))
    P(m, 32.6, root=o + Vector((0.42, 0, zb(0.42) + 0.15)))
    P(m, 32.75, root=o + Vector((0.42, 0, zb(0.42) + 0.07)), head=(-10, 0, 0))
    P(m, 33.0, root=o + Vector((0.42, 0, zb(0.42) + 0.15)), wings=(70, -10))
    P(m, 33.15, root=o + Vector((0.42, 0, zb(0.42) + 0.07)), wings=(55, -10))
    P(m, 33.6, head=(-14, -20, 10), wings=(60, -10))
    P(m, 34.2, head=(-12, -15, 12), wings=(45, -10), bscale=1.15)
    P(m, 34.8, head=(-10, -10, 8))
    f = fem
    fland = o + Vector((-0.6, 0.0, zb(-0.6) + 0.07))
    P(f, 32.4, root=o + Vector((-2.8, 0.4, 2.8)), rot=(0, 10, 0), wings=0, head=(0, 0, 0), jaw=0, bscale=1.0, body=(0, 0))
    flap(f, 32.4, 33.2, period=0.12)
    P(f, 32.9, root=o + Vector((-1.0, 0.15, 1.75)))
    P(f, 33.2, root=fland + Vector((0, 0, 0.03)), rot=(0, -8, 0), wings=(55, 10), bscale=(1.1, 1.1, 0.9))
    P(f, 33.35, root=fland, rot=(0, 0, 0), wings=0, bscale=1.0)
    P(f, 33.8, head=(-5, 10, 0))
    P(f, 34.1, head=(-8, 15, 18))
    heart = heart_obj("Heart")
    K(heart, "location", 33.85, fland + Vector((0.05, -0.05, 1.3)))
    pop(heart, 33.85, 1.1, hold_from=25.0)
    K(heart, "location", 34.8, fland + Vector((0.08, -0.05, 1.55)))
    K(heart, "rotation_euler", 33.85, (0, -10, 0))
    K(heart, "rotation_euler", 34.8, (0, 10, 0))
    camera("cam7a", 35, [(29.6, (-2.3, -2.7, 1.42), (-2.2, 0, 1.18)), (32.0, (-1.0, -2.7, 1.45), (-0.95, 0, 1.2))], 2.4, "F")
    camera("cam7b", 30, [(32.0, (0.2, -4.2, 1.62), (0.2, 0, 1.6)), (34.8, (0.1, -3.9, 1.64), (0.1, 0, 1.62))], 2.6, "F")


# ================================================================= SET G: lubber grasshopper + sun timelapse
def set_G(wsock, lights):
    CUR[0] = coll("SET_G")
    o = SET["G"]
    pts = [(-2.4, 0.05, 1.0), (-1.2, 0.02, 1.08), (0.0, 0.0, 1.16), (1.2, 0.0, 1.24), (2.4, 0.05, 1.32)]
    branch("BranchG", pts, 0.075, 0.045, o)
    wpts = [(-2.8, 1.3, 1.35), (-1.8, 1.15, 1.52), (-0.9, 1.05, 1.64), (-0.3, 1.0, 1.72)]
    branch("BranchG_wait", wpts, 0.06, 0.03, o)
    lub = prey_grasshopper("Lubber", s=1.45, lubber=True)
    th = [impale(lub, o, (0.4, 0.0, 1.19), (0.1, -0.3, 0.95), 0.16, 0.22, rot=(10, -15, 20), thorn_r=0.036)]
    th += random_thorns(pts, 0.075, 0.045, 12, 31, avoid=[(0.4, 0, 1.19), (-0.05, 0, 1.16)])
    th += random_thorns(wpts, 0.06, 0.03, 6, 32, avoid=[(-1.15, 1.08, 1.6)])
    thorn_mesh("ThornsG", th, o)
    # toxic glow
    gb = Builder()
    gb.ellipsoid((0.36, 0.2, 0.22), seg=32, rings=16, color="#7dff3a")
    glow = gb.build("ToxicGlow", lub, (0.0, 0, 0.0), mats=(M_GLOW,))
    gl = bpy.data.lights.new("ToxicLight", "POINT")
    gl.color = lin("#7dff3a")
    gl.shadow_soft_size = 0.2
    glo = link(bpy.data.objects.new("ToxicLight", gl))
    glo.location = lub.location + Vector((0, -0.35, 0.1))
    for t, e, s, le in ((34.6, 1.4, 1.0, 18), (37.5, 1.4, 1.0, 18), (38.6, 0.9, 0.85, 10), (39.6, 0.4, 0.6, 4),
                        (40.4, 0.0, 0.3, 0)):
        KS(GLOW_EMIT.inputs["Strength"], t, e)
        K(glow, "scale", t, (s, s, s))
        Kval(gl, "energy", t, le)
    for i, t0 in enumerate([34.6 + 0.45 * k for k in range(9)]):
        pf = skull_puff(f"Puff_{i:02d}")
        p0 = lub.location + Vector((random.uniform(-0.12, 0.12), -0.08, 0.12))
        K(pf, "location", t0, p0)
        K(pf, "scale", None, (0, 0, 0), frame=F(t0) - 1)
        K(pf, "scale", t0 + 0.2, (1, 1, 1))
        K(pf, "location", t0 + 1.4, p0 + Vector((random.uniform(-0.15, 0.25), 0, 0.75)))
        K(pf, "scale", t0 + 1.1, (0.9, 0.9, 0.9))
        K(pf, "scale", t0 + 1.4, (0, 0, 0))
        K(pf, "rotation_euler", t0, (0, 0, -10))
        K(pf, "rotation_euler", t0 + 1.4, (0, 0, 10))
    bird = build_bird("ShrikeG", PAL_MALE, o + Vector((-1.15, 1.08, 1.6 + 0.055)), -10)
    b = bird
    rest(b, 34.6)
    # each 'day': head tick toward the grasshopper
    for i, t in enumerate((37.6, 38.3, 38.9, 39.6, 40.2)):
        P(b, t, head=(10 if i % 2 else 0, -25 if i % 2 else 15, 0))
    # hop down and gulp
    tgt = o + Vector((-0.02, 0.0, 1.16 + 0.065))
    P(b, 40.55, root=o + Vector((-1.15, 1.08, 1.655)), rot=(0, 0, 0), bscale=1.0, head=(0, 0, 0))
    P(b, 40.7, bscale=(1.1, 1.1, 0.9))
    flap(b, 40.75, 41.15, period=0.12)
    P(b, 40.95, root=(o + Vector((-1.15, 1.08, 1.655))).lerp(tgt, 0.5) + Vector((0, 0, 0.4)), rot=(0, 10, 0))
    P(b, 41.15, root=tgt + Vector((0, 0, 0.02)), rot=(0, -6, 0), bscale=(1.12, 1.12, 0.9), wings=(40, 0))
    P(b, 41.3, root=tgt, rot=(0, 0, 0), bscale=1.0, wings=0, head=(0, 0, 0))
    P(b, 41.55, head=(40, 0, 0), body=(0, 24), jaw=26)
    P(b, 41.7, jaw=6)
    P(b, 41.95, head=(-30, 0, 0), body=(0, -6), jaw=10)
    P(b, 42.1, head=(-38, 0, 0), jaw=0, bscale=(1.15, 1.15, 1.1))
    P(b, 42.45, head=(-5, -25, 0), body=(0, 0), bscale=1.05)
    # the grasshopper goes into the beak
    p_lub = lub.location.copy()
    K(lub, "location", 41.6, p_lub)
    K(lub, "scale", 41.6, (1, 1, 1))
    for t in (41.75, 41.9, 42.05):
        K(lub, "location", t, world_of(b["tip"], t).translation)
    K(lub, "scale", 41.8, (0.7, 0.7, 0.7))
    K(lub, "scale", 42.05, (0, 0, 0))
    K(lub, "rotation_euler", 41.6, [math.degrees(a) for a in lub.rotation_euler])
    K(lub, "rotation_euler", 41.9, (0, 0, 200))

    # sun disc + day/night cycle (37.5 - 40.6)
    sp = empty("SunPivot", loc=o + Vector((0, 150, 10)), size=2)
    sb = Builder()
    sb.ellipsoid((5.0, 0.6, 5.0), seg=40, rings=20, color="#ffd35a")
    for k in range(12):
        a = 2 * math.pi * k / 12
        d = Vector((math.cos(a), 0, math.sin(a)))
        sb.seg(d * 6.0, d * 9.0, 0.9, 0.0, "#ffd35a", n=8)
    sun = sb.build("SunDisc", sp, (0, 0, 55), mats=(M_SUN,))
    t0, t1 = 37.5, 40.6
    f0, f1 = F(t0), F(t1)
    K(sp, "rotation_euler", None, (0, 200, 0), frame=1)
    K(sp, "rotation_euler", None, (0, 200, 0), frame=f0 - 1)
    for f in range(f0, f1 + 1):
        u = (f - f0) / (f1 - f0)
        th_ = -40 + u * (3 * 360 + 40)
        K(sp, "rotation_euler", None, (0, th_, 0), frame=f)
        if (f - f0) % 2 == 0 or f == f1:
            c = math.cos(math.radians(th_))
            day = smooth(-0.25, 0.35, c)
            dusk = smooth(-0.35, 0.0, c) * smooth(0.55, 0.1, c)
            KS(wsock["night"], None, (1 - day) * 0.92, frame=f)
            KS(wsock["dusk"], None, dusk * 0.75, frame=f)
            KS(wsock["strength"], None, 0.75 * (0.35 + 0.65 * day), frame=f)
            for nm, base in (("KeySun", 6.0), ("RimSun", 3.6)):
                Kval(lights[nm], "energy", None, base * (0.05 + 0.95 * day), frame=f)
    K(sp, "rotation_euler", None, (0, 200, 0), frame=f1 + 1)
    for s_, v in ((wsock["night"], 0.0), (wsock["dusk"], 0.0), (wsock["strength"], 0.75)):
        KS(s_, None, v, frame=1)
        KS(s_, None, v, frame=f0 - 1)
        KS(s_, None, v, frame=f1 + 1)
    for nm, base in (("KeySun", 6.0), ("RimSun", 3.6)):
        Kval(lights[nm], "energy", None, base, frame=1)
        Kval(lights[nm], "energy", None, base, frame=f0 - 1)
        Kval(lights[nm], "energy", None, base, frame=f1 + 1)

    camera("cam8a", 45, [(34.8, (0.65, -2.5, 1.5), (0.45, 0, 1.42)), (37.5, (0.55, -2.0, 1.48), (0.44, 0, 1.42))], 2.2, "G")
    camera("cam8b", 26, [(37.5, (-0.45, -5.6, 0.85), (-0.35, 0, 2.15)), (40.6, (-0.3, -5.0, 0.9), (-0.3, 0, 2.15))], 4.0, "G", tele=1.0)
    camera("cam8c", 36, [(40.6, (-0.3, -3.6, 1.75), (-0.3, 0, 1.7)), (41.4, (0.25, -3.4, 1.72), (0.25, 0, 1.68)), (42.5, (0.3, -3.1, 1.7), (0.3, 0, 1.68))], 2.4, "G")


# ================================================================= build everything
wsock = build_world()
lights = build_lights()
build_scenery()
set_A()
set_B()
set_C()
CAMS.pop("cam5a", None)
set_D()
set_E()
set_F()
set_G(wsock, lights)

for nm, t in CUTS:
    mk = SC.timeline_markers.new(nm, frame=F(t))
    mk.camera = CAMS[nm]
SC.camera = CAMS["cam1"]

# ---------------------------------------------------------------- render settings
SC.render.engine = "BLENDER_EEVEE"
SC.render.resolution_x, SC.render.resolution_y, SC.render.resolution_percentage = 1080, 1920, 100
SC.render.fps = FPS
SC.frame_start, SC.frame_end = 1, F(END_T) - 1
SC.eevee.taa_render_samples = 64
SC.eevee.use_shadows = True
SC.eevee.use_raytracing = True
if hasattr(SC.eevee, "bokeh_max_size"):
    SC.eevee.bokeh_max_size = 260
SC.view_settings.view_transform = "AgX"
try:
    SC.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
SC.view_settings.exposure = 0.15
SC.render.image_settings.file_format = "PNG"
SC.render.image_settings.color_mode = "RGB"
SC.render.filepath = os.path.join(REEL, "renders", "full", "")

# ---------------------------------------------------------------- compositor: warm atmospheric haze + soft bloom
try:
    SC.view_layers[0].use_pass_mist = True
    ms = SC.world.mist_settings
    ms.start, ms.depth, ms.falloff = 12.0, 140.0, "QUADRATIC"
    ng = bpy.data.node_groups.new("ReelComp", "CompositorNodeTree")
    SC.compositing_node_group = ng
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    mul = ng.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.1
    ng.links.new(rl.outputs["Mist"], mul.inputs[0])
    mx = ng.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    ng.links.new(mul.outputs[0], IDS(mx.inputs, "Factor_Float"))
    ng.links.new(rl.outputs["Image"], IDS(mx.inputs, "A_Color"))
    IDS(mx.inputs, "B_Color").default_value = (*lin("#f4d8b0"), 1)
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Fog Glow"
    gl.inputs["Highlights Threshold"].default_value = 0.8
    gl.inputs["Strength"].default_value = 0.35
    gl.inputs["Size"].default_value = 0.7
    ng.links.new(IDS(mx.outputs, "Result_Color"), gl.inputs["Image"])
    go = ng.nodes.new("NodeGroupOutput")
    ng.links.new(gl.outputs["Image"], go.inputs[0])
    print("COMPOSITOR ok")
except Exception as e:
    print("COMPOSITOR failed:", e)
SC.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT))
print("SAVED", OUT, "frames", SC.frame_start, SC.frame_end, "objects", len(bpy.data.objects))
