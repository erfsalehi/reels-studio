import { Vector3 } from "three";
import { mix, ramp, frac, rand, tau } from "./math";
import type { Frame } from "./clock";
import { Pen, ink, gold, type Pt } from "./pen";
import { wood, wheel } from "./place";
import { noghl } from "./ensemble";
const { sin, cos, PI } = Math;
export const radius = 164,
  rise = 181,
  run = Math.hypot(radius * tau, rise),
  joinX = -70,
  spacing = 84,
  cars = 16;
// Arc length is the track coordinate. A carriage keeps its distance from the
// engine through the full turn, independent of the projected screen distance.
export function railPoint(d: number): Vector3 {
  if (d < 0) return new Vector3(joinX + d, 42, radius);
  if (d > run) return new Vector3(joinX + d - run, 42 + rise, radius);
  const a = (d / run) * tau;
  return new Vector3(joinX + radius * sin(a), 42 + (rise * d) / run, radius * cos(a));
}
export function side(q: Vector3, angle: number): Pt {
  return [q.x, 132 + (q.y - 132) * cos(angle) - q.z * sin(angle)];
}
export function endPosition() {
  return spacing * cars - 93;
}
export function balloon(p: Pen, x: number, y: number, t: number, k = 1) {
  const sw = -17 + 5 * sin(3 * t);
  p.group(x, y, 0, k, () => {
    p.path(`M0 0Q-13 12 ${sw} ${39 + 3 * sin(t * 4)}`, null, "#f2dfbe", 1.3);
    p.group(sw, 53 + 3 * sin(t * 4), 0.15, 1, () => {
      p.poly(
        [
          [-4, -18],
          [0, -12],
          [4, -18],
        ],
        "#e62427",
        ink,
        1,
      );
      p.path(
        "M0 -15 C-7 -13 -14 -5 -14 5 C-14 25 14 25 14 6 Q14 -8 0 -15",
        p.grad(-11, 11, 14, -4, "#ff7564", "#ff1421", "#971835"),
        "#621f2b",
        1,
      );
      p.oval(-7, 10, 3.8, 5, "#ffd0a1");
      p.glow(-4, 7, 9, "#ffca91", 0.33);
    });
  });
}
function steam(p: Pen, t: number) {
  for (let j = 0; j < 20; j++) {
    const u = frac(t * 0.92 + j / 20),
      x = 21 - u * 105,
      y = 52 + 59 * u + 9 * u * sin(17 * u - t * 2);
    p.fade((1 - u) * 0.74, () => p.oval(x, y, 4 + 12 * u, 7 + 14 * u, "#fff4d9"));
  }
}
export function trainCar(p: Pen, t: number, d: number, j: number, z: number, ball = false, reveal?: number) {
  const end = j === cars,
    engine = j === 0,
    car = end ? "#1381ac" : j % 3 === 0 ? "#326460" : j % 3 === 2 ? "#a93d26" : "#9d3626";
  const hi = end ? "#4ed6ea" : j % 3 === 0 ? "#64a787" : "#fd7341";
  p.box(-44, 9, 87, 4, ink);
  p.box(-37, 9, 74, 7, "#172235", 1, ink, 1.3);
  if (engine) {
    if (z > 0.45) steam(p, t);
    p.box(-38, 15, 32, 34, p.h(-30, -6, "#742334", "#ce4628"), 2, ink);
    p.box(-34, 29, 23, 16, "#ffcc6d", 2, ink);
    p.box(-24, 29, 2.1, 16, ink);
    p.oval(-20, 33, 4, 5, "#623133");
    p.box(-41, 48, 38, 5, "#203640", 2, ink);
    p.box(-12, 17, 48, 24, p.v(18, 42, "#201e35", "#15515a", "#65b2a7"), 6, ink, 1.7);
    for (let k = 0; k < 3; k++) p.box(-6 + 16 * k, 18, 3, 23, gold, 0, ink, 0.75);
    p.box(-3, 41, 12, 6, "#efa23e", 1, ink);
    p.path("M15 41L12 56H30L26 41Z", "#202334", ink);
    p.box(10, 55, 21, 3, "#a33a2a", 1, ink);
    p.path("M32 17L46 4H33Z", "#bc4629", ink);
    p.oval(35, 33, 4, 5, "#fffa8b", ink);
    p.glow(38, 33, 26, "#ffe073", 0.75);
    p.poly(
      [
        [38, 35],
        [96, 53],
        [97, 20],
        [38, 31],
      ],
      p.h(38, 98, "#ffea9c84", "#ffefac00"),
    );
  } else {
    p.box(-37, 12, 74, 31, p.v(11, 44, car, hi, car), 3, ink);
    for (let k = -1; k <= 1; k++) {
      const x = 21 * k - 8;
      p.box(x, 23, 16, 15, p.v(22, 39, "#ffac34", "#ffeab1"), 1.7, ink, 1.4);
      if (k !== 0 || !end) {
        p.oval(x + 8, 29, 4.2, 5.4, "#914037");
        p.oval(x + 7, 27, 3.7, 3.7, "#ffc175");
        p.box(x + 3, 23, 10, 3.1, "#335052", 1);
        if (rand(j + 3 * k) > 0.65) p.line(x + 10, 25, x + 13, 29 + sin(t * 5 + k) * 3, ink, 1.2);
      }
    }
    p.box(-40, 41, 80, 5, "#193340", 1, ink);
    p.line(-36, 17, 36, 17, gold, 1.5);
    p.line(-37, 39, 37, 39, "#fae3a9", 1.4);
    if (end) {
      p.box(-17, 21, 35, 18, "#35263d", 2, ink);
      p.box(-16, 21, 32, 18, "#182c43", 1, ink);
      if (reveal !== undefined) {
        p.box(-16, 21, 32, 18, p.v(21, 39, "#8e4434", "#ffb456"), 1);
        p.clip("M-16 21H16V40H-16Z", () => {
          noghl(p, t, -3, 6 + 10 * reveal, 0.35, "happy", false, -0.3);
          const glass = 21 + 19 * reveal;
          p.box(-16, glass, 32, 19, p.v(glass, glass + 19, "#215876", "#80c7c7"));
          p.path("M-13 " + glass + "l14 18M-7 " + glass + "l14 18", null, "#f1ffee9e", 1.3);
          p.line(-16, glass, 16, glass, "#fad288", 0.58);
        });
        if (reveal > 0.65)
          p.fade((reveal - 0.65) / 0.35, () => {
            p.oval(-6, 21.5, 2.7, 1.55, "#fff4ce", ink, 0.45);
            p.group(6, 23, -0.33 + 0.54 * sin(10 * t), 1, () => {
              p.line(0, 0, 0, 7, ink, 4.2);
              p.line(0, 0, 0, 7, "#ff9227", 3.3);
              p.oval(0, 7, 2.67, 2.89, "#fff5cf", ink, 0.45);
              p.oval(0, 6.6, 1.16, 0.83, "#d95d53");
              for (const i of [-1, 0, 1]) p.oval(i * 1.12, 8.35 - 0.4 * i * i, 0.44, 0.55, "#d95d53");
            });
          });
      } else if (ball && t < 9.3) {
        p.box(-16, 21, 32, 18, p.v(21, 39, "#215876", "#80c7c7"));
        p.path("M-12 22L1 38M-6 22L7 38", null, "#f1ffee9e", 1.3);
      } else {
        noghl(p, t, 0, 21, 0.36, "happy", false, 1);
        p.oval(5 + 3 * cos(t * 7), 27 + 4 * sin(7 * t), 2.6, 3, "#fff4be", ink, 0.5);
      }
      if (ball) balloon(p, -25, 38, t, 1);
    }
  }
  for (const i of [-1, 1]) wheel(p, 22 * i, 7.6, 6.8, -d / 7, "iron");
  if (engine) {
    wheel(p, 0, 10, 9, -d / 7, "iron");
    p.line(-21 + 3 * cos(d / 7), 7 - 3 * sin(d / 7), 22 + 3 * cos(d / 7), 7 - 3 * sin(d / 7), "#f9b968", 2);
  }
}
function segment(p: Pen, D: (d: number) => Pt, a: number, b: number, paint: (x: number, y: number, z: number) => void) {
  const [x, y] = D(a),
    [X, Y] = D(b);
  const dx = X - x,
    dy = Y - y;
  const ang = Math.atan2(dy, Math.max(28, Math.abs(dx))) * Math.sign(dx || 1);
  const scale = Math.hypot(dx, dy) / (b - a);
  const [cx, cy] = D((a + b) / 2);
  p.group(cx, cy, ang, Math.sign(dx || 1) * Math.max(0.44, scale), () => paint(x, y, scale), 1);
}
export function rolling(p: Pen, f: Frame, head: number, angle: number, seeInside: boolean) {
  const position = (d: number) => side(railPoint(d), angle);
  const rank = Array.from({ length: cars + 1 }, (_, j) => j).sort(
    (a, b) => railPoint(head - spacing * a).z - railPoint(head - spacing * b).z,
  );
  // The steel coupling follows the curve behind the foreground cars.
  if (seeInside) {
    const links = new Path2D();
    for (let k = 0; k <= cars * spacing; k += 6) {
      const [x, y] = position(head - k);
      links.lineTo(x, y + 9);
    }
    p.shade(links, null, "#232236", 7);
  }
  for (const j of rank) {
    const d = head - spacing * j;
    if (d > 0 && d < run && !seeInside) continue;
    const [x, y] = position(d);
    if (Math.abs(x - f.cam.x) > f.cam.w * 0.6 + 130) continue;
    segment(p, position, d - 32, d + 32, (_x, _y, z) => {
      trainCar(p, f.t, d, j, z, true);
      if (z < 0.75) {
        const w = (30 * (0.75 - z)) / 0.45;
        p.box(37 - w, 12, w, 31, "#264458", 0.6, "#112235", 1.4);
        if (w > 12) p.box(42 - w, 22, w - 10, 15, "#c79765", 1, ink, 1);
      }
    });
  }
}
export function track(p: Pen, angle: number, u: number, t: number, lit = false) {
  const N = 126;
  const step = run / N;
  const pt = (i: number) => side(railPoint(step * i), angle);
  const paths = new Path2D();
  paths.moveTo(...pt(0));
  for (let j = 1; j <= N * u; j++) paths.lineTo(...pt(j));
  p.shade(paths, null, "#181b2d", 24);
  p.shade(paths, null, "#a57251", 19);
  for (let j = 0; j < N * u; j += 1) {
    const [x, y] = pt(j),
      [X, Y] = pt(j + 1),
      a = Math.atan2(Y - y, X - x);
    p.group(x, y, a, 1, () => p.line(0, -10, 0, 10, "#352635", 3.9));
  }
  for (const k of [-1, 1]) {
    const rail = new Path2D();
    for (let j = 0; j <= N * u; j++) rail.lineTo(...side(railPoint(j * step).add(new Vector3(0, k * 3.1, k * 6.9)), angle));
    p.shade(rail, null, "#27132b", 4);
    p.shade(rail, null, lit ? "#ffd670" : "#d6eeef", 1.8);
  }
  if (lit)
    for (let k = 0; k < 11; k++) {
      const j = frac(t * 0.115 + k / 11);
      if (j < u) {
        const [x, y] = pt(j * N);
        p.glow(x, y, 19, "#ffb537");
        p.oval(x, y, 3.6, 3.6, "#fff7b2");
      }
    }
}
