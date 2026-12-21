import { Pen, ink, gold, type Pt } from "./pen";
import { mix, frac, tau } from "./math";
import { back, muzzle, rosette, type Mount } from "./chapar-horse";

const { sin, cos } = Math;
export function paw(p: Pen, x: number, y: number, k: number, col = "#8b2f26") {
  p.group(x, y, 0.21, k, () => {
    p.path("M-6 -1 Q0 6 6 -1Q10 -7 5 -7Q0 -5 -5 -7Q-10 -7 -6 -1", col);
    for (let i = 0; i < 4; i++) p.oval(-7 + i * 4.65, 3 + 3 * sin(i * 1.04), 2, 2.7, col, undefined, 0, 0.4 - i * 0.27);
  });
}
export function seal(p: Pen, x: number, y: number, k: number, show = false) {
  p.group(x, y, 0, k, () => {
    p.oval(0, -1, 10.5, 10.7, "#682232", ink, 1.1);
    p.oval(0, 0.1, 10.3, 10.3, p.grad(-4, 8, 7, -4, "#ff9041", "#d83722", "#8c1620"), "#ffb652", 1.3);
    p.oval(0, 0, 8.3, 8.3, "#a2231c", "#731723", 0.7);
    if (show) paw(p, 0, 0, 0.74, "#ffce70");
    else rosette(p, 0, 0, 6.6);
    p.oval(-6, 7, 2.2, 0.7, "#ffdda0", undefined, 0, 0.57);
  });
}
export function letter(p: Pen, x: number, y: number, k: number, t: number, angle = 0) {
  p.group(x, y, angle, k, () => {
    p.oval(1, -6, 32, 8, "#34152345");
    p.box(-32, -9, 64, 18, p.v(-9, 9, "#ba7030", "#ffe5a0", "#fffcdb", "#ffd487"), 2, ink, 1.8);
    for (const a of [-32, 32]) {
      p.oval(a, 0, 3.8, 9, "#fed384", ink, 1.3);
      p.oval(a, 0, 2, 6, "#a95930", "#ffefbf", 0.7);
      p.line(a * 0.77, -8, a * 0.77, 8, "#ba7c45", 1);
    }
    p.line(-27, 4, 27, 4, "#ffffffaa", 1.3);
    for (const d of [-1, 1]) {
      const dy = -18 + 3 * sin(6 * t + d);
      p.path(
        `M0 -3Q${8 * d} -11 ${22 * d} ${dy}L${17 * d} ${dy - 1} L${19 * d} ${dy - 6}Q${9 * d} -17 0 -7Z`,
        "#dc142d",
        "#80202b",
        1,
      );
      p.line(5 * d, 9, 6 * d, -8, "#8a1425", 5.5);
      p.line(5 * d, 9, 6 * d, -8, "#fb2536", 3.9);
    }
    seal(p, 0, -1, 1);
    p.star(-7, 6, 2.9 + 1.6 * sin(t * 6), "#fff5b9");
  });
}

const dress = [
  ["#932438", "#ef4330", "#58233b", "#ffb371", "#3a1c2a", "#07978d"],
  ["#11515d", "#17b8a4", "#082c4a", "#dc8a53", "#2e2331", "#e84c32"],
  ["#583360", "#9c5e95", "#281630", "#ffb172", "#713628", "#f08727"],
  ["#244170", "#3983b5", "#0e253e", "#ef995d", "#372134", "#d93032"],
  ["#9b4917", "#ee9e25", "#49302e", "#f7a963", "#301928", "#126776"],
];

