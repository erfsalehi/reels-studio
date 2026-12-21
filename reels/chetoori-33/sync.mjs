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
  "3c7dbfc86559c7e559ec960adcf53fa6b78b4c007d5c5cd75b00ca894057e233",
  "Adjust cue points for the new recording",
);
const cues = [
  [2.17, 0.01, 0.14, 0.42, 0.49, 0.68, 0.79, 1.42, 1.77],
  [6.1, 2.52, 2.8, 2.93, 3.2, 3.5, 4.01, 4.44, 4.62, 4.88, 5.25, 5.65, 5.8],
  [7.73, 6.45, 6.75, 6.86, 7.13],
  [10.78, 8.08, 8.25, 8.57, 8.8, 9.25, 9.38, 9.6, 9.69, 10.03],
  [12, 10.82, 11.06, 11.53, 11.72],
  [13.7, 12.41, 12.61, 12.96, 13.18, 13.32],
  [15.51, 14.04, 14.24, 14.47, 14.7, 14.77, 15.17],
  [17.22, 15.73, 15.84, 16.05, 16.54, 16.64, 16.91],
  [19.44, 17.58, 17.74, 17.88, 18.16, 18.43, 18.56, 18.78, 19.05],
  [20, 19.83],
  [21.09, 20.24, 20.54],
  [22.82, 21.36, 21.67, 22.07, 22.19, 22.48],
  [23.91, 23.26, 23.44, 23.59],
  [26.19, 24.32, 24.65, 25.05, 25.2, 25.5, 25.9],
  [30.1, 26.64, 26.83, 26.98, 27.23, 27.54, 27.85, 28.46, 28.58, 28.9, 29.42, 29.65],
  [33.09, 30.42, 30.57, 30.87, 31.12, 31.21, 31.54, 31.81, 32, 32.08, 32.48, 32.67],
  [35.33, 33.48, 33.71, 34.02, 34.39, 34.8, 35.04],
  [36.57, 35.62, 35.73, 36.03, 36.22],
  [37.6, 36.74, 36.99, 37.25],
  [38.78, 37.84, 37.95, 38.21, 38.57],
  [41.21, 38.91, 39.09, 39.53, 39.87, 39.99, 40.31, 40.46, 40.65, 40.77],
  [42.55, 41.61, 41.76, 41.98, 42.07, 42.32],
  [44.76, 42.9, 43.32, 43.44, 43.72, 44.08, 44.39],
  [46.75, 45.01, 45.34, 45.62, 45.88, 46.14, 46.46],
  [49.1, 46.96, 47.26, 47.52, 47.83, 48, 48.1, 48.43, 48.78],
  [50.11, 49.56, 49.84],
  [52.3, 50.37, 50.66, 51.25, 51.86, 51.95],
  [53.71, 52.8, 53.01, 53.26, 53.38],
  [55.9, 53.94, 54.14, 54.52, 54.64, 55, 55.54],
  [58.46, 56.45, 56.73, 57.64],
  [59.7, 58.88, 59.02, 59.19, 59.32],
  [60.43, 60.18, 60.31],
  [61.5, 60.63, 60.8, 61.07],
  [63.26, 62.12, 62.28, 62.36, 62.71],
  [64.34, 63.79],
  [66.5, 64.78, 64.95, 65.06, 65.35, 65.48, 65.65, 65.87, 65.98],
];
const tokens = readFileSync("vo.txt", "utf8").trim().split(/\s+/);
let i = 0;
const words = cues.flatMap(([end, ...times]) =>
  times.map((start, j) => ({ text: tokens[i++], start, end: times[j + 1] ?? end })),
);
assert.equal(i, tokens.length);
writeFileSync("audio/vo_words.json", JSON.stringify(words, null, 1) + "\n");
execFileSync(process.execPath, ["../../reel.mjs", "timing", "chetoori-33"], { stdio: "inherit" });
