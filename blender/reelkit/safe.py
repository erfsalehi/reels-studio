"""Safe-zone checks in numbers, before anyone spends vision tokens on a frame.

Pixel coordinates are on the 1080x1920 delivery frame with y growing downward (like the compositor).
Mark the objects that must stay readable with mark(obj); check_scene() looks at those.
"""
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

from . import scene as rk_scene
from .constants import HEIGHT, SAFE, WIDTH

SUBJECT = "rk_subject"


def mark(obj, on=True):
    """Tag an object as a key subject that must stay inside the safe zone."""
    obj[SUBJECT] = bool(on)
    return obj


def _depsgraph(scene, frame):
    """Evaluated depsgraph of `scene` at `frame` (the scene is made the window's scene: see scene.active)."""
    with rk_scene.active(scene):
        if frame is not None and scene.frame_current != frame:
            scene.frame_set(frame)
        dg = bpy.context.evaluated_depsgraph_get()
        dg.update()
    return dg


def project(scene, point, camera=None, frame=None):
    """World point -> (px, py, depth) at `frame` (default: current). depth <= 0 means behind the camera."""
    dg = _depsgraph(scene, frame)
    cam = (camera or scene.camera).evaluated_get(dg)
    v = world_to_camera_view(scene, cam, Vector(point))
    return v.x * WIDTH, (1.0 - v.y) * HEIGHT, v.z


def bbox(scene, obj, frame=None, camera=None):
    """Projected bounding box (x0, y0, x1, y1) in px of the evaluated object (modifiers and animation
    included) at `frame`, or None if any corner is behind the camera."""
    dg = _depsgraph(scene, frame)
    ev = obj.evaluated_get(dg)
    mw = ev.matrix_world
    xs, ys = [], []
    for c in ev.bound_box:
        x, y, z = project(scene, mw @ Vector(c), camera)
        if z <= 0:
            return None
        xs.append(x)
        ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def inside(scene, what, frame=None, camera=None, margin=0.0):
    """Is a world point (3-tuple) or an object's projected box inside the safe zone?

    Returns (ok, box) where box is (x0, y0, x1, y1) in px (a point gives x0 == x1).
    """
    if isinstance(what, bpy.types.Object):
        box = bbox(scene, what, frame, camera)
    else:
        x, y, z = project(scene, what, camera, frame)
        box = None if z <= 0 else (x, y, x, y)
    if box is None:
        return False, None
    x0, y0, x1, y1 = box
    ok = (x0 >= SAFE["x0"] + margin and x1 <= SAFE["x1"] - margin and
          y0 >= SAFE["y0"] + margin and y1 <= SAFE["y1"] - margin)
    return ok, tuple(round(v, 1) for v in box)


def subjects(scene):
    return [o for o in scene.objects if o.get(SUBJECT)]


def check_scene(scene, frames=None, objects=None, margin=0.0):
    """[(frame, object name, box)] for every marked object (or `objects`) outside the safe zone.

    frames default to every 5th frame plus the last."""
    objs = objects if objects is not None else subjects(scene)
    frames = frames or sorted(set(range(scene.frame_start, scene.frame_end + 1, 5)) | {scene.frame_end})
    bad = []
    for f in frames:
        for o in objs:
            if o.evaluated_get(_depsgraph(scene, f)).hide_render:
                continue
            ok, box = inside(scene, o, f, None, margin)
            if not ok:
                bad.append((f, o.name, box))
    return bad
