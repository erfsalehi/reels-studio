"""Render settings: the ONE place that decides engine, size, samples, motion blur, colour and output.

apply(scene, look, quality) reads a look preset, then the style pack's `blender` block, then overrides.
Keys of the `blender` block (src/schema/style.ts):
    look            toon | studio | cinematic
    view_transform  "Standard" | "AgX" | ...        (default per look, see LOOKS)
    view_look       e.g. "AgX - Medium High Contrast"; "None" for Standard
    exposure        stops
    samples_final   EEVEE samples for final renders
    samples_review  EEVEE samples for review renders
    motion_blur     bool (on by default for every look)
    shutter         motion blur shutter in frames (0.5 = 180-degree shutter)
    bloom           0 = off, else glare strength (compositor)
    vignette        0 = off, else darkening at the corners 0..1 (compositor)
    raytracing      EEVEE screen-space ray tracing

Colour policy: toon uses the Standard view transform so a flat colour renders as the hex you picked
(keep emission <= 1, anything brighter clips). studio and cinematic use AgX, which rolls off highlights
the way real lighting needs.

Output: 8-bit PNG, RGB, for review AND final. The edit is delivered as 8-bit H.264 4:2:0, so 16-bit PNGs
would double disk and decode time in the compositor without a visible gain; Blender dithers when it
quantises (dither_intensity 1), which is what keeps sky gradients from banding.
"""
import os

import bpy

from . import paths, scene as rk_scene
from .constants import FPS, HEIGHT, WIDTH

LOOKS = {
    "toon": {
        "view_transform": "Standard", "view_look": "None", "exposure": 0.0,
        "samples_final": 64, "samples_review": 16, "motion_blur": True, "shutter": 0.5,
        "bloom": 0.0, "vignette": 0.0, "raytracing": False,
    },
    "studio": {
        "view_transform": "AgX", "view_look": "AgX - Medium High Contrast", "exposure": 0.0,
        "samples_final": 128, "samples_review": 24, "motion_blur": True, "shutter": 0.5,
        "bloom": 0.0, "vignette": 0.0, "raytracing": True,
    },
    "cinematic": {
        "view_transform": "AgX", "view_look": "AgX - High Contrast", "exposure": 0.0,
        "samples_final": 128, "samples_review": 24, "motion_blur": True, "shutter": 0.5,
        "bloom": 0.25, "vignette": 0.3, "raytracing": True,
    },
}
QUALITIES = ("final", "review")
_COMP_NAME = "RK_Post"


def settings(look="toon", **overrides):
    """Resolved settings dict. `look` is a preset name, a style pack, or its `blender` block."""
    block = {}
    if isinstance(look, dict):
        block = look.get("blender", look)
        look = block.get("look", "toon")
    if look not in LOOKS:
        raise ValueError(f"unknown look '{look}' (have: {', '.join(LOOKS)})")
    s = dict(LOOKS[look], look=look)
    for k, v in block.items():
        if k in s and v is not None:
            s[k] = v
    for k, v in overrides.items():
        if k not in s:
            raise KeyError(f"unknown render setting '{k}'")
        if v is not None:
            s[k] = v
    return s


def apply(scene, look="toon", quality="final", out_dir=None, pct=100, **overrides):
    """Configure `scene` for the reel format and the look. Returns the settings dict used.

    out_dir defaults to renders/<scene name>/ in the reel (needs the reel dir to be resolvable).
    Frames are written as 0001.png, 0002.png, ... for the scene's local frames 1..N.
    """
    if quality not in QUALITIES:
        raise ValueError(f"quality must be one of {QUALITIES}, got {quality!r}")
    s = settings(look, **overrides)
    r = scene.render
    r.engine = "BLENDER_EEVEE"
    r.resolution_x, r.resolution_y, r.resolution_percentage = WIDTH, HEIGHT, int(pct)
    r.pixel_aspect_x = r.pixel_aspect_y = 1.0
    r.fps, r.fps_base = FPS, 1.0
    r.film_transparent = False
    r.use_motion_blur = bool(s["motion_blur"])
    r.motion_blur_shutter = float(s["shutter"])
    r.motion_blur_position = "CENTER"
    r.dither_intensity = 1.0
    ee = scene.eevee
    ee.taa_render_samples = int(s["samples_final"] if quality == "final" else s["samples_review"])
    ee.use_shadows = True
    ee.use_raytracing = bool(s["raytracing"])

    scene.display_settings.display_device = "sRGB"
    vs = scene.view_settings
    vs.view_transform = s["view_transform"]
    vs.look = s["view_look"]
    vs.exposure = float(s["exposure"])
    vs.gamma = 1.0
    vs.use_curve_mapping = False

    im = r.image_settings
    im.media_type = "IMAGE"
    im.file_format = "PNG"
    im.color_mode = "RGB"
    im.color_depth = "8"
    im.compression = 15
    r.use_file_extension = True
    r.use_overwrite = True
    r.use_placeholder = False

    out = out_dir or paths.shot_dir(scene.name)
    r.filepath = os.path.join(os.path.abspath(out), "")
    _post(scene, float(s["bloom"]), float(s["vignette"]))
    scene["reelkit_look"] = s["look"]
    scene["reelkit_quality"] = quality
    return s


