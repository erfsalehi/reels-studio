// Deterministic mono Foley and plucked-string score. Everything is synthesised locally.
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";
import { atmosphere } from "./foley.mjs";
import { details } from "./cutaway.mjs";
const n = process.argv[2];
if (!/^\d{2,3}$/.test(n)) throw Error("Give an episode number");
const dir = join(process.env.REEL_REELS_DIR || fileURLToPath(new URL("../../reels/", import.meta.url)), "chetoori-" + n);
const timing = JSON.parse(readFileSync(join(dir, "timing.json")));
const {scene,foley} = parse(readFileSync(join(dir, "reel.yaml"), "utf8"));
const duration = timing.total_s;
const sr = 48000,
  tau = 2 * Math.PI;
const { sin, exp } = Math;
let seed = 89473;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}
const signal = (s) => new Float32Array(Math.ceil(s * sr));
function add(out, start, length, fn) {
  const a = Math.round(start * sr),
    n = Math.min(out.length - a, Math.ceil(length * sr));
  for (let k = 0; k < n; k++) out[k + a] += fn(k / sr, k / n) * Math.min(1, k / 90, (n - k) / 140);
}
function pluck(a, s, hz, gain, len = 1.3) {
  add(a, s, len, (t, x) => {
    const w = t * tau * hz;
    return (
      gain *
      (sin(w) +
        0.49 * sin(w * 1.004) +
        0.38 * sin(w * 2.002) * exp(-6 * t) +
        0.25 * sin(w * 3) * exp(-8 * t) +
        0.14 * random() * exp(-120 * t)) *
      exp(-5 * x)
    );
  });
}
function air(a, s, len, gain, k = 0.08) {
  let slow = 0,
    fast = 0;
  add(a, s, len, (t, x) => {
    const r = random();
    slow += 0.011 * (r - slow);
    fast += k * (r - fast);
    return gain * (fast - slow) * sin(Math.PI * x) * (0.8 + 0.2 * sin(t * 16));
  });
}
function thump(a, s, freq, gain) {
  add(a, s, 0.29, (t) => gain * exp(-20 * t) * (sin(tau * freq * t + 6 * (1 - exp(-67 * t))) + 0.35 * random() * exp(-63 * t)));
}
function wav(name, data) {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => b.writeInt16LE(Math.round(31200 * Math.tanh(v)), 44 + 2 * i));
  writeFileSync(join(dir, "audio", name + ".wav"), b);
}
mkdirSync(join(dir, "audio/sfx"), { recursive: true });
const sounds = {
  tap: (a) => thump(a, 0, 183, 0.8),
  clack: (a) => {
    thump(a, 0, 120, 0.85);
    thump(a, 0.095, 305, 0.53);
    air(a, 0, 0.2, 0.39, 0.45);
  },
  dust: (a) => air(a, 0, 0.87, 0.61, 0.23),
  puff: (a) => {
    air(a, 0, 0.31, 1.1, 0.09);
    thump(a, 0.08, 88, 0.42);
  },
  wind: (a) => {
    air(a, 0, 2.1, 1.1, 0.049);
    air(a, 0.14, 1.55, 0.35, 0.13);
  },
  sweep: (a) => {
    air(a, 0, 0.48, 1.23, 0.1);
    add(a, 0, 0.4, (t, x) => 0.085 * sin(Math.PI * x) * sin(tau * (276 - 205 * t) * t));
  },
  chime: (a) => [880, 1174.66, 1760].forEach((v, i) => pluck(a, i * 0.081, v, 0.18, 1.22)),
  pluck: (a) => {
    pluck(a, 0, 293.66, 0.35);
    pluck(a, 0.087, 440, 0.17);
  },
  plink: (a) => pluck(a, 0, 659.26, 0.24),
  drop: (a) => add(a, 0, 0.29, (t) => 0.5 * exp(-23 * t) * sin(tau * (550 + 4200 * t) * t)),
  purr: (a) =>
    add(
      a,
      0,
      0.53,
      (t, x) =>
        0.32 *
        (sin(tau * t * (400 + 133 * sin(Math.PI * x))) + 0.25 * sin(2 * tau * t * (400 + 133 * sin(Math.PI * x)))) *
        sin(Math.PI * x) ** 2,
    ),
  build: (a) => {
    for (let i = 0; i < 5; i++) {
      thump(a, i * 0.128, i % 2 ? 184 : 114, 0.6);
      air(a, i * 0.128, 0.185, 0.25, 0.52);
    }
  },
  water: (a) => {
    air(a, 0, 1.48, 0.46, 0.27);
    for (let i = 0; i < 44; i++) {
      const f = 750 + random() * 456;
      add(a, 0.02 + i * 0.029, 0.09, (t, x) => 0.095 * exp(-5 * x) * sin(tau * t * (f + 4500 * t)));
    }
  },
  ice: (a) => {
    for (let i = 0; i < 8; i++) {
      const hz = 2000 + random() * 950;
      pluck(a, 0.026 * i, hz, 0.085, 0.31);
      air(a, 0.026 * i, 0.061, 0.17, 0.7);
    }
    thump(a, 0.01, 320, 0.31);
  },
  finish: (a) => [293.66, 440, 587.33, 698.46, 880, 1174.66].forEach((hz, i) => pluck(a, 0.095 * i, hz, 0.24, 1.45)),
};
for (const [id, make] of Object.entries(sounds)) {
  const a = signal(["wind", "finish"].includes(id) ? 2.23 : 1.55);
  make(a);
  if (!foley) wav("sfx/" + id, a);
}
const song = signal(duration),
  unit = [0.246, 0.235, 0.259][(+n - 1) % 3] ?? 0.25;
