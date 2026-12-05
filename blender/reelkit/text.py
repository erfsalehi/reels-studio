"""3D text labels in a bundled OFL font (blender/reelkit/fonts/).

For captions and on-screen text use the compositor (reel.yaml `on_screen_text`), not this: 3D text is
for type that lives in the world (a sign, a label on a box) and must move with the camera.
"""
import math
import os
import warnings

import bpy

from . import paths, scene as rk_scene

FONTS = {"montserrat": "Montserrat-Black.ttf", "bangers": "Bangers-Regular.ttf"}


def font(name="montserrat"):
    """Load a bundled font by key (montserrat | bangers) or file name. Falls back to Blender's built-in
    font, with a warning, if the file is missing."""
    fname = FONTS.get(name.lower(), name)
    path = os.path.join(paths.font_dir(), fname)
    if not os.path.isfile(path):
        warnings.warn(f"font {path} not found: using Blender's built-in font")
        return None
    return bpy.data.fonts.load(path, check_existing=True)


def label(body, name=None, size=1.0, font_name="montserrat", material=None, location=(0, 0, 0),
          rotation=(90, 0, 0), extrude=0.04, bevel=0.0, align="CENTER", where=None):
    """Text object facing -Y (towards a default camera), centred on `location`. rotation in degrees."""
    name = name or f"Label_{body[:12]}"
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    f = font(font_name)
    if f is not None:
        cu.font = f
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.align_x = align
    cu.align_y = "CENTER"
    ob = rk_scene.add(name, cu, where, location=location)
    ob.rotation_euler = tuple(math.radians(a) for a in rotation)
    if material is not None:
        cu.materials.append(material)
    return ob