function face(p: Pen, t: number, index: number, sleep: number, shock: number, run: number) {
  const [coat, light, trim, skin, hair, accent] = dress[index];
  p.group(0, 0, -0.36 * sleep + 0.04 * sin(t * 3), 1, () => {
    p.oval(-5, 5, 21.5, 23, hair, ink, 1.75);
    for (let j = 0; j < 7; j++) {
      const x = -19 + 2.9 * sin(j * 1.76),
        y = 14 - j * 4.3;
      p.oval(x, y, 6, 5.4, hair, ink, 1.2);
      p.path(`M${x - 3} ${y}q2 5 5 1`, null, "#bd78436e", 1);
    }
    p.path(
      "M-16 7Q-14 25 7 22Q22 20 21 -4Q20 -19 2 -20Q-16 -21 -16 7Z",
      p.grad(-14, -16, 11, 15, "#a7472b", skin, "#ffd48a"),
      ink,
      1.5,
    );
    p.oval(-14, -1, 5, 6, skin, ink, 1.2);
    p.oval(-14, -6, 2.2, 2.2, gold, ink, 0.8);
    p.path("M-13 9L-6 7L-7 -5Q-4 -14 10 -12L20 -10Q23 -23 15 -26Q-11 -29 -13 -10Z", hair, ink, 1.3);
    for (let j = 0; j < 6; j++) {
      const y = -15 - (j % 2) * 4;
      p.oval(-4 + j * 4, y - 5, 3.4, 4, hair);
      p.oval(-4 + j * 4, y - 6, 1.6, 1.5, "#f19d5f31");
    }
    for (const a of [1, 15]) {
      const blink = sleep > 0.46 || frac(0.37 * t + index * 0.17) > 0.96;
      if (blink) p.path(`M${a - 4.9} 2q4 -5 9.2 0`, null, ink, 1.9);
      else {
        p.oval(a, 2, 5.7, 6.5, "#fff9e8", ink, 1.25);
        p.oval(a + 2, 1.6 - shock * 1.3, 3.5, 4.7, "#291727");
        p.oval(a + 2.9, 3.4, 1.26, 1.26, "white");
      }
      p.path(`M${a - 4.2} ${10 + shock * 2}q4.7 ${4.5 - 2 * run} 9.6 -1`, null, hair, 2.5);
    }
    p.path("M11 1Q20 -6 15 -7L9 -6", "#de7944", "#863832", 1);
    p.oval(-3, -6, 4, 1.8, "#ef8254");
    if (sleep > 0.35 || shock > 0.1) p.oval(10, -16, 3, 2.3 + sleep * 1.9, "#a84745", "#1b1423", 1);
    else p.path("M5 -14Q11 -20 16 -14Z", "#fff4d8", ink, 0.8);
    p.path("M10 -8C5 -5 3 -12 -3 -10 Q-1 -16 10 -12 Q20 -16 23 -10 Q17 -12 10 -8Z", hair, ink, 1);
    // Soft Persian riding cap and patterned headband.
    p.group(0, -sleep * 6, -0.05 * sleep, 1, () => {
      p.path(
        "M-23 13Q-32 31 -16 41Q-13 46 -20 51Q-3 50 14 35Q23 29 22 13Z",
        p.grad(-17, 11, 20, 45, trim, coat, light),
        ink,
        1.9,
      );
      p.path("M-23 24Q-20 35 -9 36L-16 26Z", light);
      p.path("M-24 23Q0 24 22 20L24 13Q-7 17 -24 13Z", trim, gold, 1);
      for (let j = -2; j < 3; j++) p.star(j * 8, 18.5 - j * j * 0.34, 2.3, gold);
      rosette(p, -14, 18, 5.9);
    });
  });
}

export type Rider = {
  index: number;
  sleep?: number;
  turn?: boolean;
  lift?: number;
  target?: Pt;
  surprise?: number;
  show?: boolean;
};
export function scrollAnchor(m: Mount, t: number, sleep = 0, lift = 0): Pt {
  return [m.x + 24 + 11 * sleep, m.y + 128 + back(m, t) + lift - 17 * sleep];
}

