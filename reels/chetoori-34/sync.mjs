// Local assembly of two takes of Charon. The first is the new episode and
// the second supplies two complete sentences from the original recording.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { parse } from "yaml";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const original = "audio/charon-original.wav",
  alt = "audio/charon-alt.wav";
const hash = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
assert.equal(hash(original), "551a5e9e7368b6b9c2e065ee0158a4f55c45ca2f6828abcbf8cadb831f472af9");
assert.equal(hash(alt), "29033e10164b3931636094012b9178558e5c899af1f8c7cbb8491e8d8269ec4b");
const tempo = 1.125,
  intro = 33.25,
  outro = 40.99,
  from = 42.39,
  to = 51.89;
const insert = "audio/relay.wav";
const ffmpeg = (...args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);
ffmpeg(
  "-ss",
  String(from),
  "-t",
  String(to - from),
  "-i",
  alt,
  "-af",
  `atempo=${tempo},volume=-0.4dB,afade=in:d=0.03,areverse,afade=in:d=0.025,areverse`,
  insert,
);
const len = Number(
  execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", insert]),
);
ffmpeg(
  "-i",
  original,
  "-i",
  insert,
  "-filter_complex",
  `[0:a]atrim=end=${intro},afade=out:st=${intro - 0.022}:d=0.02,asetpts=PTS-STARTPTS[a];[0:a]atrim=start=${outro},asetpts=PTS-STARTPTS,afade=in:d=0.025[b];[a][1:a][b]concat=n=3:v=0:a=1[out]`,
  "-map",
  "[out]",
  "audio/vo.wav",
);
const raw = [
  [
    [3.37, 0.01, 0.23, 0.36, 0.91, 1.05, 1.46, 1.61, 1.72, 1.92, 2.44, 2.88],
    [4.2, 3.58, 3.96],
    [6.36, 4.68, 4.86, 4.98, 5.16, 5.41, 5.86],
  ],
  [
    [7.33, 6.76, 6.95],
    [9.69, 7.86, 8.26, 8.58, 8.96, 9.12, 9.35],
    [11.1, 10.17, 10.52, 10.78],
    [12.24, 11.43, 11.84],
    [12.94, 12.42, 12.67],
  ],
  [
    [15.53, 13.49, 14.01, 14.2, 14.48, 14.68, 15.17],
    [17.28, 16.04, 16.19, 16.49, 16.76],
    [19.41, 17.74, 18.02, 18.13, 18.5, 18.73, 19.09],
  ],
  [
    [21.42, 20.09, 20.55, 20.78, 20.97, 21.04],
    [23.27, 21.42, 21.72, 21.87, 22, 22.37, 22.78],
    [25.53, 23.27, 23.46, 23.56, 23.84, 24.26, 24.44, 24.83, 25.18],
  ],
  [
    [26.78, 26.15, 26.48],
    [28.14, 27.15, 27.4, 27.5, 27.82],
    [30.93, 28.52, 28.64, 28.88, 29.13, 29.43, 29.83, 30.01, 30.24, 30.46],
  ],
  [[33.1, 31.56, 31.72, 31.87, 32.24, 32.65, 32.78]],
  [],
  [
    [45.17, 44.1, 44.7],
    [46.61, 45.59, 45.86, 46.1, 46.38],
    [48.69, 46.99, 47.23, 47.36, 47.62, 48.06],
    [50.62, 49.39, 49.62, 49.92, 50.02, 50.36],
    [51.67, 51.17],
    [52.57, 52.06, 52.28],
  ],
];
const second = (t) => intro + (t - from) / tempo,
  tail = (t) => t + intro + len - outro;
raw[5].push(
  ...[
    [44.1, 42.66, 43.04, 43.18, 43.57],
    [47.19, 44.41, 44.72, 44.9, 45.22, 45.53, 45.67, 45.95, 46.26, 46.78],
  ].map((row) => row.map(second)),
);
raw[6] = [
  [48.26, 47.64, 48.02],
  [50.72, 48.75, 49.19, 49.64, 49.82, 50.31],
  [51.77, 51.06, 51.32],
].map((row) => row.map(second));
raw[6].push([43.59, 41.28, 41.38, 41.48, 41.76, 41.97, 42.25, 42.48, 42.79, 43.25].map(tail));
raw[7] = raw[7].map((row) => row.map(tail));
const spec = parse(readFileSync("reel.yaml", "utf8")),
  r = (t) => Math.round(t * 1000) / 1000;
const words = raw.flatMap((rows, b) => {
  const tokens = spec.beats[b].vo.split(/\s+/);
  let k = 0;
  const cues = rows.flatMap(([end, ...times]) =>
    times.map((start, j) => ({ text: tokens[k++], start: r(start), end: r(times[j + 1] ?? end) })),
  );
  assert.equal(k, tokens.length, spec.beats[b].id);
  return cues;
});
writeFileSync("vo.txt", words.map((w) => w.text).join(" ") + "\n");
writeFileSync("audio/vo_words.json", JSON.stringify(words, null, 1) + "\n");
execFileSync(process.execPath, ["../../reel.mjs", "timing", "chetoori-34"], { stdio: "inherit" });
