"""Keyframes with explicit interpolation and easing, and the stock cartoon moves.

EASE strings (an ease describes the segment that STARTS at the key it is set on):
    "linear"  "constant" (hold)  "smooth" (Bezier, auto-clamped handles)
    "out" / "in" / "inout"         cubic ease-out / ease-in / both
    "out:quad" "in:expo" "inout:sine" ...  any of quad cubic quart quint sine expo circ
    "back" / "back:1.7"            ease-out that overshoots and settles (BACK, optional overshoot amount)
    "bounce" "elastic"             ease-out variants
"out" is the default: fast start, soft settle, which is what reads at phone size.

Blender 5.x stores keys in layered actions: object.animation_data.action -> slot -> channelbag -> fcurves.
fcurves() below is the one place that knows this.
"""
import math
import random

from bpy_extras import anim_utils

_FAMILIES = {"quad": "QUAD", "cubic": "CUBIC", "quart": "QUART", "quint": "QUINT", "sine": "SINE",
             "expo": "EXPO", "circ": "CIRC", "back": "BACK", "bounce": "BOUNCE", "elastic": "ELASTIC"}
_DIRS = {"in": "EASE_IN", "out": "EASE_OUT", "inout": "EASE_IN_OUT"}


def parse_ease(ease):
    """'out:quad' -> ('QUAD', 'EASE_OUT', None). Third item is the BACK overshoot amount."""
    e = (ease or "out").lower()
    if e in ("linear", "constant"):
        return e.upper(), "AUTO", None
    if e in ("hold", "step"):
        return "CONSTANT", "AUTO", None
    if e in ("smooth", "bezier"):
        return "BEZIER", "AUTO", None
    head, _, arg = e.partition(":")
    if head in ("back", "bounce", "elastic"):
        return _FAMILIES[head], "EASE_OUT", float(arg) if (arg and head == "back") else None
    if head in _DIRS:
        fam = _FAMILIES.get(arg or "cubic")
        if fam is None:
            raise ValueError(f"unknown ease curve '{arg}' in '{ease}'")
        return fam, _DIRS[head], None
    raise ValueError(f"unknown ease '{ease}' (see reelkit.anim docstring)")


def ease_value(ease, t):
    """Python version of an ease for sampled motion (camera orbits): maps 0..1 -> 0..1."""
    interp, easing, _ = parse_ease(ease)
    t = max(0.0, min(1.0, t))
    if interp == "LINEAR":
        return t
    if interp == "CONSTANT":
        return 0.0 if t < 1 else 1.0
    if interp == "BEZIER":
        return t * t * (3 - 2 * t)
    p = {"QUAD": 2, "CUBIC": 3, "QUART": 4, "QUINT": 5}.get(interp)
    if p is None:  # sine-ish fallback for the other families
        ein = 1 - math.cos(t * math.pi / 2)
        eout = math.sin(t * math.pi / 2)
    else:
        ein = t ** p
        eout = 1 - (1 - t) ** p
    if easing == "EASE_IN":
        return ein
    if easing == "EASE_OUT":
        return eout
    if p is None:
        return 0.5 - 0.5 * math.cos(math.pi * t)
    return (2 ** (p - 1)) * t ** p if t < 0.5 else 1 - ((-2 * t + 2) ** p) / 2


def fcurves(id_data):
    """The F-curve collection of an ID's assigned action slot (Blender 5.x layered actions), or None."""
    ad = id_data.animation_data
    if ad is None or ad.action is None:
        return None
    cb = anim_utils.animdata_get_channelbag_for_assigned_slot(ad)
    return None if cb is None else cb.fcurves


def fcurve(target, data_path, index=0):
    """F-curve animating `target.<data_path>[index]` (target may be an ID or any struct inside one)."""
    full = target.path_from_id(data_path) if target != target.id_data else data_path
    fcs = fcurves(target.id_data)
    return None if fcs is None else fcs.find(full, index=index)


def _set_value(target, data_path, value, index):
    if index < 0:
        setattr(target, data_path, value)
    else:
        getattr(target, data_path)[index] = value