export function rider(p: Pen, t: number, m: Mount, r: Rider) {
  const { index } = r,
    sl = r.sleep ?? 0,
    run = m.speed;
  const [coat, light, trim, skin, hair, accent] = dress[index];
  const by = back(m, t) + m.y,
    lift = r.lift ?? 0;
  const x = m.x - 6,
    y = by + 100 + lift;
  const lean = -0.14 * run - 0.37 * sl + 0.031 * sin(4 * t) + 0.019 * sin((tau * m.distance) / 208) * run;
  const flip = r.turn ? -1 : 1;
  const tx = x - 34 * sin(lean) * flip,
    ty = y + 34 * cos(lean);
  const [bx, by1] = muzzle(m, t).bit;
  const reins: Pt = [m.x + 29, by + 117 + lift];
  const grip: Pt = r.target ?? scrollAnchor(m, t, sl, lift);
  const front: Pt = [grip[0] - 14 * flip, grip[1] - 6];
  const line = (a: number, b: number, c: number, d: number, w: number, col: string, hi: string) => {
    p.line(a, b, c, d, ink, w + 3);
    p.line(a, b, c, d, col, w);
    p.line(a, b + 1.4, c, d + 1.4, hi, w * 0.51);
  };
  function arm(side: number, [ex, ey]: Pt) {
    const sx = tx + side * 8 * flip,
      sy = ty - 1;
    const d = Math.hypot(ex - sx, ey - sy),
      angle = Math.atan2(ey - sy, ex - sx) - flip * Math.acos(Math.min(1, d / 46));
    const mx = d < 46 ? sx + 23 * cos(angle) : (sx + ex) / 2,
      my = d < 46 ? sy + 23 * sin(angle) : (sy + ey) / 2;
    line(sx, sy, mx, my, 13, coat, light);
    line(mx, my, ex, ey, 10, trim, coat);
    p.line(mix(ex, mx, 0.32), mix(ey, my, 0.32), mix(ex, mx, 0.21), mix(ey, my, 0.21), gold, 10.5);
    p.oval(ex, ey, 6.1, 6.2, skin, ink, 1.3);
  }
  if (lift < 2)
    p.path(`M${bx + m.x} ${by1 + m.y} Q${m.x + 55} ${by + 90} ${reins[0]} ${reins[1]}L${x} ${y}`, null, ink, 2.8);
  arm(1, reins);
  p.group(
    x,
    y,
    lean * flip,
    flip,
    () => {
      const fly = run * 29,
        tail = sin(t * 9) * 5;
      p.path(`M-12 40Q-31 42 ${-44 - fly} ${19 + fly * 0.52 + tail}l17 -1 -10 -10Q-31 12 -13 29Z`, accent, ink, 1.4);
      p.path("M-16 34Q-18 17 -28 -6Q-8 -15 20 -4L13 34Q11 46 -6 44Z", p.h(-21, 18, trim, coat, light), ink, 2);
      p.path("M-11 38L7 9 13 32Z", "#fff3ce", ink, 1);
      p.path("M-17 36Q-12 26 15 34L14 44L-14 45Z", accent, ink, 1.1);
      p.box(-19, 4, 37, 8, "#45232b", 2, ink, 1);
      p.box(5, 4, 10, 8, gold, 2, ink, 1);
      p.group(1, 62, 0, 1, () => face(p, t, index, sl, r.surprise ?? 0, run));
    },
    1,
  );
  const kneeX = x + 24,
    kneeY = y - 14 + 3 * run * sin(t * 8);
  line(x, y - 2, kneeX, kneeY, 16, trim, coat);
  line(kneeX, kneeY, x + 8, y - 42, 12, trim, coat);
  p.group(x + 8, y - 42, -0.22, 0.95, () => {
    p.path("M-7 8H7L8 -1Q17 -2 17 -8L-8 -7Z", "#522730", ink, 1.6);
    p.line(-6, 6, 6, 6, gold, 2);
  });
  arm(-1, front);
  if (r.show !== false) letter(p, grip[0], grip[1], 0.84, t, 0.09 + 0.025 * sin(4 * t));
  p.oval(front[0], front[1], 5.5, 5.1, skin, ink, 1);
  p.oval(front[0] + 1.5, front[1] + 3, 4, 2.2, "#ffcf98", ink, 0.8, -0.4);
}