def _effect_group(scene):
    """Compositor node tree of the scene. 5.3 keeps it in scene.compositor_effects (compositing_node_group
    is a deprecated alias there); 5.2 only has compositing_node_group."""
    if hasattr(scene, "compositor_effects"):
        fx = next((e for e in scene.compositor_effects if e.node_group and e.node_group.name.startswith(_COMP_NAME)), None)
        return fx, (fx.node_group if fx else None)
    ng = scene.compositing_node_group
    return None, (ng if ng and ng.name.startswith(_COMP_NAME) else None)


def _set_effect_group(scene, ng):
    if hasattr(scene, "compositor_effects"):
        fx = scene.compositor_effects.new(name=_COMP_NAME)
        fx.node_group = ng
        fx.enable_for_render = True
    else:
        scene.compositing_node_group = ng


def clear_post(scene):
    """Detach reelkit's compositor effect from the scene (scene.reset uses this before purging)."""
    _post(scene, 0.0, 0.0)


def _post(scene, bloom, vignette):
    """Bloom (Glare node, type Bloom) and vignette (Ellipse Mask, blurred, multiplied in). Off = no compositor."""
    fx, ng = _effect_group(scene)
    if bloom <= 0 and vignette <= 0:
        if fx is not None:
            scene.compositor_effects.remove(fx)
        elif ng is not None:
            scene.compositing_node_group = None
        r = scene.render
        r.use_compositing = False
        return
    if ng is None:
        ng = bpy.data.node_groups.new(_COMP_NAME, "CompositorNodeTree")
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        _set_effect_group(scene, ng)
    ng.nodes.clear()
    rl = ng.nodes.new("CompositorNodeRLayers")
    rl.scene = scene
    img = rl.outputs["Image"]
    if bloom > 0:
        g = ng.nodes.new("CompositorNodeGlare")
        g.name = "RK_Bloom"
        g.inputs["Type"].default_value = "Bloom"
        g.inputs["Threshold"].default_value = 0.85
        g.inputs["Strength"].default_value = bloom
        g.inputs["Size"].default_value = 0.6
        ng.links.new(img, g.inputs["Image"])
        img = g.outputs["Image"]
    if vignette > 0:
        el = ng.nodes.new("CompositorNodeEllipseMask")
        el.name = "RK_Vignette"
        el.inputs["Size"].default_value = (0.95, 0.95)
        bl = ng.nodes.new("CompositorNodeBlur")
        bl.inputs["Size"].default_value = (400, 400)
        ng.links.new(el.outputs["Mask"], bl.inputs["Image"])
        mr = ng.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 1.0 - vignette
        ng.links.new(bl.outputs["Image"], mr.inputs["Value"])
        mul = ng.nodes.new("ShaderNodeMix")
        mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
        socks = {s.identifier: s for s in mul.inputs}
        socks["Factor_Float"].default_value = 1.0
        ng.links.new(img, socks["A_Color"])
        ng.links.new(mr.outputs["Result"], socks["B_Color"])
        img = next(s for s in mul.outputs if s.identifier == "Result_Color")
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(img, out.inputs[0])
    scene.render.use_compositing = True


def frame_files(scene):
    """Paths the scene's full range renders to (0001.png ...)."""
    return [bpy.path.abspath(scene.render.frame_path(frame=f)) for f in range(scene.frame_start, scene.frame_end + 1)]


def render_animation(scene):
    """Render the scene's whole range to its output folder. Returns the files, after checking they exist."""
    if scene.camera is None:
        raise RuntimeError(f"scene {scene.name} has no camera")
    paths.ensure(os.path.dirname(bpy.path.abspath(scene.render.frame_path(frame=scene.frame_start))))
    with rk_scene.active(scene):
        bpy.ops.render.render(animation=True, scene=scene.name)
    files = frame_files(scene)
    missing = [f for f in files if not os.path.isfile(f)]
    if missing:
        raise RuntimeError(f"{scene.name}: {len(missing)} of {len(files)} frames missing, first {missing[0]}")
    return files


def render_still(scene, frame, filepath):
    """Render one frame of `scene` to `filepath` (PNG). Returns the absolute path."""
    if scene.camera is None:
        raise RuntimeError(f"scene {scene.name} has no camera")
    filepath = os.path.abspath(bpy.path.abspath(filepath))
    paths.ensure(os.path.dirname(filepath))
    old = scene.render.filepath
    scene.render.filepath = filepath
    try:
        with rk_scene.active(scene):
            scene.frame_set(frame)
            bpy.ops.render.render(write_still=True, scene=scene.name)
    finally:
        scene.render.filepath = old
    if not os.path.isfile(filepath):
        raise RuntimeError(f"render of {scene.name} frame {frame} did not write {filepath}")
    return filepath
