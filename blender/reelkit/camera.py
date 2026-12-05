"""Camera rig (camera + look-at target) and ready-made moves.

The camera always tracks its target empty, so every move is "where is the camera, where does it look".
Lens is in mm against a 36 mm sensor fitted to the frame's long side (the 1920 px height).

Default easing for moves that span a whole shot is "linear": cameras that ease to a dead stop at every
cut make the edit feel stop-start. Pass ease="out" for a move that should land.
"""
import math
from dataclasses import dataclass

import bpy
from mathutils import Matrix, Vector

from . import anim, scene as rk_scene


@dataclass
class Rig:
    cam: bpy.types.Object
    target: bpy.types.Object
    focus: bpy.types.Object | None = None

    @property
    def data(self):
        return self.cam.data


def rig(name="Cam", location=(0, -10, 2), target=(0, 0, 1), lens=35.0, where=None, scene=None, fstop=None,
        fstop_min=2.8, focus=None, clip=(0.05, 500.0)):
    """Camera + target empty (+ optional depth of field). Sets scene.camera when `scene` is given.

    fstop   enables depth of field; never below fstop_min (shallow focus turns phone-sized subjects to mush).
    focus   an object to focus on (default: the target). Pass a separate empty to rack focus independently.
    """
    host = where if where is not None else (scene.collection if scene is not None else None)
    tgt = rk_scene.add(f"{name}_Target", None, host, location=target)
    tgt.empty_display_size = 0.3
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = "AUTO"
    cd.sensor_width = 36.0
    cd.clip_start, cd.clip_end = clip
    cam = rk_scene.add(name, cd, host, location=location)
    c = cam.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
    if fstop is not None:
        cd.dof.use_dof = True
        cd.dof.focus_object = focus or tgt
        cd.dof.aperture_fstop = max(float(fstop), float(fstop_min))
    if scene is not None:
        scene.camera = cam
    return Rig(cam, tgt, focus)


def key(r, frame, location=None, target=None, lens=None, ease="linear"):
    """Key camera position, target position and/or lens at `frame` (ease applies to the segment after it)."""
    if location is not None:
        anim.key(r.cam, "location", frame, tuple(location), ease)
    if target is not None:
        anim.key(r.target, "location", frame, tuple(target), ease)
    if lens is not None:
        anim.key(r.cam.data, "lens", frame, float(lens), ease)


def push_in(r, frame_start, frame_end, amount=0.25, ease="linear", lens_to=None):
    """Dolly toward the target by `amount` of the current distance (negative = pull out)."""
    p0, t = Vector(r.cam.location), Vector(r.target.location)
    p1 = p0 + (t - p0) * amount
    key(r, frame_start, location=p0, ease=ease, lens=r.cam.data.lens if lens_to else None)
    key(r, frame_end, location=p1, ease=ease, lens=lens_to)
    return p1


def pan(r, frame_start, frame_end, offset=(1.0, 0.0, 0.0), ease="linear"):
    """Truck/pedestal: camera and target travel together by `offset`."""
    off = Vector(offset)
    p0, t0 = Vector(r.cam.location), Vector(r.target.location)
    key(r, frame_start, location=p0, target=t0, ease=ease)
    key(r, frame_end, location=p0 + off, target=t0 + off, ease=ease)


def orbit(r, frame_start, frame_end, degrees=30.0, ease="linear", rise=0.0, step=4):
    """Arc around the target about world Z (positive = counter-clockwise from above).

    Sampled every `step` frames with smooth keys; `ease` shapes the angle over time. `rise` lifts the
    camera by that many metres over the move.
    """
    c, p0 = Vector(r.target.location), Vector(r.cam.location)
    n = max(1, round((frame_end - frame_start) / step))
    for i in range(n + 1):
        u = i / n
        e = anim.ease_value(ease, u)
        rot = Matrix.Rotation(math.radians(degrees) * e, 3, "Z")
        p = c + rot @ (p0 - c) + Vector((0, 0, rise * e))
        f = frame_start + round((frame_end - frame_start) * u)
        anim.key(r.cam, "location", f, tuple(p), "smooth")
    return Vector(r.cam.location)


def shake(r, frame_start, frame_end, amplitude=0.04, frequency=6.0, seed=0, blend=3):
    """Seeded camera shake (impacts). Additive F-curve noise that fades out, so the end pose is untouched.

    amplitude metres of camera travel; frequency: smaller = faster (noise scale in frames).
    """
    for i, axis in enumerate((0, 2)):
        anim.jitter(r.cam, "location", axis, amplitude * 2, frequency, frame_start, frame_end, seed + i, blend)
        anim.jitter(r.target, "location", axis, amplitude * 1.5, frequency, frame_start, frame_end, seed + 10 + i, blend)


def handheld(r, frame_start=None, frame_end=None, amount=0.015, seed=0):
    """Slow drift that makes a locked-off camera feel operated. Same mechanism as shake, gentler and slower."""
    for i, axis in enumerate((0, 1, 2)):
        anim.jitter(r.target, "location", axis, amount * 2, 40.0, frame_start, frame_end, seed + i, 12)
    anim.jitter(r.cam, "location", 2, amount * 1.5, 50.0, frame_start, frame_end, seed + 7, 12)
