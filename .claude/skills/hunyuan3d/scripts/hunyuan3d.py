"""Image -> textured 3D asset with Hunyuan3D 2.1, run in the cloud.

Default backend is the official Hugging Face Space (tencent/Hunyuan3D-2.1, ZeroGPU).
Point --space at your own deployment (a rented GPU running the repo's gradio_app.py) to skip
the public queue.

    python hunyuan3d.py photo.png out/asset.glb [--white-only] [--seed 1234] [--steps 30]

Needs: gradio_client (installed in the studio .venv by scripts/setup.ps1 or scripts/setup.sh)
(HF_TOKEN in .env raises the free GPU quota; HUNYUAN3D_SPACE in .env changes the default backend)
"""
from __future__ import annotations

import argparse
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]


def load_env() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            if v.strip():  # an empty "KEY=" line (as in .env.example) must not shadow the default
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def main() -> int:
    load_env()  # before the parser is built, so HUNYUAN3D_SPACE from .env reaches the --space default
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("image", type=Path)
    p.add_argument("output", type=Path, help="destination file; the extension is replaced by the model's own")
    p.add_argument("--space", default=os.environ.get("HUNYUAN3D_SPACE") or "tencent/Hunyuan3D-2.1")
    p.add_argument("--steps", type=int, default=30)
    p.add_argument("--guidance", type=float, default=5.0)
    p.add_argument("--seed", type=int, default=None, help="fixed seed; omit for random")
    p.add_argument("--octree", type=int, default=256, help="mesh resolution (256 default, 384/512 finer, slower)")
    p.add_argument("--no-rembg", action="store_true", help="keep the background (use for pre-cut images)")
    p.add_argument("--white-only", action="store_true", help="save the untextured mesh instead of the PBR one")
    a = p.parse_args()

    if not a.image.exists():
        print(f"error: {a.image} not found", file=sys.stderr)
        return 2
    try:
        from gradio_client import Client, handle_file
    except ImportError:
        print("error: gradio_client is missing. Run scripts/setup.ps1 (Windows) or scripts/setup.sh (macOS) "
              "and use the studio venv: .venv/Scripts/python or .venv/bin/python", file=sys.stderr)
        return 2

    print(f"[hunyuan3d] connecting to {a.space} …", flush=True)
    tok = os.environ.get("HF_TOKEN") or None
    try:  # gradio_client >= 1.0 renamed hf_token -> token
        client = Client(a.space, token=tok, verbose=False)
    except TypeError:
        client = Client(a.space, hf_token=tok, verbose=False)
    print("[hunyuan3d] generating shape + PBR texture (1–4 min; longer if the queue is busy) …", flush=True)
    white, textured, _html, stats, seed = client.predict(
        image=handle_file(str(a.image)),
        mv_image_front=None,
        mv_image_back=None,
        mv_image_left=None,
        mv_image_right=None,
        steps=a.steps,
        guidance_scale=a.guidance,
        seed=a.seed if a.seed is not None else 1234,
        octree_resolution=a.octree,
        check_box_rembg=not a.no_rembg,
        num_chunks=8000,
        randomize_seed=a.seed is None,
        api_name="/generation_all",
    )
    src = Path(white if a.white_only or not textured else textured)
    dst = a.output.with_suffix(src.suffix)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    print(f"[hunyuan3d] saved {dst}  (seed {int(seed)})")
    if stats:
        print(f"[hunyuan3d] stats: {stats}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
