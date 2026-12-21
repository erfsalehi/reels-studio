import { Pen, ink, gold, blue } from "./pen";
import { mix, frac, tau } from "./clock";
export type Actor = {
  kind: "sami" | "noghl";
  x: number;
  y: number;
  size?: number;
  flip?: boolean;
  move?: "fan" | "swing" | "walk" | "point" | "idle" | "pour" | "surprise" | "happy" | "sleep";
  wind?: number;
  look?: number;
  hot?: boolean;
  /** Near and far hand targets, relative to the feet in the facing direction. */
  hands?: [[number, number], [number, number]];
};
const { sin, cos } = Math;
const coat = "#086b76",
  cream = "#fff0c8",
  skin = "#f6ad69",
  shade = "#ba5644",
  hair = "#321e2d";
const blink = (t: number) => Math.max(0.09, Math.min(1, Math.abs(frac((t + 0.32) / 3.48) - 0.5) * 55));

function limb(p: Pen, x: number, y: number, X: number, Y: number, w: number, c: string, lit: string) {
  p.line(x, y, X, Y, ink, w + 3);
  p.line(x, y, X, Y, c, w);
  p.line(x - 1, y + w * 0.16, X - 1, Y + w * 0.16, lit, w * 0.55);
}
function face(p: Pen, t: number, a: Actor) {
  const b = blink(t),
    shock = a.move === "surprise",
    happy = a.move === "happy",
    hot = a.hot;
  // Curled hair, ear, chin, cheeks and a shaped felt cap.
  p.oval(-4, 6, 31, 31, hair, ink);
  for (let i = 0; i < 6; i++) p.oval(-26 + i * 7, 4 - Math.sin(i * 0.65) * 16, 9, 10, hair);
  p.path(
    "M-23 13 Q-15 33 19 24 Q30 21 29 4 Q37 -23 10 -24 Q-19 -25 -23 13Z",
    p.grad(-8, -20, 17, 14, "#c96745", "#faad68", "#ffcc87"),
    ink,
    1.9,
  );
  p.oval(-20, -2, 8, 9, skin, ink);
  p.path("M-24 0Q-21 5 -17 -2 Q-23 0 -21 -5", null, shade, 1.6);
  p.path("M-23 1 Q-33 24 -19 25 Q10 40 27 21 Q20 13 3 19 Q-4 13 -15 12 L-17 1Z", hair);
  p.path("M-32 19 Q-34 40 -16 44 Q13 52 24 31 L29 23 Q2 30 -32 19Z", p.h(-28, 23, "#452537", "#913d37", "#d9673a"), ink, 2);
  p.path("M-34 15Q-7 26 29 22L28 30Q-5 34 -35 24Z", p.h(-33, 23, "#124f61", "#138891", "#36c1b2"), ink);
  p.path("M-31 22 Q-2 31 27 28", null, gold, 1);
  for (let i = -3; i <= 3; i++) p.star(i * 8, 26 - i * i * 0.43 + i * 0.56, 2, gold);
  p.oval(1, -8, 8, 3.8, "#ee7755a6");
  p.oval(27, -5, 4, 3, "#ed77558c");
  for (const [x, w] of [
    [3, 8.8],
    [22, 6.6],
  ]) {
    const y = 4 + (x === 22 ? 1 : 0);
    const open = happy ? 0.06 : b * (hot ? 0.77 : 1);
    if (open > 0.18) {
      p.oval(x, y, w, 9.5 * open, "#fff9e8", ink, 1.3);
      p.oval(x + 2, y + (a.look ?? 0) * 2, 4.6, 6.2 * open, hair);
      p.oval(x + 3, y + 2 * open + (a.look ?? 0) * 2, 1.65, 1.6 * open, "white");
    } else p.path(`M${x - 6} ${y}q6 5 12 0`, null, ink, 2.4);
    p.group(x, shock ? 20 : 16, (x === 3 ? -1 : 1) * (hot ? -0.32 : 0.18) + 0.08 * sin(t * 4), 1, () =>
      p.path("M-6 0 Q0 3 6 0", null, hair, 3.3),
    );
  }
  if (shock) p.oval(14, -15, 4, 5, ink);
  else p.path(hot ? "M9 -17Q13 -14 18 -17" : "M7 -14Q14 -23 22 -13", null, ink, 2);
  p.path("M15 -7 C9 -4 5 -15 -3 -9 Q0 -20 15 -12 Q28 -19 31 -8 Q26 -13 21 -8 Z", hair, ink, 1);
  p.path("M13 1 C12 -3 10 -7 16 -8 C22 -9 24 -3 19 -2", "#f38b53", shade, 1.3);
  p.oval(17, -4, 2, 1, "#ffdd9b");
  if (hot) {
    const v = frac(t * 0.92);
    p.fade(sin(v * Math.PI), () =>
      p.group(-12 + v * 2, 15 - 27 * v, 0, 1, () => p.path("M0 5C-3 0 -5 -5 0 -5C5 -5 3 0 0 5", "#abe8ea", "#fff9ce", 1)),
    );
  }
}

