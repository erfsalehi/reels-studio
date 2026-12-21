"""Offline Apple Silicon sound library. Run once per model, keeping both takes."""
from pathlib import Path
import argparse
import hashlib
import json
import tempfile
import os
import re
import time

os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
import fcntl

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "out" / "foley"
MODELS = {
    "stable": ("mlx-community/stable-audio-3-small-sfx", "ca6c38718d27cd2b446a4661c8851f1f3d0a3870"),
    "moss": ("mlx-community/MOSS-SoundEffect-v2.0-4bit", "51d53e8b51bb5f7eff1ac28ca6faf8d14557dfcb"),
}


def generate(args):
    folder = ROOT / "vendor" / "sfx" / args.model
    out = CACHE / args.model
    out.mkdir(parents=True, exist_ok=True)
    jobs = json.loads(args.jobs.read_text())
    model = None
    for name, (seconds, prompt) in jobs.items():
        if args.only and name not in args.only:
            continue
        if not re.fullmatch(r"[a-z0-9_-]+", name) or not 0.5 <= seconds <= 30:
            raise ValueError(name)
        params = dict(model=MODELS[args.model][0], revision=MODELS[args.model][1],
                      seed=args.seed, seconds=seconds, prompt=prompt, steps=args.steps)
        path = out / f"{name}-{args.seed}.wav"
        info = path.with_suffix(".json")
        if path.exists() or info.exists():
            saved = json.loads(info.read_text()) if info.exists() else {}
            if (path.exists() and saved.get("params") == params and
                    saved.get("sha256") == hashlib.sha256(path.read_bytes()).hexdigest()):
                print("reuse", path, flush=True)
                continue
            raise ValueError(f"{path} is incomplete or differs. Review the file or choose another seed.")
        if model is None:
            import mlx.core as mx
            mx.set_cache_limit(256 * 1024**2)
            mx.set_memory_limit((6 if args.model == "stable" else 12) * 1024**3)
            print("Loading", folder.name, mx.default_device(), flush=True)
            if args.model == "stable":
                from mlx_audio.music import load
                model = load(str(folder))
            else:
                from moss_sfx_mlx.pipeline_mlx import MossSoundEffectPipeline
                model = MossSoundEffectPipeline.from_pretrained(folder)
        print("render", name, flush=True)
        started = time.monotonic()
        if args.model == "stable":
            res = next(model.generate(text=prompt, duration=seconds, steps=args.steps, seed=args.seed))
            wave = np.asarray(res.audio, dtype=np.float32)
            if res.sample_rate != 48000:
                wave = resample_poly(wave, 48000, res.sample_rate, axis=0)
        else:
            res = model(prompt=prompt, seconds=seconds, seed=args.seed, num_inference_steps=args.steps,
                        cfg_scale=4.0, max_inference_seconds=max(10, int(np.ceil(seconds))),
                        progress_bar_cmd=lambda xs: xs)
            wave = np.asarray(res[0, 0].astype(mx.float32))
        elapsed = round(time.monotonic() - started, 2)
        peak = float(np.max(np.abs(wave)))
        if not np.isfinite(peak) or peak < 0.0001 or abs(len(wave) - seconds * 48000) > 4800:
            raise ValueError(f"Check take {name}, {peak=}, {wave.shape=}")
        with tempfile.TemporaryDirectory(dir=out) as tmp:
            staged = Path(tmp) / path.name
            sf.write(staged, wave * (0.86 / peak), 48000, subtype="PCM_24")
            stats = dict(params=params, runtime_s=elapsed, peak_GB=round(mx.get_peak_memory()/1e9, 2),
                         sha256=hashlib.sha256(staged.read_bytes()).hexdigest())
            staged.with_suffix(".json").write_text(json.dumps(stats, indent=2)+"\n")
            os.replace(staged, path)
            os.replace(staged.with_suffix(".json"), info)
        print(path.name, elapsed, "seconds", stats["peak_GB"], "GB peak", flush=True)
        mx.clear_cache()
        if len(jobs) > 1:
            time.sleep(.65)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("model", choices=MODELS)
    cli.add_argument("jobs", type=Path)
    cli.add_argument("--only", nargs="+")
    cli.add_argument("--steps", type=int)
    cli.add_argument("--seed", type=int, default=38)
    args = cli.parse_args()
    args.steps = args.steps or (8 if args.model == "stable" else 60)
    if not 1 <= args.steps <= 100:
        cli.error("Choose between 1 and 100 steps.")
    CACHE.mkdir(parents=True,exist_ok=True)
    with (CACHE / ".inference.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        generate(args)
