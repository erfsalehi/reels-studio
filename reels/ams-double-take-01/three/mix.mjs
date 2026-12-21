// Original 96 BPM cue, wheel rumble, relay clicks and two bell strikes. No network services.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
const base = fileURLToPath(new URL("../../../out/amsterdam-double-take/", import.meta.url));
const full = process.argv.includes("--full");
const folder = fileURLToPath(new URL("../", import.meta.url));
const duration = full ? JSON.parse(readFileSync(folder + "timing.json", "utf8")).total_frames / 30 : 20;
const sr = 48000,
  n = Math.round(duration * sr),
  left = new Float32Array(n),
  right = new Float32Array(n);
let seed = 2026;
const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
const S = (x) => Math.sin(6.28318530718 * x),
  e = Math.exp,
  hz = (m) => 440 * 2 ** ((m - 69) / 12);
function add(start, duration, pan, sound) {
  const base = Math.round(start * sr),
    len = Math.min(n - base, Math.round(duration * sr));
  for (let i = 0; i < len; i++) {
    const t = i / sr,
      u = i / len,
      v = sound(t, u) * Math.min(1, i / 55, (len - i) / 410);
    const a = typeof pan === "function" ? pan(t, u) : pan;
    left[base + i] += v * Math.sqrt(1 - a);
    right[base + i] += v * Math.sqrt(1 + a);
  }
}
function note(start, midi, gain, dur, pan, bright = 1) {
  const f = hz(midi);
  add(
    start,
    dur,
    pan,
    (t, u) =>
      gain *
      (1 - e(-t * 350)) *
      e(-4.8 * u) *
      (0.68 * S(f * t + 0.23 * S(f * 2 * t) * e(-8 * t)) +
        0.23 * S(f * t * 1.003) +
        0.21 * bright * S(f * t * 2.002) * e(-6 * t) +
        0.16 * bright * S(f * t * 4.014) * e(-13 * t) +
        0.1 * S(f * t * 3) * e(-11 * t)),
  );
}
function chime(start, f, gain) {
  let a = 0;
  add(start, 2.4, -0.17, (t, u) => {
    a += 0.23 * (noise() - a);
    return (
      gain *
      (e(-2.2 * t) * (0.44 * S(f * t) + 0.21 * S(f * t * 1.0046)) +
        0.22 * S(f * t * 1.497) * e(-5 * t) +
        0.24 * S(f * 2.639 * t) * e(-4 * t) +
        0.16 * S(f * 3.732 * t) * e(-10 * t) +
        0.34 * (noise() - a) * e(-150 * t))
    );
  });
}
function hit(time, g = 0.17) {
  let lp = 0;
  add(time, 0.49, 0.01, (t, u) => {
    lp += 0.055 * (noise() - lp);
    return (
      g *
      (0.72 * S(52 * t + 2 * (1 - e(-t * 34))) * e(-12 * t) +
        lp * 1.1 * e(-9 * t) +
        0.16 * S(242 * t) * e(-41 * t) +
        0.32 * noise() * e(-120 * t))
    );
  });
}
function clink(time, g, p) {
  add(
    time,
    0.32,
    p,
    (t) =>
      g *
      (0.28 * noise() * e(-113 * t) + (0.48 * S(297 * t) + 0.36 * S(574 * t) + 0.18 * S(1321 * t) + 0.17 * S(1888 * t)) * e(-29 * t)),
  );
}
function roll(start, len, gain, pan) {
  let lp = 0,
    body = 0,
    ph = 0;
  add(start, len, pan, (t, u) => {
    const speed = 0.16 + 0.84 * Math.sin(Math.PI * u),
      a = noise();
    lp += 0.071 * (a - lp);
    body += 0.019 * (lp - body);
    ph += (32 + speed * 27) / sr;
    return (
      gain *
      speed *
      (body * 3.9 + (lp - body) * 0.78 + 0.19 * S(ph) + 0.088 * S(ph * 2.42) + 0.026 * S(ph * 9.83) + 0.025 * noise()) *
      (0.87 + 0.13 * S((6 * ph) / 37))
    );
  });
}
function sweep(start, len, g) {
  let a = 0,
    s = 0;
  add(
    start,
    len,
    (t, u) => -0.38 + 0.71 * u,
    (t, u) => {
      a += (noise() - a) * (0.012 + 0.23 * u * u);
      s += 0.014 * (a - s);
      return g * (a - s) * Math.sin(Math.PI * u) ** 2;
    },
  );
}
// Four chord pickup and a paired reply, with room for the exchange of wheelsets.
const beat = 0.625;
const seq = [
  [38, [53, 57, 60, 64]],
  [43, [53, 59, 62, 69]],
  [36, [52, 55, 59, 62]],
  [33, [52, 56, 60, 65]],
  [38, [53, 57, 60, 64]],
  [43, [53, 57, 59, 64]],
  [36, [52, 55, 59, 62]],
  [36, [52, 55, 57, 62]],
];
if (full)
  seq.push(
    [41, [52, 57, 60, 67]],
    [40, [50, 55, 59, 64]],
    [38, [53, 57, 60, 64]],
    [43, [53, 57, 59, 64]],
    [41, [52, 55, 57, 60]],
    [40, [50, 55, 59, 64]],
    [38, [53, 57, 60, 64]],
    [43, [53, 57, 59, 64]],
    [36, [52, 55, 59, 62]],
    [33, [52, 55, 60, 64]],
    [38, [53, 57, 60, 64]],
    [36, [52, 55, 59, 62]],
  );