function builder(p: Pen, t: number, a: Actor) {
  const m = a.move,
    f = m === "fan",
    swing = m === "swing",
    walk = m === "walk",
    point = m === "point",
    pour = m === "pour";
  const cycle = t * 11,
    stroke = sin(t * 6.6),
    bob = walk ? Math.abs(sin(cycle)) * 4 : swing ? stroke * 3 : 1.6 * sin(t * 4.4);
  const hip = 54 + bob;
  for (const side of [1, -1]) {
    const x = side * 12 + (walk ? 23 * side * sin(cycle) : 0),
      y = 8 + (walk ? Math.max(0, side * cos(cycle)) * 12 : 0);
    const k = side * 11 + 6 + (walk ? side * sin(cycle + 0.55) * 11 : 0);
    limb(p, side * 9, hip, k, 32, 21, "#24334a", "#444968");
    limb(p, k, 32, x, y + 5, 16, "#24334a", "#38405b");
    p.group(x, y, 0, 1, () => {
      p.path("M-10 4L6 4Q13 3 19 -4Q20 -8 -9 -7Z", "#703238", ink, 2);
      p.line(-8, -5, 17, -5, "#dc894f", 2);
      p.line(-6, 4, 6, 4, gold, 1.4);
    });
  }
  const lean = swing ? -0.21 + stroke * 0.16 : f ? -0.08 : -0.02 + 0.025 * sin(4 * t);
  p.group(0, hip, lean, 1, () => {
    const arm = (side: number, e: number, g: number) => {
      if (a.hands) {
        const [tx, ty] = a.hands[side < 0 ? 0 : 1];
        const dx = tx * cos(lean) + (ty - hip) * sin(lean) - side * 15;
        const dy = (ty - hip) * cos(lean) - tx * sin(lean) - 49;
        const mid = Math.atan2(dy, dx);
        const bend = Math.acos(Math.min(1, Math.hypot(dx, dy) / 50));
        e = mid - bend;
        g = mid + bend;
      }
      const x = side * 15,
        y = 49,
        xx = x + 25 * cos(e),
        yy = y + 25 * sin(e);
      const handX = xx + 25 * cos(g),
        handY = yy + 25 * sin(g);
      limb(p, x, y, xx, yy, 17, "#d99361", cream);
      limb(p, xx, yy, handX, handY, 12, shade, skin);
      p.group(xx, yy, e, 1, () => p.box(-5, -10, 8, 20, "#ffdf95", 1.3, ink, 1.2));
      if (side < 0) {
        if (f)
          p.group(handX, handY, -0.76 + 0.49 * sin(12 * t - 0.8), 1, () => {
            p.line(0, -7, 0, 29, ink, 5);
            p.line(0, -7, 0, 30, gold, 2.3);
            p.path("M0 8 L-24 39 Q0 61 24 39Z", p.v(10, 48, "#c35324", "#ffb33f", "#ffdb76"), ink, 1.9);
            for (let i = -3; i <= 3; i++) p.line(0, 9, i * 6, 46 - i * i * 0.62, "#a84e31", 1.1);
            p.path("M-21 36 Q-1 55 21 36", null, "#bd392d", 3);
          });
        if (swing)
          p.group(handX, handY, -0.45 + stroke * 0.96, 1, () => {
            p.line(0, -22, 0, 41, ink, 7);
            p.line(0, -22, 0, 41, "#d88041", 4);
            p.box(-14, 33, 28, 13, "#687885", 2, ink, 2);
            p.line(-12, 43, 12, 43, "#c7e9ed", 2);
          });
        if (point) p.line(handX, handY, handX + 10, handY + 8, skin, 5);
      }
      p.oval(handX, handY, 8, 7, skin, ink, 1.6);
      p.line(handX + 1, handY, handX + 5, handY + 1, shade, 1);
    };
    arm(1, pour ? -0.2 : -1.22, pour ? 0.2 : -2.42);
    p.path("M-22 0Q-16 21 -23 45Q-25 61 0 61Q25 60 22 42L26 0Z", p.h(-20, 25, "#10374c", coat, "#129c9d", "#42d2ba"), ink, 2.2);
    p.path("M12 53 L15 4 M7 51 L10 7", null, gold, 1.5);
    for (let i = 0; i < 3; i++) p.oval(17, 21 + i * 10, 1.8, 1.8, gold, ink, 0.6);
    p.box(-22, 5, 47, 10, "#6b3030", 2, ink);
    p.box(6, 5, 12, 10, gold, 1, ink, 1);
    const w = a.wind ?? 0,
      tip = 24 + 30 * w;
    p.path(
      `M-8 58 Q-30 ${44 + 15 * w} ${-tip - 17} ${33 + w * 23 + sin(t * 6) * 4} L${-tip - 9} ${26 + w * 23 + sin(t * 6) * 4} Q-27 30 -5 53Z`,
      "#cf312b",
      ink,
      1.6,
    );
    p.oval(0, 56, 22, 10, "#e3482c", ink, 2);
    p.path("M-18 58Q2 51 18 59", null, "#ff8b38", 3);
    p.group(0, 81, 0.06 * sin(3 * t) + (a.look ?? 0) * 0.22, 1, () => face(p, t, a));
    arm(
      -1,
      walk ? -1.42 - 0.8 * sin(cycle) : f ? -0.46 : swing ? 0.16 + stroke * 0.54 : point ? 0.22 : pour ? -0.54 : -1.86,
      walk
        ? -0.94 - 0.7 * sin(cycle)
        : f
          ? 0.27 + 0.15 * sin(t * 12)
          : swing
            ? 0.34 + stroke * 0.46
            : point
              ? 0.76
              : pour
                ? 0.3
                : -0.7,
    );
  });
}

