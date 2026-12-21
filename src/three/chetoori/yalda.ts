import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink, gold, steam, type Pt } from "./pen";
import { pin, wood, lamp, beam, burst, drifting, shot, range, type Place } from "./place";
import { fir, bank } from "./landscape";
import { player } from "./ensemble";
import { room } from "./yalda-room";
import { garden } from "./yalda-garden";
import { thermal } from "./yalda-thermal";
const { sin, cos } = Math;
const cold = (f: Frame) => 1 - shot(f, "dig", 0.045, 0.23) + shot(f, "sun", 0.47, 0.93);
const dark = (f: Frame) =>
  1 -
  shot(f, "dig", 0.04, 0.23) +
  shot(f, "sun", 0.37, 0.54) -
  shot(f, "spring", 0.06, 0.53) * 0.67 +
  shot(f, "finish", 0.22, 0.5) * 0.67;
const indoors = (f: Frame) => f.id === "hook" || (f.id === "finish" && f.u >= 0.595);
const roof = (x: number) => 37 - 0.41 * x;
export const surface = (x: number) => roof(x) + 22;

// The moon and the sun enter the sky separately. Everything behind the ridge
// moves more slowly than the foreground as the camera travels to the spring.
function sky(p: Pen, f: Frame) {
  if (indoors(f)) return;
  const n = dark(f),
    x = 290 - f.cam.x * 0.08;
  p.box(-540, -961, 1080, 1922, p.v(18, 935, "#febb76", "#ffdfaf", "#73b6ce", "#3b78a8"));
  p.fade(n, () => {
    p.box(-540, -961, 1080, 1922, p.v(-60, 939, "#467c9b", "#213c67", "#141d43", "#090d2a"));
    for (let i = 0; i < 190; i++) {
      const a = rand(i) * 1400 - 700 - f.cam.x * 0.085,
        b = rand(i + 8) * 920 + 64;
      if (i % 10) p.oval(a, b, 1.3, 1.3, "#fff9e2aa");
      else p.star(a, b, 3 + 1.6 * sin(i + f.t * 2), gold);
    }
  });
  const sy = 555 - 524 * ramp(n, 0.26, 0.56);
  p.fade(1 - ramp(n, 0.42, 0.55), () => {
    p.glow(x, sy, 327, "#ffcf50", 0.63);
    p.glow(x, sy, 156, "#ffffbd", 0.69);
    p.oval(x, sy, 59, 59, "#fffcdc");
  });
  const my = 130 + 456 * ramp(n, 0.54, 1);
  p.fade(ramp(n, 0.61, 0.8), () => {
    p.glow(x, my, 188, "#a4ddff", 0.52);
    p.oval(x, my, 57, 57, "#fff1c8");
    for (let i = 0; i < 13; i++)
      p.oval(x + cos(i) * rand(i) * 42, my + sin(i) * rand(i) * 42, rand(i) * 9, rand(i) * 8, "#cf98512b");
  });
  for (let i = 0; i < 11; i++) {
    const a = frac(rand(i) + f.t * 0.006) * 1794 - 896,
      b = 330 + 430 * rand(i + 57);
    p.group(a, b, 0, 0.7 + rand(i + 6) * 0.52, () =>
      p.fade(0.29 - n * 0.18, () =>
        p.path("M-180 0Q-141 11 -84 9Q-53 40 -25 28Q33 74 53 24Q101 30 134 8L185 0Z", "#ffeac9"),
      ),
    );
  }
  for (let j = 0; j < 3; j++) {
    const pts: Pt[] = [];
    for (let i = -12; i <= 12; i++) {
      const a = i * 82 - f.cam.x * (0.1 + j * 0.05),
        b = 157 - j * 54 + rand(i + j * 45) * 178 - f.cam.y * 0.24;
      pts.push([a, b]);
    }
    const poly: Pt[] = [...pts, [990, -1050], [-990, -1050]];
    p.poly(poly, p.v(350, -90, ["#88a4c4", "#557c9c", "#245272"][j], "#16324d"));
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b] = pts[i],
        l = pts[i - 1][1],
        r = pts[i + 1][1];
      if (b > l && b > r)
        p.poly(
          [
            [a, b],
            [a + 35, mix(b, r, 0.43)],
            [a + 9, b - 31],
            [a - 4, b - 20],
            [a - 20, b - 58],
            [a - 43, mix(b, l, 0.525)],
          ],
          "#e5faffce",
        );
    }
    p.fade(0.8 * n, () => p.poly(poly, ["#213867", "#132b53", "#0c1d39"][j]));
  }
}

