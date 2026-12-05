"""reels/<slug>/timing.json (shape: src/schema/timing.ts).

Convention: ONE SCENE PER BEAT, named shot_01, shot_02, ... in beat order, each with LOCAL frames
1..N where N is the beat's `frames`. Renders are then always renders/shot_XX/0001.png ... N.
"""
import json
import os
from dataclasses import dataclass

from . import paths
from .constants import FPS


@dataclass(frozen=True)
class Shot:
    name: str          # scene name, "shot_01"
    beat: str          # beat id from reel.yaml
    index: int         # 0-based
    frames: int        # length; local frames are 1..frames
    start_frame: int   # first frame on the global timeline (0-based)
    start_s: float
    end_s: float
    words: tuple | None

    @property
    def last(self):
        return self.frames

    @property
    def middle(self):
        return (self.frames + 1) // 2

    def at(self, fraction):
        """Local frame at a fraction of the shot (0 -> 1, 1 -> last frame)."""
        return 1 + round(max(0.0, min(1.0, fraction)) * (self.frames - 1))

    def local(self, seconds):
        """Local frame for a time in seconds measured from the start of this beat."""
        return min(self.frames, max(1, sec_to_frame(seconds) + 1))

    def local_from_global(self, global_s):
        """Local frame for a time on the reel's global timeline (e.g. a word's start)."""
        return self.local(global_s - self.start_s)


def sec_to_frame(seconds, fps=FPS):
    """Seconds -> 0-based frame count, rounded to the nearest frame."""
    return int(round(seconds * fps))


def shot_name(index):
    return f"shot_{index + 1:02d}"


def load(reel=None):
    """Parsed and checked timing.json as a dict."""
    reel = reel or paths.reel_dir()
    f = os.path.join(reel, "timing.json")
    if not os.path.isfile(f):
        raise FileNotFoundError(f"{f} not found: run `reel timing` (or write it) before building the scene")
    with open(f, encoding="utf-8") as fh:
        t = json.load(fh)
    if t.get("fps") != FPS:
        raise ValueError(f"{f}: fps is {t.get('fps')}, reels are {FPS} fps")
    beats = t.get("beats") or []
    if not beats:
        raise ValueError(f"{f}: no beats")
    expect = 0
    for b in beats:
        for k in ("id", "start_s", "end_s", "start_frame", "frames"):
            if k not in b:
                raise ValueError(f"{f}: beat {b.get('id', '?')} has no '{k}'")
        if b["frames"] <= 0:
            raise ValueError(f"{f}: beat {b['id']} has {b['frames']} frames")
        if b["start_frame"] != expect:
            raise ValueError(f"{f}: beat {b['id']} starts at frame {b['start_frame']}, expected {expect} (beats must be contiguous)")
        expect += b["frames"]
    if expect != t.get("total_frames"):
        raise ValueError(f"{f}: beats add up to {expect} frames but total_frames is {t.get('total_frames')}")
    return t


def beat(t, beat_id):
    """(start_frame, frames) of a beat; start_frame is global and 0-based."""
    for b in t["beats"]:
        if b["id"] == beat_id:
            return b["start_frame"], b["frames"]
    raise KeyError(f"no beat '{beat_id}' in timing.json (have: {', '.join(b['id'] for b in t['beats'])})")


def shots(t):
    """One Shot per beat, in order."""
    return [
        Shot(shot_name(i), b["id"], i, b["frames"], b["start_frame"], b["start_s"], b["end_s"],
             tuple(b["words"]) if b.get("words") else None)
        for i, b in enumerate(t["beats"])
    ]


def shot(t, beat_id):
    for s in shots(t):
        if s.beat == beat_id or s.name == beat_id:
            return s
    raise KeyError(f"no beat or shot '{beat_id}' in timing.json")


def words(reel=None):
    """audio/captions.json as a list of {text, start, end} (global seconds), or [] if it does not exist yet."""
    f = os.path.join(reel or paths.reel_dir(), "audio", "captions.json")
    if not os.path.isfile(f):
        return []
    with open(f, encoding="utf-8") as fh:
        return json.load(fh)


def word_frames(s, reel=None):
    """[(word, local_frame)] for the words spoken during shot `s`, to sync animation to the voice."""
    if not s.words:
        return []
    w = words(reel)
    return [(x["text"], s.local_from_global(x["start"])) for x in w[s.words[0]:s.words[1]]]
