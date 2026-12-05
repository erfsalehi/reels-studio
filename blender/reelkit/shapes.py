"""Primitive meshes for toon characters and props, built with bmesh (no operators, no context).

origin="bottom" puts the object origin under the shape, so scale squash keeps it on the ground and
anim.drop/hop can use base_z = ground height.
"""
import math

import bmesh
import bpy

from . import scene as rk_scene


def _finish(name, bm, where, location, smooth, sharp_angle=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
        if sharp_angle is not None:
            me.set_sharp_from_angle(angle=math.radians(sharp_angle))
    return rk_scene.add(name, me, where, location=location)


def _lift(bm, dz):
    if dz:
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, dz))


def sphere(name, radius=0.5, where=None, location=(0, 0, 0), origin="bottom", segments=48, rings=24,
           squash=(1.0, 1.0, 1.0)):
    """UV sphere; squash scales the mesh itself (e.g. (1, 1, 1.15) for an egg)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=squash, verts=bm.verts)
    _lift(bm, radius * squash[2] if origin == "bottom" else 0.0)
    return _finish(name, bm, where, location, smooth=True)


def box(name, size=(1, 1, 1), bevel=0.12, where=None, location=(0, 0, 0), origin="bottom", segments=4):
    """Box with rounded edges (Bevel modifier, kept live so the outline follows it)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    _lift(bm, size[2] / 2 if origin == "bottom" else 0.0)
    ob = _finish(name, bm, where, location, smooth=True, sharp_angle=30)
    if bevel > 0:
        b = ob.modifiers.new("RK_Bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, segments, "ANGLE"
        b.harden_normals = True
    return ob


def cylinder(name, radius=0.5, depth=1.0, where=None, location=(0, 0, 0), origin="bottom", segments=48, bevel=0.05):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius, depth=depth)
    _lift(bm, depth / 2 if origin == "bottom" else 0.0)
    ob = _finish(name, bm, where, location, smooth=True, sharp_angle=30)
    if bevel > 0:
        b = ob.modifiers.new("RK_Bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 3, "ANGLE"
        b.harden_normals = True
    return ob


def star(name, points=5, outer=0.6, inner=0.27, depth=0.25, where=None, location=(0, 0, 0), bevel=0.04):
    """Extruded star standing upright in the XZ plane, facing -Y, origin at its centre."""
    bm = bmesh.new()
    ring = []
    for i in range(points * 2):
        a = math.pi / 2 + i * math.pi / points
        r = outer if i % 2 == 0 else inner
        ring.append(bm.verts.new((r * math.cos(a), -depth / 2, r * math.sin(a))))
    face = bm.faces.new(list(reversed(ring)))
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)], vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _finish(name, bm, where, location, smooth=True, sharp_angle=30)
    if bevel > 0:
        b = ob.modifiers.new("RK_Bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 3, "ANGLE"
        b.harden_normals = True
    return ob


def plane(name, size=40.0, where=None, location=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    return _finish(name, bm, where, location, smooth=False)
