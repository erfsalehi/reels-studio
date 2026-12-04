"""OpenRouter for the studio: style frames, voice-over and music with one key (OPENROUTER_API_KEY).

    python scripts/openrouter.py image  "prompt" -o reels/x/frames/target_01.png [--ref img.png] [--model M] [--n 2]
    python scripts/openrouter.py batch  jobs.json                    # many images in parallel (dream-loop targets)
    python scripts/openrouter.py tts    -f reels/x/vo.txt -o reels/x/audio/vo.wav [--voice brian] [--model M]
    python scripts/openrouter.py music  "upbeat lo-fi, 92 bpm, no vocals" -o reels/x/audio/music.wav [--full]
    python scripts/openrouter.py voices [--model M]                  # list voice IDs for a TTS model

Defaults can be overridden in .env: OPENROUTER_IMAGE_MODEL, OPENROUTER_TTS_MODEL, OPENROUTER_TTS_VOICE,
OPENROUTER_MUSIC_MODEL. Every paid call is appended to logs/openrouter_costs.csv.
Standard library only; ffmpeg is used to convert audio to 48 kHz WAV.
"""
from __future__ import annotations

import argparse
import base64
import csv
import json
import mimetypes
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = "https://openrouter.ai/api/v1"
COST_LOG = ROOT / "logs" / "openrouter_costs.csv"

DEFAULTS = {
    # $0.009/image at 1K, supports 9:16 and reference images. Drafts for free: recraft/recraft-v4.1-flash-v2:free
    "OPENROUTER_IMAGE_MODEL": "black-forest-labs/flux-3-image-klein",
    # ~$0.04 per minute of narration; mp3 output
    "OPENROUTER_TTS_MODEL": "elevenlabs/eleven-flash-v2.5",
    "OPENROUTER_TTS_VOICE": "brian",
    # $0.04 per 30 s clip (lyria-3-pro-preview: $0.08 per full song)
    "OPENROUTER_MUSIC_MODEL": "google/lyria-3-clip-preview",
}


# ---------- plumbing ----------

def load_env() -> None:
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                if v.strip():
                    os.environ.setdefault(k.strip(), v.strip().strip('"'))
    for k, v in DEFAULTS.items():
        os.environ.setdefault(k, v)


def key() -> str:
    k = os.environ.get("OPENROUTER_API_KEY")
    if not k:
        sys.exit("error: OPENROUTER_API_KEY is missing from .env (get one at https://openrouter.ai/settings/keys)")
    return k


def post(path: str, body: dict, timeout: int = 300) -> urllib.request.addinfourl:
    req = urllib.request.Request(
        f"{API}{path}",
        data=json.dumps(body).encode(),
        method="POST",
        headers={
            "Authorization": f"Bearer {key()}",
            "Content-Type": "application/json",
            "X-Title": "Animation Studio",
        },
    )
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:800]
        raise SystemExit(f"error: OpenRouter {e.code} on {path}: {detail}") from None


def get_json(path: str) -> dict:
    with urllib.request.urlopen(f"{API}{path}", timeout=60) as r:
        return json.loads(r.read())


