"""reelkit: the shared Blender library for reels (1080x1920, 30 fps, EEVEE).

    import reelkit as rk
    reel = rk.paths.reel_dir()
    style = rk.style.load(reel)
    t = rk.timing.load(reel)

Every submodule is imported here, so `import reelkit` is all a script needs.
"""
import bpy

__version__ = "0.1.0"
MIN_BLENDER = (5, 2, 0)

if bpy.app.version < MIN_BLENDER:
    raise RuntimeError(
        f"reelkit needs Blender {'.'.join(map(str, MIN_BLENDER))} or newer; this is {bpy.app.version_string}. "
        "Install Blender 5.2 LTS or later."
    )

from . import constants, color, paths, style, timing, scene, materials, render, camera, lights, world, anim, text, review, safe, shapes  # noqa: E402,F401
from .constants import FPS, WIDTH, HEIGHT, SAFE  # noqa: E402,F401
