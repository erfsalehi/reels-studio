import type { Frame } from "./clock";
import { rand, tau } from "./math";
import { Pen, ink, gold } from "./pen";
import { lamp, wood } from "./place";
import { mountains, steam, bakeryWindow, eaves } from "./sun-village";
import { tiles } from "./town";
const { sin, cos } = Math;

// Warm ochre, indigo shadows, painted timber galleries. The snow-covered
// roof of the lower home is the next home's terrace.
function terrace(p: Pen, x: number, y: number, w: number, h: number, seed: number, t: number, near: boolean) {
  const color = ["#c17b41", "#b05b38", "#df9654", "#b9734c"][seed % 4];
  p.group(x, y, 0, 1, () => {
    p.box(0, 0, w, h, p.v(0, h, "#593948", color, "#edb265", color), 1.5, "#412739", 1.3);
    p.box(0, h - 8, w, 9, "#6e3940");
    p.flecks(1, 2, w - 2, h - 7, 18, 1.9);
    const n = w > 117 ? 4 : 3;
    const dx = (w - 12) / n;
    for (let i = 0; i < n; i++) {
      const a = 6 + (i + 0.5) * dx;
      const warm = rand(i + seed * 3) > 0.32;
      p.box(a - dx * 0.35, 11, dx * 0.7, h - 25, "#412334", 1);
      p.box(a - dx * 0.3, 13, dx * 0.6, h - 29, warm ? p.v(10, h - 16, "#ca4925", "#ffc463", "#ffefa6") : "#254457", 1);
      p.box(a - dx * 0.33, h - 26, dx * 0.66, 4, "#099897");
      p.line(a, 11, a, h - 18, "#633235", 1.7);
      if (near) {
        p.line(a - 0.33 * dx, h * 0.51, a + 0.33 * dx, h * 0.51, "#5a2834", 1.2);
        for (let d = -1; d < 2; d++) p.star(a + d * dx * 0.22, h - 24, 1.4, gold);
      }
    }
    for (const a of [3, w - 3]) p.box(a - 2.7, 2, 5.4, h - 4, "#533039", 1);
    for (let i = 0; i < 4; i++) {
      const px = 3 + (i * (w - 6)) / 3;
      p.box(px - 1.6, 13, 3.2, h - 13, "#56302b");
      p.line(px, h - 15, px + (i < 2 ? 10 : -10), h - 5, "#5a2c30", 2);
    }
    p.box(-3, 4, w + 6, 10, "#442233", 1);
    for (let j = 0; j < w / 7; j++) p.box(7 * j, 14, 2.4, 12, "#623434");
    p.box(-4, 24, w + 8, 3, "#894533", 1, ink, 0.5);
    p.box(-4, 27, w + 8, 2, "#fce5cc", 1);
    p.box(-6, h - 6, w + 12, 7, "#4f2c34", 1);
    p.box(-8, h, w + 16, 6, "#dff6ff", 3);
    for (let j = 0; j < w / 16; j++) p.oval(j * 16 + 6, h + 5, 11, 1.9 + rand(seed + j) * 3.2, "#ecfbff");
    if (seed % 4 === 0) {
      p.group(w * 0.34, 14, 0, 0.235, () => carpet(p, 0, 0, 1));
    } else if (seed % 3 === 0) {
      for (const x of [w * 0.21, w * 0.76]) {
        p.box(x - 5, 28, 10, 7, "#bd4728", 1, "#613041", 0.8);
        for (let j = -1; j < 2; j++) p.star(x + j * 4, 36 + rand(j) * 4, 3, "#ff5949", 6);
      }
    }
    if (near && seed % 2 === 0) {
      p.box(w * 0.7, h, 10, 19, "#85513d", 1, ink, 1);
      p.box(w * 0.7 - 3, h + 15, 16, 5, "#effaff", 1);
      steam(p, t + seed, w * 0.7 + 5, h + 20, 0.67);
    }
  });
}
export function village(p: Pen, f: Frame) {
  mountains(p, f);
  const x = f.cam.x,
    w = f.cam.w;
  p.group(x * 0.046, 0.016 * f.cam.y, 0, 1, () => {
    for (let j = 4; j >= 0; j--) {
      for (let i = -6; i < 6; i++) {
        const a = 118 * i - 27 * (j % 2),
          y = 14 + j * 69;
        if (j > Math.floor(Math.abs(a + 40) / 133 + 0.55) + 1 || a + 157 < x - w * 0.59 || a > x + w * 0.59) continue;
        if (a > 129 && a < 410 && j > 3) continue;
        terrace(p, a, y, 119, 69, (i + 8) * 5 + j, f.t, j === 0 || Math.abs(i) === 1);
      }
    }
    p.box(-1000, 0, 2000, 530, p.v(0, 530, "#2b588d5b", "#23487775", "#35578537", "#34538600"));
  });
}
export function carpet(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.box(-46, -55, 92, 110, "#55162b", 2, ink, 1.2);
    p.box(-42, -51, 84, 102, "#10374a", 1, "#e7a548", 1);
    p.box(-34, -43, 68, 86, "#a32132", 1, "#ffd78a", 1);
    for (const d of [-1, 1]) {
      for (let j = -5; j <= 5; j++) p.star(d * 38, j * 8, 3.1, j % 2 ? gold : "#58b8a5", 6);
      for (let j = -4; j <= 4; j++) p.star(j * 8, d * 47, 3, j % 2 ? "#58b8a5" : gold, 6);
      for (let j = -10; j <= 10; j++) p.line(j * 4, d * 55, j * 4, d * (58 + rand(j) * 3), "#f9dca2", 1.5);
    }
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) p.star(j * 12, i * 17, 2, "#ed8037", 6);
    p.path(
      "M0 39L9 26 9 22 17 22 17 15 31 0 17 -16 17 -22 8 -22 0 -39 -9 -22 -17 -22 -17 -16 -31 0 -17 15 -17 22 -8 22Z",
      "#10525a",
      gold,
      1.8,
    );
    for (const [r, c] of [
      [22, "#ffdd8f"],
      [18, "#c84524"],
      [11, "#efb951"],
      [7, "#192942"],
    ] as const)
      p.star(0, 0, r, c, 8);
    p.oval(0, 0, 3, 3, "#fff4b1");
  });
}
export function snow(p: Pen, f: Frame) {
  p.box(-1300, -1500, 2600, 1519, p.v(-360, 22, "#1d4971", "#387bab", "#81bcd6", "#ebffff"));
  p.path("M-860 22Q-409 52 -331 38T-142 32Q39 73 127 30T408 39T933 26V9H-860Z", "#d2edf2");
  for (let i = 0; i < 400; i++) {
    const x = rand(i) * 1740 - 870,
      y = 22 - 520 * rand(i + 5) ** 2;
    if (Math.abs(x - f.cam.x) > f.cam.w * 0.6) continue;
    p.oval(x, y, rand(i + 67) * 13 + 1, rand(i + 83) * 1.5, i % 3 ? "#ccffff5c" : "#31517761");
  }
  for (let i = 0; i < 36; i++) {
    const x = -24 + 1.9 * i + sin(i * 0.18) * 51 + 6 * (i % 2 ? 1 : -1),
      y = -11 - 10 * i;
    p.oval(x, y, 4.4, 2.1, "#2b557d8b", undefined, 0, 0.24 * cos(i * 0.18));
  }
  p.group(-196, 0, 0, 2.11, () => carpet(p, 0, 0, 1), 0.43);
}
export function stainedGlass(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    const arch = "M-39 0V104Q-39 126 0 150Q39 126 39 104V0Z";
    p.path(arch, p.v(0, 147, "#4c1829", "#db632c", "#ffc06a", "#921b38"), "#301e31", 8);
    p.clip(arch, () => {
      for (let a = -2; a <= 2; a++) {
        const xx = a * 16;
        p.box(xx - 7, 0, 14, 100, p.v(0, 99, "#562038", "#fea732", "#ffda80"), 0.4);
        for (let z = 0; z < 4; z++) {
          const yy = 8 + z * 24;
          p.poly(
            [
              [xx, yy + 11],
              [xx - 7, yy],
              [xx, yy - 11],
              [xx + 7, yy],
            ],
            a % 2 === 0 ? "#ae2932" : "#087d85",
            "#46182c",
            1.7,
          );
          p.oval(xx, yy, 2.1, 2.1, gold);
        }
        p.line(xx - 8, 0, xx - 8, 100, "#572c32", 2);
      }
      p.line(-40, 98, 40, 98, "#471c29", 5);
      p.box(-40, 100, 80, 54, "#097981");
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12;
        p.group(0, 110, a, 1, () => {
          p.path("M0 1L-5 18 0 32 5 18Z", j % 2 ? "#bc2737" : "#ffad38", "#491e32", 1.5);
        });
      }
      p.star(0, 110, 14, "#fff1a5", 8);
      p.star(0, 110, 9, "#b7242f", 8);
      p.oval(0, 110, 3.5, 3.5, gold);
    });
    p.path(arch, null, "#ffca65", 1.5);
    p.glow(0, 73, 73, "#ffad31", 0.21);
    p.path(arch, p.v(10, 131, "#29163585", "#46192c57", "#62132103"));
    wood(p, -43, -5, 86, 8);
  });
}
function samovar(p: Pen, x: number, y: number, t: number) {
  p.group(x, y, 0, 0.93, () => {
    const copper = p.h(-27, 27, "#642130", "#de6b2d", "#ffdf82", "#c65a28", "#6c2433");
    p.oval(0, -1, 36, 5, "#3e2134");
    p.box(-24, 0, 48, 9, copper, 4, ink);
    p.box(-15, 8, 30, 15, copper, 3, ink);
    for (let i = -2; i <= 2; i++) p.oval(i * 5, 15, 1.4, 2.5, "#742638");
    for (const d of [-1, 1])
      p.group(
        0,
        0,
        0,
        d,
        () => {
          p.path("M26 41H40V61H28", null, ink, 5);
          p.line(38, 42, 38, 61, "#80432c", 2.4);
        },
        1,
      );
    p.path("M-13 21Q-37 34 -28 64L-18 71H18L28 64Q37 34 13 21Z", copper, ink, 2);
    p.oval(0, 64, 31, 5, copper, ink, 1.6);
    p.oval(0, 71, 26, 4, "#edb154", ink);
    for (let j = -2; j < 3; j++) p.star(j * 10, 53, 4.4, "#8e3f2a", 8);
    p.oval(0, 38, 8, 8, "#af4b28", gold, 2);
    p.path("M1 38H24Q30 38 30 30M19 38V47M15 48H24", null, ink, 7);
    p.path("M1 38H24Q30 38 30 30M19 38V47M15 48H24", null, "#f6ae45", 4);
    p.line(-24, 59, -23, 41, "#fff8cd9e", 2);
    p.oval(-17, 88, 9, 10, "#0000", ink, 5);
    p.path("M8 85Q25 84 26 98L31 99Q29 73 6 80Z", "#5badb7", ink);
    p.oval(0, 86, 17, 13, p.h(-14, 17, "#104457", "#66dfd4", "#0b667a"), ink, 1.4);
    p.star(0, 86, 8, gold, 8);
    p.oval(0, 99, 13, 3, "#45ada8", ink, 1.4);
    p.oval(0, 104, 4, 3, gold, ink);
    steam(p, t, 30, 98, 0.94);
  });
}
export function shop(p: Pen, f: Frame) {
  p.box(-354, 17, 313, 232, p.h(-354, -41, "#764135", "#eb904c", "#914737"), 2, ink, 3);
  p.flecks(-355, 18, 310, 204, 245, 2.4);
  p.box(-343, 26, 293, 182, "#6c2d2a", 1, ink, 2);
  for (const x of [-295, -199, -103]) stainedGlass(p, x, 41, 1.04);
  for (const x of [-342, -247, -151, -54]) {
    wood(p, x - 5, 20, 11, 199);
    for (const y of [26, 35, 194, 204]) p.box(x - 8, y, 17, 6, "#d98742", 1, ink, 1);
  }
  eaves(p, -365, 238, 335);
  tiles(p, -351, 205, 308, 14);
  for (const a of [-318, -75]) {
    p.line(a, 216, a, 194, ink, 1.5);
    lamp(p, a, 184, 0.64, f.t);
  }
  wood(p, -348, 45, 95, 11, true);
  wood(p, -342, 7, 10, 38);
  wood(p, -276, 7, 10, 38);
  carpet(p, -303, 33, 0.52);
  samovar(p, -298, 56, f.t);
}
export function bakery(p: Pen, f: Frame) {
  terrace(p, 131, 259, 149, 84, 8, f.t, true);
  bakeryWindow(p, f, true);
  for (const x of [143, 268]) wood(p, x - 4, 116, 8, 120);
  p.box(140, 113, 132, 9, "#763735", 2, ink);
  tiles(p, 141, 121, 130, 9);
  carpet(p, 264, 103, 0.31);
  for (const x of [145, 268]) {
    p.box(x - 8, 155, 16, 14, "#da632f", 2, ink);
    for (let i = -1; i <= 1; i++) {
      p.line(x, 168, x + i * 7, 180 + 3 * i, "#25654a", 1.5);
      p.star(x + i * 7, 180 + i * 3, 5, "#ec4d40", 6);
    }
  }
}
