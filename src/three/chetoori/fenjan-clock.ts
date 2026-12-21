import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { pulse, range, wood } from "./place";
import { tiles } from "./town";

const { sin, cos, PI } = Math;
export function clockState(f: Frame) {
  const u = f.u;
  const timed = f.scene === "abgardesh";
  const sink = f.phase("sink"),
    count = f.phase("count"),
    thief = timed ? 0 : f.phase("thief"),
    release = f.phase(timed ? "second" : "release");
  const hook = f.id === "hook";
  const lift = range(count, 0.5, 0.61, 0.8, 0.99);
  const tilt = -1.36 * range(count, 0.59, 0.69, 0.78, 0.9);
  const second = count > 0.72;
  const tongue = hook ? ramp(u, 0.64, 0.77) : range(thief, 0.73, 0.85, 1.1, 1.2) * (1 - ramp(release, 0.01, 0.16));
  const lapping = hook ? u * 8.15 : 2.55 * f.t;
  const lick = (tongue * (1 - cos(2 * PI * lapping))) / 2;
  const sip = timed ? 0 : ramp(f.phase("extra"), 0.03, 0.3);
  const firstIn = ramp(sink, 0.025, 0.27);
  const drop1 = ramp(sink, 0.858, 0.938),
    drop2 = ramp(release, 0.31, 0.405);
  const amount = hook
    ? 0.6
    : second
      ? timed ? ramp(release, 0, 0.31) : ramp(thief, 0, 0.81) * 0.9 - sip * 0.33 - 0.1 * lick + ramp(release, 0.1, 0.316) * 0.43
      : ramp(sink, 0.32, 0.875) * (1 - ramp(count, 0.62, 0.75));
  const bottom = hook ? 54 : mix(88, 62, firstIn) - 13 * amount - 13 * (drop1 * (1 - ramp(count, 0.49, 0.59)) + drop2) + lift * 46;
  const x = hook ? 0 : mix(-5, 0, firstIn) - lift * 13;
  const y = bottom + 0.35 * sin(f.t * 4) * (1 - drop1 + Number(second)) * (1 - drop2);
  const surface = y + 3 + 15.7 * amount;
  const grip: Pt = [x - 28 * cos(tilt) - 19 * sin(tilt), y - 28 * sin(tilt) + 19 * cos(tilt)];
  return { x, y, tilt, amount, surface, grip, lick, tongue, drop1, drop2, lift };
}
export function ripple(p: Pen, x: number, y: number, d: number, t: number) {
  const u = frac(t);
  p.fade(1 - u, () => p.oval(x, y, d * u + 0.4, d * u * 0.12 + 0.1, "#fff1", "#c4fffa", 0.8));
}
function splash(p: Pen, x: number, y: number, u: number) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < 16; i++) {
    const a = rand(101 + i) * PI,
      r = 20 + rand(i) * 30;
    p.oval(x + r * cos(a) * u, y + u * (1 - u) * r * 1.35 * sin(a), 1.2 * (1 - u), 2 * (1 - u), "#81fcff", "#e1fff8", 0.45, -a);
  }
  ripple(p, x, y, 58, u);
}
function cup(p: Pen, f: Frame, c: ReturnType<typeof clockState>) {
  const t = f.t;
  const outer = "M-29 20Q-26 -1 -4 0H4Q26 -1 29 20Z";
  const inside = "M-26 20Q-22 1 -2 2H2Q22 1 26 20Z";
  p.group(c.x, c.y, c.tilt, 1, () => {
    p.oval(0, 20, 29, 4.7, p.v(15, 25, "#732725", "#ad381d", "#e18e46"), ink, 1.4);
    p.oval(0, 20, 26.8, 3.8, "#743525", "#ffe798", 0.8);
    p.path(outer, p.h(-29, 29, "#8a3228", "#ffc777", "#d25128", "#ffefac", "#b74e2c"), ink, 1.35);
    p.path(inside, p.v(0, 20, "#ffbf6a", "#ac4527", "#772333"));
    const h = Math.min(c.surface - c.y, 28 * sin(c.tilt) + 19 * cos(c.tilt) + 0.6);
    if (c.amount > 0)
      p.clip(inside, () =>
        p.group(0, 0, -c.tilt, 1, () => {
          p.box(-38, -40, 76, 40 + h, p.v(h - 15, h, "#09637c", "#00cace", "#9bffef"));
          p.oval(0, h, 35, 1.15, "#13e8dc", "#dcffff", 0.72);
          for (let j = 0; j < 7; j++) {
            const a = frac(t * 0.92 + rand(j + 43));
            p.oval((rand(j) * 2 - 1) * a * 18, a * h, 0.58, 0.67, "#ffffff95");
          }
        }),
      );
    p.path("M-29 20Q-20 17 -8 17.4 M12 17.6 Q20 17.4 29 20", null, "#ffdc7f", 1.3);
    for (const s of [-1, 1]) {
      p.path("M" + s * 27 + " 19q" + -s * 4 + " -13 " + -s * 14 + " -15", null, "#ffef9f", 1.3);
      p.oval(28 * s, 20, 2.1, 2.1, "#ffb559", ink, 0.7);
    }
    p.box(-1.5, -0.4, 3, 3.3, "#122a47", 0.6);
    if (f.id === "sink" && f.u > 0.26 && f.u < 0.87) {
      const high = range(f.u, 0.32, 0.4, 0.69, 0.78);
      p.glow(0, 1.5, 10, "#6fffff", high * 0.64);
      p.path("M0 -7L0 3", null, "#35f7ff", 1.65);
      for (let i = 0; i < 4; i++) {
        const a = frac(t * 1.5 + i * 0.25);
        p.oval(0, -7 + 11 * a, 0.54, 1, "white");
      }
      p.fade(high, () => {
        p.oval(0, 1, 5.6 + 0.5 * sin(t * 9), 5.6 + 0.5 * sin(t * 9), "#fff0", gold, 0.67);
        p.path("M-2 -2 L0 0 L2 -2", null, "#ffffdf", 0.7);
      });
    }
  });
  const a = range(f.phase("count"), 0.59, 0.633, 0.734, 0.764);
  if (a) {
    const x = c.x + 28 * cos(c.tilt) - 19 * sin(c.tilt),
      y = c.y + 28 * sin(c.tilt) + 19 * cos(c.tilt);
    p.fade(a, () => {
      const d = "M" + x + " " + y + " Q" + (x + 10) + " " + (y + 3) + " " + (x + 12) + " 67";
      p.path(d, null, "#068fbb", 5.2);
      p.path(d, null, "#97fff5", 3.4);
      ripple(p, x + 12, 67, 13, f.t * 4);
    });
  }
}
export function desk(p: Pen) {
  for (const x of [-80, 68]) {
    wood(p, x, -6, 12, 43);
    for (const y of [0, 20, 26]) p.box(x - 1, y, 14, 2, gold, 1);
  }
  wood(p, -98, 21, 196, 14);
  tiles(p, -96, 22, 192, 9.6);
  p.box(-102, 32, 204, 6, p.v(32, 38, "#9f4d2e", "#ffe496"), 1.8, ink, 1.6);
  p.oval(0, 37, 53, 4, "#361c31ba");
}
export function basin(p: Pen, f: Frame, c: ReturnType<typeof clockState>) {
  const d = "M-53 72Q-54 41 -36 38H36Q54 41 53 72Z";
  p.oval(0, 72, 54, 8, p.v(64, 80, "#aa4126", "#e27630", "#ffda87"), ink, 1.9);
  p.oval(0, 70, 50, 6, "#2599ac", gold, 1.6);
  for (const s of [-1, 1]) {
    p.oval(s * 54, 63, 7.8, 7.8, "#0000", ink, 5);
    p.oval(s * 54, 63, 7.8, 7.8, "#0000", "#f7ac47", 2.4);
  }
  p.path(d, p.v(36, 72, "#0d4868", "#118ba8", "#53e6dc"), ink, 2.2);
  p.clip(d, () => {
    for (let i = 0; i < 16; i++) {
      const n = frac(f.t * 0.24 + rand(45 + i));
      p.oval(49 * sin(i * 211 + 0.07 * f.t), 37 + n * 30, 0.4 + 0.5 * rand(i), 0.65, "#c0f7ffd0");
    }
    for (let i = 0; i < 9; i++) {
      const x = -50 + i * 14 + sin(i + f.t * 2) * 4;
      p.poly(
        [
          [x, 69],
          [x - 10, 37],
          [x - 5, 37],
          [x + 8, 69],
        ],
        "#9fffee25",
      );
    }
    p.box(-54, 67, 108, 7, "#754135");
    p.oval(0, 68, 51, 3.4, "#15cccd", "#eaffdf", 1);
    ripple(p, 3, 68, 49, f.t * 0.94);
  });
  p.path("M-53 72Q-54 41 -36 38H36Q54 41 53 72", null, ink, 6);
  p.path("M-53 72Q-54 41 -36 38H36Q54 41 53 72", null, p.h(-54, 54, "#ffd676", "#ca592c", "#ffdb76", "#bc5729", "#ffe6ad"), 3.9);
  p.box(-56, 70, 112, 4, p.h(-56, 56, "#ba451d", "#fff3b1", "#f97b30", "#ffeba0", "#b34821"), 1.6, ink, 1);
  if (f.id !== "tea") cup(p, f, c);
  p.clip(d, () => {
    p.box(-54, 38, 108, 30, "#119cd32a");
    for (let j = 0; j < 2; j++) {
      const x = -47 + j * 81 + sin(f.t * 3 + j) * 2;
      p.line(x, 67.5, x + 11, 67.5, "#f7ffed", 0.9);
    }
  });
  p.box(-41, 35, 82, 6, p.h(-41, 41, "#934428", "#ffcf70", "#d64e22", "#ffe59b"), 2, ink, 1);
  for (let i = -6; i <= 6; i++) p.star(6 * i, 38, 2, i % 2 ? ink : gold, 4);
  if (f.id === "sink") splash(p, 0, 69, (f.u - 0.87) / 0.13);
  if (f.id === "release" || f.id === "second") splash(p, 0, 69, (f.u - 0.33) / 0.17);
  if (c.tongue > 0.02) ripple(p, 10, c.surface, 11, f.t * 2.55);
}
export function pebblePos(f: Frame): Pt {
  const k = ramp(f.phase("count"), 0.28, 0.48);
  return [-80 + 29 * k, 42 + 12 * sin(PI * k)];
}
export function pebbles(p: Pen, f: Frame) {
  const moved = ramp(f.phase(f.scene === "abgardesh" ? "second" : "release"), 0.39, 0.51);
  for (const [x, y] of [pebblePos(f), [-91 + moved * 28, 42 + 11 * sin(PI * moved)]]) {
    p.oval(x, 39, 7, 1.6, "#451b36a0");
    p.oval(x, y, 5.1, 3.9, p.v(y - 4, y + 4, "#08536e", "#11c3bc", "#afffeb"), ink, 1, -0.25);
    p.oval(x - 1.6, y + 1.6, 1.3, 0.77, "#fffbc9");
  }
  if (f.id === "count") pulse(p, -51, 42, ramp(f.u, 0.44, 0.6), 14);
}
