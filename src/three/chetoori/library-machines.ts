import type { Frame } from "./clock";
import { ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { wood, beam, shot, range, wheel, trail, lamp } from "./place";
import { book, footprint, clock, brassFan } from "./press";
import { tiles } from "./town";
import { sam } from "./ensemble";

export function basketState(f: Frame) {
  const top =
    f.id === "stamp"
      ? 1 - range(f.u, 0.258, 0.434, 0.481, 0.629)
      : f.id === "hook"
        ? ramp(f.u, 0.565, 0.746)
        : f.id === "cave"
          ? 1 - ramp(f.u, 0, 0.135)
          : shot(f, "lift", 0.665, 0.945);
  const height = 31 + 418 * top;
  const incoming = f.id === "stamp" ? ramp(f.u, 0.435, 0.48) : 1;
  return { top, height, loaded: incoming, angle: (height - 31) / 16 };
}

function drive(p: Pen, from: Pt, to: Pt, r: number, a: number) {
  const n = Math.hypot(to[0] - from[0], to[1] - from[1]);
  p.group(...from, Math.atan2(to[1] - from[1], to[0] - from[0]), 1, () => {
    for (const s of [-1, 1]) {
      p.line(0, r * s, n, r * s, ink, 4.7);
      p.line(0, r * s, n, r * s, "#b97635", 2.5);
      for (let x = frac((-s * a * r) / 21) * 21; x < n - 4; x += 21) p.line(x, r * s, x + 4, r * s, "#ffe7a9", 1.3);
    }
  });
  for (const [x, y] of [from, to]) wheel(p, x, y, r, a, "iron");
}

export function vents(p: Pen, f: Frame) {
  const k = shot(f, "pages", 0.677, 0.955);
  if (!k) return;
  p.fade(k, () => {
    const inlet = "M-154 189V488";
    const outlet = "M42 191V299Q42 338 5 338H-79Q-102 338 -102 363V488";
    for (const d of [inlet, outlet]) {
      p.path(d, null, "#100e20", 29);
      p.path(d, null, "#527182", 24);
      p.path(d, null, "#142437", 16);
    }
    for (const x of [-154, -102]) {
      p.box(x - 13, 446, 26, 38, "#214657", 1, ink, 2);
      for (let i = 0; i < 4; i++) p.box(x - 15, 451 + 8 * i, 30, 3, gold, 1, ink, 0.65);
      p.path("M" + (x - 22) + " 484l22 17l22 -17Z", p.v(482, 500, "#883126", "#ef7b36"), ink, 2);
      p.line(x - 22, 484, x + 22, 484, gold, 3.8);
    }
    const flow = shot(f, "wheel", 0.72, 0.83);
    if (f.id === "pages" || f.id === "wheel") {
      const show = range(f.phase("pages"), 0.83, 0.945, 1.08, 1.15) * (1 - shot(f, "wheel", 0, 0.117)) + flow;
      p.fade(show, () => {
        trail(
          p,
          [
            [-154, 530],
            [-154, 192],
            [-140, 168],
          ],
          f.t,
          1,
          "#65fdff",
          3.3,
        );
        trail(
          p,
          [
            [-137, 164],
            [-81, 142],
            [-19, 157],
            [42, 191],
          ],
          f.t,
          1,
          "#91e7ff",
          3,
        );
        trail(
          p,
          [
            [42, 191],
            [42, 308],
            [34, 327],
            [12, 338],
            [-77, 338],
            [-101, 349],
            [-102, 371],
            [-102, 523],
          ],
          f.t,
          1,
          "#ffca73",
          3.6,
        );
      });
    }
  });
}
export function machine(p: Pen, f: Frame) {
  const v = shot(f, "wheel", 0.195, 0.394);
  if (!v) return;
  const a = Math.max(0, f.t - f.beatSecond("wheel", 0.389)) * 2.02;
  const x = 213,
    y = -47;
  p.fade(v, () => {
    beam(p, 116, -6, x, y, 14);
    beam(p, 104, -103, x, y, 12);
    p.group(x, y - 139 * (1 - v), 0, 1, () => {
      wheel(p, 0, 0, 66, a, "paddle");
      p.oval(0, 0, 54, 54, "#0000", "#ffe7a4", 2);
      for (let i = 0; i < 12; i++) {
        p.group(0, 0, a + (tau * i) / 12, 1, () => {
          p.box(55, -9, 24, 18, p.v(-9, 9, "#ac4225", "#f9b354", "#f7df99"), 2, ink, 1.7);
          p.oval(64, 0, 2, 2, ink);
        });
      }
    });
    for (let i = 0; i < 22; i++) {
      const u = frac(f.t * 1.7 + rand(23 + i));
      p.oval(155 - 44 * u, 1 + u * (52 * rand(i) - 97 * u), 1.1, 2, "#b4ffff");
    }
  });
  p.fade(shot(f, "wheel", 0.534, 0.655), () => {
    drive(p, [x, y], [89, 194], 11, a);
    drive(p, [89, 194], [42, 194], 8, a * 3.1);
    brassFan(p, 42, 194, 21, a * 3.1);
  });
  p.fade(shot(f, "lift", 0.51, 0.607), () => {
    drive(p, [42, 194], [-213, 194], 7, a * 3.1);
    brassFan(p, 42, 194, 21, a * 3.1);
  });
}

export function card(p: Pen, x: number, y: number, size: number, mark: number) {
  p.group(x, y, -0.04, size, () => {
    p.box(-25, 0, 50, 45, "#faf0ce", 2, "#6e3a23", 1.2);
    p.box(-22, 3, 44, 39, "#0000", 2, "#a16a38", 0.72);
    p.box(-20, 34, 40, 6, "#007c7a", 0.8);
    for (let j = 0; j < 3; j++) p.line(-17, 10 + j * 5, -5 + j, 10 + j * 5, "#a56934", 0.7);
    p.fade(mark, () => footprint(p, 8, 15, 1.03));
  });
}

export function landing(p: Pen, f: Frame) {
  const { t, u, id } = f;
  const hook = id === "hook" || id === "cave";
  const lift = hook ? 1 - shot(f, "cave", 0.012, 0.12) : shot(f, "lift", 0.28, 0.455);
  const steps = shot(f, "lift", 0.017, 0.12);
  if (steps > 0)
    p.fade(steps, () => {
      for (const x of [-380, -344]) beam(p, x, 5, x, 456, 6);
      for (let j = 0; j <= 24; j++) wood(p, -383, 8 + 18 * j, 44, 7, j % 3 === 0);
    });
  if (lift <= 0) return;
  const { height, top, angle, loaded } = basketState(f);
  const mark = id === "stamp" ? ramp(u, 0.684, 0.762) : id === "finish" ? 1 : 0;
  p.fade(lift, () => {
    if (!hook) {
      p.box(-316, 9, 92, 441, p.h(-316, -224, "#49302a", "#151625", "#322333"), 1, ink, 3);
      for (const x of [-316, -224]) beam(p, x, 10, x, 450, 5);
      for (let j = 0; j < 26; j++) p.line(-313, 15 + j * 17, -306, 15 + j * 17, "#9c7d52", 1.5);
      p.line(-216, 194, -216, 549, ink, 5);
      p.line(-216, 194, -216, 549, gold, 2.4);
      wheel(p, -216, 194, 12, angle, "iron");
      const lever = shot(f, "lift", 0.581, 0.65);
      const hand: Pt = [-203 + 10 * lever, 83 - 18 * lever];
      p.line(-212, 55, ...hand, ink, 6);
      p.line(-212, 55, ...hand, gold, 3);
      p.oval(-212, 55, 6, 6, "#8c5445", ink, 2);
      p.oval(...hand, 6, 6, "#f94a28", ink, 1);
      if (id === "lift" && u < 0.91)
        sam(p, t, -173, 10, 0.72, "idle", true, -0.52, 0, [
          [(-173 - hand[0]) / 0.72, (hand[1] - 10) / 0.72],
          [13, 83],
        ]);
    }
    wood(p, -373, 433, 59, 16, true);
    wood(p, -224, 432, 69, 18, true);
    tiles(p, -224, 432, 68, 8.5);
    for (const x of [-324, -217]) beam(p, x, 440, x, 570, 7);
    wood(p, -335, 562, 128, 10, true);
    tiles(p, -335, 562, 128, 8);
    beam(p, -323, 537, -301, 563, 5);
    beam(p, -217, 537, -241, 563, 5);
    // Keep the pulley and both suspension lines outside the width of the book.
    for (const x of [-308, -232]) {
      const side = x < -270 ? -1 : 1;
      p.line(x, 549, x, Math.max(hook ? 449 : 18, height + 10), "#4c2827", 4);
      p.line(x, 549, x, Math.max(hook ? 449 : 18, height + 10), "#fce29b", 2);
      wheel(p, x - side * 9, 549, 9, side * angle, "iron");
    }
    p.line(-299, 558, -241, 558, gold, 2);
    p.line(-241, 540, -216, 540, gold, 2);
    p.box(-221, 540, 10, 14, "#7f5331", 1, ink);
    wood(p, -386, 446, 7, 48);
    clock(p, -383, 492, 20, 43200 + (id === "hook" ? u * 61 : 0), true);
    if (hook) {
      p.box(-313, 432, 86, 17, "#311b22", 2, ink);
      p.glow(-270, 473, 118, "#ff9221", 0.43);
    }
    p.clip("M-315 " + (hook ? 448 : 12) + "h94v545h-94Z", () => {
      p.box(-310, height, 80, 18, "#71372b", 2, ink, 2);
      for (let j = 0; j < 3; j++) wood(p, -310, height + j * 6, 80, 6, j === 2);
      for (let s of [-1, 1]) p.box(-270 + 35 * s - 2, height - 1, 4, 22, gold, 1, ink, 0.6);
      if (loaded > 0) {
        const x = -270 + 80 * (1 - loaded),
          y = height + 18;
        book(p, x, y, 0.78, t, hook ? 0.41 * range(u, 0.722, 0.8, 0.882, 1) : 0);
        if (mark > 0) card(p, x + 2, y + 12, mark, 1);
      }
    });
    if (id === "stamp" || id === "finish") {
      const press = range(f.phase("stamp"), 0.103, 0.175, 0.194, 0.273);
      p.box(-222, 464, 11, 45, "#3d4d52", 1, ink, 1);
      p.oval(-208 - 3 * press, 497, 5, 6, "#e74b29", ink, 1);
      const action = id === "stamp" && u < 0.645;
      sam(
        p,
        t,
        -181,
        450,
        0.72,
        action ? "idle" : "surprise",
        true,
        -0.59,
        0.18,
        action
          ? [
              [35 + 5 * press, 68],
              [11, 77],
            ]
          : undefined,
      );
      p.glow(-268, 492, 89, "#ffb545", 0.21 + press * 0.42);
      lamp(p, -270, 549, 0.43, t, 0.96);
    }
  });
}