for (const [bar, [bass, ch]] of seq.entries()) {
  const at = bar * 4 * beat,
    k = bar === 3 || bar === 12 ? 0.46 : 1;
  for (let [j, m] of ch.entries()) {
    note(at + 0.009 * j, m, 0.048 * k, 1.96, (j - 1.6) * 0.25);
    if (bar !== 7 && bar !== 3) note(at + 2.55 * beat + 0.013 * j, m, 0.031, 0.58, (j - 1) * -0.22);
  }
  note(at, bass, 0.135, 1.36, 0, 0.4);
  if (bar !== 7) {
    note(at + 1.79 * beat, bass + 12, 0.068 * k, 0.48, 0.03, 0.35);
    note(at + 2.5 * beat, bass + 7, 0.098 * k, 0.73, 0, 0.4);
  }
  if (bar === 3 || bar === 7 || bar === 12 || bar === 19) continue;
  hit(at, 0.119);
  hit(at + beat * 2.53, 0.086);
  for (let i = 0; i < 8; i++) {
    let prev = 0;
    add(at + beat * (i * 0.5 + (i % 2 ? 0.057 : 0)), 0.128, 0.21, (t) => {
      const a = noise();
      const y = a - prev;
      prev = a;
      return y * 0.015 * (i % 2 ? 1 : 0.47) * e(-49 * t);
    });
  }
  for (let i of [1, 3]) {
    let s = 0;
    add(at + i * beat, 0.207, -0.15, (t) => {
      s += 0.29 * (noise() - s);
      return 0.062 * (s + 0.5 * S(240 * t)) * e(-19 * t);
    });
  }
}
for (let [pos, m] of [
  [1.55, 76],
  [2, 72],
  [2.55, 69],
  [3.55, 65],
  [4.5, 67],
  [5, 71],
  [6.58, 74],
  [7, 76],
  [8.6, 79],
  [9, 74],
  [10, 72],
  [11.3, 67],
  [16.56, 69],
  [17, 72],
  [17.55, 76],
  [19, 77],
  [19.56, 76],
  [20.56, 74],
  [21, 71],
  [22.5, 67],
  [23, 69],
  [24, 72],
  [25, 76],
  [26.54, 74],
  [27, 71],
  [28, 72],
  [28.62, 67],
  [29, 64],
  [30.08, 60],
]) {
  note(pos * beat, m, 0.057, 1.08, -0.12, 1.2);
}
if (full) {
  for (let [b, m] of [
    [32, 72],
    [33.5, 69],
    [34.5, 67],
    [37.55, 64],
    [38, 67],
    [39.5, 71],
    [41, 69],
    [42, 65],
    [43, 64],
    [44, 62],
    [44.55, 67],
    [46.65, 71],
    [51, 72],
    [52, 67],
    [52.55, 64],
    [55, 62],
    [56.54, 65],
    [57, 69],
    [57.5, 72],
    [58.5, 76],
    [59, 77],
    [60, 74],
    [62, 71],
    [63, 67],
    [64, 72],
    [65, 76],
    [66, 79],
    [67.6, 76],
    [69, 72],
    [70.5, 69],
    [71, 67],
    [72, 65],
    [73.5, 69],
    [74, 72],
    [76, 67],
    [77, 64],
    [78, 60],
  ])
    note(b * beat, m, 0.049, 1.21, 0.24 * Math.sin(b), 1.2);
  for (let i = 0; i < n; i++) {
    left[i] *= 0.74;
    right[i] *= 0.74;
  }
  chime(0.065, 873, 0.138);
  chime(0.332, 874, 0.115);
  roll(0.05, 2.77, 0.091, (u) => -0.51 + 0.29 * u);
  for (let cut of [2.86, 7.94, 11.78, 15.8, 21.95, 26.34, 29.75, 32.87, 35.53, 39.17, 41.12, 47.06]) sweep(cut - 0.31, 0.46, 0.106);
  clink(4.72, 0.056, -0.3);
  clink(7.46, 0.064, 0.3);
  chime(11.78, 659, 0.067);
  clink(16.03, 0.099, 0.12);
  clink(18.14, 0.085, 0.36);
  clink(20.45, 0.085, -0.36);
  hit(22.19, 0.186);
  clink(24.85, 0.106, 0.1);
  roll(25.93, 3.37, 0.13, 0.01);
  clink(26.99, 0.112, 0.2);
  clink(28.11, 0.082, 0.14);
  hit(29.24, 0.248);
  clink(29.29, 0.109, 0.04);
  roll(31.45, 1.72, 0.105, -0.2);
  clink(31.61, 0.14, -0.2);
  clink(32.84, 0.107, -0.19);
  roll(34.84, 4.24, 0.14, (t, u) => 0.53 - 1.09 * u);
  for (let i = 0; i < 8; i++) {
    const t = 34.9 + (4.14 * Math.acos(1 - (2 * (i + 0.33)) / 8.36)) / Math.PI;
    clink(t, 0.116, 0.35 - 0.089 * i);
    clink(t + 0.074, 0.076, 0.26 - 0.089 * i);
  }
  hit(39.04, 0.23);
  clink(39.06, 0.22, -0.16);
  clink(39.15, 0.12, 0.17);
  roll(39.18, 1.98, 0.119, 0.1);
  chime(41.07, 873, 0.118);
  chime(41.37, 874, 0.085);
  clink(45.89, 0.1, 0.12);
  clink(47.29, 0.086, 0.02);
  chime(50.06, 783, 0.085);
} else {
  chime(0.093, 873, 0.135);
  chime(0.38, 874, 0.109);
  roll(0, 3.8, 0.115, 0.07);
  clink(0.832, 0.082, 0.24);
  clink(1.304, 0.063, 0.22);
  clink(3.43, 0.07, 0.07);
  for (let cut of [3.12, 5.4, 7.7, 10.1, 14.95, 17.3]) sweep(cut - 0.31, 0.46, 0.106);
  clink(6.4, 0.11, -0.16);
  hit(7.7, 0.155);
  clink(8.305, 0.146, 0.1);
  roll(8.34, 6.17, 0.146, (t, u) => 0.53 - 1.09 * u);
  for (let i = 0; i < 11; i++) {
    const t = 8.39 + (6.01 * Math.acos(1 - (2 * (i + 0.36)) / 11.5)) / Math.PI;
    clink(t, 0.087, 0.33 - 0.067 * i);
    clink(t + 0.074, 0.061, 0.26 - 0.067 * i);
  }
  hit(14.37, 0.251);
  clink(14.39, 0.215, -0.16);
  clink(14.514, 0.116, 0.21);
  roll(14.99, 4.96, 0.122, 0.01);
  chime(15.246, 873, 0.136);
  chime(15.547, 873, 0.117);
  clink(17.39, 0.105, 0.2);
  clink(18.14, 0.095, 0.15);
}
for (let [delay, k] of [
  [0.039, 0.154],
  [0.065, 0.118],
  [0.136, 0.122],
  [0.242, 0.086],
  [0.338, 0.065],
]) {
  const d = Math.round(delay * sr);
  for (let i = d; i < n; i++) {
    left[i] += k * right[i - d];
    right[i] += k * left[i - d - 413] || 0;
  }
}
const bytes = Buffer.alloc(4 * n);
for (let i = 0; i < n; i++) {
  let g = Math.min(1, (n - i) / sr / 0.66);
  bytes.writeInt16LE(30600 * g * Math.tanh(left[i] * 2.05), 4 * i);
  bytes.writeInt16LE(30600 * g * Math.tanh(right[i] * 2.05), 4 * i + 2);
}
if (full) {
  const work = base + "episode/";
  writeFileSync(work + "score.pcm", bytes);
  const ff = (args) =>
    execFileSync("ffmpeg", ["-v", "error", "-y", "-threads", "1", "-filter_threads", "1", "-filter_complex_threads", "1", ...args]);
  ff([
    "-f",
    "s16le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-i",
    work + "score.pcm",
    "-af",
    "loudnorm=I=-27.5:LRA=9:TP=-6",
    "-ar",
    "48000",
    folder + "audio/score.wav",
  ]);
  ff([
    "-i",
    folder + "audio/vo.wav",
    "-i",
    folder + "audio/score.wav",
    "-filter_complex",
    "[0:a]highpass=f=73,acompressor=threshold=0.15:ratio=2:attack=6:release=115,pan=stereo|c0=c0|c1=c0,apad[voice];[1:a][voice]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:LRA=8:TP=-1.9,aresample=48000,atrim=duration=" +
      duration +
      "[mix]",
    "-map",
    "[mix]",
    work + "final.wav",
  ]);
  if (process.argv.includes("--mux")) {
    ff([
      "-i",
      work + "visuals.mp4",
      "-i",
      work + "final.wav",
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "224k",
      "-movflags",
      "+faststart",
      "-metadata",
      "title=Amsterdam Double Take | The Sideways Tram",
      "-metadata:s:a:0",
      "language=eng",
      base + "01-The-Sideways-Tram.mp4",
    ]);
  }
} else {
  writeFileSync(base + "proofs/tram.pcm", bytes);
  const ff = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", "-threads", "1", "-filter_threads", "1", ...args]);
  ff([
    "-f",
    "s16le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-i",
    base + "proofs/tram.pcm",
    "-af",
    "loudnorm=I=-15:LRA=8:TP=-1.8",
    "-ar",
    "48000",
    base + "proofs/tram.wav",
  ]);
  const print = process.argv.includes("--print");
  if (process.argv.includes("--mux"))
    ff([
      "-i",
      base + (print ? "print-proofs/visuals.mp4" : "proofs/visuals.mp4"),
      "-i",
      base + "proofs/tram.wav",
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "224k",
      "-movflags",
      "+faststart",
      base + (print ? "The-Sideways-Tram-Print.mp4" : "The-Sideways-Tram.mp4"),
    ]);
}
