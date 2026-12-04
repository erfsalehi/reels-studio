"""Final edit: reels/<slug>/edit.json -> reels/<slug>/out/<slug>.mp4 (Remotion), then loudness-normalise and QA.

    python scripts/render_reel.py <slug> [--draft]

edit.json schema: compositor/README.md. "captions" may be a path (e.g. "audio/captions.json"),
which is inlined here so Remotion gets plain props.
"""
from __future__ import annotations

import argparse
import json

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMP = ROOT / "compositor"
LINK = COMP / "public" / "reel"


def link_reel(reel: Path) -> None:
    """public/reel -> reels/<slug> as a directory junction (no admin rights needed on Windows)."""
    if LINK.exists() or LINK.is_symlink():
        if LINK.is_symlink() or LINK.is_junction():
            LINK.unlink() if LINK.is_symlink() else LINK.rmdir()
        else:
            raise SystemExit(f"{LINK} is a real folder; move it away first")
    LINK.parent.mkdir(parents=True, exist_ok=True)
    if sys.platform == "win32":
        subprocess.run(["cmd", "/c", "mklink", "/J", str(LINK), str(reel)], check=True, capture_output=True)
    else:
        LINK.symlink_to(reel, target_is_directory=True)


TARGET_LUFS = -14.0
# Sample-peak ceiling for the limiter (≈ -2 dBFS); 4x oversampled so true peak stays under -1 dBTP.
LIMITER = "aresample=192000,alimiter=limit=0.79:attack=1:release=60:level=disabled,aresample=48000"


def measure_lufs(src: Path, chain: str) -> float:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-vn",
                        "-af", f"{chain},ebur128" if chain else "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    summary = r.stderr[r.stderr.rfind("Summary:"):]
    return float(summary.split("I:")[1].split("LUFS")[0])


def loudness_chain(src: Path) -> str:
    """Gain + true-peak limiter, re-measured until integrated loudness is within 0.3 LU of -14.

    ffmpeg's loudnorm can't do this: in linear mode it silently falls back to dynamic mode whenever the
    gain would exceed the peak ceiling, which is common with speech, and short clips then miss target.
    """
    gain = TARGET_LUFS - measure_lufs(src, "")
    chain = ""
    for _ in range(4):
        chain = f"volume={gain:.2f}dB,{LIMITER}"
        error = TARGET_LUFS - measure_lufs(src, chain)
        if abs(error) <= 0.3:
            break
        gain += error
    return chain


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("slug")
    p.add_argument("--draft", action="store_true", help="half resolution, faster; for review only (fails QA)")
    a = p.parse_args()

    reel = ROOT / "reels" / a.slug
    edit_path = reel / "edit.json"
    if not edit_path.exists():
        print(f"{edit_path} not found", file=sys.stderr)
        return 2
    props = json.loads(edit_path.read_text(encoding="utf-8"))
    if isinstance(props.get("captions"), str):
        props["captions"] = json.loads((reel / props["captions"]).read_text(encoding="utf-8"))

    out_dir = reel / "out"
    out_dir.mkdir(exist_ok=True)
    props_file = out_dir / ".props.json"
    props_file.write_text(json.dumps(props), encoding="utf-8")
    raw = out_dir / f"{a.slug}.raw.mp4"
    final = out_dir / (f"{a.slug}.draft.mp4" if a.draft else f"{a.slug}.mp4")

    link_reel(reel)
    try:
        cmd = ["npx", "remotion", "render", "src/index.ts", "Reel", str(raw), f"--props={props_file}"]
        if a.draft:
            cmd.append("--scale=0.5")
        print("[render]", " ".join(cmd), flush=True)
        r = subprocess.run(cmd, cwd=COMP, shell=sys.platform == "win32")
        if r.returncode:
            return r.returncode
    finally:
        if LINK.is_junction() or LINK.is_symlink():
            LINK.unlink() if LINK.is_symlink() else LINK.rmdir()

    # Delivery encode: Remotion's JPEG frames come out as full-range yuvj420p, which platforms
    # can display with shifted colours, so re-encode to limited-range yuv420p (BT.709).
    video = ["-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
             "-vf", "scale=out_range=tv:out_color_matrix=bt709",
             "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
    audio = ["-an"]
    if props.get("vo") or props.get("music"):
        print("[render] normalising loudness to -14 LUFS with true-peak limiter", flush=True)
        audio = ["-af", loudness_chain(raw), "-ar", "48000", "-c:a", "aac", "-b:a", "192k"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), *video, *audio, "-movflags", "+faststart", str(final)],
                   check=True)
    raw.unlink()
    props_file.unlink(missing_ok=True)

    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0.5", "-i", str(final), "-frames:v", "1", str(out_dir / "cover.jpg")])
    print(f"[render] {final}")
    if a.draft:
        return 0
    qa = [sys.executable, str(ROOT / "scripts" / "qa_check.py"), str(final)]
    if not (props.get("vo") or props.get("music")):
        qa.append("--silent")  # no audio in the edit on purpose: report audio as skipped, not passed
    return subprocess.run(qa).returncode


if __name__ == "__main__":
    sys.exit(main())
