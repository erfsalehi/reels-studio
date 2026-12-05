"""World backgrounds. The camera sees the colour you pass; what lights the scene is a separate,
dimmer `ambient`, because a bright ambient lifts toon shadows into the lit band and flattens everything.
"""
import bpy

from .color import as_rgba


def _new(name):
    w = bpy.data.worlds.new(name)
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (600, 0)
    return w, nt, out


def _camera_split(nt, out, seen, ambient_color, ambient):
    """Camera rays get `seen` (a socket) at strength 1; everything else gets ambient_color * ambient."""
    lp = nt.nodes.new("ShaderNodeLightPath")
    amb = nt.nodes.new("ShaderNodeBackground")
    amb.name = "RK_Ambient"
    amb.inputs["Color"].default_value = ambient_color
    amb.inputs["Strength"].default_value = ambient
    cam = nt.nodes.new("ShaderNodeBackground")
    cam.name = "RK_Seen"
    cam.inputs["Strength"].default_value = 1.0
    nt.links.new(seen, cam.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.location = (400, 0)
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(amb.outputs[0], mix.inputs[1])
    nt.links.new(cam.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])


def solid(color, ambient=0.3, name="World", scenes=()):
    """Flat background `color` (rendered exactly under the toon look) with `ambient` light strength."""
    w, nt, out = _new(name)
    rgb = nt.nodes.new("ShaderNodeRGB")
    rgb.name = "RK_Color"
    rgb.outputs[0].default_value = as_rgba(color)
    _camera_split(nt, out, rgb.outputs[0], as_rgba(color), ambient)
    for sc in scenes:
        sc.world = w
    return w


def gradient(top, bottom, ambient=0.3, low=-0.15, high=0.5, name="World", scenes=()):
    """Vertical sky gradient by view direction: `bottom` at elevation `low` and below, `top` at `high` and above
    (values are the Z of the unit view vector: 0 = horizon, 1 = straight up)."""
    w, nt, out = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = low
    mr.inputs["From Max"].default_value = high
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.name = "RK_Gradient"
    ramp.color_ramp.elements[0].color = as_rgba(bottom)
    ramp.color_ramp.elements[1].color = as_rgba(top)
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    mid = tuple((a + b) / 2 for a, b in zip(as_rgba(top), as_rgba(bottom)))
    _camera_split(nt, out, ramp.outputs["Color"], mid, ambient)
    for sc in scenes:
        sc.world = w
    return w
