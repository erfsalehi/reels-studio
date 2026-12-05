"""Word timings for a RECORDED voice-over, using local Whisper. Not needed for TTS: `reel vo`
gets word timings from the synthesiser itself.

    python scripts/transcribe.py reels/<slug>/audio/vo.wav --script reels/<slug>/vo.txt [--model medium] [--language en]

Writes vo_words.json next to the audio: [{"text": "word", "start": 0.12, "end": 0.40}, ...].
Then run `node reel.mjs timing <slug>`, which checks the words against the script in reel.yaml
and writes captions.json and timing.json. Needs `openai-whisper` (setup script: --with-whisper).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("audio", type=Path)
    p.add_argument("--model", default="medium", help="tiny|base|small|medium")
    p.add_argument("--language", default="en")
    p.add_argument("--script", type=Path, help="vo.txt: biases recognition toward the real script wording")
    a = p.parse_args()
    if not a.audio.exists():
        print(f"{a.audio} not found", file=sys.stderr)
        return 2

    import whisper  # imported late so --help works without torch loaded

    model = whisper.load_model(a.model)
    prompt = a.script.read_text(encoding="utf-8")[:800] if a.script and a.script.exists() else None
    result = model.transcribe(
        str(a.audio), language=a.language, word_timestamps=True, initial_prompt=prompt, fp16=False
    )
    words = [
        {"text": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3)}
        for seg in result["segments"]
        for w in seg.get("words", [])
        if w["word"].strip()
    ]
    out = a.audio.with_name("vo_words.json")
    out.write_text(json.dumps(words, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"{out}  ({len(words)} words, {words[-1]['end'] if words else 0:.1f}s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