function distance(p: Pen, f: Frame) {
  if (indoors(f)) return;
  const night = dark(f),
    snow = cold(f);
  p.group(0.2 * f.cam.x, 0, 0, 1, () => {
    for (let i = 0; i < 21; i++) {
      const x = -940 + i * 96;
      if (x > -230 && x < 74) continue;
      const h = 84 + rand(i + 71) * 173;
      fir(p, x, -6, h);
      p.fade(snow, () => fir(p, x, -6, h, true));
      p.fade(night * 0.77, () => fir(p, x, -6, h, true, true));
    }
  });
  p.fade(1 - shot(f, "dig", 0.01, 0.18), () => {
    for (let i = 0; i < 8; i++) {
      const x = -332 + i * 63 + f.cam.x * 0.145;
      if (x < -125 && x > -275) continue;
      p.group(x, 48 - 0.26 * x + rand(i) * 21, 0, 0.68 + rand(i) * 0.29, () => {
        p.box(-34, -68, 68, 99, p.h(-33, 33, "#24304c", "#594459"), 2, ink);
        for (const a of [-17, 14]) {
          p.box(a - 9, -2, 18, 24, p.v(0, 22, "#eb5d25", "#fff998"), 2, ink, 2);
          p.line(a, -1, a, 21, "#552e35", 2);
          p.line(a - 8, 11, a + 8, 11, "#552e35", 2);
          p.glow(a, 10, 23, "#ff9918", 0.39);
        }
        p.box(11, 39, 9, 24, "#a05435", 1, ink, 2);
        steam(p, 15, 62, f.t * 0.32, 7, 9, "#effaff69");
        p.path("M-42 31L-8 65 43 31Z", "#512d3f", ink, 3);
        p.path("M-44 30L-8 71L45 33Q43 24 33 29L-8 59 -36 28Z", "#d9f9ff", "#475278", 1.3);
      });
    }
  });
  bank(p, f, 0, "snow");
}

function hillside(p: Pen, f: Frame) {
  const n = dark(f),
    snow = cold(f);
  const outline = "M-1100 0H-517Q-418 7 -356 115Q-323 191 -280 174L135 4H960";
  p.path(outline + "V-108H-1100Z", p.v(-120, 175, "#61403e", "#734836", "#b87b41"));
  p.path(outline, null, "#d69d4b", 9);
  p.fade(snow, () => {
    p.path(outline + "V-91H-1100Z", p.v(-105, 150, "#432d39", "#595470", "#91c2d6"));
    p.path(outline, null, "#afcfe6", 18);
    p.path(outline, null, "#f2ffff", 10);
  });
  p.fade(n * 0.5, () => p.box(-1080, -100, 2050, 280, p.v(-100, 187, "#18223c", "#2d498200")));
  for (let i = 0; i < 70; i++) {
    const x = rand(i) * 943 - 487;
    if (x > 130 || x < -408) p.oval(x, rand(i) * 5, 1 + rand(i + 8) * 5, 0.88, snow > 0.5 ? "#fff6" : "#ffba5666");
  }
  // The marks follow the same plane as the snow. The final boot stops at the vent.
  const before = 1 - shot(f, "dig", 0, 0.125);
  p.fade(before, () => {
    p.box(-400, -144, 860, 48, p.v(-144, -96, "#50323f00", "#46415d"));
    for (let j = 0; j < 125; j++) {
      const x = -311 + rand(j) * 541,
        y = surface(x) - 13 - rand(j + 39) * 99;
      if (y > -97 && x < 131)
        p.oval(x, y, rand(j + 6) * 4 + 0.4, 0.67, j % 2 ? "#dbfff832" : "#1d334554", undefined, 0, -0.389);
    }
    for (let i = 0; i < 14; i++) {
      const x = 118 - 18 * i,
        y = surface(x) + 3 * (i % 2 ? 1 : -1);
      const follow = f.phase("footprints");
      p.group(x, y, -0.389, 1, () => {
        p.oval(0, 0, 8.2, 3.8, "#ddf8ff");
        p.box(-7, -2.5, 4, 5, "#355179", 1.3);
        p.box(-2, -2.5, 9, 5, "#355179", 2);
        for (let j = 0; j < 3; j++) p.line(j * 2.7, -1.7, j * 2.7, 1.7, "#112e51", 0.7);
        p.fade(range(follow, 0.018 + i * 0.033, 0.048 + i * 0.033, 0.09 + i * 0.033, 0.143 + i * 0.033), () =>
          p.glow(0, 0, 16, gold, 0.78),
        );
      });
    }
    const vent = -218;
    p.box(vent - 10, surface(vent) - 3, 20, 45, "#a95237", 2, ink);
    for (let k = 0; k < 4; k++) p.line(vent - 9, surface(vent) + 8 * k, vent + 9, surface(vent) + 8 * k, "#572133", 1);
    wood(p, vent - 14, surface(vent) + 37, 28, 8, true);
    steam(p, vent, surface(vent) + 45, f.t * 0.48, 22, 18, "#c4f4ff99");
    const melt = shot(f, "footprints", 0.49, 0.815);
    p.group(-163, surface(-163), -0.389, 1, () => {
      p.oval(0, 0, 43, 9, "#f0fcff");
      p.group(0, 0, 0, 0.3 + 0.7 * melt, () => {
        p.box(-40, -8, 80, 16, "#503533", 5, ink, 1.3);
        p.box(-36, -6, 72, 13, p.v(-7, 7, "#ba5028", "#ffb456", "#ffe3a3"), 3);
        for (let k = -2; k <= 2; k++) p.line(k * 13, -6, k * 13, 6, "#73312e", 1.3);
        p.glow(0, 0, 69, "#ffb334", 0.65);
      });
    });
    steam(p, -162, surface(-162), f.t * 0.54, 18, 57, "#f7ffff9c");
    pin(p, f, "footprints", -126, surface(-126));
  });
  const back = f.phase("dig");
  p.fade(range(back, 0.06, 0.17, 0.41, 0.58), () => {
    for (let i = 0; i < 38; i++) {
      const k = frac(rand(i + 6) + back * 1.6);
      p.oval(
        -408 + rand(i) * 655 + back * 211,
        342 - 366 * k,
        3.6,
        1.9,
        i % 2 ? "#f58429" : gold,
        undefined,
        0,
        k * 11 + i,
      );
    }
  });
}

