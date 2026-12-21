// Restore locally reviewed phrase starts for a particular Gemini take without another cloud call.
// Each beat has one start (seconds) per caption group and a final speech end.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { readWav } from "../../src/lib/splice.ts";
import { estimateWordTimings } from "../../src/lib/gemini.ts";
import { writeTiming } from "../../src/cli/commands/timing.ts";
import { loadReelSpec } from "../../src/lib/spec.ts";
const id = process.argv[2];
if (!/^\d{2,3}$/.test(id)) throw Error("Use node --import tsx channels/chetoori/align.mjs 36");
const base = fileURLToPath(new URL(".", import.meta.url));
const dir = join(base, "../../reels/chetoori-" + id);
const folder = readdirSync(join(base, "episodes")).find((d) => d.startsWith(id + "-"));
const anchors = JSON.parse(readFileSync(join(base, "episodes", folder, "anchors.json"), "utf8"));
const file = join(dir, "audio/vo.wav");
if (createHash("sha256").update(readFileSync(file)).digest("hex") !== anchors.sha256)
  throw Error("Different take, review phrase starts again.");
const { samples, rate } = readWav(file);
const spec = parse(readFileSync(join(dir, "reel.yaml"), "utf8"));
const words = [];
for (const b of spec.beats) {
  const edges = anchors.phrases[b.id],
    tokens = b.vo.split(/\s+/);
  if (edges.length !== b.caption_ends.length + 1 || b.caption_ends.at(-1) !== tokens.length)
    throw Error("Review caption groups for " + b.id);
  for (const [i, n] of b.caption_ends.entries()) {
    const start = edges[i],
      end = edges[i + 1],
      group = tokens.slice(b.caption_ends[i - 1] ?? 0, n);
    if (!(start >= (words.at(-1)?.end ?? 0) && end > start && end <= samples.length / rate + 0.01))
      throw Error("Check anchors at " + b.id);
    // Keep an entire caption group together even if it contains punctuation.
    const timings = estimateWordTimings(
      group.join(" ").replace(/[.!?…,،؛:؟]/gu, ""),
      samples.subarray(Math.round(start * rate), Math.round(end * rate)),
      rate,
    );
    if (timings.length !== group.length) throw Error("Check text at " + b.id);
    for (const [j, w] of timings.entries())
      words.push({ text: group[j], start: +(start + w.start).toFixed(3), end: +Math.min(end, start + w.end).toFixed(3) });
  }
}
writeTiming(dir, loadReelSpec(dir), words);
writeFileSync(join(dir, "audio/vo_words.json"), JSON.stringify(words, null, 1) + "\n");
console.log(words.length, "words aligned from reviewed local audio.");
