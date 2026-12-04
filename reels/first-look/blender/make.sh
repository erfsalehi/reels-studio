#!/usr/bin/env bash
# Rebuild reels/first-look/blender/scene.blend from scratch. Run from the studio root.
set -e
export BLENDER_EXE="${BLENDER_EXE:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
BL=reels/first-look/blender/scene.blend
"$BLENDER_EXE" -b --factory-startup --python-exit-code 1 --python reels/first-look/blender/build_scene.py -- "$(pwd -W 2>/dev/null || pwd)/$BL"
# One pass for every object: toon_setup rebuilds its shared node group, so a second pass resets the first.
python .claude/skills/blender-core/scripts/run_in_blender.py --blend $BL .claude/skills/blender-stylized-npr/scripts/toon_setup.py -- \
  --objects Ball Box Donut Ped_L Ped_M Ped_R Backdrop --bands 2 --rim 0.35 --spec 0.25 --outline 0.012 \
  --lighting scene --shadow-tint 0.72 0.66 0.9 --save $BL
"$BLENDER_EXE" -b $BL --python-exit-code 1 --python reels/first-look/blender/post_toon.py
