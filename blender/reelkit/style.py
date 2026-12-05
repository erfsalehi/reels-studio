"""The reel's style pack: reels/<slug>/style.json (the resolved StylePack from src/schema/style.ts,
written by `reel blender`), or the built-in toon defaults when that file does not exist.

Only the `blender` block and `palette` matter here; render.py documents the `blender` keys.
"""
import copy
import json
import os
import warnings

from . import paths

# Keep in step with styles/cartoon/style.yaml.
DEFAULT = {
    "name": "cartoon",
    "palette": ["#FF6B6B", "#FFD23F", "#2EC4B6", "#3A86FF", "#1B1B2F"],
    "blender": {
        "look": "toon",
        "toon": {"bands": 3, "outline": 0.025, "rim": 0.35},
    },
}

TOON_DEFAULTS = {"bands": 3, "outline": 0.025, "rim": 0.35}


def _merge(base, over):
    out = copy.deepcopy(base)
    for k, v in (over or {}).items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge(out[k], v)
        elif v is not None:
            out[k] = copy.deepcopy(v)
    return out


def load(reel=None):
    """Style pack as a dict. Missing keys fall back to DEFAULT."""
    reel = reel or paths.reel_dir()
    f = os.path.join(reel, "style.json")
    if not os.path.isfile(f):
        warnings.warn(f"{f} not found: using reelkit's built-in toon style. Run `reel blender` to write it.")
        return copy.deepcopy(DEFAULT)
    with open(f, encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict) or "name" not in data:
        raise ValueError(f"{f} is not a StylePack (no 'name')")
    blender = data.get("blender") or {}
    if blender.get("look", "toon") == "toon":
        blender = _merge({"toon": TOON_DEFAULTS}, blender)
    data["blender"] = _merge({"look": "toon"}, blender)
    data.setdefault("palette", DEFAULT["palette"] if data["blender"]["look"] == "toon" else [])
    return data


def toon(style):
    """The toon block (bands, outline, rim) with defaults filled in."""
    return _merge(TOON_DEFAULTS, (style.get("blender") or {}).get("toon"))


def palette(style, i, fallback="#FFFFFF"):
    """i-th palette colour (wraps around); fallback when the palette is empty."""
    pal = style.get("palette") or []
    return pal[i % len(pal)] if pal else fallback
