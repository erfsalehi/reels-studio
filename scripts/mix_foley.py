"""Reel Foley mixer. Reads reviewed local takes only. No model or network dependency."""
import hashlib
import json
from pathlib import Path
import sys
import os
import tempfile

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000


def samples(seconds):
    return int(round(seconds * SR))


def load(cue):
    path = Path(cue["file"])
    if not path.exists():
        raise ValueError(f"Missing sound. Run reel foley --generate {cue['sound']} --model {cue['model']} --seed {cue['seed']}")
    meta = json.loads(path.with_suffix(".json").read_text())
    p = meta["params"]
    if ([p["seconds"], p["prompt"]] != cue["definition"] or p["seed"] != cue["seed"]
            or hashlib.sha256(path.read_bytes()).hexdigest() != meta["sha256"]):
        raise ValueError(f"Take needs review: {path}")
    data, rate = sf.read(path, dtype="float32", always_2d=True)
    if rate != SR or not 1 <= data.shape[1] <= 2 or not np.isfinite(data).all():
        raise ValueError(f"Invalid source: {path}")
    return data if data.shape[1] == 2 else np.repeat(data, 2, axis=1)


def region(source, cue, limit):
    audio = source[samples(cue["trim"]):]
    n = min(limit, samples(cue["seconds"]) if "seconds" in cue else len(audio))
    if n < 1 or len(audio) < 1:
        raise ValueError("Empty cue")
    if n > len(audio):
        overlap = min(samples(.35), len(audio) // 5)
        if overlap < 2:
            raise ValueError("Empty loop")
        # Equal-power seam, never a hard restart of the waterfall.
        loop = np.zeros((n, 2), dtype="float32")
        loop[:len(audio)] = audio
        theta = np.linspace(0, np.pi/2, overlap, dtype="float32")[:, None]
        for i in range(len(audio)-overlap, n-overlap, len(audio)-overlap):
            loop[i:i+overlap] *= np.cos(theta)
            loop[i:i+overlap] += np.sin(theta)*audio[:overlap]
            count = min(n-i, len(audio))
            loop[i+overlap:i+count] = audio[overlap:count]
        audio = loop
    filt = butter(2, [75, cue["lowpass"]], btype="bandpass", fs=SR, output="sos")
    out = sosfilt(filt, audio[:n], axis=0).astype("float32")
    fade = min(n//2, max(2, samples(cue["fade"])))
    if fade:
        ramp = np.linspace(0, 1, fade, dtype="float32")[:, None]
        out[:fade] *= ramp
        out[-fade:] *= ramp[::-1]
    pan = cue["pan"]
    out *= 10**(cue["gainDb"]/20) * np.sqrt([1-max(0,pan), 1+min(0,pan)])
    return out


def render(doc):
    n = round(SR*doc["frames"]/doc["fps"])
    takes = {}
    audio = np.zeros((n, 2), dtype="float32")
    for cue in doc["cues"]:
        path = cue["file"]
        if path not in takes:
            takes[path] = load(cue)
        if not doc["audition"]:
            at = samples(cue["at"])
            clip = region(takes[path],cue,n-at)
            audio[at:at+len(clip)] += clip
    if doc["audition"]:
        gap = np.zeros((samples(.36),2),dtype="float32")
        audio = np.concatenate([a for take in takes.values() for a in (take[:SR*3]*.48, gap)])
        print("Audition order:",", ".join(Path(f).stem for f in takes))
    else:
        # Short attack and slow release under speech. Work at 100 Hz for low memory.
        spoken = np.zeros(n//480 + 2,dtype="float32")
        for w in doc["words"]:
            spoken[int(w["start"]*100):int(w["end"]*100)+1]=1
        for i in range(1,len(spoken)):
            spoken[i]=max(spoken[i],spoken[i-1]-.027)
        for i in range(len(spoken)-2,-1,-1):
            spoken[i]=max(spoken[i],spoken[i+1]-.09)
        audio *= np.repeat(1-.31*spoken,480)[:n,None]
        if doc.get("preview"):
            mix = doc["preview"]
            audio *= mix["soundVolume"]
            for role in ("vo", "music"):
                if not mix.get(role):
                    continue
                track, rate = sf.read(mix[role], dtype="float32", always_2d=True)
                if rate != SR or track.shape[1] not in (1, 2):
                    raise ValueError(f"{role} needs a mono or stereo 48 kHz WAV")
                if role == "vo":
                    start = samples(mix["offset"])
                    if start < 0 or start >= n or np.max(np.abs(track)) < .001:
                        raise ValueError("Check voice timing and volume")
                    audio[start:start+len(track)] += track[:n-start]*mix["voVolume"]
                else:
                    gains = np.repeat(np.asarray(mix["musicGain"],dtype="float32"), SR//doc["fps"])
                    count = min(n,len(track))
                    audio[:count] += track[:count]*gains[:count,None]
    peak=float(np.max(np.abs(audio)))
    if not np.isfinite(peak) or peak < .0005:
        raise ValueError("Silent or invalid mix")
    if peak>.86:
        audio *= .86/peak
    dest=Path(doc["out"])
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        path=Path(tmp)/"mix.wav"
        sf.write(path,audio,SR,subtype="PCM_24")
        os.replace(path,dest)
    print(f"{dest}: {len(takes)} takes, {len(audio)/SR:.2f}s")

if __name__=="__main__":
    render(json.loads(Path(sys.argv[1]).read_text()))
