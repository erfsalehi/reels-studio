"""Run after toon_setup.py: the backdrop gets toon bands and shadows but no outline, rim or specular."""
import bpy

bd = bpy.data.objects["Backdrop"]
for md in list(bd.modifiers):
    if md.name == "NPR_Outline":
        bd.modifiers.remove(md)
for slot in bd.material_slots:
    if slot.material and slot.material.node_tree:
        for n in slot.material.node_tree.nodes:
            if n.type == "GROUP" and n.node_tree and n.node_tree.name.startswith("NPR_Toon"):
                n.inputs["Rim"].default_value = 0.0
                n.inputs["Specular"].default_value = 0.0
# Drop any outline slot left on the backdrop so the hull material isn't evaluated there.
while len(bd.material_slots) > 1:
    bd.active_material_index = len(bd.material_slots) - 1
    bd.data.materials.pop(index=len(bd.material_slots) - 1)
bpy.ops.wm.save_mainfile()
print("POST_TOON ok; backdrop slots:", [s.material.name for s in bd.material_slots])
