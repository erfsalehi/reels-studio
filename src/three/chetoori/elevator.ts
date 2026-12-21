import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, blue, type Pt } from "./pen";
import { pin, wood, lamp, beam, belt, wheel, trail, pulse, burst, drifting, shot, range, type Place } from "./place";
import { skyline, horizon, tree, bank } from "./landscape";
import { tiles, masonry, cypress } from "./town";
import { sam, noghl, player } from "./ensemble";
const { sin, cos, PI } = Math;
function fruit(p: Pen, x: number, y: number, k = 1, a = 0) {
  p.group(x, y, a, k, () => {
    p.oval(0, 0, 25, 20, p.grad(-4, -18, 9, 20, "#0c4128", "#389439", "#a3db55"), "#233323", 1.3);
    for (let j = -2; j < 3; j++) {
      const u = j * 6;
      p.path(`M${u} 16 Q${u * 1.76} 9 ${u * 1.61} -2 T${u} -16`, null, "#116330", 2.5);
    }
    p.oval(-10, 10, 5, 2, "#f8ffae8c", undefined, 0, 0.49);
    p.path("M1 19Q-2 26 6 24", null, "#405523", 2);
  });
}
function goat(p: Pen, x: number, y: number, t: number, k: number) {
  p.group(x, y, 0, k, () => {
    for (let i = 0; i < 4; i++) {
      const a = i > 1 ? 18 : -20;
      const m = i % 2 ? 7 : -6;
      beam(p, a, 30, a + m, 0, 5);
    }
    p.oval(0, 35, 31, 16, "#ffebc5", ink, 1.3);
    p.oval(-28, 44, 5, 10, "#fff8df", ink, 0.8, sin(t * 7));
    p.group(22, 39, 0.32 * sin(t * 4.5 + x), 1, () => {
      p.line(-2, -4, 8, 22, ink, 18);
      p.line(-2, -4, 8, 22, "#cc8155", 15);
      p.path("M5 26Q-1 35 -7 33Q-4 39 10 29M12 30Q8 38 3 39Q13 42 17 26", gold, ink, 1.8);
      p.oval(14, 22, 15, 12, "#f8ddb7", ink, 1.6);
      p.oval(23, 16, 10, 6, "#d59679", ink, 1.4);
      p.oval(24, 18, 1.5, 1.3, ink);
      p.oval(2, 23, 8, 4, "#9f4528", ink, 1.2, 0.46);
      p.oval(14, 22, 3.8, 4.6, ink);
      p.oval(15, 24, 1.2, 1.3, "white");
      p.poly(
        [
          [17, 10],
          [22, 3],
          [24, 12],
        ],
        "#ffe6c3",
        ink,
      );
      p.line(-3, 6, 13, 3, "#ae3837", 3);
      p.oval(12, 1, 4, 4, gold, ink);
    });
  });
}
function house(p: Pen, x: number, y: number, k: number, n: number, t: number) {
  p.group(
    x,
    y,
    0,
    k,
    () => {
      masonry(p, 0, 0, 174, 109);
      p.box(61, 1, 41, 82, "#164753", 18, "#633038", 3);
      p.box(62, 1, 39, 41, "#164753");
      p.line(82, 0, 82, 73, "#080f2b", 1.4);
      for (let j of [16, 117]) {
        p.box(j, 24, 36, 49, p.v(25, 75, "#34939a", "#173e5a"), 13, "#5e282d", 2);
        p.line(j + 18, 26, j + 18, 72, "#dcb376", 2);
        p.line(j, 53, j + 36, 53, "#dcb376", 2);
        wood(p, j - 6, 19, 48, 7, true);
        for (let i = 0; i < 5; i++) p.star(j + 4 + i * 7, 29, 5, i % 2 ? "#e34539" : gold, 6);
      }
      p.box(-5, 96, 185, 18, n % 2 ? "#217779" : "#ad4532", 3, ink);
      tiles(p, -4, 99, 181, 13);
      wood(p, -11, 110, 197, 9, true);
      if (n % 2) lamp(p, 54, 94, 0.53, t);
      else {
        p.box(129, 120, 18, 24, "#b66644", 2, ink);
        wood(p, 125, 141, 25, 4);
      }
    },
    k,
  );
}
function town(p: Pen, f: Frame) {
  const cliff = "M1070 0H82V74L109 115L87 178L128 232L96 310L129 369L102 402L124 492L150 542H1070Z";
  p.path(cliff, p.h(87, 546, "#753e38", "#c47844", "#673336"), ink, 3);
  p.clip(cliff, () => {
    for (let i = 0; i < 25; i++) {
      const h = i * 23;
      p.path(`M79 ${h}q86 -7 396 25t495 -12`, null, i % 2 ? "#ffdb7256" : "#32152c63", 5 + rand(i) * 5);
    }
    p.flecks(62, 0, 612, 577, 612, 3);
  });
  for (let i = 0; i < 5; i++) {
    const y = 79 + i * 106;
    wood(p, 80, y, 529, 11, true);
    for (let j = 0; j < 20; j++) p.box(75 + j * 12, y + 4.9 * j, 16, 7, "#ffcb71", 1, "#5b3324", 1);
    house(p, 119, y + 11, 0.8, i, f.t);
    house(p, 279, y + 11, 0.79, i + 1, f.t);
    cypress(p, 268, y + 12, 98);
  }
  tree(p, -428, 0, 345, f.t, true);
  tree(p, -497, 0, 252, f.t);
  for (let i = 0; i < 5; i++) {
    p.box(119 + i * 36, -4, 31, 27, "#935c2e", 2, ink);
    for (let j = -1; j < 2; j++) p.oval(134 + i * 36 + j * 7, 25 + 4 * (1 - j * j), 5, 14, "#3f8e4a", ink, 0.9, j * -0.63);
  }
}
function market(p: Pen, f: Frame) {
  for (const x of [-290, -132]) beam(p, x, 5, x, 166, 10);
  for (let j = 0; j < 11; j++) {
    const x = -303 + j * 17;
    p.path(`M${x} 165h17v-25q-8 -14 -17 0Z`, j % 2 ? "#ffdc84" : "#ab2a32", ink, 1.2);
  }
  wood(p, -304, 164, 190, 9, true);
  player(p, f.t, "gramps", -217, 0, 0.79, f.idx === 0 ? "hand" : f.idx === 3 ? "worry" : "idle", false, -0.38);
  p.box(-288, 0, 154, 53, "#a84b35", 3, ink, 2);
  wood(p, -298, 48, 174, 9, true);
  tiles(p, -289, 36, 154, 12);
  for (let i = 0; i < 5; i++) fruit(p, -270 + i * 29, 68, 0.59, i * 0.16);
  if (f.id === "hook" || (f.id === "basket" && f.u < 0.41)) {
    const u = shot(f, "basket", 0.2, 0.42);
    wood(p, -172, 3, 63, 12, true);
    p.oval(-139, 14, 30, 3, "#320d266e");
    fruit(p, mix(-139, -60, u), mix(36, 33, u) + 45 * sin(u * PI), 1.16 - u * 0.38, 0.44 * u);
  }
}
function carriage(p: Pen, x: number, y: number, tank: number, fill: number, rocks: number, melons: number) {
  p.group(x, y, 0, 1, () => {
    p.line(-46, 36, 0, 90, ink, 3);
    p.line(46, 36, 0, 90, ink, 3);
    p.box(-47, 0, 95, 41, "#723326", 1, ink, 1.8);
    for (let i = 0; i < 4; i++) wood(p, -47, 3 + i * 8, 95, 8, i === 3);
    if (tank > 0) {
      p.box(-41, 5, 82, 56, "#122e44", 4, gold, 3);
      p.box(-38, 9, 76, 45 * fill, p.v(9, 53, "#00669f", "#35f7fa"), 1);
      for (let i = 0; i < 6; i++) p.line(-38, 14 + 7 * i, -29, 14 + 7 * i, gold, 1);
      p.line(-38, 9 + 45 * fill, 38, 9 + 45 * fill, "#e2ffff", 1.3);
      p.box(-24, 58, 48, 4, "#006973", 1, ink);
    }
    if (rocks > 0)
      for (let i = 0; i < 12 * rocks; i++) {
        const a = -33 + 21 * (i % 4);
        p.oval(a, 31 + Math.floor(i / 4) * 9, 11, 7, i % 2 ? "#635865" : "#a69882", ink, 0.9);
      }
    if (melons > 0)
      for (let i = 0; i < melons; i++) fruit(p, melons === 1 ? 0 : i === 2 ? 0 : i ? 18 : -18, i === 2 ? 49 : 29, 0.76);
    if (!tank) wood(p, -51, 9, 102, 9, true);
  });
}
function motion(f: Frame) {
  const { u, id } = f;
  let progress = 0,
    ratio = 0;
  if (id === "basket") progress = 1 - ramp(u, 0.04, 0.32) + 0.37 * ramp(u, 0.52, 0.78);
  if (id === "pair") progress = 0.37 + 0.23 * ramp(u, 0.31, 0.52) - 0.6 * ramp(u, 0.61, 0.88);
  if (id === "rock") progress = range(u, 0.21, 0.42, 0.46, 0.53) + range(u, 0.54, 0.6, 0.62, 0.68);
  if (id === "tank") {
    progress = ramp(u, 0.61, 0.974);
    ratio = ramp(u, 0.35, 0.59);
  }
  if (id === "garden") {
    progress = 1 - ramp(u, 0.45, 0.68);
    ratio = 1 - ramp(u, 0.08, 0.32);
  }
  return { progress, ratio };
}
function receipt(p: Pen, x: number, y: number, t: number, k: number) {
  p.group(x, y, 0.04 * sin(t * 4), k, () => {
    p.box(-49, -45, 98, 90, "#fff1c9", 2, "#703929", 1.8);
    for (let j = 0; j < 6; j++) p.line(-39, -30 + j * 12, 39, -30 + j * 12, "#af7949", 1.1);
    fruit(p, -22, 13, 0.54);
    const v = ramp(t, 0.19, 0.33);
    p.line(-40, -31, -40 + 81 * v, -31 + 65 * v, "#da3631", 4);
    p.fade(ramp(t, 0.31, 0.45), () => {
      p.star(17, -10, 21, "#208763", 10);
      p.path("M6 -11L14 -19L29 0", null, "#fffad3", 4);
    });
  });
}
export const elevator: Place = {
  sky: (p, f) => horizon(p, f, "canyon"),
  distance: (p, f) => {
    p.group(0.52 * f.cam.x, 0.24 * f.cam.y, 0, 1, () => skyline(p, f, 0, 0.19));
    bank(p, f, 0, "sand");
    town(p, f);
  },
  draw: (p, f) => {
    const { t, id, u, phase: b } = f;
    market(p, f);
    wood(p, 83, 502, 287, 12, true);
    const { progress, ratio } = motion(f);
    const a = 6 + progress * 488,
      b2 = 494 - progress * 488;
    if (f.idx > 0 && f.idx < 7) {
      beam(p, 111, 496, 111, 665, 16);
      wood(p, -87, 659, 227, 14, true);
      beam(p, 97, 617, 50, 665, 8);
      for (const z of [-36, 36]) {
        beam(p, z, 665, z, 633, 7);
        wheel(p, z, 634, 24, progress * 21, "iron");
      }
      p.line(-36, 657, 36, 657, "#fdd499", 3);
      p.line(-60, a + 85, -60, 634, "#f3bf83", 4);
      if (f.idx < 7) carriage(p, -60, a, 0, 0, 0, f.idx === 6 && u > 0.65 ? 3 : f.idx === 1 && u < 0.41 ? 0 : 1);
      if (f.idx >= 2) {
        p.line(60, 634, 60, b2 + 90, "#f3bf83", 4);
        carriage(
          p,
          60,
          b2,
          shot(f, "tank", 0.06, 0.22),
          ratio,
          id === "rock" ? range(u, 0.1, 0.24, 0.46, 0.54) + range(u, 0.56, 0.63, 0.66, 0.72) : 0,
          0,
        );
      }
      if (id === "pair") {
        for (const side of [-1, 1])
          trail(
            p,
            [
              [side * 60 - 33, side < 0 ? a + 58 : b2 + 54],
              [side * 60 - 33, side < 0 ? a - 58 : b2 + 128],
            ],
            t,
            1,
            side < 0 ? "#fa8c42" : blue,
            4,
          );
      }
    }
    if (f.idx < 4) sam(p, t, 144, 518, 0.62, id === "basket" ? "pour" : "point", true, -0.86);
    if (id === "hook") {
      p.fade(range(u, 0.46, 0.63, 0.97, 1.3), () =>
        trail(
          p,
          [
            [28, 20],
            [28, 589],
          ],
          t,
          ramp(u, 0.52, 0.9),
          gold,
          5,
        ),
      );
    }
    if (id === "rock" || (id === "spring" && u < 0.46)) {
      const count = Math.floor(shot(f, "rock", 0.42, 0.83) * 56);
      for (let i = 0; i < count; i++) {
        const x = -143 + (1 - i / 61) * (rand(i) * 154 - 77),
          y = 8 + 1.79 * i;
        p.oval(x, y, 15, 10, i % 2 ? "#5c5260" : "#b9a489", ink, 1.5, rand(i + 5) * 0.8);
      }
      if (id === "rock" && u < 0.4)
        for (let i = 0; i < 7; i++) {
          const v = ramp(u, 0.03 + i * 0.021, 0.16 + i * 0.021);
          p.oval(mix(123, 63, v), mix(554, 531, v) + 45 * sin(v * PI), 10, 7, "#736674", ink);
        }
    }
    if (f.idx >= 4) {
      p.path("M257 512H430V626Q310 658 257 605Z", p.h(264, 416, "#6d4031", "#a45c3d"), ink, 2);
      p.box(72, 583, 295, 19, "#542d2d", 3, ink, 2);
      p.box(72, 591, 294, 9, "#009cbb", 1);
      p.oval(332, 610, 54, 21, "#0e94b4", "#55eeee", 2);
      for (let i = 0; i < 25; i++) {
        const x = 85 + frac(rand(i) - 0.41 * t) * 268;
        p.line(x, 597, x + 8, 598, "#ceffff", 1.4);
      }
      for (let i = 0; i < 5; i++)
        p.oval(330, 610, 5 + 46 * frac(t * 0.5 + i * 0.2), 2 + 14 * frac(t * 0.5 + i * 0.2), "#fff0", "#99f6fa88", 0.86);
      if (id === "tank")
        p.fade(range(u, 0.25, 0.4, 0.54, 0.62), () => {
          p.path("M85 595Q60 594 60 552", null, blue, 8);
          burst(p, 59, 556, t * 2, 36, blue);
        });
      if (id === "spring")
        trail(
          p,
          [
            [345, 612],
            [286, 603],
            [239, 596],
            [119, 596],
          ],
          t,
          ramp(u, 0.42, 0.91),
          blue,
          2.7,
        );
      if (id === "garden")
        trail(
          p,
          [
            [79, 18],
            [95, -7],
            [305, -7],
          ],
          t,
          ramp(u, 0.06, 0.36),
          blue,
          6,
        );
    }
    if (f.idx >= 4) sam(p, t, 168, 518, 0.62, id === "tank" ? "pour" : "happy", true, -0.67);
    if (id === "finish") {
      receipt(p, -143, 101, u, 1 - ramp(u, 0.57, 0.72));
      p.fade(ramp(u, 0.58, 0.72), () => {
        goat(p, -70, 0, t, 0.96);
        goat(p, 4, 0, t + 0.65, 0.7);
        p.oval(-21, 6, 16, 4, ink);
        wood(p, -37, 4, 32, 14, true);
        p.path("M-39 16Q-23 -1 -4 16", null, "#b6d83d", 4);
      });
    }
    pin(p, f, "pair", 60, b2 + 22, 43);
    pin(p, f, "rock", 60, b2 + 35);
    pin(p, f, "tank", 60, b2 + 36, 51);
    pin(p, f, "garden", 193, 18);
    pin(p, f, "spring", 209, 600);
    pin(p, f, "basket", -60, a + 36);
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.43),
};
