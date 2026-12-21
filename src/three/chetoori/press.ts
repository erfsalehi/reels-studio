import { Pen, ink, gold } from "./pen";
import { mix, ramp, frac, rand, tau } from "./math";
import { wood, beam } from "./place";
const { sin, cos } = Math;
export function book(p: Pen, x: number, y: number, k: number, t: number, open = 0, wave = 0, paw = 0) {
  p.group(x, y, 0, k, () => {
    p.oval(1, 0, 45, 5, "#1d122863");
    p.box(-39, 0, 80, 7, "#981e26", 1, ink, 1.3);
    p.box(-37, 4, 74, 13, p.v(4, 17, "#cb8541", "#ffe1a1"), 1, ink, 1);
    for (let i = 0; i < 3; i++) p.line(-34, 7 + 3 * i, 37, 8 + 3 * i, "#ac6034", 0.7);
    p.box(-40, 0, 7, 21, "#a22426", 1, ink, 1);
    p.group(-37, 18, open * Math.PI * 0.82, 1, () => {
      p.box(0, 0, 78, 5, "#cf2e23", 2, ink, 1.4);
      p.line(3, 3, 75, 3, gold, 1);
      p.box(6, 0, 3, 5, gold);
      p.box(69, 0, 3, 5, gold);
    });
    if (open > 0)
      for (let i = 1; i <= 5; i++) {
        const a = open * (Math.PI * 0.78 * (1 - i / 5) + 0.19 + 0.24 * sin(t * 5 + i));
        p.group(-37, 17, a, 1, () => {
          const h = 12 * wave * sin(t * 2.7 + i);
          p.path(`M0 0Q15 ${2 + h} 27 3T51 3T73 ${3 - h}l0 -2Q37 -3 0 0Z`, "#fff2c7", "#915b3f", 0.9);
        });
      }
    if (paw > 0) {
      p.fade(paw, () =>
        p.group(8, 15, -0.06, 1, () => {
          p.box(-25, 0, 49, 42, "#fff2ce", 1, "#965638", 1);
          p.box(-23, 2, 45, 38, "#fff0", 0, "#915139", 0.5);
          p.line(-19, 34, 19, 34, "#c09358", 1);
          for (let j = 0; j < 3; j++) p.line(-19, 8 + j * 4, -4, 8 + j * 4, "#84553e", 0.6);
          footprint(p, 7, 18, 1);
        }),
      );
    }
  });
}
export function footprint(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, -0.28, k, () => {
    p.oval(0, 0, 7.3, 5.9, "#bd2939");
    for (const a of [-1.17, -0.41, 0.4, 1.18]) p.oval(sin(a) * 9.4, 11 * cos(a), 2.6, 3.8, "#bd2939", undefined, 0, -a * 0.6);
  });
}
export function library(p: Pen, x: number, y: number, w: number, h: number, built = 1) {
  p.group(x, y, 0, 1, () => {
    const col = ["#b33b34", "#20888a", "#c78432", "#76548c", "#202e4a", "#568c69"];
    p.box(0, 0, w, h, p.v(0, h, "#211931", "#452333", "#23182a"), 3, ink);
    for (let k = 0; k < 4; k++) {
      const row = (h / 4) * k;
      wood(p, -4, row, w + 8, 6, true);
      for (let i = 0; i < Math.floor((w - 10) / 10); i++) {
        const x1 = 7 + i * 10,
          h1 = (h / 4 - 8) * (0.62 + rand(23 * k + i) * 0.37);
        if (k * 0.25 + (i / w) * 2.5 >= built) continue;
        p.group(x1, row + 6, i === 4 ? -0.15 : i === 3 ? 0.12 : 0, 1, () => {
          p.box(0, 0, 9, h1, col[Math.floor(6 * rand(157 * k + i))], 1, "#201825", 1);
          p.line(2, 2, 2, h1 - 2, "#ffcf8855", 1);
          p.line(2, 4, 7, 4, gold, 0.9);
          p.line(2, h1 - 4, 7, h1 - 4, gold, 0.8);
          if (i % 2 === 0) p.star(4.5, h1 * 0.62, 2.4, gold, 4);
        });
      }
      p.box(5, row + h / 4 - 9, w - 10, 9, p.v(row + h / 4 - 9, row + h / 4, "#1e122000", "#1e122081"));
    }
    for (const a of [0, w - 6]) beam(p, a + 3, 0, a + 3, h, 8);
    wood(p, -6, h, w + 12, 8, true);
  });
}
export function clock(p: Pen, x: number, y: number, r: number, seconds: number, lit = false) {
  p.group(x, y, 0, r / 50, () => {
    p.oval(0, 0, 55, 55, "#162136", ink, 3);
    p.oval(0, 0, 50, 50, p.grad(-30, -20, 38, 45, "#936137", "#ffda78", "#ffc971"), ink, 1.6);
    p.oval(0, 0, 44, 44, p.v(-45, 46, "#fff0bf", "#ffd186"), "#673031", 2);
    for (let j = 0; j < 12; j++) p.group(0, 0, (tau * j) / 12, 1, () => p.line(0, 33, 0, 40, "#56332c", j % 3 === 0 ? 4 : 2));
    for (const [length, step] of [
      [22, 43200],
      [31, 3600],
      [38, 60],
    ])
      p.group(0, 0, (-seconds * tau) / step, 1, () =>
        p.line(0, -6, 0, length, step === 60 ? "#c52824" : ink, step === 60 ? 1.8 : 4),
      );
    p.oval(0, 0, 4, 4, gold, ink);
    if (lit) p.glow(0, 0, 78, "#ffaf50", 0.3);
  });
}
export function envelope(p: Pen, x: number, y: number, k: number, a = 0) {
  p.group(x, y, a, k, () => {
    p.box(-39, -21, 78, 45, "#f3cf86", 2, ink);
    p.path("M-38 -20L0 9L38 -20M-38 23L0 -5L38 23Z", "#fff3cd", "#92653b", 1.3);
    p.oval(0, -1, 8, 7, "#c53830", "#761f2e", 1.5);
    p.star(0, -1, 5, gold, 6);
  });
}
export function brassFan(p: Pen, x: number, y: number, r: number, t: number) {
  p.group(x, y, t, r / 30, () => {
    p.oval(0, 0, 32, 32, "#141833", "#ce8751", 4);
    for (let j = 0; j < 5; j++)
      p.group(0, 0, (j * tau) / 5, 1, () =>
        p.path("M0 0Q-16 19 -8 25Q6 33 12 21Q12 11 0 0", p.h(-8, 11, "#ab4b24", "#e18e3d", "#ffdf7b"), ink, 1),
      );
    p.oval(0, 0, 7, 7, gold, ink, 2);
  });
}