function cat(p: Pen, t: number, a: Actor) {
  const asleep = a.move === "sleep",
    step = a.move === "walk",
    s = sin(t * 4);
  const fur = p.grad(-20, 4, 14, 54, "#bc4924", "#ff9227", "#ffd16a");
  p.group(-12, 12, 0.32 * sin(t * 3), 1, () => {
    const tail = "M0 1 Q-26 -9 -25 14 T-39 33";
    p.path(tail, null, ink, 10);
    p.path(tail, null, "#f88229", 7);
    p.path("M-29 30 Q-33 36 -39 33", null, cream, 6.5);
  });
  p.oval(-4, 15, 20, 14 + s, fur, ink, 1.8);
  for (let i = 0; i < 3; i++) p.line(-16 + i * 7, 26 + s, -15 + i * 7, 21 + s, "#c55321", 3);
  p.oval(9, 15, 10, 12, cream);
  for (let i = 0; i < 2; i++) p.oval(-11 + i * 23 + (step ? sin(t * 15 + i * 3) * 6 : 0), 4, 8, 3.8, cream, ink, 1.5);
  p.group(8, asleep ? 20 : 37 + 1.6 * s, 0.08 * sin(t * 2) + (a.look ?? 0) * 0.24, 1, () => {
    p.line(-9, -12, 9, -14, coat, 6);
    p.oval(3, -17, 3.3, 3.3, gold, ink, 0.9);
    p.path("M-19 6 L-19 25 Q-17 28 -6 15 Q2 17 10 14 L19 24 L20 4 Q29 -17 0 -16 Q-26 -15 -19 6Z", fur, ink, 1.8);
    for (const dir of [-1, 1]) {
      p.poly(
        [
          [dir * 16, 10],
          [dir * 17, 20],
          [dir * 10, 13],
        ],
        "#df654f",
      );
      p.oval(3 + dir * 6, -7, 8, 7, cream);
      const v = asleep ? 0 : blink(t + 1.2),
        x = dir * 9 + 2;
      if (v < 0.2) p.path(`M${x - 4} 0 q4 -4 8 0`, null, ink, 2.2);
      else {
        p.oval(x, 2, 4.2, 6 * v, ink);
        p.oval(x + 1, 4, 1.6, 1.6 * v, "white");
      }
      for (let j = 0; j < 2; j++) p.line(dir * 14, -6 + j * 2, dir * 27, -10 + j * 6, ink, 0.85);
    }
    for (let i = -1; i <= 1; i++) p.line(2 + i * 5, 14, 2 + i * 5, 10 - Math.abs(i), "#c4572b", 2);
    p.poly(
      [
        [0, -4],
        [6, -4],
        [3, -7],
      ],
      ink,
    );
    p.path("M-2 -8q3 -4 5 1q2 -4 5 -1", null, ink, 1);
    if (a.move === "happy") p.oval(4, -11, 2, 3, "#f27482", ink, 0.8);
  });
}
export function paintActor(p: Pen, t: number, a: Actor) {
  if (a.kind === "sami") builder(p, t, a);
  else cat(p, t, a);
}
