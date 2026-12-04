#!/usr/bin/env bash
# Full render: every shot scene as a PNG sequence into renders/shot_XX/<global frame>.png. Run from the studio root.
set -e
BLENDER_EXE="${BLENDER_EXE:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
for s in shot_01 shot_02 shot_03 shot_04 shot_05; do
  "$BLENDER_EXE" -b reels/canada-south/blender/scene.blend -S "$s" --python-exit-code 1 -a 2>&1 | grep -E "Saved|Error" | tail -2
  echo "DONE $s"
done