export function excavation(u: number) {
  const depth = ramp(u, 0.206, 0.486);
  return { depth, floor: mix(119, -86, depth), x: -147 + 18 * depth };
}

function builder(p: Pen, f: Frame) {
  const u = f.phase("dig"),
    { x, floor } = excavation(u);
  const digging = range(u, 0.18, 0.23, 0.47, 0.54);
  const y = Math.min(roof(x) + 16, floor);
  const swing = sin(u * 66);
  p.fade(ramp(u, 0.16, 0.235) * (1 - shot(f, "spring", 0.06, 0.31)), () => {
    const k = digging;
    const hx = x + 14 + k * (11 + 7 * swing),
      hy = y + 39 + k * (15 + 6 * cos(u * 66));
    player(p, f.t, "gramps", x, y, 0.67, "idle", false, -0.55, [
      [hx - 3 * k, hy + 10 * k],
      [mix(x - 8, hx + 3, k), mix(y + 39, hy - 8, k)],
    ]);
    p.fade(k, () => {
      p.group(hx, hy, 0.32 - 0.17 * swing, 1, () => {
        p.line(0, -47, 0, 23, ink, 5);
        p.line(0, -47, 0, 23, "#d49354", 3);
        p.path("M-9 -43H9L7 -55Q0 -65 -7 -55Z", "#9db9ca", ink, 1.5);
        p.oval(0, 26, 6, 5, "#0000", ink, 2.1);
      });
      burst(p, hx + 23, y + 2, frac(u * 10), 36, "#f69e4b");
    });
  });
}

