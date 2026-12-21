// Rebuild the ambience and spot effects without leaking the original English voice.
import { tsImport } from "tsx/esm/api";
import { fileURLToPath } from "node:url";
const { writeWav } = await tsImport("../../src/lib/splice.ts", import.meta.url);
const sr = 48000,
  buf = new Float32Array((2127 * sr) / 30);
let seed = 310;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};
const { exp, sin, PI } = Math,
  tau = 2 * PI;
function add(start, duration, fn) {
  const j = Math.round(start * sr),
    n = Math.min(Math.round(duration * sr), buf.length - j);
  for (let i = 0; i < n; i++) buf[j + i] += fn(i / sr, i / n) * Math.min(1, i / 60, (n - i) / 140);
}
function noise(start, duration, level, bright = 0.22) {
  let low = 0,
    high = 0;
  add(start, duration, (t, u) => {
    const s = rand();
    low += 0.013 * (s - low);
    high += bright * (s - high);
    return level * (high - low) * Math.sin(PI * u) ** 0.7 * (0.79 + 0.15 * sin(t * 16) + 0.06 * sin(t * 61));
  });
}
function hit(start, hz, level = 0.22, tail = 0.22) {
  const a = rand() * 0.04;
  add(
    start,
    tail,
    (t, u) =>
      level *
      (sin(tau * hz * (1 + a) * t + 3.1 * (1 - exp(-70 * t))) + 0.35 * sin(tau * hz * 1.72 * t) + 0.85 * rand() * exp(-105 * t)) *
      exp(-u * 6),
  );
}
function creek(at, hz = 0.98) {
  for (let j = 0; j < 4; j++)
    add(at + 0.049 * j, 0.039, (t, u) => 0.009 * sin(tau * hz * (3950 + 490 * u) * t) * sin(u * PI) ** 1.5);
}
function slide(at, duration, level = 0.22) {
  noise(at, duration, level, 0.39);
  for (let i = 0; i < duration * 43; i++) {
    const k = i / (duration * 43);
    hit(at + k * duration, 900 + 670 * rand(), 0.045 * sin(k * PI), 0.024);
  }
}
function sweep(at, duration = 0.55) {
  noise(at, duration, 0.27, 0.078);
}
noise(0, 70.9, 0.05, 0.052);
for (let t = 3.35; t < 56; t += 0.67 + 0.27 * rand()) creek(t, 0.92 + 0.09 * rand());
for (const t of [0.4, 0.59, 0.78, 1.08, 1.29, 1.57, 1.79, 2.1]) hit(t, 114, 0.14);
slide(2.28, 0.97);
slide(4.65, 0.45, 0.16);
hit(5.04, 478, 0.09);
sweep(6.11);
slide(6.44, 0.68);
for (const t of [7.28, 7.77, 8.35, 8.87, 9.12]) hit(t, 157, 0.32);
slide(9.27, 0.87);
sweep(11.45);
noise(15.15, 1.1, 0.19, 0.16);
sweep(17.39);
hit(18.31, 255);
hit(19.51, 401);
hit(22.84, 123);
slide(22.91, 1.55);
sweep(24.68);
hit(25.47, 360);
slide(26.42, 2.25);
for (const t of [30.74, 31.43, 32.16, 32.71, 33.03]) {
  hit(t, 94, 0.35, 0.47);
  hit(t + 0.031, 238, 0.18, 0.52);
  hit(t + 0.15, 141, 0.047, 0.38);
}
slide(33.91, 2.21);
hit(36.57, 111, 0.35, 0.14);
hit(37.1, 101, 0.26, 0.13);
noise(39.85, 1.4, 0.15, 0.23);
sweep(41.16, 1.61);
hit(42.89, 142, 0.31);
hit(43.93, 293, 0.18);
sweep(44.18, 0.92);
for (let i = 0; i < 2; i++)
  add(
    46.43 + i * 0.24,
    0.19,
    (t, u) =>
      0.099 * sin(PI * u) * sin(tau * (134 + 18 * sin(t * 34)) * t) * (1 + 0.43 * sin(t * 955)) + 0.038 * rand() * sin(u * PI),
  );
sweep(48.5);
for (let j = 0; j < 33; j++) hit(49.03 + (2.35 * j) / 33, 710 + 220 * rand(), 0.014, 0.02);
for (let j = 0; j < 9; j++) {
  hit(51.7 + j * 0.317, 151, 0.21);
  slide(51.77 + j * 0.317, 0.18, 0.11);
}
sweep(55.42);
slide(56.66, 0.53);
slide(61.13, 1.06, 0.21);
sweep(63.48);
hit(64.16, 301);
hit(65.17, 121);
for (let j = 0; j < 6; j++) hit(66.31 + j * 0.094, 828, 0.04, 0.05);
sweep(67.59);
sweep(69.91, 0.73);
for (let i = 0; i < 3; i++) add(68.05 + i * 0.13, 0.68, (t, u) => 0.051 * sin(t * tau * [440, 554.36, 659.25][i]) * exp(-4 * u));
writeWav(
  fileURLToPath(new URL("audio/farm.wav", import.meta.url)),
  Int16Array.from(buf, (x) => Math.round(31800 * Math.tanh(x))),
  sr,
);