const phrases = [
  [0, 7, 12, 10, 7, 5, 3, 7],
  [0, 3, 5, 7, 5, 3, 1.5, 0],
  [-5, 0, 3, 5, 3, 1.5, 0, -2],
  [0, 7, 10, 12, 7, 5, 3, 0],
];
for (let i = 0; i * unit < duration - 0.9; i += 12) {
  const start = i * unit,
    bar = i / 12,
    phrase = phrases[(bar + Number(n) - 1) % 4];
  pluck(song, start, bar % 4 === 2 ? 110 : 146.83, 0.24, 2.5);
  pluck(song, start + unit * 6, 110, 0.18, 1.7);
  for (const k of [0, 3, 5, 6, 9, 10]) thump(song, start + unit * k, k % 6 === 0 ? 91 : 214, k % 6 === 0 ? 0.37 : 0.16);
  const steps = bar % 2 ? [0, 2, 4, 5, 7, 9, 10, 11] : [0, 2, 3, 5, 6, 8, 9, 11];
  steps.forEach((k, j) => {
    if (bar % 3 === 2 && j > 2) return;
    const hz = 293.66 * 2 ** (phrase[j] / 12);
    pluck(song, start + k * unit, hz, j % 4 === 0 ? 0.2 : 0.122, 1.2);
    pluck(song, start + k * unit + 0.16, hz, 0.05, 0.79);
  });
  air(song, start, 2.47, 0.11, 0.08);
}
for (let i = 0; i < song.length; i++) song[i] *= Math.min(1, (song.length - i) / sr);
// Keep the same random sequence for Foley, even when a generated bed replaces the plucked track.
const lyria = process.argv.includes("--lyria");
if (!lyria) wav("score", song);
if (!foley && details[scene]) atmosphere(scene, timing, { signal, add, air, pluck, thump, wav, random });
if (!readFileSync(join(dir, "assets.md"), "utf8").includes("chetoori/sound.mjs"))
  appendFileSync(
    join(dir, "assets.md"),
    "| Cutaway, cast and animation | src/three/chetoori | original | Procedural Three.js stage |\n| " +
      (foley ? "Local synthesis" : lyria ? "Foley" : "Score and Foley") + " | channels/chetoori/sound.mjs | original | Synthesised at 48 kHz |\n",
  );
