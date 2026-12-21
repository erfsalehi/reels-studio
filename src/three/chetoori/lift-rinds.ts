import type { Frame } from "./clock";
import { mix, ramp, rand } from "./math";
import { Pen, ink } from "./pen";
import { range } from "./place";
import { lift, hoist } from "./lift-motion";
const { sin, cos, PI } = Math;

// Episode 42: a tray of eaten rinds outweighs the empty tank and brings it back up.
/** Resting places in the basket, relative to its hook-on point. They stay inside the two ropes. */
export const slots = [
  [-29, 15], [-10, 14], [10, 15], [29, 15],
  [-31, 28], [-11, 27], [9, 28], [29, 28],
  [-20, 41], [1, 40], [20, 41],
  [-10, 53], [10, 53],
].map(([x, y], i) => ({ x, y, angle: (rand(i + 5) - 0.5) * 0.9, at: 0.563 + i * 0.0095 }));
const FLIGHT = 0.062;

/** Sam and his tray at the top landing. He is off camera when he picks it up. */
export function server(f: Frame) {
  const g = f.phase("garden");
  const on = f.id === "garden" && g > 0.1;
  const tilt = 0.62 * range(g, 0.535, 0.6, 0.72, 0.79);
  return { on, tilt, samX: 41, x: 2 - 8 * (tilt / 0.62), y: 563 };
}
const held = (i: number) => ({ x: -25 + 12.4 * (i % 5) + 5 * Math.floor(i / 5), y: 6 + 8 * Math.floor(i / 5) });

export function rindAt(f: Frame, index: number) {
  const g = f.phase("garden"),
    slot = slots[index],
    v = ramp(g, slot.at, slot.at + FLIGHT);
  const s = server(f),
    h = held(index);
  const from = { x: s.x + h.x * cos(s.tilt) - h.y * sin(s.tilt), y: s.y + h.x * sin(s.tilt) + h.y * cos(s.tilt) };
  return {
    v,
    x: mix(from.x, hoist.left + slot.x, v),
    y: mix(from.y, lift(f).left + slot.y, v) + 21 * sin(PI * v),
    angle: mix(s.tilt + (rand(index) - 0.5) * 0.7, slot.angle, v) + 1.1 * sin(PI * v),
  };
}

export function rind(p: Pen, x: number, y: number, k: number, angle = 0) {
  p.group(x, y, angle, k, () => {
    p.path("M-31 8C-24 -29 24 -29 31 8L22 7C16 -10 -16 -10 -22 7Z", p.v(-21, 8, "#0c5236", "#1d8a47", "#54b84a"), ink, 1.9);
    for (const a of [-19, -8, 4, 15]) p.line(a, -15 + a * a * 0.024, a * 0.9, -9 + a * a * 0.026, "#083f2c", 2.6);
    p.path("M-27 7C-20 -20 20 -20 27 7L22 7C16 -10 -16 -10 -22 7Z", "#eefab9");
    p.path("M-24 7C-17 -15 17 -15 24 7L22 7C16 -10 -16 -10 -22 7Z", "#ff8674");
  });
}

/** The load in the basket, drawn between its back and front halves. `eaten` leaves the last rinds out. */
export function rinds(p: Pen, f: Frame, eaten = 0) {
  if (f.id !== "garden" && f.id !== "finish") return;
  for (let i = 0; i < slots.length - eaten; i++) {
    const r = rindAt(f, i);
    if (r.v > 0) rind(p, r.x, r.y, 0.62, r.angle);
  }
}

/** Copper tray with whatever has not slid off yet. */
export function tray(p: Pen, f: Frame) {
  const s = server(f);
  if (!s.on) return;
  for (let i = slots.length - 1; i >= 0; i--) {
    const r = rindAt(f, i);
    if (r.v === 0) rind(p, r.x, r.y, 0.62, r.angle);
  }
  p.group(s.x, s.y, s.tilt, 1, () => {
    p.path("M-43 3Q0 -11 43 3L38 -5Q0 -17 -38 -5Z", p.h(-43, 43, "#8a3f24", "#ffcf79", "#c86a31", "#7a3522"), ink, 1.7);
    p.path("M-43 3Q0 -11 43 3", null, "#ffe2a0", 1.8);
  });
}
