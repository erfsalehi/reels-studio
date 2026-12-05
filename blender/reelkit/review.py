"""Review stills: chosen frames of a scene at reduced size, named renders/<scene>/review/r<N>_<frame:04d>.png.
Render settings are restored afterwards, so a review never changes what the final render does."""
import os

from . import paths, render


def auto_frames(scene):
    """First, middle and last frame of the scene."""
    a, b = scene.frame_start, scene.frame_end
    return sorted({a, (a + b) // 2, b})


def render_frames(scene, frames=None, round_n=1, pct=50, samples=None, out_dir=None, reel=None):
    """Render `frames` (None = auto_frames) and return their absolute paths.

    samples defaults to the scene's current samples, capped at 16 (enough to judge a frame).
    """
    frames = list(frames) if frames else auto_frames(scene)
    bad = [f for f in frames if not scene.frame_start <= f <= scene.frame_end]
    if bad:
        raise ValueError(f"{scene.name}: frames {bad} outside {scene.frame_start}..{scene.frame_end}")
    out_dir = out_dir or paths.review_dir(scene.name, reel)
    r, ee = scene.render, scene.eevee
    saved = (r.resolution_percentage, ee.taa_render_samples, scene.frame_current)
    files = []
    try:
        r.resolution_percentage = int(pct)
        ee.taa_render_samples = int(samples or min(saved[1], 16))
        for f in frames:
            files.append(render.render_still(scene, f, os.path.join(out_dir, f"r{int(round_n)}_{f:04d}.png")))
    finally:
        r.resolution_percentage, ee.taa_render_samples = saved[0], saved[1]
        scene.frame_set(saved[2])
    return files