def key(target, data_path, frame, value=None, ease="out", index=-1):
    """Set (optionally) and key `target.<data_path>` at `frame`, with explicit interpolation and easing.

    target  an Object, any ID, or a struct inside one (a node socket, a light's data, ...).
    index   -1 keys every channel of a vector property; otherwise just that channel.
    Returns the keyframe points created or replaced.
    """
    if value is not None:
        _set_value(target, data_path, value, index)
    if not target.keyframe_insert(data_path, index=index, frame=frame):
        raise RuntimeError(f"keyframe_insert failed for {target!r}.{data_path}[{index}] at frame {frame}")
    interp, easing, back = parse_ease(ease)
    prop = getattr(target, data_path)
    n = len(prop) if (index < 0 and hasattr(prop, "__len__") and not isinstance(prop, str)) else 1
    idxs = range(n) if index < 0 else [index]
    keys = []
    for i in idxs:
        fc = fcurve(target, data_path, i)
        if fc is None:
            raise RuntimeError(f"no F-curve for {data_path}[{i}] on {target.id_data.name} after keying")
        kp = next((k for k in fc.keyframe_points if abs(k.co.x - frame) < 1e-3), None)
        if kp is None:
            raise RuntimeError(f"keyframe at {frame} not found on {data_path}[{i}]")
        kp.interpolation = interp
        kp.easing = easing
        if back is not None:
            kp.back = back
        if interp == "BEZIER":
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
        fc.update()
        keys.append(kp)
    return keys


def key_transform(obj, frame, loc=None, rot=None, scale=None, ease="out"):
    """Key any of location / rotation (degrees, XYZ) / scale (number = uniform) at once."""
    if loc is not None:
        key(obj, "location", frame, tuple(loc), ease)
    if rot is not None:
        key(obj, "rotation_euler", frame, tuple(math.radians(a) for a in rot), ease)
    if scale is not None:
        s = (scale,) * 3 if isinstance(scale, (int, float)) else tuple(scale)
        key(obj, "scale", frame, s, ease)


def _squash(base, s):
    """Volume-preserving squash/stretch along Z: s < 1 squashes, s > 1 stretches."""
    k = 1.0 / math.sqrt(s)
    return (base[0] * k, base[1] * k, base[2] * s)


def pop(obj, frame, scale=None, frames=9, overshoot=1.2):
    """Scale in from nothing with an overshoot. Returns the frame it settles on."""
    base = tuple(scale if isinstance(scale, (tuple, list)) else ((scale,) * 3 if scale else obj.scale))
    peak = int(round(frames * 0.6))
    key(obj, "scale", frame, (0.001, 0.001, 0.001), "out:quad")
    key(obj, "scale", frame + peak, tuple(b * overshoot for b in base), "inout:sine")
    key(obj, "scale", frame + frames, base, "smooth")
    return frame + frames


