import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { pin, wheel, wood, lamp, beam, trail, pulse, burst, drifting, shot, range, type Place } from "./place";
import { horizon, tree, bank, skyline } from "./landscape";
import { tiles, masonry } from "./town";
import { sam, noghl, player } from "./ensemble";
import { clock } from "./press";
const { sin, cos, PI } = Math;
// Sesame seed arrangements, in the order 1..9, 0. Seven and two swap places.
const stencils: Pt[][] = [
  [
    [0, 7],
    [0, -7],
  ],
  [
    [-4, -7],
    [-4, 6],
    [-3, 1],
    [1, 1],
    [4, 6],
  ],
  [
    [-5, -7],
    [-5, 7],
    [-4, 1],
    [-1, 1],
    [0, 6],
    [1, 1],
    [5, 1],
    [6, 7],
  ],
  [
    [2, 6],
    [-4, 4],
    [1, 1],
    [-5, -2],
    [3, -5],
  ],
  [
    [0, 6],
    [-6, -1],
    [-5, -5],
    [4, -5],
    [6, -1],
    [0, 6],
  ],
  [
    [5, 5],
    [0, 7],
    [-4, 4],
    [-3, 1],
    [4, 1],
    [-1, -6],
  ],
  [
    [-6, 6],
    [0, -6],
    [6, 6],
  ],
  [
    [-6, -6],
    [0, 6],
    [6, -6],
  ],
  [
    [4, 2],
    [4, 6],
    [-3, 6],
    [-4, 2],
    [3, 2],
    [5, -7],
  ],
  [
    [0, 1],
    [1, -1],
    [0, -3],
  ],
];
function seeds(p: Pen, num: number, x: number) {
  const pts = stencils[(num + 9) % 10];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1],
      [X, Y] = pts[i],
      N = Math.ceil(Math.hypot(X - a, Y - b) / 2.3);
    for (let n = 0; n < N; n++)
      p.oval(x + mix(a, X, n / N), mix(b, Y, n / N), 0.84, 1.3, "#2c1729", undefined, 0, Math.atan2(b - Y, a - X) - PI / 2);
  }
}
function ring(p: Pen, x: number, y: number, num = 0, r = 17, angle = 0) {
  p.group(x, y, angle, r / 17, () => {
    p.oval(1, -2, 18, 16, "#613329");
    p.oval(0, 0, 17, 15, p.v(-14, 14, "#d27130", "#f9af40", "#ffdb76"), "#462128", 1.3);
    p.oval(0, 0, 13, 11, p.v(-12, 10, "#fbd378", "#f7a638"), "#9c46253f", 0.7);
    p.path("M-12 5Q-4 17 10 9", null, "#ffdf89", 1.6);
    for (let j = 0; j < 20; j++)
      p.oval(14.5 * cos(j * 0.32), 12.5 * sin(j * 0.32), 1.2, 0.53, j % 3 ? "#fff0c1" : "#a04823", undefined, 0, j * 0.9);
    if (num > 9) {
      seeds(p, 1, -6);
      seeds(p, num % 10, 4);
    } else if (num) seeds(p, num, 0);
    else p.oval(0, 0, 5, 4, "#9f5129", "#e38639", 1.2);
  });
}
function bell(p: Pen, x: number, y: number, t: number, k = 1) {
  p.group(x, y, sin(t * 16) * 0.3, k, () => {
    p.oval(0, -7, 3, 3, "#96432a", ink, 1);
    p.path("M-8 -5 Q-5 -3 -5 2 C-5 10 5 10 5 2 Q5 -3 8 -5Z", p.h(-8, 7, "#ff842f", "#fff177", "#b65018"), ink, 1);
    p.oval(0, 7, 1.8, 1.8, gold, ink, 0.5);
  });
}
function stork(p: Pen, x: number, y: number, t: number, k: number, tilt: number) {
  p.group(x, y, 0, k, () => {
    p.oval(0, 3, 17, 16, "#eee4c9", ink, 1);
    p.oval(9, 3, 11, 8, "#233447", ink, 1.4, -0.23);
    p.line(0, 3, -4, 23, "#422a30", 12);
    p.line(0, 3, -4, 23, "#fff1c8", 9);
    p.group(-6, 26, tilt, 1, () => {
      p.oval(0, 0, 12, 11, "#fff5cd", ink, 1);
      p.poly(
        [
          [-7, -1],
          [-8, -7],
          [-33, -3],
        ],
        "#eb6133",
        ink,
        1,
      );
      p.poly(
        [
          [-7, -6],
          [-8, -9],
          [-30, -6 - 4 * sin(t * 7)],
        ],
        "#ed9a2c",
        ink,
        1,
      );
      p.oval(-4, 3, 3, 3.8, ink);
      p.oval(-5, 4, 0.9, 1, "white");
      p.path("M-1 10Q-9 13 -8 16M2 10Q0 14 2 17", null, "#573547", 1.2);
    });
  });
}
const run: Pt[] = [
  [73, 80],
  [104, 80],
  [127, 69],
  [141, 46],
  [163, 27],
  [189, 26],
  [207, 45],
  [214, 51],
  [238, 45],
  [252, 27],
  [285, 26],
  [318, 48],
];
function gutterTravel(s: number): Pt {
  if (s > 1) {
    const k = (s - 1) / 0.4;
    return [318 + k * 61, 48 + 139 * k - 171 * k * k];
  }
  const n = Math.min(run.length - 2, Math.floor(s * (run.length - 1)));
  const a = s * (run.length - 1) - n;
  return [mix(run[n][0], run[n + 1][0], a), mix(run[n][1], run[n + 1][1], a)];
}
function nest(p: Pen, f: Frame) {
  const { t, u, id } = f;
  masonry(p, 331, -84, 97, 57);
  wood(p, 321, -32, 122, 12, true);
  for (let i = 0; i < 8; i++) ring(p, 332 + i * 13, -11 + rand(i + 8) * 11, 0, 16, i * 0.7);
  for (let i = 0; i < 53; i++) {
    const x = 327 + rand(i) * 98,
      y = rand(i + 63) * 17 - 20;
    p.line(x - 6, y, x + 13, y + rand(i + 9) * 12 - 7, i % 3 ? "#805133" : "#eab652", 1.8);
  }
  stork(p, 357, 16, t, 0.73, -0.43 + 0.2 * sin(t * 4));
  stork(p, 412, 17, t + 2, 1.08, id === "finish" ? ramp(u, 0.11, 0.39) * 0.3 + 0.16 * sin(8 * t) : -0.85);
  if (id === "finish") {
    ring(p, 379, 16, 2, 18);
    const x = 375 + sin(t * 16) * 2,
      y = 30 + 9 * range(u, 0.21, 0.35, 0.55, 0.69);
    p.line(371, 23, x, y, ink, 1.2);
    bell(p, x, y, t);
    pulse(p, x, y, ramp(u, 0.3, 0.49), 36);
  }
}
function tray(p: Pen, f: Frame) {
  const { id, u, t } = f;
  const hide =
    id === "hook"
      ? ramp(u, 0.43, 0.48)
      : id === "suspect"
        ? ramp(u, 0.72, 0.77)
        : id === "mark"
          ? ramp(u, 0.57, 0.6) * (1 - ramp(u, 0.63, 0.66)) + range(u, 0.68, 0.71, 0.74, 0.77) + ramp(u, 0.79, 0.83)
          : id === "swap"
            ? ramp(u, 0.39, 0.45)
            : id === "bell"
              ? ramp(u, 0.41, 0.5)
              : id === "route"
                ? 1
                : 0;
  const label = id === "mark" ? Math.floor(ramp(u, 0.12, 0.43) * 12) : f.idx > 2 ? 12 : 0;
  const sway = shot(f, "swap", 0.045, 0.27);
  const shift = f.id === "awning" ? ramp(f.u, 0.71, 0.84) : 0;
  p.group(-43, 96, 0.026 * shift, 1, () => {
    p.box(-131, -43, 262, 89, p.v(-41, 40, "#50202c", "#b96c35", "#d59752"), 5, ink, 3);
    p.box(-126, -39, 252, 80, "#77432c", 2, gold, 1);
    for (let i = 0; i < 12; i++) {
      const is7 = i === 6,
        is2 = i === 1;
      const pos = is7 ? sway : is2 ? 1 - sway : 0;
      const x = is2 || is7 ? 104 - pos * 42 : 104 - (i % 6) * 42;
      const y = is7 || is2 ? -18 + 38 * pos + (is7 ? 1 : -1) * 56 * sin(sway * PI) : i > 5 ? -18 : 20;
      const target = (is7 && sway < 0.5) || (is2 && sway >= 0.5);
      p.oval(x, y, 17, 15, "#5a332b", "#ffedbc84", 1.6);
      if (target && hide > 0.01) {
        for (let j = 0; j < 18; j++) p.oval(x + 16 * cos(j * 0.41), y + 14 * sin(j * 0.41), 1.2, 1.1, "#ffdf9a");
        p.fade(1 - hide, () => ring(p, x + hide * 35, y + 7 * sin(hide * PI), label > i ? i + 1 : 0));
      } else {
        ring(p, x, y, i < label ? i + 1 : 0);
        if (target && id === "bell" && u > 0.15) {
          p.line(x + 3, y, x + 12, y - 11, ink, 1);
          bell(p, x + 13, y - 12, t, 0.85);
        }
      }
    }
    if (id === "mark")
      p.fade(range(u, 0.02, 0.15, 0.37, 0.48), () => {
        for (let i = 0; i < 28; i++)
          p.oval((rand(i) - 0.5) * 220, 80 + rand(44 + i) * 31 - frac(t * 3 + i * 0.043) * 81, 1.2, 1, ink);
      });
  });
}
export const bagel: Place = {
  sky: (p, f) => horizon(p, f, "dawn", f.idx === 2 ? 0.75 * (0.5 + 0.5 * sin(f.t * 4)) : 0),
  distance: (p, f) => {
    p.group(0.32 * f.cam.x, 0, 0, 1, () => skyline(p, f, -105, 0.24));
    bank(p, f, -84, "sand");
    tree(p, 498, -91, 297, f.t, true);
    masonry(p, -336, -95, 441, 99);
    p.box(-332, 4, 436, 259, p.grad(-291, 4, 45, 251, "#87463e", "#ac5339", "#f5b858"));
    for (let i = 0; i < 17; i++) p.line(-322 + i * 26, 6, -322 + i * 26, 255, "#6b32243b", 2);
    tiles(p, -332, 218, 429, 22);
    p.box(-254, 3, 99, 173, "#593338", 34, gold, 3);
    p.box(-252, 4, 95, 101, "#563537");
    p.line(-204, 4, -204, 169, "#ae7646", 2);
    for (let x of [-219, -188]) p.oval(x, 69, 6, 6, gold, ink);
    for (let x of [-282, 23]) lamp(p, x, 186, 1.35, f.t);
    masonry(p, 88, -97, 28, 343);
    wood(p, -338, 241, 463, 14, true);
  },
  draw: (p, f) => {
    const { id, t, u } = f;
    const time =
      id === "hook"
        ? ramp(u, 0.29, 0.47)
        : id === "suspect"
          ? ramp(u, 0.5, 0.75)
          : id === "mark"
            ? frac(3 * u)
            : id === "awning"
              ? ramp(u, 0.19, 0.37)
              : ramp(u, 0.08, 0.42);
    clock(p, -102, 183, 34, 21540 + 60 * time, true);
    wood(p, -168, 39, 247, 14);
    for (let x of [-162, 65]) beam(p, x, 0, x, 41, 9);
    if (f.idx <= 5) {
      const lift = shot(f, "suspect", 0.29, 0.49);
      tray(p, f);
      if (f.idx === 0 || id === "suspect") {
        sam(p, t, -205, 6, 0.94, id === "suspect" ? "pour" : "surprise", false, -0.3);
        noghl(p, t, mix(-119, -168, lift), 6 + 68 * lift, 0.9, "idle", true, 0.71);
      }
      if (id === "mark" || id === "swap") pin(p, f, id, 59, 78, 19);
      if (id === "suspect") pin(p, f, "suspect", -152, 73);
    }
    const moving = shot(f, "awning", 0.37, 0.78);
    const open = id === "awning" ? 1 - moving : f.idx > 5 ? 0 : 1;
    const k = 22 + open * 103;
    p.poly(
      [
        [111, 193],
        [111 + k, 166],
        [111 + k, 159],
        [111, 180],
      ],
      "#c73b34",
      ink,
    );
    for (let i = 0; i < 8; i++) {
      const x = 111 + (i * k) / 8,
        y = 181 - (24 * i) / 8;
      p.box(x, y, k / 8 + 1, 19, i % 2 ? "#efb950" : "#ac303b", 2, "#82322d", 0.6);
    }
    beam(p, 116, 75, 111 + k, 160, 6);
    wheel(p, 112, 75, 11, moving * 6, "iron");
    beam(p, 113, 74, 69, 50 + 21 * moving, 6, true);
    if (id === "awning") {
      player(p, t, "boss", 212, -76, 1.22, moving < 1 ? "hand" : "idle", true, 0.8);
      pin(p, f, "awning", 114, 73, 11);
      pulse(p, 78, 70, ramp(u, 0.74, 0.93), 31);
    }
    if (f.idx < 4) return;
    const gutter = new Path2D();
    for (const [x, y] of run) gutter.lineTo(x + 13, y - 9);
    p.shade(gutter, null, "#302539", 24);
    p.shade(gutter, null, "#6a8a91", 20);
    p.shade(gutter, null, "#374358", 15);
    for (const x of [165, 260]) beam(p, x, -84, x, 11, 10);
    if (id === "bell") {
      const travel = ramp(u, 0.42, 0.97);
      if (travel > 0) {
        const [x, y] = gutterTravel(travel);
        p.glow(x, y, 28, gold);
        p.oval(x, y, 5, 5, gold);
        pulse(p, x, y, frac(t * 3), 24);
      }
    }
    if (id === "finish" || id === "route") nest(p, f);
    if (id === "route") {
      const k = 1.4 * ramp(u, 0.01, 0.88),
        [x, y] = gutterTravel(k);
      ring(p, x, y + (k < 1 ? 9 : 0), 2, 17, -k * 10);
      p.line(x, y, x - 9, y + 19, ink, 1);
      bell(p, x - 9, y + 18, t);
      if (u < 0.61) pin(p, f, "route", x, y + 3);
    }
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.43),
};
