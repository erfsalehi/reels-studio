#!/usr/bin/env bash
# One-time setup for the Animation Studio on macOS. The Windows equivalent is scripts/setup.ps1.
# Safe to re-run (each step skips what's already there).
#   bash scripts/setup.sh                 # everything
#   bash scripts/setup.sh --skip-apps     # skills + deps only
#   bash scripts/setup.sh --with-whisper  # also install Whisper into .venv, for recorded voice-overs (large: pulls PyTorch)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENDOR="$ROOT/vendor"
SKILLS="$ROOT/.claude/skills"
SKIP_APPS=0
WITH_WHISPER=0
for arg in "$@"; do
  case "$arg" in
    --skip-apps) SKIP_APPS=1 ;;
    --with-whisper) WITH_WHISPER=1 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

[ "$(uname -s)" = "Darwin" ] || { echo "This script is for macOS. On Windows run scripts/setup.ps1." >&2; exit 2; }

step() { printf '\n==> %s\n' "$1"; }
have() { command -v "$1" >/dev/null 2>&1; }

mkdir -p "$VENDOR" "$SKILLS"

if [ "$SKIP_APPS" -eq 0 ]; then
  have brew || { echo "Homebrew is required (https://brew.sh)." >&2; exit 1; }

  step "uv (runs the Blender MCP server)"
  have uvx || brew install uv
  echo "uvx: $(command -v uvx)"

  step "ffmpeg (audio conversion, loudness, QA)"
  have ffmpeg || brew install ffmpeg
  echo "ffmpeg: $(command -v ffmpeg)"

  step "Blender (blender-skills needs 5.2 LTS or newer)"
  BLENDER="/Applications/Blender.app/Contents/MacOS/Blender"
  [ -x "$BLENDER" ] || brew install --cask blender
  [ -x "$BLENDER" ] || { echo "Blender not found after install" >&2; exit 1; }
  VER="$("$BLENDER" --version | awk 'NR==1 { split($2, v, "."); print v[1] "." v[2] }')"
  echo "blender: $BLENDER ($VER)"

  step "Blender MCP add-on (installs + enables it in Blender; Claude Code reads .mcp.json)"
  # A fresh Blender has no user addons folder until first launch, so create it and point the installer at it.
  ADDONS="$HOME/Library/Application Support/Blender/$VER/scripts/addons"
  mkdir -p "$ADDONS"
  uvx mcp-for-blender@2.5.0 install-addon --addons-dir "$ADDONS"
  "$BLENDER" -b --python-exit-code 1 --python-expr \
    "import bpy; bpy.ops.preferences.addon_enable(module='blender_mcp'); bpy.ops.wm.save_userpref()" >/dev/null
  echo "add-on enabled in Blender $VER"
fi

have uv || { echo "uv is required (brew install uv)" >&2; exit 1; }
have npm || { echo "Node.js 22+ is required for the reel CLI and the compositor (https://nodejs.org or nvm)" >&2; exit 1; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 22 ] || { echo "Node.js 22+ is required (found $(node -v)); the reel CLI runs TypeScript directly" >&2; exit 1; }

sync_repo() {
  if [ -d "$2/.git" ]; then git -C "$2" pull --ff-only --quiet
  else git clone --depth 1 --quiet "$1" "$2"
  fi
}

step "Skill packs -> .claude/skills"
sync_repo "https://github.com/EL4CTEO/blender-skills" "$VENDOR/blender-skills"
sync_repo "https://github.com/achimala/dream-loop"   "$VENDOR/dream-loop"
sync_repo "https://github.com/remotion-dev/skills"   "$VENDOR/remotion-skills"

for pack in blender-skills remotion-skills; do
  for dir in "$VENDOR/$pack/skills"/*/; do
    [ -d "$dir" ] || continue
    rsync -a "${dir%/}" "$SKILLS/"   # no trailing slash: copy the folder itself, not its contents
  done
done
mkdir -p "$SKILLS/dream-loop"
rsync -a --exclude ".git" --exclude "assets" "$VENDOR/dream-loop/" "$SKILLS/dream-loop/"
echo "$(find "$SKILLS" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' ') skills installed"

step "Studio Python venv (.venv) for the Hunyuan3D wrapper - kept separate so it can't break global packages"
VENV_PY="$ROOT/.venv/bin/python"
[ -x "$VENV_PY" ] || uv venv "$ROOT/.venv" --python 3.12 -q
uv pip install --python "$VENV_PY" -q gradio_client
if [ "$WITH_WHISPER" -eq 1 ]; then
  step "Whisper (only for timing a RECORDED voice-over; TTS returns word timings itself)"
  uv pip install --python "$VENV_PY" -q openai-whisper
fi

step "Node project (reel CLI + Remotion compositor)"
(cd "$ROOT" && npm ci --no-fund --no-audit)

step ".env"
if [ -f "$ROOT/.env" ]; then echo ".env exists"
else cp "$ROOT/.env.example" "$ROOT/.env"; echo "created .env - add your keys"
fi

printf '\nDone. Open Blender (the MCP add-on starts its server automatically), then restart Claude Code in this folder.\n'