def pop_out(obj, frame, frames=6, anticipation=1.12):
    """Swell a little, then shrink to nothing. Returns the frame it vanishes on."""
    base = tuple(obj.scale)
    key(obj, "scale", frame, base, "out:quad")
    key(obj, "scale", frame + frames // 3, tuple(b * anticipation for b in base), "in:quad")
    key(obj, "scale", frame + frames, (0.001, 0.001, 0.001), "hold")
    return frame + frames


def drop(obj, frame_start, frame_land, base_z, height=4.0, squash=0.6, stretch=1.2, settle=12):
    """Fall from base_z + height, stretch on the way down, squash on impact, rebound and settle.

    Assumes the object's origin is at its bottom, so squashing keeps it on the ground.
    Returns the frame it is fully settled on.
    """
    base = tuple(obj.scale)
    f, L = frame_start, frame_land
    key(obj, "location", f, base_z + height, "in:quad", index=2)  # gravity: accelerate into the ground
    key(obj, "scale", f, _squash(base, stretch * 0.95), "linear")
    key(obj, "location", L, base_z, "out:quad", index=2)
    key(obj, "scale", L - 1, _squash(base, stretch), "out:quad")
    key(obj, "scale", L + 2, _squash(base, squash), "out:quad")
    q = max(4, settle // 2)
    key(obj, "location", L + q, base_z + height * 0.06, "in:quad", index=2)
    key(obj, "scale", L + q, _squash(base, 1.08), "inout:sine")
    key(obj, "location", L + settle - 2, base_z, "smooth", index=2)
    key(obj, "scale", L + settle - 2, _squash(base, 0.92), "inout:sine")
    key(obj, "scale", L + settle + 2, base, "smooth")
    return L + settle + 2


def hop(obj, frame, base_z, height=1.0, air=14, travel=(0.0, 0.0), spin=0.0, squash=0.7):
    """Anticipate (squash), leap with stretch, land with squash, settle.

    travel  (dx, dy) covered while airborne; spin  degrees about Z while airborne.
    Returns the frame it is settled on.
    """
    base = tuple(obj.scale)
    x0, y0 = obj.location.x, obj.location.y
    rz0 = obj.rotation_euler.z
    f0 = frame
    up = f0 + 5
    apex = up + air // 2
    land = up + air
    key(obj, "scale", f0, base, "out:quad")
    key(obj, "scale", up, _squash(base, squash), "out:quad")              # anticipation
    key(obj, "location", f0, base_z, "linear", index=2)
    key(obj, "location", up, base_z, "out:quad", index=2)                  # decelerate up to the apex
    key(obj, "scale", up + 3, _squash(base, 1.25), "inout:sine")          # take-off stretch
    key(obj, "location", apex, base_z + height, "in:quad", index=2)        # accelerate down
    key(obj, "scale", apex, base, "in:quad")
    key(obj, "scale", land - 1, _squash(base, 1.15), "out:quad")
    key(obj, "location", land, base_z, "linear", index=2)
    key(obj, "scale", land + 2, _squash(base, squash), "out:quad")         # landing squash
    key(obj, "scale", land + 8, base, "smooth")
    if travel[0] or travel[1]:
        key(obj, "location", up, x0, "inout:sine", index=0)
        key(obj, "location", up, y0, "inout:sine", index=1)
        key(obj, "location", land, x0 + travel[0], "linear", index=0)
        key(obj, "location", land, y0 + travel[1], "linear", index=1)
    if spin:
        key(obj, "rotation_euler", up, rz0, "inout:cubic", index=2)
        key(obj, "rotation_euler", land, rz0 + math.radians(spin), "linear", index=2)
    return land + 8


def _ensure_curve(target, data_path, index, frame):
    fc = fcurve(target, data_path, index)
    if fc is None:
        key(target, data_path, frame, None, "linear", index=index)
        fc = fcurve(target, data_path, index)
    return fc


def _restrict(mod, frame_start, frame_end, blend):
    if frame_start is not None or frame_end is not None:
        mod.use_restricted_range = True
        mod.frame_start = frame_start if frame_start is not None else -100000
        mod.frame_end = frame_end if frame_end is not None else 100000
        mod.blend_in = mod.blend_out = blend


def wobble(target, data_path="rotation_euler", index=1, amplitude=8.0, period=24, frame_start=None,
           frame_end=None, phase=0.0, blend=0):
    """Continuous sine on one channel, added on top of whatever is keyed (an F-curve modifier, no baked keys).

    amplitude is in degrees for rotation paths, in scene units otherwise; period in frames; phase in cycles.
    """
    fc = _ensure_curve(target, data_path, index, frame_start or 1)
    m = fc.modifiers.new("FNGENERATOR")
    m.function_type = "SIN"
    m.use_additive = True
    m.amplitude = math.radians(amplitude) if "rotation" in data_path else amplitude
    m.phase_multiplier = 2 * math.pi / period
    m.phase_offset = 2 * math.pi * phase
    _restrict(m, frame_start, frame_end, blend)
    return m


def bob(obj, amplitude=0.08, period=20, **kw):
    """Up-and-down idle bob on location Z."""
    return wobble(obj, "location", 2, amplitude, period, **kw)


def spin(obj, frame_start, frames_per_turn=60, axis=2, turns=None):
    """Constant rotation from frame_start. Runs forever (linear extrapolation) unless `turns` is given."""
    v0 = obj.rotation_euler[axis]
    key(obj, "rotation_euler", frame_start, v0, "linear", index=axis)
    n = turns if turns is not None else 1
    key(obj, "rotation_euler", frame_start + frames_per_turn * n, v0 + 2 * math.pi * n, "linear", index=axis)
    if turns is None:
        fcurve(obj, "rotation_euler", axis).extrapolation = "LINEAR"


def cycle(target, data_path, index=0):
    """Repeat the keyed motion of one channel forever (Cycles modifier)."""
    fc = fcurve(target, data_path, index)
    if fc is None:
        raise RuntimeError(f"cycle: {data_path}[{index}] has no keys to repeat")
    return fc.modifiers.new("CYCLES")


def jitter(target, data_path, index, strength, scale=6.0, frame_start=None, frame_end=None, seed=0, blend=6):
    """Seeded noise added to one channel; with a frame range it fades in/out so the end pose is untouched."""
    fc = _ensure_curve(target, data_path, index, frame_start or 1)
    m = fc.modifiers.new("NOISE")
    m.blend_type = "REPLACE"   # REPLACE = value + (noise - 0.5) * strength: centred, so it adds no drift
    m.strength = strength
    m.scale = scale
    m.phase = random.Random(f"{seed}:{data_path}:{index}").uniform(0, 1000)
    _restrict(m, frame_start, frame_end, blend)
    return m


def visible(obj, frame, on=True):
    """Key render + viewport visibility (constant interpolation) so the object appears/disappears at `frame`."""
    obj.hide_render = obj.hide_viewport = not on
    key(obj, "hide_render", frame, None, "constant")
    key(obj, "hide_viewport", frame, None, "constant")


def show_between(obj, frame_in, frame_out=None):
    """Hidden before frame_in (and from frame_out on, if given)."""
    if frame_in > 1:
        visible(obj, 1, False)
    visible(obj, frame_in, True)
    if frame_out is not None:
        visible(obj, frame_out, False)
