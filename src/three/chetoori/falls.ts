import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { ink, gold, blue, Pen, steam } from "./pen";
import { cue, shot, range, pin, wood, lamp, beam, belt, wheel, trail, pulse, burst, drifting, type Place } from "./place";
import { tree, horizon, fir, river } from "./landscape";
import { book, library, footprint, brassFan, clock } from "./press";
import { sam, noghl } from "./ensemble";
const { sin, cos } = Math;
export const afterDark = (f: Frame) => 1 - shot(f, "cave", 0.02, 0.21) + shot(f, "stamp", 0, 0.14);
function cataract(p: Pen, f: Frame, n: number) {
  const t = f.t;
  p.path(
    "M-91 454Q181 462 215 396Q241 326 236 -144L137 -144L129 426L-91 426Z",
    p.h(123, 241, "#094562", "#166a86", "#37c2cf", "#98f6db"),
    "#044558",
    2,
  );
  p.fade(n * 0.56, () => p.path("M-91 454Q181 462 215 396Q241 326 236 -144L137 -144L129 426L-91 426Z", "#143458"));
  for (let i = 0; i < 80; i++) {
    const k = rand(i),
      x = 136 + 104 * k,
      y = 459 - Math.pow(frac(t * 0.8 + rand(i + 491)), 1.44) * 660;
    p.fade(0.2 + rand(i + 7) * 0.65, () =>
      p.path(
        `M${x - 4} ${y}q${sin(8 * t + i) * 6} -32 3 ${-22 - 110 * rand(i + 31)}`,
        null,
        i % 4 ? "#befff7" : "#157aa1",
        1 + rand(i) * 3,
      ),
    );
  }
  for (let i = 0; i < 25; i++) {
    const q = frac(t * 0.8 + rand(i)),
      x = -90 + 300 * q;
    p.path(
      `M${x - 39} ${451 - 57 * q ** 6}q40 ${3 - q ** 6 * 34} 47 ${4 - q ** 6 * 57}`,
      null,
      i % 2 ? "#aefeff" : "#4ee5eb",
      2.5,
    );
  }
  for (let j = 0; j < 21; j++) {
    let x = 132 + j * 6;
    p.oval(x, -116 + 6 * sin(8 * t + j), 22, 20 + 6 * sin(t * 11 - j), "#c1fff6db");
  }
  burst(p, 197, -114, t * 1.7, 148, "#deffffda");
  p.glow(185, -90, 138, "#adfaff", 0.45);
}
const cliff =
  "M-1450 423L-448 423L-402 440L135 433L154 406L132 372L150 305L126 245L139 193L117 124L143 55L118 11L141 -72L108 -129L210 -259L-1450 -291Z";
