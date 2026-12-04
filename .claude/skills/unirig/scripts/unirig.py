"""Auto-rig any mesh (skeleton + skin weights) with UniRig on Replicate.

    python unirig.py character.glb out/character_rigged.glb

Needs REPLICATE_API_TOKEN in .env. Standard library only (no pip installs).
Model: aaronjmars/unirig-ai (community deployment of VAST-AI-Research/UniRig).
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import sys
import time
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
API = "https://api.replicate.com/v1"
VERSION = os.environ.get(
    "UNIRIG_VERSION", "9ee496eafcc6ab9789a110a6357e43e5ee8b93cee9ab653bdc6f06a29341ee86"
)


def load_env() -> None:
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def request(method: str, url: str, token: str, body: bytes | None = None, headers: dict | None = None) -> dict:
    h = {"Authorization": f"Bearer {token}"}
    h.update(headers or {})
    req = urllib.request.Request(url, data=body, method=method, headers=h)
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())


def upload(path: Path, token: str) -> str:
    boundary = uuid.uuid4().hex
    ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"content\"; filename=\"{path.name}\"\r\n"
        f"Content-Type: {ctype}\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    res = request("POST", f"{API}/files", token, body, {"Content-Type": f"multipart/form-data; boundary={boundary}"})
    return res["urls"]["get"]


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mesh", type=Path, help=".glb, .obj, .fbx or .vrm")
    p.add_argument("output", type=Path)
    a = p.parse_args()

    load_env()
    token = os.environ.get("REPLICATE_API_TOKEN")
    if not token:
        print("error: REPLICATE_API_TOKEN missing from .env", file=sys.stderr)
        return 2
    if a.mesh.suffix.lower() not in {".glb", ".obj", ".fbx", ".vrm"}:
        print("error: input must be .glb, .obj, .fbx or .vrm", file=sys.stderr)
        return 2

    print(f"[unirig] uploading {a.mesh.name} ({a.mesh.stat().st_size / 1e6:.1f} MB) …", flush=True)
    url = upload(a.mesh, token)
    pred = request(
        "POST", f"{API}/predictions", token,
        json.dumps({"version": VERSION, "input": {"input_mesh": url}}).encode(),
        {"Content-Type": "application/json"},
    )
    print(f"[unirig] prediction {pred['id']} started; rigging takes 1–5 min (cold starts are slower) …", flush=True)
    while pred["status"] not in {"succeeded", "failed", "canceled"}:
        time.sleep(5)
        pred = request("GET", pred["urls"]["get"], token)
    if pred["status"] != "succeeded":
        print(f"[unirig] {pred['status']}: {pred.get('error')}\n{(pred.get('logs') or '')[-2000:]}", file=sys.stderr)
        return 1

    out_url = pred["output"] if isinstance(pred["output"], str) else pred["output"][0]
    ext = Path(urllib.request.urlparse(out_url).path).suffix or a.output.suffix
    dst = a.output.with_suffix(ext)
    dst.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(out_url, timeout=300) as r:
        dst.write_bytes(r.read())
    secs = (pred.get("metrics") or {}).get("predict_time")
    print(f"[unirig] saved {dst}" + (f"  (GPU time {secs:.0f}s)" if secs else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
