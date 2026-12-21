import { Pen, ink, gold, blue } from "./pen";
import type { Frame } from "./clock";
import { mix, ramp, rand, frac, tau } from "./math";
import { shot, range, pin, pulse, beam, wood, burst, wheel, lamp, drifting, type Place } from "./place";
import { horizon, river, tree } from "./landscape";
import { tiles, masonry } from "./town";
import { player, sam, noghl, crowd } from "./ensemble";
const { sin, cos, PI } = Math;
function sugarCouple(p: Pen, x: number, y: number, t: number, k = 1, slide = 0) {
  player(p, t, "bride", x + slide - 7 * k, y, k * 0.131, "smile");
  player(p, t, "groom", x + slide * 1.07 + 8 * k, y, k * 0.135, "wave", true);
}
function icing(p: Pen, x: number, y: number, s: number, f: Frame, toppers = true) {
  p.group(x, y, 0, s, () => {
    p.oval(0, 0, 45, 5, "#ac5d37", ink, 1.3);
    for (let j = 0; j < 3; j++) {
      const r = 39 - 9 * j,
        h = 19 * j;
      p.box(-r, h, r * 2, 20, p.h(-r, r, "#e39977", "#fff6d8", "#fffdda", "#f5b792"), 3, "#933843", 1.3);
      p.box(-r - 1, h + 1, r * 2 + 2, 4, "#d13255", 1);
      p.line(-r, h + 18, r, h + 18, "#fffde4", 4);
      for (let i = 0; i < (2 * r) / 8; i++) {
        const a = i * 8 - r + 3;
        p.oval(a, h + 16, 4, 3.8 + 1.5 * sin(2 * i), "#fff5ed");
        p.oval(a, h + 7, 1.3, 1.3, gold, "#ca6e37", 0.5);
      }
      for (const dir of [-1, 1]) {
        p.oval(dir * r, h + 19, 4, 4, "#c32b40", ink, 0.7);
        p.oval(dir * r - 1, h + 21, 1, 0.8, "#fff6b8");
      }
    }
    if (toppers) {
      const u = f.id === "flip" ? f.u : 0;
      const slide = sin(f.t * 6) * 12 * range(f.idx + f.u, 3.81, 4, 4.52, 4.7);
      const k = ramp(u, 0.57, 0.72);
      p.fade(1 - k, () => sugarCouple(p, -22 * k, 58 + 43 * k, f.t, 1, slide));
      if (f.id === "hook") {
        const fire = 7 + 2 * sin(f.t * 16);
        p.line(1, 63, 1, 86, "#fff8dd", 3.3);
        p.oval(1, 90, 3.7, fire, gold);
        p.glow(1, 90, 35, "#ffab25", 0.8);
      }
    } else for (const i of [-1, 1]) p.oval(i * 7, 57, 4, 1.5, "#a54a45");
  });
}
function wire(x: number) {
  return 245 - 0.1 * (x + 270) - 24 * (1 - (x / 340) ** 2);
}
function hanger(p: Pen, f: Frame, x: number, k: number, tilt: number, cup = false) {
  const h = wire(x);
  p.group(x, h, 0, 1, () => {
    wheel(p, 0, 7, 9, -x / 9, "iron");
    p.oval(0, -6, 8, 10, "#794534", gold, 2.4);
    p.oval(0, -6, 4, 4, ink);
    p.group(0, -7, tilt, 1, () => {
      const l = 100 * k;
      for (const s of [-1, 1]) {
        p.line(0, 0, s * 50, -l, ink, 3.8);
        p.line(0, 0, s * 50, -l, gold, 1.8);
      }
      wood(p, -57, -l - 8, 114, 10, true);
      tiles(p, -55, -l - 6, 110, 6);
      if (!cup) icing(p, 0, -l + 3, 0.92, f, f.idx < 5);
    });
  });
}
function rehearsal(p: Pen, f: Frame) {
  const u = f.u,
    q = ramp(u, 0.17, 0.62),
    x = mix(-253, -16, q);
  const a = -0.64 * ramp(u, 0.37, 0.59);
  hanger(p, f, x, 0.64, a, true);
  const v = ramp(u, 0.49, 0.88),
    d = mix(x, 59, v);
  p.group(
    d,
    mix(wire(x) - 58, -139, v * v),
    -4 * v,
    1,
    () => {
      p.path("M-12 0L-16 17L16 17L12 0Z", "#b63e2b", ink, 1.7);
      p.oval(0, 20, 17, 8, "#fff2e8", "#8e413d");
      p.oval(0, 26, 10, 7, "#ffecd3");
      p.oval(0, 33, 4, 4, "#e73641", ink, 1);
    },
    1 - ramp(u, 0.817, 0.86),
  );
  const z = range(u, 0.71, 0.86, 0.92, 1.08);
  p.group(58, -193 + 49 * z, 0.18, 1, () => {
    p.poly(
      [
        [-33, 0],
        [-60, 20],
        [-60, -21],
      ],
      "#f58228",
      ink,
      2,
    );
    p.oval(0, 0, 41, 21, p.v(-22, 19, "#ffeebd", "#fa883e", "#81334b"), ink, 2);
    p.oval(17, 7, 9, 10, "#fffdda", ink, 1.7);
    p.oval(19, 11, 5, 5, ink);
    p.path("M13 -3Q37 -18 36 2", null, ink, 2);
    p.path("M-11 0Q-26 13 -25 -11Q-14 -14 -11 0", "#cc4533", ink);
    if (u > 0.84) {
      p.oval(27, -1, 13, 4, "#fff4de");
      p.oval(19, -4, 4, 4, "#fff4de");
    }
  });
  p.fade(z, () => burst(p, 39, -132, f.t * 1.2, 96, "#dcffff"));
}
function valley(p: Pen, f: Frame) {
  for (const side of [-1, 1]) {
    p.group(
      0,
      0,
      0,
      side,
      () => {
        p.path(
          "M235 0H1200V-670H211L150 -240L211 -169L194 -119L249 -65Z",
          p.h(198, 493, "#513242", "#b36048", "#914447"),
          ink,
          4,
        );
        for (let i = 0; i < 5; i++) p.line(260, -50 - i * 35, 850, -22 - i * 37, "#51243555", 13);
        p.flecks(245, -214, 440, 208, 160, 4);
        p.box(228, -15, 925, 16, "#698340", 2, ink);
        p.line(231, 0, 790, 0, "#efe170", 4);
        tree(p, 514, 0, 293, f.t, true);
        tree(p, 598, 0, 206, f.t);
      },
      1,
    );
  }
  river(p, f, -166, 0);
  if (f.id === "hook") {
    for (let j = 0; j < 20; j++) {
      const k = ramp(f.u, 0.237 + 0.011 * Math.abs(j - 10), 0.363 + 0.011 * Math.abs(j - 10));
      p.group(-247 + 26 * j + 139 * k, -6 - 21 * sin((PI * j) / 20) - 199 * k * k, k * 4, 0.99, () =>
        wood(p, -13, 0, 25, 11, true),
      );
    }
    p.fade(range(f.u, 0.21, 0.31, 0.41, 0.53), () => {
      p.path("M-236 -165V-62Q-146 -4 -54 -53T79 -28Q144 -6 241 -61L246 -176Z", p.v(-165, -49, "#0a6ea2", "#33c8c0", "#c1fffb"));
      for (let a = -4; a <= 4; a++) p.oval(a * 44, -47 + sin(f.t * 12 + a) * 13, 40, 25, "#b6fffbbb");
      burst(p, 1, -29, f.t * 1.43, 219, "#efffff");
      p.glow(0, -29, 133, "#49ddff", 0.45);
    });
  }
}
export const cake: Place = {
  sky: (p, f) => horizon(p, f, "canyon", 0),
  distance: (p, f) => {
    p.group(f.cam.x * 0.41, f.cam.y * 0.21, 0, 1, () => {
      for (let i = 0; i < 18; i++) tree(p, -688 + i * 88, -181, 122 + rand(i) * 177, f.t, i % 3 === 0);
    });
    valley(p, f);
  },
  draw: (p, f) => {
    const { t, u, id } = f;
    for (const x of [-356, 444]) {
      beam(p, x, 0, x, wire(x) + 21, 12, true);
      wheel(p, x, wire(x), 12, t, "iron");
    }
    const route = new Path2D();
    for (let x = -356; x <= 444; x += 5) route.lineTo(x, wire(x));
    p.shade(route, null, ink, 4);
    p.shade(route, null, "#ead398", 1.6);
    if (id === "line") {
      const x = mix(-315, 321, ramp(u, 0.12, 0.65)),
        y = wire(x);
      wheel(p, x, y + 5, 9, -x / 9, "iron");
      p.line(x - 25, y - 37, x, y, ink);
      p.line(x + 25, y - 37, x, y, ink);
      for (let j = 0; j < 4; j++) p.oval(x - 18 + 12 * j, y - 34, 8, 8, "#fb9551", ink);
      wood(p, x - 26, y - 54, 52, 17, true);
      pin(p, f, "line", x, y);
    }
    masonry(p, 451, 0, 51, 195);
    p.path("M253 184 Q337 129 457 209", null, ink, 2.3);
    for (let j = 0; j < 14; j++) {
      const k = j / 14,
        x = 253 + 168 * k + 36 * k * k,
        y = 184 - 110 * k + 135 * k * k;
      p.poly(
        [
          [x, y],
          [x + 10, y - 2],
          [x + 7 + 3 * sin(t * 4 + j), y - 17],
        ],
        j % 3 ? "#d95140" : "#208686",
        ink,
        0.7,
      );
      if (!(j % 3)) {
        p.oval(x, y, 2, 3, "#fff3ae");
        p.glow(x, y, 24, "#ffaf44", 0.75);
      }
    }
    const applause = id === "land" ? range(u, 0.22, 0.35, 0.68, 0.85) : 0;
    player(p, t, "bride", 346, 1, 0.8, applause > 0.4 ? "clap" : f.idx >= 6 ? "worry" : "idle", true, -0.27);
    player(p, t, "groom", 410, 2, 0.81, applause > 0.4 ? "clap" : "wave", true);
    p.box(278, 0, 54, 65, "#ede0ba", 3, ink);
    p.box(272, 58, 73, 9, "#fbd296", 2, ink);
    tiles(p, 278, 27, 54, 12);
    const c = shot(f, "flip", 0.57, 0.79);
    if (f.idx <= 2) {
      sam(p, t, -317, 1, 0.89, id === "hook" ? "surprise" : "idle", false, 0.44);
      p.line(-323, 85, -300, 65, ink, 14);
      p.line(-323, 85, -300, 65, "#fad4a0", 10);
      icing(p, -252, 69, 1.01, f);
      p.oval(-292, 68, 7, 6, "#f9b779", ink, 1.2);
    } else if (f.idx < 6) sam(p, t, -314, 1, 0.8, id === "swing" && u < 0.21 ? "swing" : "point");
    if (id === "tilt") rehearsal(p, f);
    if (f.idx >= 3) {
      const x =
        mix(-240, -217, shot(f, "swing", 0.3, 0.57)) +
        mix(0, 377, shot(f, "brake", 0.66, 1)) +
        mix(0, 84, shot(f, "land", 0.01, 0.22));
      const a = range(f.idx + u, 3.76, 3.89, 4.39, 4.63) * sin(t * 5.7) * 0.154;
      if (id === "brake") p.line(-285, 87, x, wire(x) - 10, "#e9b869", 2.5);
      hanger(p, f, x, 1, a);
      if (id === "swing") pin(p, f, "swing", x, wire(x) - 6, 14);
      if (id === "flip") pin(p, f, "flip", x, wire(x) - 53);
      p.fade(c, () => {
        p.box(-372, 0, 67, 47, "#f7989d", 4, ink, 2);
        p.box(-364, 5, 51, 35, "#543045", 2, "#f9cc79");
        sugarCouple(p, -339, 7, t, 1.32);
        wood(p, -376, 44, 75, 7, true);
        p.path("M-342 53C-374 71 -372 38 -340 50C-311 72 -308 39 -339 52", "#dc4a40", ink);
      });
      if (id === "finish") {
        noghl(p, t, -340, 54, 0.96, u > 0.23 ? "sleep" : "happy");
        for (let j = 0; j < 3; j++) {
          const v = frac(t * 0.5 + j / 3);
          p.oval(-309 + v * 13, 81 + v * 32, 1 + v * 4, 1 + v * 4, "#f9f9e71a", "#f8ecc4", 0.7);
        }
      }
      if (id === "land") {
        p.fade(applause, () => {
          for (let j = 0; j < 78; j++) {
            const y = 178 - frac(rand(j) + t * 0.65) * 172;
            p.group(197 + rand(j + 50) * 228, y, t * 6 + j, 1, () => p.box(0, 0, 5, 2, j % 2 ? gold : "#ff6b5c"));
          }
        });
      }
    }
    if (id === "brake") pin(p, f, "brake", 451, 126);
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.43),
};
