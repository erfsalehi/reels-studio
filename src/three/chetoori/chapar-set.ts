import { Pen, ink, gold } from "./pen";
import { frac } from "./math";
import { rosette } from "./chapar-horse";
import { palms } from "./chapar-land";
const { sin } = Math;

function frieze(p: Pen, x: number, y: number, n: number, h: number) {
  p.box(x, y, h * n, h, "#096679", 0, "#321931", 1.3);
  for (let j = 0; j < n; j++) {
    const a = x + h * (j + 0.5);
    p.box(a - h / 2 + 0.5, y + 1, h - 1, h - 2, j % 2 ? "#145176" : "#0b7880");
    rosette(p, a, y + h / 2, h * 0.392);
  }
  p.line(x, y + h, x + n * h, y + h, gold, 1.3);
  p.line(x, y, x + n * h, y, gold, 1.3);
}
export function pennant(p: Pen, t: number, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.line(0, -10, 0, 92, ink, 4);
    p.line(0, -9, 0, 91, "#b35b2d", 2.5);
    p.oval(0, 93, 5, 7, gold, ink, 1.6);
    const v = sin(t * 5 + x) * 6;
    p.path(
      `M0 85Q-18 76 -43 80L-83 ${74 + v} -59 ${61 + v} -76 ${46 + v}Q-41 56 -27 52T0 55Z`,
      p.h(-66, 0, "#8d1940", "#e43f27", "#80193a"),
      ink,
      1.4,
    );
    rosette(p, -24, 67, 10);
    p.path(`M-7 82Q-27 74 -44 77L-71 ${72 + v}`, null, gold, 1.5);
  });
}
function bull(p: Pen, d: number) {
  p.group(
    0,
    0,
    0,
    d,
    () => {
      p.path("M-2 0L32 4Q53 6 54 28L50 49L28 50Q26 37 0 32Z", p.h(0, 53, "#31546b", "#5a9eae", "#23465c"), ink, 2);
      p.path("M30 46L18 60Q32 61 39 52M48 51Q60 57 59 68Q71 57 57 45Z", gold, ink, 1.9);
      p.path("M32 47Q39 60 55 51L66 34L75 31L74 21L59 18L41 28Z", p.v(17, 55, "#347482", "#73babb", "#b1dfcb"), ink, 2);
      p.path("M37 50Q17 62 25 74Q12 56 33 42Z", gold, ink, 2);
      p.oval(53, 41, 4, 3, "#fdf4d4", ink, 1.2);
      p.oval(54, 41, 1.9, 2, ink);
      p.oval(69, 28, 2.1, 1.9, ink);
      for (let j = 0; j < 6; j++) p.oval(34 + 2 * sin(j), 15 + j * 5.7, 3.8, 3.8, "#0a384f", gold, 0.67);
      p.path("M4 13Q7 7 19 11L28 8", null, gold, 1.8);
    },
    1,
  );
}
function column(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.box(-25, 29, 50, 203, p.h(-25, 25, "#604044", "#be7751", "#ffe1a0", "#c27f5d", "#764249"), 2, ink, 2);
    for (let j = -3; j <= 3; j++) {
      p.line(j * 6.6, 32, j * 6.6, 216, "#5525327d", 2);
      p.line(j * 6.6 + 1.6, 37, j * 6.6 + 1.6, 213, "#fbd99d94", 1.4);
    }
    for (let i = 0; i < 3; i++)
      p.box(
        -46 + i * 6,
        10 * i,
        92 - 12 * i,
        12,
        p.v(i * 10, i * 10 + 12, "#90513e", "#f8b459", "#ffe69c"),
        2,
        ink,
        1.5,
      );
    for (let j = -4; j <= 4; j++) p.oval(j * 6.7, 35, 3.7, 12, "#0b7278", "#efbe6b", 1, j * 0.13);
    p.box(-31, 46, 62, 7, gold, 1, ink, 1.4);
    p.box(-32, 210, 64, 9, "#f6b555", 2, ink);
    p.path("M-28 218L-39 254H39L28 218Z", p.v(216, 254, "#0b3449", "#31928c"), ink, 1.8);
    for (let j = -3; j < 4; j++) p.oval(j * 8.6, 237, 3.6, 14, "#43b0a7", gold, 1.2, -j * 0.07);
    p.box(-43, 252, 86, 8, gold, 2, ink);
    for (const d of [-1, 1]) {
      p.oval(23 * d, 267, 13, 13, "#135170", ink, 1.8);
      rosette(p, 23 * d, 267, 10);
      p.group(0, 276, 0, 0.845, () => bull(p, d));
    }
  });
}
export function palace(p: Pen, t: number, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    for (const dx of [-367, 335]) palms(p, dx, 3, 1.77, t);
    p.box(-268, 0, 536, 295, p.v(0, 297, "#bd6541", "#f7c57c", "#864439"), 2, ink, 2);
    for (let j = -2; j <= 2; j++) {
      const a = j * 95;
      p.box(a - 39, 24, 78, 213, p.v(37, 232, "#17506b", "#071f3e", "#371e35"), 1, "#e7a24b", 5);
      for (let q = 0; q < 5; q++) p.line(a - 35 + q * 17, 30, a - 35 + q * 17, 232, "#21556879", 1.1);
      p.box(a - 43, 234, 86, 8, "#d09356", 0, ink);
    }
    frieze(p, -260, 247, 26, 20);
    for (let i = 0; i < 6; i++) p.box(-313 + 11 * i, i * 7, 626 - i * 22, 8, "#eeb377", 0, "#67323b", 1.6);
    for (const d of [-1, 1]) {
      column(p, d * 196, 20, 0.96);
      column(p, d * 64, 20, 0.96);
      pennant(p, t, d * 217, 353, 0.94);
    }
    p.box(-283, 334, 566, 33, p.v(334, 367, "#663037", "#b05b35", "#ecb555"), 1, ink, 2);
    frieze(p, -280, 337, 28, 20);
    p.box(-296, 360, 592, 13, gold, 2, ink, 2);
    for (let j = -11; j <= 11; j++) p.path(`M${j * 25 - 11} 373v7h6v6h10v-6h6v-7Z`, "#ed9849", ink, 1.4);
    p.glow(0, 88, 215, "#ffaf3a", 0.29);
  });
}
export function post(p: Pen, t: number, x: number, y: number, k: number, amount = 1) {
  if (amount <= 0) return;
  p.group(x, y, 0, k, () => {
    // Build upward with full-sized bricks and lintels.
    p.clip("M-370 -30h735v" + (30 + 398 * amount) + "h-735Z", () => {
      p.box(-223, 0, 446, 193, p.v(0, 194, "#7d4139", "#d4763e", "#f3ab53"), 1, ink, 2.3);
      for (let j = 0; j < 13; j++) {
        p.line(-216, j * 14, 216, j * 14, "#8842346b", 1);
        for (let i = 0; i < 12; i++) {
          const a = -203 + 33 * i + 17 * (j % 2);
          p.line(a, j * 14, a, j * 14 + 14, "#87473670", 1.1);
        }
      }
      p.flecks(-217, 0, 420, 188, 270, 2);
      for (let i = -1; i <= 1; i++) {
        const a = i * 107;
        p.box(a - 41, 1, 82, 149, p.v(1, 151, "#713031", "#311831", "#140e22"), 2, ink, 2);
        for (let q = -1; q <= 1; q++) p.box(a + q * 23 - 9, 94, 18, 23, "#14273c", 1, "#61353a", 2);
        p.box(a - 50, 147, 100, 10, "#6b3229", 1, ink, 1.8);
        for (let d of [-1, 1]) {
          const b = a + 45 * d;
          p.box(b - 6, 5, 12, 140, p.h(b - 6, b + 6, "#613133", "#e28a47", "#723039"), 0, ink, 1.3);
          p.box(b - 9, 123, 18, 8, gold, 1, ink, 1);
        }
      }
      for (const a of [-206, 206]) {
        p.box(a - 24, 0, 48, 210, p.h(a - 24, a + 24, "#a5532a", "#f1a051", "#954631"), 0, ink, 2);
        p.box(a - 30, 199, 60, 11, gold, 1, ink);
        for (let q = -1; q <= 1; q++) p.box(a + q * 20 - 7, 210, 14, 15, "#f7b664", 1, ink);
        rosette(p, a, 147, 15);
      }
      frieze(p, -182, 167, 21, 17);
      p.box(-193, 186, 386, 10, "#f6b45e", 1, ink, 2);
      for (let j = -7; j <= 7; j++) p.box(j * 24 - 8, 195, 16, 12, "#ca6e3d", 0.6, ink, 1);
      for (const a of [-197, 205]) pennant(p, t, a, 219, 1.28);
      p.box(-235, 0, 470, 9, "#ce773e", 1, ink, 2);
      p.line(-232, 8, 232, 8, gold, 1.6);
    });
  });
}
export function trough(p: Pen, x: number, t: number, drink: number) {
  p.group(x, 1, 0, 1, () => {
    p.oval(0, 0, 47, 5, "#5c322966");
    p.path("M-32 31L-26 0H26L32 31Z", p.h(-31, 30, "#5e3b38", "#dd9761", "#a15e3a"), ink, 1.8);
    p.box(-35, 25, 70, 7, "#ffce87", 2, ink, 1.6);
    p.oval(0, 32, 34, 4, "#254f60", ink, 1.2);
    p.oval(0, 32, 31, 3, "#65e6cb");
    p.line(-18, 31, 14, 31, "#ecffca", 0.9);
    rosette(p, 0, 14, 8.4);
    p.fade(drink, () => {
      const k = frac(t * 2.9);
      p.oval(-3, 33, 5 + 18 * k, 3 * k, "#0000", "#ffe7bd", 1);
      for (let j = 0; j < 6; j++) {
        const a = frac(t * 1.6 + j * 0.19);
        p.oval((j % 2 ? 1 : -1) * (10 + 18 * a), 33 + 42 * a * (1 - a), 1.2, 2, "#9afff7");
      }
    });
  });
}
