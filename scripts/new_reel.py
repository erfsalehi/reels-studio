"""Create the folder skeleton for a new reel: python scripts/new_reel.py <slug> [--title "..."]"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIRS = ["frames", "assets", "blender", "renders", "audio", "out"]


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("slug")
    p.add_argument("--title", default="")
    a = p.parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,60}", a.slug):
        print("slug must be lowercase letters, digits and dashes", file=sys.stderr)
        return 2
    reel = ROOT / "reels" / a.slug
    if reel.exists():
        print(f"{reel} already exists", file=sys.stderr)
        return 1
    for d in DIRS:
        (reel / d).mkdir(parents=True)
    brief = (ROOT / "templates" / "brief.yaml").read_text(encoding="utf-8")
    brief = brief.replace('title: ""', f'title: "{a.title}"').replace('slug: ""', f'slug: "{a.slug}"')
    (reel / "brief.yaml").write_text(brief, encoding="utf-8")
    (reel / "beats.md").write_text(
        "| # | t (s) | On screen | VO | Caption emphasis | Camera |\n|---|---|---|---|---|---|\n", encoding="utf-8"
    )
    (reel / "vo.txt").write_text("", encoding="utf-8")
    (reel / "assets.md").write_text("| Asset | Source | Licence | Notes |\n|---|---|---|---|\n", encoding="utf-8")
    print(reel)
    return 0


if __name__ == "__main__":
    sys.exit(main())
