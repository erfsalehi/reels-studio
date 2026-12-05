"""Hex colours -> the scene-linear values Blender sockets expect."""


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _parse(h):
    s = h.strip().lstrip("#")
    if len(s) in (3, 4):
        s = "".join(ch * 2 for ch in s)
    if len(s) not in (6, 8):
        raise ValueError(f"not a hex colour: {h!r}")
    return [int(s[i:i + 2], 16) / 255 for i in range(0, len(s), 2)]


def rgb(h):
    """'#FF6B6B' or 'FF6B6B' (also 3-digit) -> linear (r, g, b)."""
    v = _parse(h)
    return tuple(srgb_to_linear(c) for c in v[:3])


def rgba(h, alpha=None):
    """Linear (r, g, b, a). Alpha comes from an 8-digit hex unless given; it is not gamma-converted."""
    v = _parse(h)
    a = alpha if alpha is not None else (v[3] if len(v) == 4 else 1.0)
    return (*rgb(h), a)


def as_rgba(c):
    """Accept a hex string or an RGB/RGBA tuple already in linear space."""
    if isinstance(c, str):
        return rgba(c)
    c = tuple(c)
    return c if len(c) == 4 else (*c, 1.0)


def mix(a, b, t):
    a, b = as_rgba(a), as_rgba(b)
    return tuple(x + (y - x) * t for x, y in zip(a, b))