def log_cost(kind: str, model: str, out: Path, cost: float | None) -> None:
    COST_LOG.parent.mkdir(exist_ok=True)
    new = not COST_LOG.exists()
    with COST_LOG.open("a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["time", "kind", "model", "output", "cost_usd"])
        w.writerow([time.strftime("%Y-%m-%d %H:%M:%S"), kind, model, str(out), "" if cost is None else f"{cost:.4f}"])


def data_url(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "image/png"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def to_wav48(src_bytes: bytes, src_ext: str, out: Path, pcm: tuple[int, int] | None = None) -> None:
    """Write any audio we got back as 48 kHz 16-bit WAV (what the compositor and Whisper expect)."""
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / f"in{src_ext}"
        if pcm:  # raw little-endian 16-bit PCM: wrap it so ffmpeg knows the format
            rate, ch = pcm
            with wave.open(str(src.with_suffix(".wav")), "wb") as w:
                w.setnchannels(ch)
                w.setsampwidth(2)
                w.setframerate(rate)
                w.writeframes(src_bytes)
            src = src.with_suffix(".wav")
        else:
            src.write_bytes(src_bytes)
        target = out.with_suffix(".wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ar", "48000", "-c:a", "pcm_s16le", str(target)],
                       check=True)


def sniff_audio(b: bytes) -> str | None:
    if b[:4] == b"RIFF":
        return ".wav"
    if b[:3] == b"ID3" or (len(b) > 1 and b[0] == 0xFF and b[1] & 0xE0 == 0xE0):
        return ".mp3"
    if b[:4] == b"fLaC":
        return ".flac"
    if b[:4] == b"OggS":
        return ".ogg"
    return None  # raw PCM


def duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


# ---------- images ----------

def gen_image(prompt: str, out: Path, model: str, aspect: str, resolution: str | None,
              refs: list[Path], n: int = 1) -> list[Path]:
    body: dict = {"model": model, "prompt": prompt, "aspect_ratio": aspect, "n": n, "response_format": "b64_json"}
    if resolution:
        body["resolution"] = resolution
    if refs:
        body["input_references"] = [{"type": "image_url", "image_url": {"url": data_url(r)}} for r in refs]
    with post("/images", body) as r:
        res = json.loads(r.read())
    saved = []
    out.parent.mkdir(parents=True, exist_ok=True)
    for i, img in enumerate(res.get("data", [])):
        ext = mimetypes.guess_extension(img.get("media_type") or "image/png") or ".png"
        dst = out.with_suffix(ext) if n == 1 else out.with_name(f"{out.stem}_{i + 1}{ext}")
        if img.get("b64_json"):
            dst.write_bytes(base64.b64decode(img["b64_json"]))
        elif img.get("url"):
            with urllib.request.urlopen(img["url"], timeout=120) as u:
                dst.write_bytes(u.read())
        saved.append(dst)
    cost = (res.get("usage") or {}).get("cost")
    log_cost("image", model, out, cost)
    print(f"[image] {', '.join(map(str, saved))}" + (f"  (${cost:.4f})" if cost is not None else ""))
    return saved


def cmd_image(a) -> int:
    gen_image(a.prompt, Path(a.out), a.model, a.aspect, a.resolution, [Path(p) for p in a.ref], a.n)
    return 0


def cmd_batch(a) -> int:
    """jobs.json: [{"prompt": "...", "out": "reels/x/frames/target_01.png", "refs": ["..."], "model": "..."}]"""
    jobs = json.loads(Path(a.jobs).read_text(encoding="utf-8"))
    print(f"[batch] {len(jobs)} images, {a.workers} at a time", flush=True)

    def run(j: dict):
        try:
            return gen_image(j["prompt"], Path(j["out"]), j.get("model", a.model), j.get("aspect", a.aspect),
                             j.get("resolution", a.resolution), [Path(p) for p in j.get("refs", [])])
        except SystemExit as e:
            print(f"[batch] FAILED {j['out']}: {e}", file=sys.stderr)
            return None

    with ThreadPoolExecutor(a.workers) as ex:
        results = list(ex.map(run, jobs))
    failed = sum(r is None for r in results)
    print(f"[batch] done: {len(jobs) - failed} ok, {failed} failed")
    return 1 if failed else 0


# ---------- speech ----------

def cmd_tts(a) -> int:
    text = Path(a.file).read_text(encoding="utf-8").strip() if a.file else a.text
    if not text:
        sys.exit("error: give --text or -f FILE")
    model = a.model
    body: dict = {"model": model, "input": text, "voice": a.voice}
    if a.instructions:
        body["instructions"] = a.instructions
    if a.speed != 1.0:
        body["speed"] = a.speed
    # Gemini / HeyGen TTS only return pcm; everything else gets mp3 (self-describing, no guessing).
    pcm_only = model.startswith(("google/", "heygen/"))
    body["response_format"] = "pcm" if pcm_only else "mp3"
    with post("/audio/speech", body) as r:
        audio = r.read()
    out = Path(a.out)
    ext = sniff_audio(audio)
    to_wav48(audio, ext or ".pcm", out, None if ext else (a.pcm_rate, 1))
    wav = out.with_suffix(".wav")
    log_cost("tts", model, wav, None)  # speech endpoint returns raw audio, no usage block
    print(f"[tts] {wav}  ({duration(wav):.1f}s, {len(text)} chars, voice {a.voice})")
    return 0


def cmd_voices(a) -> int:
    for m in get_json("/audio/speech/models")["data"]:
        if m["id"] != a.model:
            continue
        for om in m.get("output_modalities", []):
            if om.get("type") == "speech":
                v = (om.get("supported_parameters") or {}).get("voice") or {}
                print("\n".join(v.get("values") or ["(model documents no voice list)"]))
                return 0
    sys.exit(f"error: {a.model} not found in /audio/speech/models")


# ---------- music ----------

def cmd_music(a) -> int:
    model = "google/lyria-3-pro-preview" if a.full else a.model
    body = {
        "model": model,
        "messages": [{"role": "user", "content": a.prompt}],
        "modalities": ["text", "audio"],
        "stream": True,
    }
    if a.seed is not None:
        body["seed"] = a.seed
    chunks: list[str] = []
    cost = None
    with post("/chat/completions", body, timeout=600) as r:  # audio output is streamed as SSE
        for raw in r:
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data: "):
                continue
            data = line[6:]
            if data == "[DONE]":
                break
            ev = json.loads(data)
            if ev.get("usage"):
                cost = ev["usage"].get("cost", cost)
            for ch in ev.get("choices") or []:
                for src in (ch.get("delta") or {}, ch.get("message") or {}):
                    au = src.get("audio") or {}
                    if au.get("data"):
                        chunks.append(au["data"])
    if not chunks:
        sys.exit("error: no audio came back (model may have refused the prompt; avoid naming artists or songs)")
    audio = base64.b64decode("".join(chunks))
    out = Path(a.out)
    ext = sniff_audio(audio)
    to_wav48(audio, ext or ".pcm", out, None if ext else (48000, 2))  # Lyria raw PCM is 48 kHz stereo
    wav = out.with_suffix(".wav")
    log_cost("music", model, wav, cost)
    print(f"[music] {wav}  ({duration(wav):.1f}s)" + (f"  (${cost:.4f})" if cost is not None else ""))
    return 0


# ---------- cli ----------

def main() -> int:
    load_env()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("image", help="generate image(s)")
    s.add_argument("prompt")
    s.add_argument("-o", "--out", required=True)
    s.add_argument("--model", default=os.environ["OPENROUTER_IMAGE_MODEL"])
    s.add_argument("--aspect", default="9:16")
    s.add_argument("--resolution", default="1K", help="512|768|1K|1.5K|2K|4K (model-dependent; '' to omit)")
    s.add_argument("--ref", action="append", default=[], help="reference image (repeatable)")
    s.add_argument("--n", type=int, default=1)
    s.set_defaults(fn=cmd_image)

    s = sub.add_parser("batch", help="generate many images from a JSON job list in parallel")
    s.add_argument("jobs")
    s.add_argument("--model", default=os.environ["OPENROUTER_IMAGE_MODEL"])
    s.add_argument("--aspect", default="9:16")
    s.add_argument("--resolution", default="1K")
    s.add_argument("--workers", type=int, default=4)
    s.set_defaults(fn=cmd_batch)

    s = sub.add_parser("tts", help="text to speech -> 48 kHz WAV")
    g = s.add_mutually_exclusive_group(required=True)
    g.add_argument("--text")
    g.add_argument("-f", "--file")
    s.add_argument("-o", "--out", required=True)
    s.add_argument("--model", default=os.environ["OPENROUTER_TTS_MODEL"])
    s.add_argument("--voice", default=os.environ["OPENROUTER_TTS_VOICE"])
    s.add_argument("--instructions", help="tone/pacing (Gemini, Fish Audio, OpenAI TTS only)")
    s.add_argument("--speed", type=float, default=1.0)
    s.add_argument("--pcm-rate", type=int, default=24000, help="sample rate if the model returns raw PCM")
    s.set_defaults(fn=cmd_tts)

    s = sub.add_parser("voices", help="list voice IDs for a TTS model")
    s.add_argument("--model", default=os.environ["OPENROUTER_TTS_MODEL"])
    s.set_defaults(fn=cmd_voices)

    s = sub.add_parser("music", help="generate a music bed -> 48 kHz WAV")
    s.add_argument("prompt")
    s.add_argument("-o", "--out", required=True)
    s.add_argument("--model", default=os.environ["OPENROUTER_MUSIC_MODEL"])
    s.add_argument("--full", action="store_true", help="full-length song (lyria-3-pro, $0.08) instead of a 30 s clip")
    s.add_argument("--seed", type=int)
    s.set_defaults(fn=cmd_music)

    a = p.parse_args()
    if getattr(a, "resolution", None) == "":
        a.resolution = None
    return a.fn(a)


if __name__ == "__main__":
    sys.exit(main())
