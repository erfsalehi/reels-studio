"""Delivery QA for a finished reel, or a frame-sequence check for a rendered shot.

    python scripts/qa_check.py reels/<slug>/out/<slug>.mp4
    python scripts/qa_check.py --frames reels/<slug>/renders/shot_01 [--expect-seconds 3.5]

Exits 0 when everything passes, 1 otherwise. Needs ffmpeg/ffprobe on PATH.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

SPEC = {"width": 1080, "height": 1920, "fps": 30.0, "min_s": 5.0, "max_s": 90.0,
        "lufs": -14.0, "lufs_tol": 1.0, "true_peak_max": -1.0}


def run(cmd: list[str]) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.stdout + r.stderr


def check_video(path: Path, silent: bool = False) -> list[tuple[str, bool | None, str]]:
    """silent=True: a deliberately silent preview; audio checks are reported as SKIP (None), not PASS."""
    probe = json.loads(run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", str(path)]))
    v = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
    dur = float(probe["format"]["duration"])
    res: list[tuple[str, bool, str]] = []
    if not v:
        return [("video stream", False, "missing")]
    num, den = (int(x) for x in v["r_frame_rate"].split("/"))
    fps = num / den
    res.append(("resolution 1080x1920", (v["width"], v["height"]) == (SPEC["width"], SPEC["height"]), f'{v["width"]}x{v["height"]}'))
    res.append(("30 fps", abs(fps - SPEC["fps"]) < 0.01, f"{fps:.3f}"))
    res.append(("H.264 yuv420p", v["codec_name"] == "h264" and v.get("pix_fmt") == "yuv420p", f'{v["codec_name"]} {v.get("pix_fmt")}'))
    res.append((f"length {SPEC['min_s']:.0f}-{SPEC['max_s']:.0f}s", SPEC["min_s"] <= dur <= SPEC["max_s"], f"{dur:.2f}s"))
    if silent and not au:
        res.append(("audio (silent preview)", None, "no audio track - not deliverable to platforms as-is"))
    else:
        res.append(("audio AAC", bool(au) and au["codec_name"] == "aac", au["codec_name"] if au else "none"))

    if au:
        out = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"])
        summary = out[out.rfind("Summary:"):]
        i = re.search(r"I:\s+(-?[\d.]+) LUFS", summary)
        tp = re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary)
        if i:
            lufs = float(i.group(1))
            res.append((f"loudness {SPEC['lufs']:.0f} LUFS +/-{SPEC['lufs_tol']:.0f}", abs(lufs - SPEC["lufs"]) <= SPEC["lufs_tol"], f"{lufs:.1f} LUFS"))
        if tp:
            peak = float(tp.group(1))
            res.append((f"true peak <= {SPEC['true_peak_max']:.0f} dBTP", peak <= SPEC["true_peak_max"], f"{peak:.1f} dBTP"))

    # Hook: the first second must not be a fade from black.
    out = run(["ffmpeg", "-hide_banner", "-t", "1", "-i", str(path), "-vf", "blackdetect=d=0.3:pix_th=0.08", "-an", "-f", "null", "-"])
    black = re.search(r"black_start:(\S+) black_end:(\S+)", out)
    res.append(("no black opening (hook in 1s)", black is None, f"black {black.group(1)}-{black.group(2)}s" if black else "ok"))
    return res


def check_frames(folder: Path, expect_s: float | None) -> list[tuple[str, bool, str]]:
    frames = sorted(folder.glob("*.png"))
    res = [("frames present", bool(frames), f"{len(frames)} png")]
    if not frames:
        return res
    if expect_s:
        want = round(expect_s * SPEC["fps"])
        res.append((f"frame count = {want}", len(frames) == want, str(len(frames))))
    pattern = str(folder / "%04d.png") if (folder / "0001.png").exists() else None
    if pattern:
        out = run(["ffmpeg", "-hide_banner", "-framerate", "30", "-start_number", "1", "-i", pattern,
                   "-vf", "blackdetect=d=0:pix_th=0.05", "-f", "null", "-"])
        res.append(("no black frames", "black_start" not in out, "ok" if "black_start" not in out else "black frames found"))
        probe = run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(frames[0])]).strip()
        res.append(("frame size 1080x1920", probe == "1080,1920", probe))
    else:
        res.append(("frame naming ####.png from 0001", False, "rename frames to 0001.png, 0002.png, …"))
    return res


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("target", type=Path)
    p.add_argument("--frames", action="store_true", help="target is a PNG sequence folder")
    p.add_argument("--expect-seconds", type=float)
    p.add_argument("--silent", action="store_true", help="silent preview: skip audio checks instead of failing them")
    a = p.parse_args()
    if not a.target.exists():
        print(f"{a.target} not found", file=sys.stderr)
        return 2
    results = check_frames(a.target, a.expect_seconds) if a.frames else check_video(a.target, a.silent)
    ok = all(r[1] is not False for r in results)
    skipped = sum(r[1] is None for r in results)
    for name, passed, detail in results:
        print(f"  {'SKIP' if passed is None else 'PASS' if passed else 'FAIL'}  {name:<34} {detail}")
    print(("QA PASSED" if ok else "QA FAILED") + (f" ({skipped} check(s) skipped)" if skipped else ""))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
