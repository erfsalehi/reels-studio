"""Colour an untextured Hunyuan3D mesh by projecting its reference image back onto it.

blender -b --factory-startup -P hy_paint.py -- <in.glb> <ref.png|jpg> <out.blend> [decimate_ratio]

1. finds the view (azimuth/elevation, orthographic) whose silhouette best matches the reference,
2. samples the reference for every vertex visible from that view (z-buffer test),
3. fills hidden vertices from their mirror twin (x -> -x), then from the nearest painted vertex,
4. stores the result as a colour attribute "Col" and saves a .blend with object "ShrikeHY".
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

args = sys.argv[sys.argv.index("--") + 1:]
src, ref_path, out = args[:3]
ratio = float(args[3]) if len(args) > 3 else 0.35

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=src)
ob = next(o for o in bpy.context.scene.objects if o.type == "MESH")
ob.name = "ShrikeHY"
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if ratio < 1.0:
    m = ob.modifiers.new("Dec", "DECIMATE")
    m.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=m.name)
me = ob.data
n = len(me.vertices)
co = np.empty(n * 3)
me.vertices.foreach_get("co", co)
co = co.reshape(n, 3)
me.calc_normals_split() if hasattr(me, "calc_normals_split") else None
nor = np.empty(n * 3)
me.vertices.foreach_get("normal", nor)
nor = nor.reshape(n, 3)
print("VERTS", n, "bounds", co.min(0).round(3), co.max(0).round(3))

# ---- reference image + mask
img = bpy.data.images.load(ref_path)
W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)[::-1, :, :3]  # row 0 = top
corners = np.concatenate([px[:8, :8].reshape(-1, 3), px[:8, -8:].reshape(-1, 3), px[-8:, :8].reshape(-1, 3), px[-8:, -8:].reshape(-1, 3)])
bgc = np.median(corners, 0)
diff = np.abs(px - bgc).max(2)
mask = diff > 0.06
ys, xs = np.nonzero(mask)
rb = (xs.min(), ys.min(), xs.max(), ys.max())
print("REF", W, H, "bbox", rb, "bg", bgc.round(3))

G = 128


def norm_grid(u, v, box):
    x0, y0, x1, y1 = box
    s = max(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return ((u - cx) / s + 0.5) * (G - 1), ((v - cy) / s + 0.5) * (G - 1)


ref_small = np.zeros((G, G), bool)
gx, gy = norm_grid(xs, ys, rb)
ref_small[np.clip(gy.astype(int), 0, G - 1), np.clip(gx.astype(int), 0, G - 1)] = True


def view_basis(az, el):
    """camera looking at the origin from azimuth az (0 = from -Y), elevation el; returns right, up, forward."""
    a, e = math.radians(az), math.radians(el)
    pos = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    fwd = -pos
    right = fwd.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(fwd).normalized()
    return np.array(right), np.array(up), np.array(fwd)


def project(az, el):
    r, u, f = view_basis(az, el)
    return co @ r, -(co @ u), co @ f  # image x right, image y down, depth


def sil(px_, py_):
    box = (px_.min(), py_.min(), px_.max(), py_.max())
    gx_, gy_ = norm_grid(px_, py_, box)
    g = np.zeros((G, G), bool)
    g[np.clip(gy_.astype(int), 0, G - 1), np.clip(gx_.astype(int), 0, G - 1)] = True
    return g, box


best = None
for el in (-5, 5, 15, 25):
    for az in range(-85, -4, 3):
        x_, y_, _ = project(az, el)
        g, _b = sil(x_, y_)
        iou = (g & ref_small).sum() / max(1, (g | ref_small).sum())
        if best is None or iou > best[0]:
            best = (iou, az, el)
# refine
iou0, az0, el0 = best
for el in range(el0 - 6, el0 + 7, 2):
    for az in range(az0 - 6, az0 + 7, 1):
        x_, y_, _ = project(az, el)
        g, _b = sil(x_, y_)
        iou = (g & ref_small).sum() / max(1, (g | ref_small).sum())
        if iou > best[0]:
            best = (iou, az, el)
iou, az, el = best
print("BEST VIEW az", az, "el", el, "iou", round(float(iou), 3))

# ---- sample visible vertices
x_, y_, d_ = project(az, el)
box = (x_.min(), y_.min(), x_.max(), y_.max())
s_m = max(box[2] - box[0], box[3] - box[1])
s_r = max(rb[2] - rb[0], rb[3] - rb[1])
cxm, cym = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
cxr, cyr = (rb[0] + rb[2]) / 2, (rb[1] + rb[3]) / 2
ix = (x_ - cxm) / s_m * s_r + cxr
iy = (y_ - cym) / s_m * s_r + cyr
# z-buffer at 512 to test visibility
Z = 512
zx = np.clip(((x_ - cxm) / s_m + 0.5) * (Z - 1), 0, Z - 1).astype(int)
zy = np.clip(((y_ - cym) / s_m + 0.5) * (Z - 1), 0, Z - 1).astype(int)
zbuf = np.full((Z, Z), np.inf)
np.minimum.at(zbuf, (zy, zx), d_)
# dilate min depth a little so neighbouring cells count (fills pinholes)
zb2 = zbuf.copy()
for dy in (-1, 0, 1):
    for dx in (-1, 0, 1):
        zb2 = np.minimum(zb2, np.roll(np.roll(zbuf, dy, 0), dx, 1))
eps = 0.012 * s_m
r_, u_, f_ = view_basis(az, el)
facing = nor @ f_ < 0.15
visible = (d_ <= zb2[zy, zx] + eps) & facing
xi = np.clip(ix.round().astype(int), 0, W - 1)
yi = np.clip(iy.round().astype(int), 0, H - 1)
inside = mask[yi, xi]
ok = visible & inside
col = np.zeros((n, 3), np.float32)
col[ok] = px[yi[ok], xi[ok]]
painted = ok.copy()
print("VISIBLE painted", int(ok.sum()), "of", n)

# ---- mirror fill (bird is symmetric about x = 0 in Hunyuan's canonical frame)
cx_sym = (co[:, 0].min() + co[:, 0].max()) / 2
kd = KDTree(n)
for i, p in enumerate(co):
    kd.insert(p, i)
kd.balance()
mir = 0
for i in np.nonzero(~painted)[0]:
    p = co[i].copy()
    p[0] = 2 * cx_sym - p[0]
    _c, j, dist = kd.find(p)
    if painted[j] and ok[j] and dist < 0.03 * s_m:
        col[i] = col[j]
        painted[i] = True
        mir += 1
print("MIRROR filled", mir)

# ---- nearest painted fill
kdp = KDTree(int(painted.sum()))
idx = np.nonzero(painted)[0]
for k, i in enumerate(idx):
    kdp.insert(co[i], k)
kdp.balance()
for i in np.nonzero(~painted)[0]:
    _c, k, _d = kdp.find(co[i])
    col[i] = col[idx[k]]
print("NEAREST filled", int((~painted).sum()))

# ---- un-bake a little of the reference shading: lift darks slightly, keep hue
col = np.where(col <= 0.04045, col / 12.92, ((col + 0.055) / 1.055) ** 2.4).astype(np.float32)  # sRGB -> linear
# legs and feet: everything below the belly is dark grey-black skin (projection misses thin legs)
zmin, zmax = co[:, 2].min(), co[:, 2].max()
legs = co[:, 2] < zmin + 0.22 * (zmax - zmin)
tailish = co[:, 1] > co[:, 1].min() + 0.62 * (co[:, 1].max() - co[:, 1].min())
col[legs & ~tailish] = (0.03, 0.028, 0.026)
print("LEGS painted", int((legs & ~tailish).sum()))


def lin_hex(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# hidden areas (never seen in the reference): rule-based palette instead of nearest-neighbour smears
hidden = ~painted
yr = co[:, 1].max() - co[:, 1].min()
up = nor[:, 2]
grey, black, white = lin_hex("#8f8b86"), lin_hex("#1d1c1e"), lin_hex("#ece6dc")
col[hidden & (up > -0.25)] = grey
col[hidden & (up <= -0.25)] = white
col[hidden & tailish & ~legs] = black
# beak: the front-most tip of the head is black
beak = (co[:, 1] < co[:, 1].min() + 0.075 * yr) & (co[:, 2] > zmin + 0.55 * (zmax - zmin))
col[beak] = black
col[legs & ~tailish] = (0.03, 0.028, 0.026)
print("HIDDEN ruled", int(hidden.sum()), "beak", int(beak.sum()))

attr = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
rgba = np.concatenate([col, np.ones((n, 1), np.float32)], 1)
attr.data.foreach_set("color", rgba.ravel())

mat = bpy.data.materials.new("M_ShrikeHY")
nt = mat.node_tree
bsdf = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
ca = nt.nodes.new("ShaderNodeVertexColor")
ca.layer_name = "Col"
nt.links.new(ca.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.7
for k, v in (("Sheen Weight", 0.5), ("Sheen Roughness", 0.5), ("Subsurface Weight", 0.08)):
    if k in bsdf.inputs:
        bsdf.inputs[k].default_value = v
me.materials.clear()
me.materials.append(mat)
for p in me.polygons:
    p.use_smooth = True
bpy.ops.wm.save_as_mainfile(filepath=out)
print("SAVED", out)
