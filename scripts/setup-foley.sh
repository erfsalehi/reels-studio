#!/usr/bin/env bash
# Explicit one-time setup. Never called by a render.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)/$(uname -m)" != Darwin/arm64 ]]; then
  echo 'MLX inference needs Apple Silicon.' >&2
  exit 1
fi
model="${1:-stable}"
case "$model" in
  stable)
    repo=mlx-community/stable-audio-3-small-sfx
    revision=ca6c38718d27cd2b446a4661c8851f1f3d0a3870
    ;;
  moss)
    repo=mlx-community/MOSS-SoundEffect-v2.0-4bit
    revision=51d53e8b51bb5f7eff1ac28ca6faf8d14557dfcb
    ;;
  *)
    echo 'Usage: bash scripts/setup-foley.sh [stable|moss]' >&2
    exit 2
    ;;
esac
py=.venv/sfx/bin/python
mkdir -p vendor/sfx
if [[ ! -x "$py" ]]; then uv venv --python 3.12 .venv/sfx; fi
uv pip install --python "$py" 'mlx==0.33.0' 'mlx-audio==0.6.12' 'huggingface-hub==2.8.0' \
   'transformers==5.27.1' 'scipy==1.18.1' 'soundfile==0.14.0' 'numpy==2.5.5'
if [[ "$model" == moss ]]; then
  src=$(mktemp -d vendor/sfx/moss-build.XXXXXXXX)
  sha=4e8e3e36d4d9c991d16a3e65a4b7099d406b9ed8
  curl -fsSL "https://codeload.github.com/xocialize/moss-soundeffect-mlx/tar.gz/$sha" -o "$src/moss.tgz"
  echo "1e4eb4b0e2c1fa7c50c3f7f460529acd3924532d6d8ec045f080d3b6659c6ab2  $src/moss.tgz" | shasum -a 256 -c -
  uv pip install --python "$py" 'mlx-lm==0.32.2' 'ftfy==6.3.1' "$src/moss.tgz"
fi
HF_HUB_DISABLE_IMPLICIT_TOKEN=1 .venv/sfx/bin/hf download "$repo" --revision "$revision" --local-dir "vendor/sfx/$model"
