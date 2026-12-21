import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { gold, ink, Pen, type Pt, type Color } from "./pen";
const { sin, cos, PI } = Math;
export type Painting = (p: Pen, f: Frame) => void;
export type Place = {
  sky: Painting;
  distance: Painting;
  draw: Painting;
  atmosphere?: Painting;
};
export function shot(f: Frame, id: string, a: number, b: number) {
  return ramp(f.phase(id), a, b);
}
export function range(t: number, a: number, b: number, c: number, d: number) {
  return ramp(t, a, b) * (1 - ramp(t, c, d));
}
export function cue(f: Frame, id: string, i: number, secs = 0.39) {
  return f.id === id ? f.word(i, secs) : f.phase(id);
}
export function local(p: Pen, f: Frame, fn: () => void) {
  p.group(f.cam.x, f.cam.y, 0, f.cam.w / 1080, fn);
}
// Keep the head of a leader attached to the illustrated object as the camera moves.
// The label itself is typeset in the studio's Persian compositor.
export function pin(p: Pen, f: Frame, id: string, x: number, y: number, r = 0) {
  if (f.id !== id || !f.marker) return;
  const [start, end] = f.marker;
  const a = range(f.local, start, start + 6, end - 7, end);
  if (!a) return;
  const k = f.cam.w / 1080,
    xx = (x - f.cam.x) / k,
    yy = (y - f.cam.y) / k;
  if (Math.abs(xx) > 462 || yy > 485 || yy < -343) return;
  const lift = yy + (575 - yy) * 0.3;
  local(p, f, () =>
    p.fade(a, () => {
      const path = new Path2D();
      path.moveTo(0, 583);
      path.lineTo(xx, lift);
      path.lineTo(xx, yy);
      p.shade(path, null, "#04151c9f", 7);
      p.shade(path, null, "#fff4cf", 3);
      p.glow(xx, yy, 26, gold, 0.5);
      p.oval(xx, yy, 7, 7, "#ffdf85", "#462f20", 2);
      if (r > 0) p.oval(xx, yy, (r / k) * (1 + 0.035 * sin(f.t * 8)), (r / k) * (1 + 0.035 * sin(f.t * 8)), "#ffa63b16", gold, 3);
    }),
  );
}
export function pulse(p: Pen, x: number, y: number, u: number, r: number, color = gold) {
  p.fade(Math.sin(u * PI), () => {
    p.oval(x, y, r * u, r * u, "#fffcdd09", color, 2);
    for (let i = 0; i < 8; i++) {
      const k = (i * PI) / 4;
      p.line(x + r * u * cos(k), y + r * u * sin(k), x + r * (u + 0.17) * cos(k), y + r * (u + 0.17) * sin(k), color, 2);
    }
  });
}
export function trail(p: Pen, pts: Pt[], t: number, amount = 1, color = "#66f6ff", width = 4) {
  if (amount <= 0) return;
  const total = [0];
  for (let i = 1; i < pts.length; i++)
    total.push(total[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = total[total.length - 1],
    len = L * amount;
  const point = (m: number): Pt => {
    let j = 1;
    while (j < total.length - 1 && total[j] < m) j++;
    const a = (m - total[j - 1]) / (total[j] - total[j - 1] || 1);
    return [mix(pts[j - 1][0], pts[j][0], a), mix(pts[j - 1][1], pts[j][1], a)];
  };
  const path = new Path2D();
  path.moveTo(...pts[0]);
  for (let j = 1; j < total.length && total[j] < len; j++) path.lineTo(...pts[j]);
  path.lineTo(...point(len));
  p.fade(0.19, () => p.shade(path, null, color, width * 3.4));
  p.shade(path, null, color, width);
  p.fade(0.7, () => p.shade(path, null, "#ffffed", width * 0.28));
  const space = Math.min(110, L / 2);
  for (let m = frac(t * 1.6) * space; m < len; m += space) {
    const [x, y] = point(m),
      [X, Y] = point(m + 1);
    p.group(x, y, Math.atan2(Y - y, X - x), width * 0.68, () =>
      p.poly(
        [
          [4, 0],
          [-3, 3],
          [-1, 0],
          [-3, -3],
        ],
        "#fff8cb",
        "#613223",
        0.5,
      ),
    );
  }
  if (amount < 1) p.glow(...point(len), width * 6, color);
}
export function wood(p: Pen, x: number, y: number, w: number, h: number, lit = false) {
  p.box(
    x,
    y,
    w,
    h,
    lit ? p.v(y, y + h, "#8c422a", "#df8d43", "#ffe6a1") : p.v(y, y + h, "#4c2731", "#89412b", "#b2653c"),
    1,
    ink,
    1.6,
  );
  for (let i = 0; i < Math.min(16, (w * h) / 180); i++) {
    const k = x + rand(i + 8) * w * 0.77,
      a = y + rand(i + 17) * h;
    p.line(k, a, k + rand(i) * w * 0.2, a + 0.4, "#401a263e", 0.9);
  }
  if (w > 12 && h > 5) for (const x1 of [x + 4, x + w - 4]) p.oval(x1, y + h * 0.54, 1.2, 1.2, "#2e1d29");
}
export function beam(p: Pen, x: number, y: number, X: number, Y: number, w = 9, bright = false) {
  p.group(x, y, Math.atan2(Y - y, X - x), 1, () => wood(p, 0, -w / 2, Math.hypot(X - x, Y - y), w, bright));
}
export function lamp(p: Pen, x: number, y: number, s: number, t: number, light = 1) {
  p.group(x, y, 0.035 * sin(t * 2.7 + x), s, () => {
    const flicker = light * (0.95 + 0.034 * sin(17 * t) + 0.014 * sin(21 * t));
    p.oval(0, 10, 5, 7, "#fff0", "#543342", 2);
    p.path("M-12 7L-9 -16Q0 -21 9 -16L12 7Z", p.h(-12, 12, "#764427", "#ede0ad", "#764427"), ink, 2);
    p.box(-9, -16, 18, 23, light ? "#ff8b21" : "#534747", 3);
    p.path("M-16 7L-6 14H6L16 7Z", "#753527", ink, 2);
    p.box(-13, -20, 26, 6, "#612f28", 2, ink);
    for (const z of [-8, 8]) p.line(z, 6, z, -14, "#7f3724", 2);
    p.fade(flicker, () => {
      p.glow(0, -7, 98, "#ff8919", 0.62);
      p.glow(0, -6, 37, "#ffba3d");
      p.oval(0, -7, 4, 8, "#fffbab");
      p.oval(-1, -9, 1.8, 4, "#ffffff");
    });
  });
}
export function wheel(p: Pen, x: number, y: number, r: number, angle: number, style: "iron" | "wood" | "paddle" = "wood") {
  const steel = style === "iron",
    blade = style === "paddle";
  p.group(x, y, angle, r / 46, () => {
    p.oval(0, 0, 45, 45, "#3114223b", ink, 10);
    p.oval(0, 0, 45, 45, "#0000", steel ? "#547082" : "#b95d30", 6);
    for (let j = 0; j < 12; j++)
      p.group(0, 0, (j * tau) / 12, 1, () => {
        p.line(6, 0, 42, 0, ink, 6);
        p.line(6, 0, 42, 0, steel ? "#7fa7a7" : "#bd6d36", 3.9);
        if (blade) wood(p, 39, -4, 18, 8, true);
        p.oval(45, 0, 1.7, 1.7, steel ? "#e6ecdc" : gold);
      });
    p.oval(0, 0, 11, 11, "#583435", ink, 2);
    p.oval(0, 0, 8, 8, "#f2ad54");
    p.oval(0, 0, 4.7, 4.7, "#19344a");
  });
}
export function belt(p: Pen, a: Pt, b: Pt, r: number, t: number) {
  const [x, y] = a,
    dx = b[0] - x,
    dy = b[1] - y,
    d = Math.hypot(dx, dy);
  p.group(x, y, Math.atan2(dy, dx), 1, () => {
    for (const dir of [-1, 1]) {
      p.line(0, r * dir, d, r * dir, "#211926", 4.2);
      p.line(0, r * dir, d, r * dir, "#bf7b45", 2.3);
      for (let i = frac(t * 4 * dir) * 18; i < d - 4; i += 18) p.line(i, r * dir, i + 4, r * dir, "#ffe181", 1.3);
    }
    for (const u of [0, d]) wheel(p, u, 0, r, -t * 7, "iron");
  });
}
export function breeze(p: Pen, x: number, y: number, d: number, h: number, t: number, alpha = 1) {
  p.fade(alpha, () => {
    for (let i = 0; i < 17; i++) {
      const a = frac(t * 0.76 + rand(2 * i + 1)),
        xx = x + d * a,
        yy = y + h * (rand(i) - 0.5) + 3 * sin(a * 12 + i);
      p.line(xx, yy, xx + Math.sign(d) * rand(i) * 30, yy + sin(i + t * 7) * 3, i % 2 ? "#dcfffdbb" : "#fff7c0ca", 0.7 + rand(i));
    }
  });
}
export function drifting(p: Pen, f: Frame, flake = false, opacity = 1) {
  local(p, f, () =>
    p.fade(opacity, () => {
      for (let j = 0; j < (flake ? 182 : 75); j++) {
        const u = frac(rand(j) - f.t * (0.03 + 0.09 * rand(j + 18)) * (flake ? 1 : -0.5));
        const x = frac(rand(j + 31) + 0.03 * sin(f.t * 0.72 + j) + (flake ? -0.042 : 0.012) * f.t) * 1140 - 570,
          y = u * 1950 - 975;
        const r = 1 + rand(j + 967) ** 4 * (flake ? 6 : 3);
        p.oval(x, y, r, r, flake ? "#ecf6ffb5" : "#ffe6ac7d");
        if (j % 7 === 0) p.glow(x, y, r * 3, flake ? "#caaeff" : "#ff991b", 0.45);
      }
    }),
  );
}
export function burst(p: Pen, x: number, y: number, t: number, d: number, c: Color = gold) {
  for (let i = 0; i < 38; i++) {
    const u = frac(t + rand(i)),
      v = rand(i + 1) * 2 - 1;
    p.fade(1 - u, () =>
      p.oval(x + v * u * d, y + (1.2 * rand(i + 4) * u - u * u) * d, rand(i) * 3 + 1, 1.7, c, undefined, 1, i + 5 * u),
    );
  }
}