export function crag(p: Pen, f: Frame) {
  const n = afterDark(f);
  p.path(cliff, p.grad(-442, 48, 141, 289, "#172039", "#393448", "#53606b"), "#102435", 4);
  p.clip(cliff, () => {
    for (let j = 0; j < 15; j++) {
      const h = 453 - j * 53;
      for (let i = -6; i < 4; i++) {
        const x = i * 93 + (j % 2 ? 48 : 0),
          y = h - 25 * rand(i + 14 * j);
        p.poly(
          [
            [x, y],
            [x + 78, y + 7],
            [x + 107, y - 19],
            [x + 65, y - 56],
            [x + 9, y - 61],
            [x - 11, y - 42],
          ],
          p.v(y - 54, y + 7, "#2322368f", (i + j) % 3 ? "#8b7b787a" : "#67737d8a"),
          "#17182a55",
          1.3,
        );
        p.line(x, y, x + 72, y + 6, "#d4b68e4c", 1.6);
      }
    }
    p.flecks(-512, -142, 660, 575, 930, 3);
    p.fade(n * 0.74, () => p.box(-900, -220, 1200, 820, "#0c1932"));
  });
  p.path(
    "M-606 413L-437 411L-355 427L-147 425L-83 433L-95 445L-393 450L-431 431L-606 437Z",
    p.v(400, 458, "#0e2930", "#357256", "#84aa63"),
    ink,
    2,
  );
  for (let i = 0; i < 39; i++) {
    const x = -166 + 285 * rand(i),
      y = 426 - rand(i + 18) * 76;
    p.path(`M${x} 427q-12 -18 3 ${y - 427}`, null, "#163731", 3);
    p.oval(x + 3, y, 4, 8, i % 2 ? "#367650" : "#567451", ink, 0.7, i);
  }
}
function room(p: Pen, f: Frame, light: number) {
  const { t, id, u } = f;
  const wind = shot(f, "cave", 0.68, 0.78) * (1 - shot(f, "glass", 0.05, 0.26)),
    pane = shot(f, "glass", 0.08, 0.27);
  const opening = "M-342 -9L-342 147Q-312 215 -206 223L-71 223Q85 226 140 177L145 -4Z";
  p.path(opening, p.v(0, 231, "#3d2232", "#6e3732", "#181628"), "#110f24", 9);
  p.clip(opening, () => {
    for (let a = -330; a < 143; a += 23) p.box(a, -7, 22, 242, p.h(a, a + 23, "#321c29", "#6c3a32"), 0, "#2a1921", 0.9);
    for (let j = 0; j < 4; j++) wood(p, -352, 190 + j * 13, 525, 12, j === 0);
    library(p, -219, 10, 101, 150, light);
    library(p, -90, 10, 118, 150, light);
    wood(p, -351, -5, 507, 14, true);
    for (let j = 0; j < 11; j++) p.line(-332 + j * 47, 2, -327 + j * 47, 8, ink, 1);
    p.glow(-75, 97, 186, "#ff8b38", 0.44 * light);
    p.line(-61, 221, -61, 171, ink, 2);
    lamp(p, -61, 164, 0.74, t, light);
    p.line(74, 204, 74, 164, ink, 2);
    lamp(p, 74, 159, 1.05, t, light);
    for (const a of [-179, -53]) beam(p, a, 8, a, 57, 9);
    wood(p, -196, 53, 162, 10, true);
    wood(p, -195, 38, 160, 12);
    p.oval(-90, 44, 3, 3, gold);
    const papers = id === "pages" || id === "finish";
    if (!papers) book(p, -105, 64, 0.78, t);
    if (id === "pages") {
      book(p, -105, 64, 1.15, t, ramp(f.u, 0.12, 0.27), range(f.u, 0.24, 0.31, 0.8, 1));
      steam(p, -90, 97, t * 0.41, 17, 132, "#e3f7ff6a");
    }
    if (id === "finish") {
      const mark = ramp(f.u, 0.25, 0.32);
      book(p, -113, 63, 0.81, t, 0, 0, 1);
      noghl(p, t, -115, 98, 0.94, f.u > 0.72 ? "sleep" : "happy", false, -0.62);
      p.group(-108, 101 + 20 * (1 - mark), 0, 1, () => {
        p.oval(0, 0, 7.2, 5.4, "#fff3d4", ink, 1.4);
      });
      p.fade(mark, () => footprint(p, -102, 91, 0.76));
      pulse(p, -100, 92, ramp(f.u, 0.31, 0.435), 30);
    } else if (id === "pages") sam(p, t, -9, 9, 0.76, "surprise", true, -0.77);
    if (id === "cave" || id === "glass") {
      sam(
        p,
        t,
        id === "glass" ? mix(70, -57, ramp(u, 0.32, 0.71)) : mix(-195, -60, ramp(u, 0.29, 0.69)),
        9,
        0.78,
        id === "glass"
          ? u > 0.65
            ? "surprise"
            : u > 0.28
              ? "walk"
              : "swing"
          : wind > 0.4
            ? "surprise"
            : u < 0.68
              ? "walk"
              : "idle",
        false,
        wind > 0.1 ? 1 : -0.42,
        wind,
      );
      if (id === "cave") noghl(p, t, 5, 9, 0.95, wind > 0.4 ? "walk" : "idle", false, 0.8);
    }
    if (id === "lift" || id === "wheel") sam(p, t, -184, 9, 0.72, id === "lift" && u < 0.6 ? "swing" : "point", true, 1);
    if (id === "glass") {
      const a = cue(f, "glass", 17, 1.1);
      p.box(-312, 8, 451, 16 * a, "#46cdcbb2");
      p.line(-308, 8 + 16 * a, 135, 8 + 16 * a, "#c9ffff", 1.8);
      if (a > 0.18) burst(p, -54, 16, 2 * t, 46, "#84e9f8");
    }
    p.fade(wind, () => {
      for (let i = 0; i < 75; i++) {
        const a = frac(t * 1.42 + rand(i)),
          x = 156 - 325 * a,
          y = 201 * rand(6 + i) - 99 * a * a;
        p.line(x, y, x - 9, y - a * 8, "#a3ebffbf", 2);
      }
    });
  });
  p.fade(pane, () => {
    p.box(112, 6, 24, 185, p.h(112, 136, "#78d9e85e", "#aee6f9af", "#40758eae"), 2, "#f9d090", 3);
    for (const y of [6, 61, 126, 185]) p.box(106, y, 35, 6, gold, 1, ink, 1.4);
    for (let i = 0; i < 19; i++) {
      const u = frac(t * 0.55 + rand(i + 3)),
        x = 114 + rand(i) * 22;
      p.oval(x, 181 - 167 * u, 1.6, 3, "#fffcc9");
    }
  });
  const gutter = shot(f, "gutter", 0.51, 0.79);
  p.fade(gutter, () => p.path("M-291 46V-19L148 -70", null, "#10263d", 18));
  if (id === "gutter" || id === "pages") {
    const a = id === "pages" ? 1 : range(f.u, 0.03, 0.35, 1, 1.2);
    trail(
      p,
      [
        [-136, 404],
        [-183, 339],
        [-163, 280],
        [-240, 217],
        [-278, 200],
        [-291, 150],
        [-291, 42],
      ],
      t,
      a,
    );
  }
  if (gutter > 0)
    trail(
      p,
      [
        [-291, 42],
        [-291, -19],
        [147, -70],
        [163, -104],
      ],
      t,
      gutter,
      blue,
      5,
    );
}
function bookLift(p: Pen, f: Frame) {
  const { id, t, u } = f;
  const shaft = shot(f, "lift", 0.32, 0.48),
    b = id === "stamp" ? 1 - range(u, 0.31, 0.437, 0.46, 0.59) : shot(f, "lift", 0.65, 0.91);
  const base = 27 + 411 * b;
  if (shot(f, "lift", 0.0, 0.07) > 0) {
    for (const x of [-376, -338]) beam(p, x, 7, x, 442, 6);
    for (let j = 0; j < 24; j++) wood(p, -380, 8 + 18 * j, 46, 8, true);
  }
  p.fade(shaft, () => {
    p.box(-310, 10, 82, 445, "#191b2a", 1, "#96512a", 4);
    p.box(-315, 434, 91, 14, "#432227", 2, "#f8cb74", 2);
    beam(p, -321, 441, -321, 572);
    beam(p, -328, 566, -208, 566);
    beam(p, -321, 524, -287, 565);
    p.line(-271, 552, -271, base + 55, "#e4b372", 3);
    wheel(p, -271, 554, 16, b * 38, "iron");
    p.line(-254, 552, -221, 186, "#dbaf6c", 2.7);
    p.line(-221, 186, -221, 113, "#dbaf6c", 2.7);
    p.line(-221, 113, -198, 76, gold, 3);
    p.oval(-190, 75, 7, 7, "#ab3527", ink);
    for (const s of [-1, 1]) p.line(-271, base + 55, -271 + s * 31, base + 6, "#ffda91", 2);
    p.box(-304, base, 65, 21, "#743427", 1, ink);
    for (let j = 0; j < 3; j++) wood(p, -305, base + j * 7, 67, 7, j === 2);
    if (id !== "stamp" || u > 0.44)
      book(
        p,
        -273,
        base + 20,
        0.81,
        t,
        id === "stamp" ? ramp(u, 0.6, 0.77) * 0.51 : 0,
        0,
        id === "stamp" ? ramp(u, 0.66, 0.72) : 0,
      );
    if (id === "stamp") {
      sam(p, t, -185, 441, 0.72, u > 0.66 ? "surprise" : "point", true, -0.8);
      p.glow(-267, 490, 88, "#ef9b27", 0.46);
    }
  });
}
export const falls: Place = {
  sky: (p, f) => horizon(p, f, "spring", afterDark(f)),
  distance: (p, f) => {
    const n = afterDark(f);
    p.group(f.cam.x * 0.4, f.cam.y * 0.24, 0, 1, () => {
      for (let i = 0; i < 22; i++) fir(p, 332 + i * 42, -130, 255 + rand(i) * 257, false, n > 0.5);
      for (let i = 0; i < 9; i++) fir(p, -654 + i * 71, 292, 202 + rand(40 + i) * 187, false, n > 0.5);
    });
    p.fade(n * 0.5, () => p.box(-1544, -1000, 3100, 2230, "#051933"));
  },
  draw: (p, f) => {
    const { t, id, u } = f,
      n = afterDark(f),
      hook = id === "hook",
      light = hook ? ramp(u, 0.15, 0.31) : 1;
    crag(p, f);
    cataract(p, f, n);
    if (!hook) {
      p.fade(1 - shot(f, "cave", 0.04, 0.3), () => {
        lamp(p, 158, 121, 1, t);
        p.glow(155, 113, 62, "#ffdb5b");
      });
      room(p, f, shot(f, "cave", 0.25, 0.48));
      const vent = shot(f, "pages", 0.65, 0.95),
        moving = shot(f, "wheel", 0.16, 0.45);
      p.fade(vent, () => {
        for (const x of [-185, 36]) {
          p.box(x - 13, 192, 26, 291, p.h(x - 13, x + 13, "#445264", "#172531", "#6d7978"), 1, "#142236", 2);
          p.box(x - 21, 479, 42, 12, "#4f7982", 1, ink);
          for (let j = 0; j < 4; j++) p.line(x - 12, 465 + 4 * j, x + 12, 465 + 4 * j, "#ffb965", 1);
        }
        if ((id === "pages" || id === "wheel") && f.phase("pages") > 0.91) {
          trail(
            p,
            [
              [-185, 513],
              [-185, 188],
              [-164, 169],
            ],
            t,
            1,
            "#a7faff",
            2.5,
          );
          trail(
            p,
            [
              [-5, 166],
              [36, 195],
              [36, 504],
            ],
            t,
            1,
            "#fdc665",
            3.3,
          );
        }
      });
      if (moving > 0) {
        wheel(p, 190, -63, 78 * moving, t * 2.35, "paddle");
        p.fade(shot(f, "wheel", 0.51, 0.68), () => {
          belt(p, [189, -63], [75, 186], 10, t);
          belt(p, [75, 186], [36, 191], 10, t);
          brassFan(p, 36, 191, 22, 14 * t);
        });
        p.fade(shot(f, "lift", 0.5, 0.7), () => belt(p, [36, 191], [-220, 186], 8, t));
      }
      bookLift(p, f);
    } else {
      p.box(-311, 432, 94, 15, "#5a332c", 3, ink);
      p.box(-304, 441, 78, 10, "#211627");
      p.box(-300, 446, 60, 23, "#492a2d", 2, ink);
      const release = ramp(u, 0.52, 0.76);
      wood(p, -303, 418 + 39 * release, 73, 9, true);
      p.fade(release, () => book(p, -269, 428 + 39 * release, 1.1, t, ramp(u, 0.73, 0.92) * 0.55));
      p.fade(light, () => {
        p.glow(157, 119, 141, "#ff8c17");
        p.glow(155, 113, 62, "#ffdb5b");
        lamp(p, 158, 121, 1.24, t, 0.87);
        p.glow(-262, 448, 92, "#e4932f", 0.59);
      });
      wood(p, -355, 439, 8, 57);
      clock(p, -352, 489, 19, 43200 + u * 61, true);
    }
    river(p, f, -122, n, false);
    if (!hook && id !== "finish") {
      pin(p, f, "glass", 128, 100, 23);
      pin(p, f, "gutter", -290, 50);
      pin(p, f, "wheel", 190, -63, 67);
      pin(p, f, "lift", -271, 92);
      pin(p, f, "cave", -64, 116);
      pin(p, f, "stamp", -269, 433);
    }
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.43),
};
