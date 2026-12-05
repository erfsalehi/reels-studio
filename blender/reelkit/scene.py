"""Scene reset, shot scenes, collections, saving."""
import contextlib
import os

import bpy

from . import paths
from .constants import FPS

# Datablock collections cleaned by reset(): anything here with no users is deleted.
_PURGE = ("objects", "meshes", "curves", "materials", "node_groups", "worlds", "images", "textures",
          "lights", "cameras", "actions", "collections", "fonts")


def reset():
    """Empty the file so a build script can run again in a live session without piling up `.001` copies.

    Keeps one scene (renamed "Scene", unclaimed so make_shot_scene reuses it), deletes every other scene,
    every object and collection, then purges all orphan data. Returns that scene.
    """
    keep = bpy.context.scene
    for sc in list(bpy.data.scenes):
        if sc != keep:
            bpy.data.scenes.remove(sc)
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    keep.world = None
    from . import render  # render imports this module
    render.clear_post(keep)
    keep.camera = None
    keep.timeline_markers.clear()
    keep.animation_data_clear()
    for k in list(keep.keys()):
        del keep[k]
    keep.name = "Scene"
    purge()
    return keep


def purge():
    """Delete every datablock without users (recursively). Returns how many were removed."""
    n = bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    for attr in _PURGE:
        coll = getattr(bpy.data, attr)
        for idb in list(coll):
            if idb.users == 0 and not idb.use_fake_user:
                coll.remove(idb)
                n += 1
    return n


def orphans():
    """Names of datablocks in the purged collections that have no users (should be [] after reset())."""
    return [f"{attr}:{idb.name}" for attr in _PURGE for idb in getattr(bpy.data, attr)
            if idb.users == 0 and not idb.use_fake_user]


def make_shot_scene(name, frames, world=None):
    """A scene for one shot with LOCAL frames 1..frames at 30 fps.

    The scene left by reset() is reused for the first shot, so the file has no empty "Scene".
    Render settings are not touched here: call reelkit.render.apply(scene, ...) afterwards.
    """
    if frames < 1:
        raise ValueError(f"{name}: a shot needs at least 1 frame, got {frames}")
    if name in bpy.data.scenes:
        raise ValueError(f"scene '{name}' already exists; call reelkit.scene.reset() first")
    spare = bpy.data.scenes.get("Scene")
    if spare is not None and not spare.get("reelkit_shot") and len(spare.objects) == 0:
        sc = spare
        sc.name = name
    else:
        sc = bpy.data.scenes.new(name)
    sc["reelkit_shot"] = True
    sc.frame_start, sc.frame_end = 1, int(frames)
    sc.render.fps, sc.render.fps_base = FPS, 1.0
    sc.frame_set(1)
    if world is not None:
        sc.world = world
    return sc


@contextlib.contextmanager
def active(sc):
    """Make `sc` the window's scene for the duration. Rendering or frame_set on a scene that is not the
    window's scene does not apply its animation to the render (verified in 5.3), so every render goes
    through this."""
    wins = bpy.context.window_manager.windows
    if not wins:
        raise RuntimeError("no window to switch scenes in (run Blender normally or with -b, not as a module)")
    win = wins[0]
    prev = win.scene
    win.scene = sc
    try:
        yield sc
    finally:
        if prev is not None and prev.name in bpy.data.scenes:
            win.scene = prev


def shot_scenes():
    """Scenes made by make_shot_scene, sorted by name."""
    return sorted((s for s in bpy.data.scenes if s.get("reelkit_shot")), key=lambda s: s.name)


def collection(name, scene=None, parent=None):
    """Get or create a collection and link it under `parent` (a collection) or the scene's root."""
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    host = parent if parent is not None else (scene or bpy.context.scene).collection
    if c.name not in host.children:
        host.children.link(c)
    return c


def link(obj, where=None):
    """Link an object into a collection, or into a scene's root collection. Returns the object."""
    if where is None:
        where = bpy.context.scene.collection
    elif isinstance(where, bpy.types.Scene):
        where = where.collection
    if obj.name not in where.objects:
        where.objects.link(obj)
    return obj


def add(name, data, where=None, location=(0, 0, 0), parent=None):
    """New object from datablock `data` (None = empty), linked and placed."""
    ob = bpy.data.objects.new(name, data)
    link(ob, where)
    ob.location = location
    if parent is not None:
        ob.parent = parent
    return ob


def save(reel=None, path=None):
    """Save to reels/<slug>/blender/scene.blend (or `path`) with render outputs stored relative to it.
    Shot scenes are left on their first frame."""
    path = os.path.abspath(path or paths.blend_path(reel))
    paths.ensure(os.path.dirname(path))
    start = os.path.dirname(path)
    for sc in shot_scenes():
        sc.frame_current = sc.frame_start
    for sc in bpy.data.scenes:
        fp = sc.render.filepath
        if fp and os.path.isabs(fp):
            # Relative paths survive moving the repo or opening the file on another OS.
            sc.render.filepath = "//" + os.path.relpath(fp, start).replace(os.sep, "/") + ("/" if fp.endswith(("/", os.sep)) else "")
    bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True)
    return path
