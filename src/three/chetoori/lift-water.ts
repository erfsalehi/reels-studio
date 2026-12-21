import type { Frame } from "./clock";
import { ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold } from "./pen";
import { lift, hoist, watering } from "./lift-motion";
import { tiles } from "./town";
import { shot } from "./place";
import { rock } from "./lift-market";
const { sin, cos, PI } = Math;

function ripples(p: Pen, x: number, y: number, t: number, k: number) {
  for (let i = 0; i < 4; i++) {
    const u = frac(0.71 * t + 0.25 * i);
    p.fade(1 - u, () => p.oval(x, y, u * k, 3 * u, "#0000", "#efffff", 1.3));
  }
}
function drops(p: Pen, x: number, y: number, t: number, k: number) {
  for (let i = 0; i < 15; i++) {
    const v = frac(t * 1.95 + rand(i)),
      q = rand(i + 41) - 0.5;
    p.fade(1 - v, () =>
      p.oval(
        x + q * 33 * v * k,
        y + 4 * v * (1 - v) * (4 + rand(i + 17) * 13) * k,
        0.97 * k,
        (0.91 + rand(i)) * k,
        i % 2 ? "#7af5f3" : "#fffee6",
      ),
    );
  }
}

export function source(p: Pen, f: Frame) {
  const b = f.phase,
    t = f.t;
  // Water remains visible in the headrace, behind the operator.
  const ready = shot(f, "spring", 0.36, 0.63);
  p.group(360, 518, 0, 1, () => {
    p.path(
      "M-23 0V70Q-18 126 36 135L66 159 88 146 179 110 321 79V0Z",
      p.h(-20, 218, "#79403b", "#cb8758", "#70413c"),
      ink,
      2,
    );
    for (let j = 0; j < 21; j++) rock(p, 16 + rand(j) * 146, 20 + rand(j + 6) * 102, 1.3 + rand(j + 7) * 2.1, j);
    p.path("M-15 26V99Q-14 120 18 135Q52 121 51 98V26Z", "#15485c", ink, 3);
    p.path("M-11 34V101Q-7 121 18 129Q45 115 47 100V34Z", "#153345", gold, 1.9);
    for (let j = -2; j <= 2; j++) p.star(18 + j * 11, 116 - j * j * 3, 5, j % 2 ? "#24d9d4" : "#ffe9a3", 8);
    p.oval(16, 93, 13, 13, "#af5a26", gold, 2.4);
    p.oval(13, 93, 8, 7, "#1b2432", ink, 1.4);
    p.path("M9 96Q-8 96 -20 77L-8 72Q0 90 14 90Z", "#2bdfed", "#197892", 1.6);
    p.path("M8 95Q-6 94 -16 76", null, "#ebffed", 2.4);
    p.oval(-4, 73, 55, 12, "#5a3d3f", ink, 2);
    p.oval(-4, 76, 51, 9, "#12bdd5", "#eff8cb", 1.5);
    ripples(p, -14, 77, t, 34);
    drops(p, -14, 76, t, 1.03);
    for (let j = 0; j < 3; j++) p.oval(6 + rand(j) * 27, 76 + rand(j + 3) * 4, 4 + rand(j + 8) * 5, 0.86, "#d1fffc");
    tiles(p, -56, 52, 109, 13);
  });
  for (const a of [171, 289, 331]) {
    p.box(a - 4, 513, 8, 66, "#72372b", 1, ink, 1.2);
    p.line(a - 15, 578, a + 15, 578, "#cf883c", 5);
  }
  const pipe = "M356 593L93 586";
  p.path(pipe, null, ink, 18);
  p.path(pipe, null, "#ae592f", 15);
  p.path(pipe, null, "#225461", 11);
  p.path(pipe, null, "#20b8cc", 8);
  for (let i = 0; i < 18; i++) {
    const v = frac(rand(i) + t * 0.344);
    p.line(350 - v * 251, 594 - 7 * v, 344 - v * 251, 593 - 7 * v, "#95fff4", 1.8);
  }
  for (let i = 0; i < 6; i++) p.box(108 + i * 40, 577 + i, 7, 18, "#cf844d", 2, ink, 1);
  p.fade(ready, () => p.glow(317 - 192 * ramp(b("spring"), 0.647, 0.968), 590, 32, "#65feff", 0.52));
  // The elbow pipe sits beside the lifting cable and clears the rim.
  p.path("M109 586H97Q84 586 84 574", null, ink, 16);
  p.path("M109 586H97Q84 586 84 574", null, "#c4722f", 12);
  p.path("M109 588H97Q86 588 86 578", null, "#ffdf89", 2);
  p.box(75, 571, 18, 6, "#f9b251", 1.4, ink, 1.3);
  const a = lift(f).tap;
  p.group(107, 594, 0, 1, () => {
    p.line(0, -7, 0, 8, ink, 6);
    p.oval(0, 8, 10, 3, "#a42431", ink, 1.45);
    p.line(-7 * cos(a * PI), 9, 7 * cos(a * PI), 9, "#fa7f38", 1.7);
  });
}
export function tank(p: Pen, f: Frame) {
  const l = lift(f),
    k = l.installed;
  if (!k) return;
  const x = hoist.right,
    y = l.right + 8 + 38 * (1 - k);
  p.group(x, y, 0, k, () => {
    p.box(-39, 0, 78, 46, "#133547", 6, ink, 2.5);
    p.box(-37, 2, 74, 43, "#1d5566", 4, "#be722f", 2.7);
    p.box(-33, 4, 66, 39, p.h(-33, 33, "#143446", "#518190", "#133348"), 2, "#f1c170", 0.85);
    const top = 5 + 37 * l.fill;
    if (l.fill > 0) {
      p.clip("M-32 4H32V42H-32Z", () => {
        p.box(-32, 4, 64, top - 4, p.v(5, top, "#076a9e", "#00cace", "#9bf7e3"));
        p.path(`M-32 ${top}q13 ${1.4 * sin(f.t * 6)} 31 0t33 0`, null, "#eaffff", 1.3);
        for (let j = 0; j < 9; j++) {
          const v = frac(f.t * 1.48 + rand(j));
          p.oval(rand(j + 8) * 49 - 24, 5 + v * (top - 5), 0.85, 0.86, "#c6fffcc7");
        }
      });
    }
    for (let i = 0; i < 6; i++) p.line(-31, 8 + 6 * i, -26 + (i % 2) * 4, 8 + i * 6, "#fdfed1", 1);
    p.path("M-17 6L-7 41M-10 6L0 41", null, "#f2ffff55", 3);
    for (const a of [-35, 35]) p.box(a - 2, -1, 5, 49, "#dda451", 1, ink, 1);
    p.box(-37, 43, 76, 4, "#e0a056", 1, ink, 1);
    p.box(10, 43, 18, 4, "#063746", 1);
    p.path("M34 8H42V23L55 18", null, ink, 9);
    p.path("M34 8H42V23L55 18", null, "#d58731", 6);
    p.line(39, 23, 39, 9, gold, 1);
    p.oval(43, 27, 4, 4, "#bd2c28", ink, 1);
  });
  const dy = y + 5 + 37 * l.fill;
  p.fade(l.tap, () => {
    p.line(84, 571, 84, dy, "#0eb4da", 7);
    p.line(82, 572, 82, dy, "#d6fffc", 1.7);
    drops(p, 84, dy, f.t, 0.7);
  });
}

