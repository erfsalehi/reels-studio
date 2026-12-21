// Locally reviewed phrase and word boundaries from the Gemini take.
// Each row has an end, then the onsets of the Persian words in that phrase.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const digest = createHash("sha256").update(readFileSync("audio/vo.wav")).digest("hex");
assert.equal(
  digest,
  "29033e10164b3931636094012b9178558e5c899af1f8c7cbb8491e8d8269ec4b",
  "Adjust cue points for the new recording",
);
const cues = [
  [1.71, 0.04, 0.16, 0.28, 0.74, 1.05, 1.27],
  [4.1, 2.22, 2.43, 2.67, 2.78, 3.21, 3.57],
  [5, 4.27, 4.54],
  [7.06, 5.48, 5.85, 5.96, 6.17, 6.55, 6.66],
  [9.47, 7.63, 8.05, 8.24, 8.66, 8.98, 9.25],
  [11.07, 9.78, 10.15, 10.45],
  [15.19, 11.38, 11.94, 12.08, 12.56, 12.81, 12.98, 13.13, 13.55, 13.92, 14.22, 14.51],
  [16.74, 15.53, 15.82, 16.18, 16.33],
  [18.64, 17.4, 17.7, 17.93, 18.13, 18.29],
  [20.97, 19.12, 19.51, 20.05],
  [22.8, 21.58, 21.74, 22.17, 22.45],
  [24.85, 23.04, 23.36, 23.52, 23.89, 24.07, 24.46],
  [26.24, 25.14, 25.55, 25.84],
  [28.17, 26.67, 26.87, 27.18, 27.61, 27.93],
  [30.84, 28.42, 28.75, 29.03, 29.15, 29.48, 30.05, 30.37],
  [33.57, 31.09, 31.25, 31.66, 31.83, 32.01, 32.1, 32.48, 32.62, 32.91, 33.19],
  [35.56, 34.07, 34.38, 34.56, 34.86, 34.96, 35.27],
  [37.65, 35.98, 36.31, 36.92, 37.31],
  [42.19, 38.39, 38.58, 38.96, 39.27, 39.38, 39.72, 39.91, 40.02, 40.28, 40.8, 40.89, 41.23, 41.59, 41.7, 41.95],
  [44.1, 42.66, 43.04, 43.18, 43.57],
  [47.19, 44.41, 44.72, 44.9, 45.22, 45.53, 45.67, 45.95, 46.26, 46.78],
  [48.26, 47.66, 48.02],
  [50.72, 48.8, 49.19, 49.64, 49.82, 50.31],
  [51.79, 51.05, 51.32],
  [53.53, 52.03, 52.23, 52.32, 52.73, 52.97, 53.27],
  [55.44, 53.89, 54.1, 54.39, 54.72, 54.99, 55.08],
  [58.48, 55.8, 56.18, 56.51, 57, 57.15, 57.57, 58.14],
  [60.27, 59.15, 59.69, 59.83, 60.09],
  [61.97, 60.49, 60.9, 61.21, 61.33, 61.62],
  [63.29, 62.28, 62.77, 63.01],
  [65.13, 63.65, 63.96, 64.12, 64.51],
  [66.63, 65.53, 65.73, 65.96, 66.05, 66.37],
  [67.56, 67.08],
  [68.15, 67.71, 67.93],
];
const tokens = readFileSync("vo.txt", "utf8").trim().split(/\s+/);
let i = 0;
const words = cues.flatMap(([end, ...times]) =>
  times.map((start, j) => ({ text: tokens[i++], start, end: times[j + 1] ?? end })),
);
assert.equal(i, tokens.length);
writeFileSync("audio/vo_words.json", JSON.stringify(words, null, 1) + "\n");
execFileSync(process.execPath, ["../../reel.mjs", "timing", "chetoori-28"], { stdio: "inherit" });
