import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, blue } from "./pen";
import { pin, wood, lamp, beam, belt, wheel, trail, pulse, burst, drifting, shot, range, type Place } from "./place";
import { tiles } from "./town";
import { sam, noghl, player } from "./ensemble";
import { envelope } from "./press";
import { drumParticles, pins } from "./rainwheel";
const { sin, cos, PI } = Math;
function velvet(p: Pen, x: number, y: number, w: number, h: number, t: number) {
  const n = Math.ceil(w / 29);
  for (let i = 0; i < n; i++) {
    const k = (i * w) / n;
    const a = 3 * sin(i + t * 2);
    p.box(x + k, y + a, w / n + 2, h, p.h(x + k, x + k + w / n, "#471832", "#b52238", "#d13842", "#842038", "#461535"), 3);
    p.line(x + k, y + 17 + a, x + k + w / n, y + 17 + a, "#ef9d4c", 4);
    p.star(x + k + 13, y + 8 + a, 5, gold, 6);
  }
}
function hall(p: Pen, f: Frame) {
  const { t } = f;
  p.box(-1800, -1400, 3600, 2700, p.v(-300, 520, "#100e23", "#291931", "#47203f", "#110f28"));
  for (let i = 0; i < 9; i++) {
    const x = -940 + i * 227;
    p.box(x, 0, 222, 481, p.h(x, x + 222, "#311636", "#65304b", "#351632"));
    p.box(x + 15, 24, 189, 339, "#40203b", 80, "#ad6a48", 3);
    p.line(x + 110, 290, x + 110, 359, "#764d46", 5);
    lamp(p, x + 110, 265, 1.5, t);
  }
  for (let i = 0; i < 15; i++) wood(p, -870, -130 + i * 9, 1740, 10);
  p.box(-388, 0, 648, 379, p.v(10, 335, "#161635", "#28234a", "#0b0e22"));
  for (let i = 0; i < 69; i++) {
    const x = rand(i) * 560 - 363,
      y = rand(i + 26) * 277 + 19;
    p.star(x, y, i % 3 === 0 ? 2.3 : 1.1, "#e3ce84");
  }
  for (let side of [-1, 1]) {
    const x = side < 0 ? -371 : 218;
    velvet(p, x, 0, 46, 360, t);
    beam(p, x + 48, 0, x + 48, 360, 12, true);
    for (let j = 0; j < 14; j++) {
      p.oval(x + 48, 16 + 24 * j, 3, 3, "#fff4cb");
      p.glow(x + 48, 16 + 24 * j, 18, "#ffe189", 0.52);
    }
  }
  velvet(p, -376, 310, 646, 110, t * 0.35);
  wood(p, -386, 374, 678, 26, true);
  for (let j = -1; j < 2; j++) {
    const x = -57 + j * 171;
    p.oval(x, 326, 105, 24, "#66142e", "#dc8d45", 3);
    p.star(x, 315, 14, gold, 8);
  }
  p.poly(
    [
      [-1, 310],
      [56, 310],
      [209, 0],
      [-100, 0],
    ],
    p.v(0, 301, "#ffe7924e", "#ffe59105"),
  );
  p.box(-511, 0, 785, 13, "#8a442e", 3, ink);
  p.box(-148, 9, 335, 15, "#a22333", 2, ink);
  tiles(p, -137, 9, 304, 13);
  for (let j = 0; j < 4; j++) {
    p.box(-890, -198 - j * 86, 1830, 66, p.v(-200 - j * 86, -135 - j * 86, "#180f22", "#541932"));
    for (let k = -13; k <= 13; k++) {
      const x = k * 71 + 33 * (j % 2),
        y = -147 - j * 86;
      p.oval(x, y, 26, 26, "#140e24");
      p.box(x - 33, y - 58, 65, 57, p.v(y - 13, y - 68, "#71203b", "#260f27"), 14, "#120e24", 2);
    }
  }
}
function pea(p: Pen, x: number, y: number, k = 3.55) {
  p.oval(x, y, k, k, "#ffc349", "#7d3e1c", 0.7);
  p.oval(x - 1, y + 1, k * 0.3, k * 0.3, "#fff2a1");
}
function disc(p: Pen, f: Frame) {
  const { t, u, id } = f;
  const a = id === "wheel" ? ramp(u, 0.02, 0.2) : 1;
  const time = id === "wheel" ? Math.max(0, f.local / 30 - 4.19) : f.local / 30 + 4;
  const speed = id === "storm" ? 2.48 : 1.07;
  p.group(-171, 132, 0, a, () => {
    for (const dx of [-50, 48]) beam(p, dx, -127, 0, 0, 11);
    p.oval(0, 0, 94, 94, p.v(-97, 84, "#643330", "#c8833d"), ink, 4);
    p.oval(0, 0, 84, 84, p.v(-91, 92, "#231b32", "#643e4d", "#321b31"), gold, 2.4);
    p.group(0, 0, time * speed, 1, () => {
      for (let j = 0; j < 32; j++) p.oval(89 * cos((j * tau) / 32), 89 * sin((j * tau) / 32), 1.7, 1.7, gold);
      for (const [j, n] of pins.entries()) {
        const v = id === "wheel" ? ramp(u, 0.24 + (0.19 * j) / 42, 0.27 + (0.19 * j) / 42) : 1;
        const x = n.r * cos(n.angle),
          y = n.r * sin(n.angle);
        p.oval(x, y, 3.8 * v, 3.8 * v, "#d98238", ink, 1);
        p.oval(x - 0.4, y + 0.6, 2 * v, 2 * v, "#ffdf87");
      }
    });
    p.fade(id === "wheel" ? ramp(u, 0.46, 0.51) : 1, () => {
      for (const pt of drumParticles(time, speed)) pea(p, pt.x, pt.y);
    });
    p.oval(0, 0, 9, 9, "#983b2d", gold, 2);
    p.oval(0, 0, 4, 4, ink);
    p.line(0, 0, 35 * cos(time * speed), 35 * sin(time * speed), "#875c36", 5);
    p.oval(35 * cos(time * speed), 35 * sin(time * speed), 6, 6, gold, ink);
  });
  if (id === "wheel") pin(p, f, "wheel", -162, 137, 19);
  if (id === "storm") {
    const k = range(u, 0.48, 0.54, 0.73, 0.85);
    p.fade(ramp(u, 0.32, 0.49), () => {
      for (let i = 0; i < 10; i++) {
        const x = -92 + i * 10 + 4 * k * sin(t * 34 + i * 0.82),
          y = 82 + 5 * k * sin(t * 35 + i);
        p.box(x, y, 13, 121, p.h(x, x + 16, "#69728c", "#b3dde8", "#547086"));
      }
      for (const x of [-85, -4]) p.line(x, 213, x, 299, "#e1ac50", 2);
      pulse(p, -44, 152, ramp(u, 0.48, 0.69), 62);
    });
    pin(p, f, "storm", -50, 168);
  }
}
function threads(p: Pen, f: Frame) {
  const { t, u, id } = f;
  if (id === "spin") {
    p.box(124, 47, 37, 187, "#11192e", 2, ink);
    for (const y of [42, 232]) wheel(p, 143, y, 21, t * 6.66, "iron");
    belt(p, [143, 42], [143, 232], 25, t * 1.1);
    const v = ramp(u, 0.47, 0.59);
    p.fade(v, () => {
      trail(
        p,
        [
          [109, 226],
          [109, 61],
        ],
        t,
        1,
        blue,
        3.2,
      );
      trail(
        p,
        [
          [179, 65],
          [179, 225],
        ],
        t,
        1,
        gold,
        3.2,
      );
    });
    for (let j = 0; j < 21; j++) {
      const k = frac(t * 0.36 + j / 21),
        a = k * 2 * PI;
      const x = 143 - 26 * Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.3),
        y = 137 + 118 * Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.49);
      p.oval(x, y, 2, 7, "#defcff");
    }
    pin(p, f, "spin", 142, 226, 24);
    return;
  }
  const start = id === "shine" ? ramp(u, 0.14, 0.4) : ramp(u, 0.15, 0.25),
    s = id === "shine" ? 0 : t;
  p.fade(start, () => {
    for (let i = 0; i < 52; i++) {
      const x = (id === "shine" ? -17 : -122) + i * 6.3;
      if (id === "shine") p.line(x, 298, x, 22, "#8ec8d738", 0.7);
      for (let j = 0; j < 5; j++) {
        const v = frac(rand(i) + j * 0.2 - s * (0.82 + rand(i + 8) * 0.21)),
          y = 28 + v * 257;
        p.line(x, y, x - 0.85, y + rand(i + 6) * 14 + 7, (j + i) % 2 ? "#95ecffca" : "#f5f1ffc4", 1.3);
        if (id === "shine" && j === 0 && i % 4 === 0) p.star(x, y, 4 + 2 * sin(t * 7 + i), "#f9ffff");
      }
    }
  });
  pin(p, f, "shine", 119, 192);
}
function spectator(p: Pen, x: number, y: number, t: number, k: number, i: number) {
  p.oval(x, y + 21, 20, 20, "#211733");
  p.box(x - 28, y - 27, 56, 36, "#7e233f", 9, ink);
  if (k > 0)
    p.group(x, y + 23, 0.07 * sin(3 * t + i), k, () => {
      p.line(0, 0, 0, 50, "#e7c471", 3);
      p.line(0, 34, 0, 37, ink, 2);
      p.path(
        "M-49 37Q-41 67 0 70Q39 69 49 37Q24 48 10 36Q-5 45 -18 36Q-33 41 -49 37Z",
        ["#f73f35", "#ecac40", "#009a9b", "#94519f"][i % 4],
        ink,
        2,
      );
      p.path("M-18 36Q-15 58 0 70Q11 56 10 36", null, "#fff8cd88", 1.4);
      p.oval(0, 70, 3, 3, gold);
    });
}
export const rain: Place = {
  sky: (p) => p.box(-560, -960, 1120, 1920, "#140e23"),
  distance: hall,
  draw: (p, f) => {
    const { t, u, id } = f;
    if (id === "peas") {
      const q = ramp(u, 0.15, 0.39);
      p.line(-236, 290, -236, 88, "#b98a46", 2);
      p.line(-92, 291, -92, 66, "#b98a46", 2);
      p.group(-196, 247, -ramp(u, 0.04, 0.18) * 2.1, 1, () => {
        p.path("M-28 25H28L20 -19Q0 -27 -20 -19Z", p.h(-28, 29, "#6e2929", "#f77f38", "#953627"), ink, 2);
        p.box(-30, 20, 60, 8, gold, 2, ink);
      });
      p.group(-163, 76, -q * 0.23, 1, () => {
        wood(p, -98, -5, 196, 9, true);
        for (const s of [-1, 1]) wood(p, s * 97 - 4, 2, 7, 37, true);
        for (let j = 0; j < 39; j++) {
          const v = ramp(u, 0.095 + rand(j) * 0.11, 0.206 + rand(j) * 0.17),
            x = mix(-185 + rand(j + 46) * 75, 88 - 9 * (j % 12), q);
          const y =
            (1 - v) ** 2 * 164 +
            7 +
            8 * Math.floor(j / 12) +
            Math.max(0, sin(u * 63 + j)) * 17 * range(u, 0.15, 0.21, 0.32, 0.43);
          pea(p, x * 0.46 + 46, y, 4.1);
        }
      });
      p.fade(range(u, 0.323, 0.395, 0.584, 0.65) * 0.71, () => p.box(-940, -710, 1900, 1600, "#090819"));
      pin(p, f, "peas", -92, 74);
    }
    if (id === "wheel" || id === "storm") {
      sam(p, t, -291, 12, 0.73, "pour", false, 0.48);
      disc(p, f);
      const v = -283 + sin(t * 3) * 6;
      beam(p, v, 84, -257, 121, 5);
      p.oval(v, 84, 6, 6, gold, ink);
    }
    if (["hook", "show", "finish"].includes(id)) {
      const c = id === "show" ? ramp(u, 0.1, 0.23) : 0;
      player(p, t, "maid", 12, 23, 0.95, "read", false, -0.52);
      envelope(p, 46, 109, 0.72, c * 0.3);
      if (c > 0)
        p.poly(
          [
            [22, 128],
            [34, 150],
            [75, 143],
            [70, 118],
          ],
          "#ffecc1",
          ink,
          1.3,
        );
      if (id === "hook") {
        player(p, t, "boss", -126, 24, 0.89, u < 0.46 ? "idle" : "worry", false, -0.68);
        p.group(-48, 170 - 139 * ramp(u, 0.35, 0.76), 0, 1, () => {
          p.path("M0 13Q-18 -9 0 -12Q17 -10 0 13Z", blue, "#fffce7", 1.5);
          p.glow(0, 0, 21, blue, 0.56);
        });
        p.fade(ramp(u, 0.56, 0.63), () =>
          p.path("M-83 26L-87 67H-11L-15 26Z", p.h(-83, -15, "#3e6775", "#bacfbb", "#577178"), ink, 3),
        );
      }
    }
    if (id === "show" || id === "finish") {
      player(p, t, "boss", 285, -47, 0.78, "worry", true, -1);
      for (let j = 0; j < 5; j++) spectator(p, j * 85 - 139, -86, t, shot(f, "show", 0.54 + j * 0.024, 0.63 + j * 0.024), j);
      p.fade(shot(f, "show", 0.79, 0.96), () => {
        p.box(395, -49, 55, 114, "#eddcb9", 5, ink);
        p.box(399, 64, 47, 62, p.h(399, 446, "#2e8eb8", "#98f9ff", "#409aca"), 10, ink);
        p.box(401, -20, 42, 45, "#253d54", 3, ink);
        p.line(402, 21, 390, 21, blue, 7);
        p.oval(390, 21, 6, 7, "#ff6052", ink, 1);
        const rain = 1 - shot(f, "finish", 0.86, 0.94);
        p.fade(rain, () => {
          p.line(387, 21, 387, -44, blue, 3);
          for (let i = 0; i < 6; i++) p.oval(387, -43 + 64 * frac(rand(i) - t * 1.6), 3, 5, "#befaff");
          p.glow(386, -37, 32, blue, 0.6);
        });
        p.oval(351, -44, 99, 5, "#50e5f99a", blue, 1.2);
        noghl(p, t, 386, -44, 1.12, "idle", false, 0.9);
        p.line(382, -24, 395, 20 * rain - 9 * (1 - rain), "#da6828", 9);
        p.oval(395, 21 * rain - 9 * (1 - rain), 6, 5, "#ffefcc", ink, 1);
      });
    }
    if (id === "spin" || id === "shine" || id === "show") threads(p, f);
    if (id === "spin" || id === "shine") sam(p, t, -8, 23, 0.66, "point", false, 0.88);
    if (id === "show") {
      p.fade(range(u, 0.38, 0.406, 0.417, 0.441) * 0.58, () => p.box(-765, -591, 1650, 1340, "#cbeaff"));
    }
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.43),
};
