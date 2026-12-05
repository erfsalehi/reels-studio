"""Materials: flat (Principled), emission, TOON (EEVEE) and the inverted-hull OUTLINE.

Node names starting with "RK_" are stable handles, e.g. to animate a toon colour:
    reelkit.anim.key(mat.node_tree.nodes["RK_Base"].outputs[0], "default_value", 30, rgba("#FFD23F"))

Blender 5.3 also has a light-loop zone (ShaderNodeLightEvaluation / LightAccumulation) for NPR shading;
the toon material uses Shader to RGB instead because it works the same on 5.2 and keeps cast shadows.
"""
import bpy

from .color import as_rgba, rgba

OUTLINE_MOD = "RK_Outline"


def _in(node, identifier):
    """Input socket by identifier: ShaderNodeMix has several inputs called "A", "B" and "Factor"."""
    return next(s for s in node.inputs if s.identifier == identifier)


def _out(node, identifier):
    return next(s for s in node.outputs if s.identifier == identifier)


def _fresh(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (900, 0)
    return m, nt, out


def flat(name, color, roughness=0.5, metallic=0.0, specular=0.5, emission=0.0, alpha=1.0):
    """Principled BSDF material. For studio/cinematic looks; toon reels use toon()."""
    m = bpy.data.materials.new(name)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    c = as_rgba(color)
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Specular IOR Level"].default_value = specular
    if emission:
        b.inputs["Emission Color"].default_value = c
        b.inputs["Emission Strength"].default_value = emission
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    b.name = "RK_BSDF"
    m.diffuse_color = c
    return m


principled = flat


def emission(name, color, strength=1.0):
    """Unlit colour. In the toon look (Standard view) strength 1 renders exactly `color`; keep it <= 1 there."""
    m, nt, out = _fresh(name)
    em = nt.nodes.new("ShaderNodeEmission")
    em.name = "RK_Emission"
    em.inputs["Color"].default_value = as_rgba(color)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    m.diffuse_color = as_rgba(color)
    return m


def toon(name, color, bands=3, shadow=0.55, shadow_tint=None, rim=0.0, rim_color="#FFFFFF", rim_width=0.3,
         spec=0.0, spec_size=0.12, thresholds=(0.35, 0.7)):
    """Cel-shaded EEVEE material: lighting is captured with Shader to RGB and stepped into `bands`.

    bands       number of flat tones (1 = completely flat colour).
    shadow      brightness of the darkest band relative to `color` (0..1).
    shadow_tint hue the shadow bands lean towards (e.g. a pale cool blue); only its hue counts. None keeps the hue.
    rim         0..1 strength of a hard rim along the silhouette (rim_width = how far it reaches in).
    spec        0..1 strength of a hard specular dot (spec_size: larger = bigger dot).
    thresholds  lighting levels where the first and last band switch (2 bands: the midpoint). A white
                surface facing a sun of energy pi measures 1.0. With lights.toon_rig() and world ambient 0.25,
                a cast shadow measures ~0.3 and a lit face 0.8-1.2, so the defaults separate them cleanly.
    The lit band shows `color` exactly under the Standard view transform.
    """
    m, nt, out = _fresh(name)
    base = nt.nodes.new("ShaderNodeRGB")
    base.name = base.label = "RK_Base"
    base.outputs[0].default_value = as_rgba(color)
    base.location = (-200, 300)

    final = base.outputs[0]
    if bands > 1:
        diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
        diff.inputs["Color"].default_value = (1, 1, 1, 1)
        diff.location = (-800, 0)
        s2r = nt.nodes.new("ShaderNodeShaderToRGB")
        s2r.name = "RK_ShaderToRGB"
        s2r.location = (-600, 0)
        bw = nt.nodes.new("ShaderNodeRGBToBW")
        bw.location = (-420, 0)
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.name = "RK_Bands"
        ramp.location = (-250, 0)
        cr = ramp.color_ramp
        cr.interpolation = "CONSTANT"
        dark = rgba(shadow_tint)[:3] if shadow_tint else (1.0, 1.0, 1.0)
        dark = tuple(c / max(max(dark), 1e-6) for c in dark)  # hue only: `shadow` sets the brightness
        lo, hi = thresholds
        for i in range(bands):
            t = i / (bands - 1)
            tone = shadow + (1.0 - shadow) * t
            col = tuple((d + (1.0 - d) * t) * tone for d in dark) + (1.0,)
            pos = 0.0 if i == 0 else ((lo + hi) / 2 if bands == 2 else lo + (hi - lo) * (i - 1) / (bands - 2))
            el = cr.elements[0] if i == 0 else (cr.elements[1] if i == 1 else cr.elements.new(pos))
            el.position, el.color = pos, col
        nt.links.new(diff.outputs[0], s2r.inputs[0])
        nt.links.new(s2r.outputs["Color"], bw.inputs[0])
        nt.links.new(bw.outputs[0], ramp.inputs["Fac"])
        mul = nt.nodes.new("ShaderNodeMix")
        mul.name = "RK_Shade"
        mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
        _in(mul, "Factor_Float").default_value = 1.0
        mul.location = (0, 150)
        nt.links.new(base.outputs[0], _in(mul, "A_Color"))
        nt.links.new(ramp.outputs["Color"], _in(mul, "B_Color"))
        final = _out(mul, "Result_Color")

    if spec > 0:
        gl = nt.nodes.new("ShaderNodeBsdfAnisotropic")  # the Glossy BSDF since 4.0
        gl.inputs["Roughness"].default_value = 0.25
        gl.location = (-800, -300)
        s2 = nt.nodes.new("ShaderNodeShaderToRGB")
        s2.location = (-600, -300)
        bw2 = nt.nodes.new("ShaderNodeRGBToBW")
        bw2.location = (-420, -300)
        st = nt.nodes.new("ShaderNodeMath")
        st.name = "RK_Spec"
        st.operation = "GREATER_THAN"
        st.inputs[1].default_value = 1.0 / max(spec_size, 1e-3)
        st.location = (-250, -300)
        nt.links.new(gl.outputs[0], s2.inputs[0])
        nt.links.new(s2.outputs["Color"], bw2.inputs[0])
        nt.links.new(bw2.outputs[0], st.inputs[0])
        fac = nt.nodes.new("ShaderNodeMath")
        fac.operation = "MULTIPLY"
        fac.inputs[1].default_value = spec
        fac.location = (-80, -300)
        nt.links.new(st.outputs[0], fac.inputs[0])
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        _in(mx, "B_Color").default_value = (1, 1, 1, 1)
        mx.location = (200, 0)
        nt.links.new(fac.outputs[0], _in(mx, "Factor_Float"))
        nt.links.new(final, _in(mx, "A_Color"))
        final = _out(mx, "Result_Color")

    if rim > 0:
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.5
        lw.location = (-420, -550)
        rs = nt.nodes.new("ShaderNodeMath")
        rs.name = "RK_Rim"
        rs.operation = "GREATER_THAN"
        rs.inputs[1].default_value = 1.0 - rim_width
        rs.location = (-250, -550)
        nt.links.new(lw.outputs["Facing"], rs.inputs[0])
        fac = nt.nodes.new("ShaderNodeMath")
        fac.operation = "MULTIPLY"
        fac.inputs[1].default_value = rim
        fac.location = (-80, -550)
        nt.links.new(rs.outputs[0], fac.inputs[0])
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        _in(mx, "B_Color").default_value = as_rgba(rim_color)
        mx.location = (400, 0)
        nt.links.new(fac.outputs[0], _in(mx, "Factor_Float"))
        nt.links.new(final, _in(mx, "A_Color"))
        final = _out(mx, "Result_Color")

    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.0
    em.location = (650, 0)
    nt.links.new(final, em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    m.diffuse_color = as_rgba(color)
    return m


def toon_from_style(name, color, style, **kw):
    """toon() with bands and rim taken from the style pack's blender.toon block."""
    from .style import toon as toon_block
    t = toon_block(style)
    kw.setdefault("bands", int(t["bands"]))
    kw.setdefault("rim", float(t["rim"]))
    return toon(name, color, **kw)


def outline_material(color="#141414", name=None):
    """Black-ish unlit material with backface culling, shared by every outline of the same colour."""
    name = name or f"RK_Outline_{color.lstrip('#').upper()}"
    m = bpy.data.materials.get(name)
    if m is None:
        m = emission(name, color, 1.0)
        m.use_backface_culling = True
        m.use_backface_culling_shadow = True
    return m


def outline(obj, thickness=0.025, color="#141414"):
    """Inverted-hull outline: Solidify outward with flipped normals, drawn in a backface-culled material.

    thickness is in metres (world space), so the same value gives the same line weight on objects of
    any size. All faces of the shell use the outline slot. Returns the modifier (None if thickness <= 0).
    """
    if thickness <= 0:
        return None
    if obj.type not in {"MESH", "CURVE", "FONT", "SURFACE"}:
        raise TypeError(f"outline: {obj.name} is a {obj.type}, not a mesh/curve/text")
    mat = outline_material(color)
    mats = obj.data.materials
    if mat.name not in mats:
        mats.append(mat)
    idx = list(mats).index(mat)
    md = obj.modifiers.get(OUTLINE_MOD) or obj.modifiers.new(OUTLINE_MOD, "SOLIDIFY")
    md.thickness = thickness
    md.offset = 1.0
    md.use_flip_normals = True
    md.use_even_offset = True
    md.use_quality_normals = True
    md.use_rim = False
    md.material_offset = idx
    md.material_offset_rim = idx
    return md


def assign(obj, mat, outline_thickness=None, outline_color="#141414"):
    """Put `mat` in slot 0 (replacing what was there) and optionally add an outline."""
    mats = obj.data.materials
    if len(mats) == 0:
        mats.append(mat)
    else:
        mats[0] = mat
    if outline_thickness:
        outline(obj, outline_thickness, outline_color)
    return obj
