import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, blue, type Pt } from "./pen";
import { range, pin, wood, lamp, beam, trail, pulse, burst, drifting, type Place } from "./place";
import { horizon, fir, river, bank } from "./landscape";
import { clock } from "./press";
import { player } from "./ensemble";
import { rolling, track, run, endPosition, trainCar, side, railPoint, cars, spacing, joinX } from "./rail";
const { sin, cos, PI } = Math;
const mountain =
  "M-361 -52L-329 96L-281 164L-230 299L-176 362L-135 470L-92 434L-40 494L17 440L51 383L112 316L179 286L238 145L269 32L307 -54Z";
function peak(p: Pen, opacity = 1) {
  p.fade(opacity, () => {
    p.path(mountain, p.grad(-204, 56, 97, 419, "#263546", "#4c5362", "#76646b", "#a57e69"), ink, 4);
    p.clip(mountain, () => {
      for (let j = 0; j < 68; j++) {
        const a = rand(j) * 699 - 390,
          y = rand(j + 40) * 513;
        p.poly(
          [
            [a, y],
            [a + 62, y + 25],
            [a + 30, y - 37],
            [a + 1, y - 59],
            [a - 38, y - 52],
          ],
          j % 3 ? "#dbc69b1c" : "#07193139",
          "#1f273027",
          1.3,
        );
      }
      for (let i = 0; i < 42; i++) {
        const x = i * 18 - 363,
          y = 402 - rand(i) * 102;
        p.poly(
          [
            [x, 520],
            [x + 65, 496],
            [x + 2, y + 22],
            [x - 11, y + 49],
            [x - 33, y],
          ],
          i % 2 ? "#b6cade" : "#edf7ff",
        );
      }
      p.flecks(-338, -12, 611, 400, 933, 3.8);
      p.box(-440, -40, 880, 380, p.v(-22, 353, "#11192cb5", "#171a3000"));
    });
  });
}
function terminal(p: Pen, x: number, y: number, t: number) {
  p.group(x, y, 0, 1, () => {
    p.box(-71, 0, 142, 99, p.h(-64, 52, "#8d4435", "#da7550"), 2, ink);
    for (let i = -1; i <= 1; i++) {
      p.box(40 * i - 16, 9, 32, 63, "#18354b", 13, gold, 2);
      p.box(40 * i - 11, 13, 22, 44, p.v(12, 56, "#c98235", "#fff891"), 2);
      p.line(i * 40, 8, i * 40, 61, "#59282a", 2);
    }
    p.poly(
      [
        [-95, 92],
        [0, 139],
        [97, 92],
      ],
      "#60303c",
      ink,
      3,
    );
    p.path("M-91 98L-3 141L91 98", null, "#f8f6df", 10);
    clock(p, 0, 106, 25, 32100 + t * 7, true);
    lamp(p, 60, 90, 0.52, t);
    p.box(43, 138, 20, 22, "#6b4035", 1, ink);
    wood(p, -86, 0, 172, 8);
  });
}
function trestle(p: Pen, a: number, b: number, y: number) {
  for (let x = a + 11; x < b - 10; x += 63) {
    p.box(x - 7, -50, 15, y + 50, p.h(x - 8, x + 9, "#27213a", "#9b604b", "#32243a"), 0, ink);
    p.line(x - 25, y - 9, x, y - 37, "#4f2e32", 8);
    p.line(x + 25, y - 9, x, y - 37, "#824634", 8);
  }
  p.box(a, y - 14, b - a, 14, "#7f4030", 1, ink);
  for (let i = a; i < b; i += 15) p.box(i, y - 6, 9, 6, "#d28b52", 0, ink, 0.8);
  p.line(a, y, b, y, "#214456", 4);
  p.line(a, y + 2, b, y + 2, "#fcd2a2", 1.5);
}
function bridge(p: Pen, t: number, hidden = false) {
  if (hidden) {
    for (const [x, y] of [
      [-126, 42],
      [-12, 223],
    ]) {
      p.path(`M${x - 46} ${y}v30a46 46 0 0 0 92 0v-30Z`, "#151526", "#ad8465", 11);
      for (let i = 0; i < 11; i++) p.group(x, y + 30, (i * PI) / 10, 1, () => p.line(41, 0, 51, 0, "#492f37", 1.7));
      lamp(p, x + 36, y + 61, 0.36, t);
    }
  }
  trestle(p, -1230, -70, 42);
  trestle(p, -70, 984, 223);
}
function straight(p: Pen, f: Frame) {
  const slope = 181 / 761,
    angle = Math.atan(slope);
  const line = ramp(f.phase("valley"), 0.6, 0.89);
  if (line > 0)
    p.group(-381, 43, angle, 1, () => {
      const length = 783 * line;
      wood(p, 0, -12, length, 9);
      for (let i = 1; i < length; i += 16) p.box(i, -6, 9, 6, "#ab6a34", 0, ink);
      p.line(0, 0, length, 0, gold, 3.5);
      if (f.id === "steep") {
        const travel = mix(40, 323, ramp(f.u, 0.0, 0.27));
        p.group(travel, 0, 0, 1, () => trainCar(p, f.t, f.t * 60, 0, 1));
        for (let j = 1; j < 5; j++) p.group(travel - 84 * j, 0, 0, 1, () => trainCar(p, f.t, f.t * 60, j, 1));
        if (f.u > 0.24) burst(p, travel - 14, 4, f.t * 4, 32, gold);
      }
    });
  if (f.id === "steep") {
    const k = ramp(f.u, 0.56, 0.92);
    p.fade(k, () => {
      p.poly(
        [
          [-485, 42],
          [394, 42],
          [394, 225],
        ],
        "#ffbd5b2e",
        gold,
        2.4,
      );
      trail(
        p,
        [
          [-465, 42],
          [394, 223],
        ],
        f.t,
        k,
        gold,
        2.6,
      );
    });
  }
}
function routeMap(p: Pen, f: Frame) {
  const t = f.t,
    u = f.u;
  p.box(-494, -161, 990, 623, p.v(-150, 424, "#448074", "#9eb752"), 45, ink);
  for (let i = 0; i < 60; i++) p.oval(rand(i) * 860 - 430, rand(i + 61) * 536 - 118, 8 + rand(i + 77) * 12, 8, "#09484845");
  p.path("M153 -110Q98 -10 178 79Q261 110 223 280Q237 384 444 399V-120Z", p.h(116, 446, "#1b7785", "#22c7d7"), "#b2f6d2", 6);
  p.path("M-532 357L-250 380L-209 193L-292 61L-277 -102L-435 -98Z", "#462f41", "#c57836", 8);
  for (let i = 0; i < 9; i++) {
    const j = 9 - i;
    p.oval(-29, 164 + 4 * i, 28 + j * 21, 31 + j * 19, i > 6 ? "#e9f9ff" : i > 3 ? "#9c745a" : "#737253", "#55473c", 2, 0.26);
  }
  const route: Pt[] = [
    [-361, 12],
    [-289, 69],
    [-256, 194],
    [-222, 327],
    [-69, 396],
    [122, 373],
    [209, 244],
    [232, 123],
    [368, 73],
  ];
  trail(p, route, t, ramp(u, 0.02, 0.69), "#ffe399", 5);
  for (const [i, x, y] of [
    [0.28, -256, 189],
    [0.56, 224, 184],
  ]) {
    p.fade(ramp(u, i, i + 0.11), () => {
      p.oval(x, y, 24, 24, "#a5392a", gold, 3);
      p.line(x - 9, y - 9, x + 9, y + 9, "white", 4);
      p.line(x + 9, y - 9, x - 9, y + 9, "white", 4);
    });
  }
}
function spool(p: Pen, f: Frame) {
  const { t, u } = f;
  p.glow(0, 162, 210, "#ffaa32", 0.36);
  const twist = ramp(u, 0.12, 0.43);
  const turns = (start: number) => {
    for (let j = 0; j < 4; j++) {
      const y = 68 + 50 * j;
      p.fade(ramp(twist, j * 0.21, j * 0.21 + 0.21), () => {
        p.path(`M-62 ${y}q60 ${start * 24} 120 18`, null, "#573629", 9);
        p.path(`M-62 ${y}q60 ${start * 24} 120 18`, null, "#ffdf72", 5.5);
      });
    }
  };
  turns(1);
  p.path(
    "M-123 -332L-124 -141 Q-157 -66 -167 -3 Q-175 35 -144 37 Q-132 69 -107 58 Q-95 87 -70 71 Q-51 63 -48 32 L-46 245C-46 312 48 307 48 248L50 35Q73 51 84 80Q107 115 131 95 Q155 76 129 39Q111 -1 99 -42 Q96 -94 58 -123L69 -332Z",
    p.h(-47, 105, "#b65135", "#ffad62", "#ffdd94", "#bb5439"),
    ink,
    4,
  );
  for (const [j, x] of [-144, -109, -74].entries()) {
    const h = 21 + j * 19;
    p.box(x - 19, -29, 37, h + 34, p.h(x - 19, x + 18, "#bd5e43", "#ffb976", "#f08950"), 17, ink, 2.4);
    p.box(x - 13, h - 23, 24, 25, "#ffca97", 9, "#d9754a", 1.4);
  }
  p.path("M-103 -89Q-58 -39 7 -39M10 -72Q32 -6 51 29", null, "#963e30", 3);
  p.box(-148, -360, 236, 230, "#137d81", 12, ink, 3);
  p.box(-143, -156, 226, 26, "#ffdb85", 4, ink, 3);
  p.box(-22, 220, 51, 58, "#ffdab4", 21, "#e88866", 2);
  p.path("M-18 134 Q5 127 26 135 M-17 141Q3 137 25 144", null, "#ba5334", 1.8);
  turns(-1);
  trail(
    p,
    [
      [-56, 68],
      [-117, 78],
      [-168, 46 + 14 * sin(t * 4)],
    ],
    t,
    1,
    gold,
    4,
  );
}
// The two exterior shots use the same car positions as the cutaway.
// Clip the coach bodies at each portal instead of switching an entire car off at its centre.
export function exteriorHead(f: Frame) {
  return endPosition() + (f.id === "hook" ? -64 + 62 * f.u : 32 * f.u);
}
function exterior(p: Pen, f: Frame) {
  const head = exteriorHead(f);
  for (const high of [false, true]) {
    const floor = high ? 223 : 42;
    const edge = joinX + (high ? 23 : -23);
    const dir = high ? 1 : -1;
    p.group(
      edge,
      floor,
      0,
      dir,
      () => {
        p.clip("M0 -3H900V160H0Z", () => {
          p.group(
            0,
            0,
            0,
            dir,
            () => {
              for (let j = 0; j <= cars; j++) {
                const d = head - spacing * j;
                const x = joinX + d - (high ? run : 0) - edge;
                if (x * dir < -45 || x * dir > 440) continue;
                p.group(x, 0, 0, 1, () => trainCar(p, f.t, d, j, 1, true, f.id === "hook" ? 0 : ramp(f.u, 0.457, 0.552)));
              }
            },
            1,
          );
          p.box(0, 3, 33, 49, p.h(0, 33, "#141225e8", "#15152600"));
        });
      },
      1,
    );
  }
}
export const spiral: Place = {
  sky: (p, f) => horizon(p, f, "frost"),
  distance: (p, f) => {
    p.group(f.cam.x * 0.32, f.cam.y * 0.12, 0, 1, () => {
      for (let i = 0; i < 19; i++) fir(p, -720 + i * 78, -45, 104 + rand(i) * 199, true);
    });
    bank(p, f, -42, "snow");
    river(p, f, -55, 0, false);
  },
  draw: (p, f) => {
    const { t, id, u } = f;
    const early = id === "valley" || id === "steep",
      train = id === "train",
      closed = id === "hook" || id === "finish";
    const top = id === "cross" ? range(u, 0.01, 0.29, 0.45, 0.72) : 0;
    peak(p, early ? 0.66 : closed ? 1 : 0.86);
    if (id === "map") {
      routeMap(p, f);
      return;
    }
    if (id === "coil" && u < 0.79) {
      p.fade(1 - ramp(u, 0.65, 0.79), () => spool(p, f));
      if (u < 0.61) return;
    }
    terminal(p, -432, 41, t);
    terminal(p, 422, 222, t);
    if (early) {
      trestle(p, -970, -381, 42);
      trestle(p, 388, 980, 223);
    } else if (!top) bridge(p, t, closed);
    if (early) {
      // The first attempt needs its own, straight approach.
      straight(p, f);
      pin(p, f, "steep", -66, 124, 27);
      return;
    }
    if (!closed) {
      const ang = 1.568 * top;
      const k = id === "coil" ? ramp(u, 0.61, 0.97) : 1;
      p.fade(k, () => {
        p.glow(-58, 132, 260, "#0e293d", 0.85);
        if (id === "tunnel" || train || id === "cross") {
          for (let i = 0; i < 56; i++) {
            const [x, y] = side(railPoint((i * run) / 55), ang);
            p.oval(x, y + 10, 29, 25, "#15152296");
            if (i % 4 === 0 && top < 0.3) lamp(p, x, y + 34, 0.47, t, id === "tunnel" ? ramp(u, i / 70, i / 70 + 0.12) : 0.94);
          }
        }
        if (top > 0) {
          const base = side(railPoint(0), ang),
            end = side(railPoint(run), ang);
          p.line(-511, base[1], ...base, ink, 16);
          p.line(-511, base[1], ...base, gold, 3);
          p.line(472, end[1], ...end, ink, 16);
          p.line(472, end[1], ...end, gold, 3);
        }
        track(p, ang, k, t, !train);
        if (id === "cross") {
          if (top > 0.6) p.oval(-70, 132 - 164, 31, 31, "#fb71224d", gold, 3);
          else {
            p.c.setLineDash([6, 7]);
            p.line(-68, 47, -68, 223, gold, 2.6);
            p.c.setLineDash([]);
            for (const y of [41, 220]) p.oval(-68, y, 6, 6, gold, ink);
          }
        }
        if (train) {
          const head = mix(-250, endPosition(), ramp(u, 0.04, 0.89));
          rolling(p, f, head, ang, true);
        }
      });
    } else {
      const head = endPosition() + (id === "hook" ? -44 + 38 * u : 7 * sin(u * 3.1));
      if (f.scene === "spiralRecut") exterior(p, f);
      else rolling(p, f, head, 0, false);
      p.glow(-124, 88, 85, "#fea33c", 0.12);
    }
    if (id === "hook" && f.scene === "spiralRecut")
      p.group(f.cam.x, f.cam.y, 0, (f.cam.w / 1080) * (1 + 1.6 * ramp(u, 0.245, 0.44)), () => {
        const shape = "M-406 -540H406V434Q406 634 203 634H-203Q-406 634 -406 434Z";
        const wall = new Path2D("M-580 -990H580V990H-580Z " + shape);
        p.c.fillStyle = p.h(-540, 540, "#172331", "#884031", "#3b2030", "#8e4627", "#1a2c39");
        p.c.fill(wall, "evenodd");
        for (const [w, col] of [
          [91, ink],
          [73, "#c27d40"],
          [56, "#542c25"],
          [37, "#ad5d31"],
          [6, gold],
        ] as const)
          p.path(shape, null, col, w);
        for (const x of [-406, 406]) for (let i = -3; i <= 3; i++) p.oval(x, 137 * i, 10, 10, gold, ink, 3);
        wood(p, -493, -607, 986, 68, true);
        p.box(-52, -571, 104, 35, gold, 7, ink, 4);
        p.box(-19, -554, 38, 53, "#72503c", 6, ink, 4);
      });
    if (id === "hook" && f.scene !== "spiralRecut")
      p.fade(1 - ramp(u, 0.21, 0.42), () => {
        p.group(f.cam.x, f.cam.y, 0, f.cam.w / 1080, () => {
          const d = "M-437 -610H437V503Q433 717 206 717H-208Q-435 714 -437 503Z";
          p.path(d, null, "#251e30", 88);
          p.path(d, null, "#965735", 69);
          p.path(d, null, "#62302d", 43);
          p.path(d, null, "#f6b95e", 4);
          for (const x of [-437, 437]) for (let i = -3; i < 4; i++) p.oval(x, i * 158, 12, 12, gold, ink, 3);
          p.box(-564, -1022, 1128, 414, "#723733");
          wood(p, -541, -659, 1082, 57, true);
        });
      });
    if (id === "cross") pin(p, f, "cross", -70, 132 - 155 * top, 20);
    if (id === "tunnel") pin(p, f, "tunnel", 61, 84);
    if (train) pin(p, f, "train", -60, 154);
  },
  atmosphere: (p, f) => drifting(p, f, true, f.id === "coil" ? 0.13 : 0.6),
};
