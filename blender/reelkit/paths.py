"""Where things live. Reel layout:

    reels/<slug>/style.json            resolved style pack (written by `reel blender`)
    reels/<slug>/timing.json           beat timing
    reels/<slug>/blender/scene.blend   the saved scene
    reels/<slug>/renders/<scene>/      0001.png, 0002.png, ...  (one folder per shot scene)
    reels/<slug>/renders/<scene>/review/r<N>_<frame:04d>.png
"""
import argparse
import os
import sys

import bpy

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def script_args(argv=None):
    """Arguments after `--` on the Blender command line ([] when there is no `--`, e.g. under MCP)."""
    argv = sys.argv if argv is None else argv
    return argv[argv.index("--") + 1:] if "--" in argv else []


def parser(description=""):
    """argparse parser that already knows --reel. Use parse(p) to read the args after `--`."""
    p = argparse.ArgumentParser(description=description, prog="blender ... --")
    p.add_argument("--reel", help="absolute path of reels/<slug>")
    return p


def parse(p, argv=None):
    """Parse the args after `--`; unknown args are an error so typos fail loudly."""
    return p.parse_args(script_args(argv))


def _arg_reel(argv=None):
    a = script_args(argv)
    for i, x in enumerate(a):
        if x == "--reel" and i + 1 < len(a):
            return a[i + 1]
        if x.startswith("--reel="):
            return x.split("=", 1)[1]
    return None


def reel_dir(argv=None):
    """The reel folder, from (1) `--reel` after `--`, (2) $REEL_DIR, (3) two levels above the saved .blend."""
    tried = []
    cand = _arg_reel(argv)
    if cand:
        tried.append(f"--reel {cand}")
    else:
        cand = os.environ.get("REEL_DIR")
        if cand:
            tried.append(f"REEL_DIR={cand}")
        elif bpy.data.filepath:
            cand = os.path.dirname(os.path.dirname(os.path.abspath(bpy.data.filepath)))
            tried.append(f"saved .blend {bpy.data.filepath}")
    if not cand:
        raise RuntimeError(
            "reelkit cannot tell which reel this is. Pass `-- --reel <reels/slug>` on the command line, "
            "set os.environ['REEL_DIR'] = '<reels/slug>' (MCP), or open reels/<slug>/blender/scene.blend."
        )
    cand = os.path.abspath(cand)
    if not os.path.isdir(cand):
        raise RuntimeError(f"reel folder does not exist: {cand} (from {tried[0]})")
    return cand


def ensure(path):
    os.makedirs(path, exist_ok=True)
    return path


def blend_path(reel=None):
    return os.path.join(reel or reel_dir(), "blender", "scene.blend")


def shot_dir(scene_name, reel=None):
    """renders/<scene>/ (absolute, with no trailing separator)."""
    return os.path.join(reel or reel_dir(), "renders", scene_name)


def review_dir(scene_name, reel=None):
    return os.path.join(shot_dir(scene_name, reel), "review")


def font_dir():
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