function greenhouse(p: Pen, f: Frame) {
  const u = f.phase("dig"),
    { depth } = excavation(u),
    t = f.t;
  if (u < 0.16) return;
  // Reveal the earth with a clipping edge. Never stretch a character or a tool.
  const pit = "M-284 -163V154L116 -11V-163Z";
  const opening = excavation(u).floor - 77 * ramp(u, 0.48, 0.54);
  if (depth > 0)
    p.fade(ramp(u, 0.201, 0.27), () =>
      p.clip(pit, () => {
        p.box(-284, opening, 400, 330, p.v(-122, 147, "#754039", "#eca555", "#764034"));
        p.box(-284, opening, 400, 9, "#8c5335");
        p.fade(dark(f) * 0.72, () => p.box(-284, opening, 400, 330, p.v(-128, 153, "#1e2137", "#623c48", "#122842")));
        for (let i = 0; i < 11; i++) {
          const y = -111 + i * 23,
            built = ramp(u, 0.46 + 0.016 * i, 0.525 + 0.016 * i);
          p.fade(built, () =>
            p.group(-283, y + 16 * (1 - built), 0, 1, () => {
              p.box(1, 0, 48, 22, p.v(0, 22, "#353040", "#625466", "#958988"), 2.5, ink, 1);
              p.line(5, 19, 43, 19, "#e0c3a97a", 1.7);
              p.flecks(0, 2, 47, 19, 9, 2);
            }),
          );
        }
        p.fade(ramp(u, 0.47, 0.525), () => {
          p.box(-283, -163, 399, 73, p.v(-163, -90, "#312638", "#804c3b"), 1, ink, 2);
          wood(p, -270, -96, 370, 10);
          wood(p, -257, -161, 357, 6);
        });
        const h = range(f.phase("sun"), 0.14, 0.36, 0.54, 0.91);
        p.fade(h, () => {
          p.glow(-237, 24, 164, "#ff8722", 0.89);
          for (let j = 0; j < 10; j++) p.box(-281, -105 + j * 23, 45, 19, p.h(-282, -234, "#e9701855", "#ffb248b8"), 3);
        });
        p.fade(range(f.phase("sun"), 0.47, 0.56, 0.81, 0.94), () => {
          for (let j = 0; j < 5; j++)
            p.path("M-230 " + (j * 31 - 62) + " q" + (20 + sin(t * 5 + j) * 9) + " 12 41 0t44 0", null, "#ffda79", 2.5);
        });
        for (const x of [-209, -79, 38]) {
          const stage = ramp(u, 0.62, 0.75);
          if (stage > 0) beam(p, x, -89, x, mix(-89, roof(x), stage), 6.5);
        }
        p.fade(ramp(u, 0.775, 0.91), () => {
          for (const x of [-198, -49, 55]) {
            p.line(x, roof(x), x, roof(x) - 18, ink, 1.2);
            lamp(p, x, roof(x) - 25, 0.55, t, dark(f));
          }
          for (let i = 0; i < 14; i++) {
            const x = -224 + i * 23,
              y = roof(x);
            p.line(x, y, x, y - 9, "#4f2c29", 0.7);
            p.oval(x, y - 10, 2, 2, gold);
            p.glow(x, y - 10, 8, "#ffe270", 0.48);
          }
        });
      }),
    );
  if (depth > 0)
    p.fade(ramp(u, 0.201, 0.27), () => p.clip("M-400 " + opening + "h600v380h-600Z", () => p.path(pit, null, ink, 3)));
  for (let i = 0; i < 13; i++) {
    const x = -284 + 31 * i,
      k = ramp(u, 0.71 + i * 0.014, 0.814 + i * 0.014);
    if (k > 0)
      p.fade(k, () =>
        p.group(x, roof(x) + 8 + 40 * (1 - k), -0.389, 1, () => {
          p.box(0, -6, 34, 18, p.v(-6, 13, "#498ea7", "#a6ebee", "#e2ffff"), 1, "#346276", 1.5);
          p.line(6, -4, 19, 10, "#fbffffaf", 3);
          p.line(14, -4, 26, 10, "#fafaff8a", 1.4);
          p.line(1, 13, 32, 13, "#ffdf95", 1.7);
        }),
      );
  }
  const sun = f.phase("sun");
  p.fade(range(sun, 0.01, 0.15, 0.338, 0.445), () => {
    const sx = f.cam.x + ((290 - f.cam.x * 0.08) * f.cam.w) / 1080,
      sy = f.cam.y + (555 * f.cam.w) / 1080;
    for (let i = 0; i < 4; i++) {
      const y = 95 - 42 * i;
      p.poly(
        [
          [sx - 9, sy],
          [sx + 8, sy],
          [-236, y - 16],
          [-236, y + 15],
        ],
        p.grad(sx, sy, -236, y, "#ffffdf80", "#ffe06940", "#ffb42c8e"),
      );
      p.line(sx, sy, -236, y, "#fffab4c6", 1.7);
      const s = frac(t * 0.92 + i * 0.31);
      p.star(mix(sx, -236, s), mix(sy, y, s), 5, "#fff6b8");
    }
  });
  builder(p, f);
  if (f.idx >= 4) garden(p, f);
  if (u > 0.51) pin(p, f, "dig", -254, 4);
  pin(p, f, "sun", -251, 51, 17);
}
export const yalda: Place = {
  sky,
  distance,
  draw(p, f) {
    if (indoors(f)) {
      room(p, f);
      return;
    }
    hillside(p, f);
    greenhouse(p, f);
    if (f.idx >= 4) thermal(p, f);
  },
  atmosphere(p, f) {
    if (indoors(f)) return;
    p.clip("M-1040 0H-530Q-418 7 -356 118Q-323 191 -280 178L135 9H1040V1100H-1040Z", () =>
      drifting(p, f, true, 0.68 * cold(f)),
    );
  },
};
