"""Light rigs. Every light stores its base energy once (custom property "rk_base_energy" on the light
object), so effects read it back instead of repeating numbers:

    key_energy(light, 40, 0.3)   # dim to 30 % of base at frame 40
"""
import math

import bpy
from mathutils import Vector

from . import anim, scene as rk_scene
from .color import as_rgba

BASE = "rk_base_energy"


def _light(name, kind, energy, where, location=(0, 0, 0), rotation=(0, 0, 0), color="#FFFFFF", shadow=True):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = as_rgba(color)[:3]
    ld.use_shadow = shadow
    ob = rk_scene.add(name, ld, where, location=location)
    ob.rotation_euler = tuple(math.radians(a) for a in rotation)
    ob[BASE] = float(energy)
    return ob


def sun(name="Sun", energy=3.0, rotation=(50, 0, 30), angle=2.0, color="#FFFFFF", shadow=True, where=None):
    """Sun light; rotation in degrees. Energy pi lights a facing white surface to exactly 1.0."""
    ob = _light(name, "SUN", energy, where, rotation=rotation, color=color, shadow=shadow)
    ob.data.angle = math.radians(angle)
    return ob


def area(name, energy, location, target=(0, 0, 0), size=2.0, color="#FFFFFF", shadow=True, where=None):
    """Area light at `location` aimed at `target` (rotation is computed once, no constraint)."""
    ob = _light(name, "AREA", energy, where, location=location, color=color, shadow=shadow)
    ob.data.size = size
    d = Vector(target) - Vector(location)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


def toon_rig(where=None, key=3.0, fill=0.5, key_rotation=(50, 0, -60), color="#FFFFFF", fill_color="#CFE0FF"):
    """Key sun with crisp shadows (drives the toon bands) + shadowless fill from the other side.

    The default key comes from the front-left, so contact shadows fall back-right where the camera sees
    them. The energies put a lit face in the top band and a shadowed one in the bottom band of
    materials.toon(); a stronger fill would push shadows into the middle band.
    """
    k = sun("Key", key, key_rotation, angle=1.0, color=color, shadow=True, where=where)
    k.data.shadow_maximum_resolution = 0.001  # finer shadow map: no stair-steps on band edges
    rx, _, rz = key_rotation
    f = sun("Fill", fill, (rx + 10, 0, rz + 180), angle=10.0, color=fill_color, shadow=False, where=where)
    return {"key": k, "fill": f}


def three_point(target=(0, 0, 1), distance=6.0, key=600.0, fill=150.0, rim=400.0, where=None):
    """Classic key/fill/rim area lights around `target` (energies in watts) for the studio look."""
    t = Vector(target)
    d = distance
    return {
        "key": area("Key", key, t + Vector((-0.7 * d, -0.7 * d, 0.6 * d)), t, 3.0, where=where),
        "fill": area("Fill", fill, t + Vector((0.8 * d, -0.6 * d, 0.2 * d)), t, 4.0, shadow=False, where=where),
        "rim": area("Rim", rim, t + Vector((0.3 * d, 0.9 * d, 0.7 * d)), t, 2.0, where=where),
    }


def base_energy(light):
    if BASE not in light:
        raise KeyError(f"{light.name} has no {BASE}; make lights with reelkit.lights")
    return light[BASE]


def key_energy(light, frame, factor=1.0, ease="out"):
    """Key the light's energy at `factor` x its base energy."""
    anim.key(light.data, "energy", frame, base_energy(light) * factor, ease)
