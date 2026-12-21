import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = fileURLToPath(new URL("../../../out/amsterdam-double-take/", import.meta.url));
const dir = out + "cinema/";
const old = out + "01-The-Sideways-Tram.mp4",
  frames = dir + "visuals.mp4";
const stem = dir + "01-The-Sideways-Tram-3D",
  next = stem + ".mp4";
const ff = (args) =>
  execFileSync("ffmpeg", ["-v", "error", "-threads", "1", "-filter_threads", "1", ...args], { encoding: "utf8" });
const probe = (file) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file])).streams;
const check = (file) => {
  const v = probe(file).find((s) => s.codec_type === "video");
  const cards = JSON.parse(readFileSync(new URL("./cards.json", import.meta.url), "utf8"));
  assert.equal(Number(v.nb_frames), cards.total_frames);
  assert.equal(v.avg_frame_rate, "30/1");
  assert.equal(v.width, 1080);
  assert.equal(v.height, 1920);
};
const audio = (file) => ff(["-i", file, "-map", "0:a:0", "-c:a", "copy", "-f", "hash", "-"]);
check(old);
check(frames);
if (!existsSync(next))
  ff([
    "-n",
    "-i",
    frames,
    "-i",
    old,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-map_metadata",
    "1",
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    next,
  ]);
else
  assert.equal(
    ff(["-i", frames, "-an", "-c", "copy", "-f", "hash", "-"]),
    ff(["-i", next, "-an", "-c", "copy", "-f", "hash", "-"]),
    "An existing 3D release differs from these frames. Preserve it as a separate version.",
  );
check(next);
assert.equal(audio(old), audio(next));
ff(["-y", "-ss", "0.78", "-i", next, "-frames:v", "1", "-q:v", "1", stem + ".jpg"]);
console.log("Verified identical original audio and full-length video", next);