function flower(p: Pen, x: number, y: number, k: number, t: number, seed: number) {
  p.group(x, y, 0.035 * sin(t * 2 + seed), 0.95, () => {
    p.path("M-15 24L-10 0H10L15 24Z", p.h(-15, 15, "#763634", "#ed8842", "#9f412c"), ink, 1.4);
    p.box(-18, 20, 36, 6, "#d56332", 1.5, ink);
    for (const j of [-1, 0, 1]) p.star(j * 8, 12, 4, gold, 6);
    for (let j = -2; j <= 2; j++) {
      const dx = 9 * j,
        dy = 25 + (31 - 4 * Math.abs(j) + 6 * rand(seed + j)) * k + 10;
      const col = j % 2 ? "#377e35" : "#136343";
      p.path(`M0 25Q${dx} ${24 + 22 * k} ${dx} ${dy}`, null, col, 2.5);
      p.oval(dx, dy - 5, 4.6, 12, col, "#1b513a", 0.8, -j * 0.41);
      if (k > 0)
        p.group(dx, dy + 5, 0, k, () => {
          for (let l = 0; l < 5; l++)
            p.oval(4 * cos((tau * l) / 5), 4 * sin((tau * l) / 5), 3.7, 3.8, seed % 2 ? "#e83730" : "#fed345");
          p.oval(0, 0, 2.8, 2.9, seed % 2 ? gold : "#b9452d");
        });
    }
  });
}
export function irrigation(p: Pen, f: Frame) {
  const g = watering(f),
    t = f.t;
  const d = lift(f).drain;
  p.box(111, 0, 245, 21, "#743e38", 2, ink);
  tiles(p, 113, 1, 240, 14);
  p.box(108, 15, 248, 14, "#522b31", 3, ink);
  const flow = ramp(g, 0.095, 0.336);
  for (let i = 0; i < 5; i++) {
    flower(p, 147 + i * 43, 26, ramp(g, 0.127 + i * 0.035, 0.233 + i * 0.042), t, i);
  }
  const head = 123 + 215 * flow;
  if (flow > 0) {
    p.box(111, 17, head - 111, 9, p.v(17, 26, "#009ab3", "#4dfdf2"), 1);
    p.line(111, 24, head, 24, "#b8ffff", 1.4);
    p.glow(head, 22, 18, "#89ffe8", 0.72);
    for (let j = 0; j < 16; j++) {
      const x = 113 + frac(t * 0.52 + j / 16) * 219;
      if (x >= head - 5) continue;
      p.line(x, 21, x + 5, 21, "#f1ffaa", 1.2);
    }
  }
  p.fade(d, () => {
    p.path("M120 44Q130 40 130 23", null, "#07c9df", 7);
    p.path("M120 44Q128 40 128 23", null, "#eafff8", 1.94);
    drops(p, 130, 23, t, 0.8);
  });
}
