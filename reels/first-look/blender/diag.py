import sys, bpy
out = sys.argv[sys.argv.index("--") + 1]
sc = bpy.context.scene; sc.render.resolution_percentage = 30; sc.frame_set(47)
def shot(tag):
    sc.render.filepath = f"{out}/{tag}.png"; bpy.ops.render.render(write_still=True)
shot("a_asis")
om = bpy.data.materials["NPR_M_Outline"]; om.use_backface_culling_shadow = True
for o in bpy.data.objects:
    if o.type == "MESH": o.visible_shadow = o.visible_shadow  # no-op
shot("b_outline_no_shadow")
for o in bpy.data.objects:
    for md in o.modifiers:
        if md.name == "NPR_Outline": md.show_render = False
shot("c_no_outline")
g = next(n for n in bpy.data.materials["M_Ball"].node_tree.nodes if n.type == "GROUP")
print("GROUP", g.node_tree.name, [(i.name, i.default_value if hasattr(i,'default_value') and not hasattr(i.default_value,'__len__') else tuple(i.default_value) if hasattr(i,'default_value') else None) for i in g.inputs])
print("NODES", [(n.bl_idname, n.name) for n in g.node_tree.nodes])
