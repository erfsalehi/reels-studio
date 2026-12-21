import { Pen, ink, gold, type Pt } from "./pen";
import { mix, frac, tau, sat } from "./math";
const { sin, cos, PI } = Math;
export const stride = 208;
export const period = 0.56;
export const pace = stride / period;
export const coats = [
  ["#712f2a", "#b34e2c", "#f5954d", "#391d2b", "#653335", "#193c56", "#0aada0"],
  ["#705977", "#d2c2b9", "#fff6d8", "#323044", "#735768", "#633444", "#cf4134"],
  ["#1a2039", "#394266", "#777c9a", "#13192e", "#404065", "#1f4b65", "#1abbaf"],
  ["#88412a", "#e28a3b", "#ffca69", "#8d4737", "#e59552", "#3f3367", "#774386"],
  ["#41485f", "#71869c", "#e0e6ea", "#162638", "#536580", "#7d222e", "#fa9537"],
];
export type Mount = {
  x: number;
  y: number;
  coat: number;
  distance: number;
  speed: number;
  drink?: number;
  tired?: number;
};
export function rosette(p: Pen, x: number, y: number, r: number) {
  p.group(x, y, 0, r / 10, () => {
    p.oval(0, 0, 10, 10, "#18334a", "#fdc15b", 1.3);
    for (let j = 0; j < 10; j++)
      p.group(0, 0, (j * tau) / 10, 1, () => p.oval(0, 5.6, 1.3, 2.9, j % 2 ? "#ffbb54" : "#ffe6ac"));
    p.oval(0, 0, 2.8, 2.8, "#ed6a36", gold, 0.7);
  });
}
// Feet travel backwards at exactly the road speed in stance. Each hoof has
// its own suspension and recovery interval, with the forelegs leading.
export function foot(distance: number, speed: number, front: boolean, far: boolean) {
  const phase = frac(distance / stride - (front ? 0.41 : 0) - (far ? 0 : 0.179));
  const stance = 0.295;
  const s = front ? 36 : -36,
    rest = s + (far ? -7 : 6);
  const swing = sat((phase - stance) / (1 - stance));
  const runX =
    s +
    (front ? 6 : -4) +
    (phase < stance
      ? stride * (stance * 0.5 - phase)
      : -cos(PI * swing) * stride * 0.5 * stance - 12 * sin(tau * swing));
  const lift = sin(PI * swing) ** 1.4 * (front ? 27 : 23);
  return {
    x: mix(rest, runX, speed),
    y: 8 + lift * speed,
    angle: speed * (sin(PI * swing) * (-1 + 0.6 * swing)),
    phase,
  };
}
export function back(m: Mount, t: number) {
  const theta = (m.distance / stride) * tau;
  return 2.8 * m.speed * cos(theta + 0.38) + 1.2 * sin(3 * t) * (1 - m.speed) + 1.3 * m.speed * sin(2 * theta);
}
function leg(p: Pen, m: Mount, bob: number, front: boolean, far: boolean) {
  const [shade, mid, light] = coats[m.coat];
  const a = foot(m.distance, m.speed, front, far);
  const topX = (front ? 34 : -34) + (far ? -2 : 1),
    topY = 72 + bob;
  const x = a.x,
    y = a.y,
    h = x - topX,
    v = y - topY;
  const d = Math.hypot(h, v);
  const bend = Math.sqrt(Math.max(0, 34 * 34 - 0.25 * d * d));
  const kx = (topX + x) / 2 + (front ? 1 : -1) * bend * 0.8,
    ky = (topY + y) / 2 + ((front ? 1 : -1) * h * bend) / d;
  const c = far ? shade : mid;
  function section(X: number, Y: number, U: number, V: number, r: number, s: number) {
    const angle = Math.atan2(V - Y, U - X),
      len = Math.hypot(V - Y, U - X);
    p.group(X, Y, angle, 1, () => {
      p.path(
        `M0 ${r}Q${len * 0.56} ${r * 0.9} ${len} ${s} Q${len + s * 1.6} 0 ${len} ${-s} L0 ${-r}Q${-1.6 * r} 0 0 ${r}Z`,
        p.v(-r, r, shade, c, far ? mid : light),
        ink,
        1.8,
      );
    });
  }
  section(topX, topY, kx, ky, front ? 10 : 14, 6.2);
  section(kx, ky, x, y, 5.1, 3.8);
  p.oval(kx, ky, 5.3, 5.4, c);
  p.group(x, y, a.angle, 1, () => {
    p.line(0, 1, (kx - x) * 0.18, (ky - y) * 0.18, far ? "#b88d75" : "#fff0c1", 6.4);
    p.path("M-4 0Q-1 2 4 0L9 -6Q6 -9 -6 -7Z", "#302333", ink, 1.2);
    p.line(-4, -6, 7, -6, "#90746a", 1.3);
  });
  if (a.y < 9) p.oval(x + 1, 0, 10, 1.4, "#361c2d6d");
}
export function muzzle(m: Mount, t: number) {
  const bob = back(m, t),
    d = m.drink ?? 0;
  const a = -1.24 * d + 0.045 * sin(t * 4) * (1 - d) + 0.048 * sin((tau * m.distance) / stride) * m.speed;
  const x = 34 + 35 * cos(a) - 39 * sin(a),
    y = 82 + bob + 35 * sin(a) + 39 * cos(a);
  const b = -0.18 * d + 0.036 * sin(t * 4);
  return { x, y, a, b, bit: [x + 13 * cos(b) + 24 * sin(b), y + 13 * sin(b) - 24 * cos(b)] as Pt };
}
export function horse(p: Pen, t: number, m: Mount) {
  const [dark, body, sun, mane, glint, cloth, band] = coats[m.coat];
  const bounce = back(m, t),
    run = m.speed,
    cycle = (tau * m.distance) / stride;
  const h = muzzle(m, t),
    d = m.drink ?? 0;
  p.group(m.x, m.y, 0, 1, () => {
    p.oval(0, -1, 88, 7, "#39203a43");
    p.oval(-4, 0, 57, 4, "#20162e4a");
    for (const front of [true, false]) leg(p, m, bounce, front, true);
    p.group(0, bounce, 0, 1, () => {
      p.group(-48, 86, -0.7 * run + 0.12 * sin(4 * t), 1, () => {
        const k = sin(cycle * 1.07) * 6 * run + 4 * sin(5 * t);
        p.path(
          `M4 3C-24 13 -25 -13 -27 -22Q-27 -45 ${-45 + k} -57Q-30 -57 -23 -52L-30 -60Q-4 -56 -10 -23Q-12 -7 5 -7Z`,
          p.h(-38, 0, mane, glint, mane),
          ink,
          1.6,
        );
        p.path(`M-4 0 C-30 -9 -12 -36 ${-35 + k} -49 M-8 2 Q-38 -8 -29 -32`, null, glint, 1.7);
      });
      p.path(
        "M-53 53C-69 76 -57 105 -30 101Q-7 96 24 99Q43 102 53 89C72 51 24 40 6 46Q-22 55 -34 48Q-44 44 -53 53Z",
        p.v(44, 100, dark, body, body, sun),
        ink,
        2,
      );
    });
    for (const front of [false, true]) leg(p, m, bounce, front, false);
    p.group(0, bounce, 0, 1, () => {
      p.path(
        "M-53 54C-68 100 -36 104 -20 97L29 98Q50 96 53 74L49 56 Q37 41 22 50Q-12 57 -20 52Z",
        p.v(48, 100, dark, body, body, sun),
      );
      p.path("M-54 70Q-53 93 -33 91 Q-49 83 -54 70Z", sun);
      p.path("M-30 89Q-22 85 -24 74 M23 79Q18 61 38 56", null, dark, 1.2);
      p.group(34, 82, h.a, 1, () => {
        p.path(
          "M-21 7Q-5 25 4 41Q14 56 34 49L28 38Q21 27 19 6Q16 -9 5 -17L-8 -8Z",
          p.h(-9, 33, dark, body, sun),
          ink,
          1.6,
        );
        p.path("M31 49Q0 66 -10 32L-27 21L-14 22L-33 10Q-6 8 4 30Q17 50 31 43Z", mane, ink, 1.3);
        for (let j = 0; j < 4; j++)
          p.path(
            `M22 ${49 - j * 2}Q5 ${49 - j * 2} ${-3 - j * 3 - run * 6} ${25 - j + sin(t * 5 + j) * 3}`,
            null,
            glint,
            1.65,
          );
        p.path("M-8 17Q8 8 21 9", null, ink, 6);
        p.path("M-8 17Q8 8 21 9", null, band, 4);
        rosette(p, 9, 10, 6);
      });
      // Woven saddle cloth, girth, small leather saddle without modern stirrups.
      p.path("M-39 97L-43 70Q-16 51 22 67L25 97Z", cloth, ink, 2);
      p.path("M-40 93L-40 71Q-13 57 20 69L22 95Z", band, gold, 1.3);
      for (let i = 0; i < 6; i++) p.star(-34 + i * 9, 74 - 6 * sin(i * 0.62), 3.7, gold, 6);
      p.box(11, 47, 7, 48, "#613028", 1, ink, 1.3);
      p.box(10, 58, 9, 7, gold, 1, ink, 1);
      p.path(
        "M-31 99 Q-37 113 -26 108 Q-17 98 9 102 Q21 115 24 101L22 91Q-6 84 -33 96Z",
        p.v(89, 108, "#492435", "#b7562a", "#ffc66a"),
        ink,
        2,
      );
      rosette(p, -27, 82, 8.5);
    });
    p.group(h.x, h.y, h.b, 1, () => {
      p.path("M-14 8Q-28 31 -24 36Q-11 30 -5 16L7 35Q13 23 5 9Z", body, ink, 2);
      p.path("M-15 17L-22 30 -11 21Z", "#f39376");
      p.path(
        "M-16 -5Q-25 16 -4 20Q11 24 16 9L25 -15 Q37 -32 18 -37Q7 -39 3 -23 Q-16 -20 -16 -5Z",
        p.grad(-18, 0, 19, 15, dark, body, sun),
        ink,
        2,
      );
      p.path("M12 14Q15 4 22 -13L17 -18L10 -5 6 1Z", "#fff7d5");
      p.path("M-18 12Q-15 25 8 22L19 13 8 14 17 7Q-2 17 -16 6Z", mane, ink, 1.5);
      p.oval(17, -25, 13, 10, p.v(-35, -16, "#533339", "#946052"), ink, 1.5, -0.4);
      p.oval(23, -22, 3.9, 2.7, "#2c1e2b", undefined, 0, 0.4);
      p.path("M14 -29Q20 -32 25 -29", null, ink, 1.5);
      const closed = d > 0.72 || frac(t * 0.38) > 0.967;
      if (closed) p.path("M-5 3Q0 -2 6 3", null, ink, 2.1);
      else {
        p.oval(0, 2, 6.2, 6.6, "#fffde6", ink, 1.6);
        p.oval(1.7, 1, 4, 5.3, ink);
        p.oval(3, 3, 1.45, 1.45, "white");
      }
      p.path("M-6 10Q0 14 6 10", null, mane, 2.1);
      p.path("M-13 16L-9 -6L11 -25M8 -24L23 -13", null, ink, 4.6);
      p.path("M-13 16L-9 -6L11 -25M8 -24L23 -13", null, "#de7f35", 2.9);
      p.oval(12, -24, 4, 4, "#0000", gold, 1.65);
      rosette(p, -10, -4, 4.3);
    });
    p.fade(m.tired ?? 0, () => {
      for (let j = 0; j < 3; j++) {
        const v = frac(t * 1.1 + j / 3);
        p.fade(sin(PI * v), () =>
          p.oval(h.x - 20 - v * 16, h.y + 6 - v * 20, 1.85, 3.2, "#b7ffff", "#17465e", 0.6, -0.52),
        );
      }
    });
  });
}
