import type { Frame } from "./clock";
import { Pen, gold, ink } from "./pen";
import { mix, ramp } from "./math";
import { cue, pulse, range, shot, wood, beam } from "./place";
import { noghl, player, sam } from "./ensemble";
import { steam } from "./sun-village";
const { sin, PI } = Math;

function tea(p: Pen, x: number, y: number, t: number, s = 1, fill = 1) {
  p.group(x, y, 0, s, () => {
    p.oval(0, 0, 20, 3, "#2c173398");
    p.path("M-21 1Q0 -7 21 1L14 -4Q0 -8 -14 -4Z", "#ca9970", ink, 1);
    p.oval(0, 1, 21, 3, "#ffebc1", "#754425", 1);
    p.oval(0, 1, 16, 2, "#46b7b2", "#25617a", 0.8);
    p.path("M11 25C27 30 18 10 11 12", null, ink, 4.2);
    p.path("M11 25C27 30 18 10 11 12", null, "#edd89e", 2.4);
    const glass = "M-13 34Q-10 23 -11 17Q-14 3 -8 2Q0 0 8 2Q14 3 11 17Q10 24 13 34Z";
    p.path(glass, p.h(-14, 14, "#7ab7c8", "#f4e3baa8", "#8e543e9e", "#ffeece"), "#3b2131", 1.3);
    const level = 5 + 23 * fill;
    p.clip(glass, () => {
      p.box(-12, 4, 24, level - 4, p.v(4, level, "#ff9614", "#c43708", "#6c1410", "#742010"));
      p.oval(0, level, 11, 1.8, "#a2370e", "#fd9029", 0.8);
      p.path("M-10 30Q-7 23 -9 14T-7 6", null, "#fff9d6ce", 1.7);
      p.line(8, 19, 9, 29, "#fff9db", 0.8);
      for (const h of [6, 8, 30]) p.line(-12, h, 12, h, gold, 0.68);
      for (let j = -1; j < 2; j++) p.star(j * 7, 13, 2.7, "#ffdf68", 6);
    });
    p.oval(0, 34, 13, 1.9, "#fbd9916c", "#ffeeac", 1.1);
    p.star(-11, 30, 2.4 + sin(t * 5), "#ffffff");
    if (fill > 0.4) steam(p, t, x / 94, 34, 1.2);
  });
}

// Keep the Persian prices as drawn numerals so the tags also render in headless Chromium.
export function tag(p: Pen, x: number, y: number, angle: number, hundred: boolean, k: number) {
  if (k <= 0) return;
  p.group(x, y, angle, k, () => {
    const r = hundred ? 26 : 21;
    p.oval(0, -2, r + 2, 14, "#290d253d");
    p.box(-r, -13, 2 * r, 26, "#fffcdd", 5, "#48242e", 1.5);
    p.box(-r + 2, -11, 2 * r - 4, 22, "#fff0bb", 3, "#de7a32", 0.8);
    p.oval(-r + 5, 0, 1.9, 1.9, "#8a492b");
    const a = hundred ? -11 : -6;
    p.group(a, 0, 0, 1, () => {
      p.path("M-3.5 6L0 9Q4 4 3 -7L.2 -9Q0 2 -3.5 6Z", ink);
      for (let j = 0; j < (hundred ? 2 : 1); j++) {
        const d = 10 + 10 * j;
        p.poly(
          [
            [d, 5],
            [d + 4, 0.4],
            [d, -4.6],
            [d - 4, 0.4],
          ],
          ink,
        );
      }
    });
  });
}
export function chair(p: Pen, x: number, y: number, k: number, royal = true, tilt = 0) {
  p.group(x, y, tilt, k, () => {
    const velvet = royal ? "#b5132b" : "#1c6971",
      light = royal ? "#fd5437" : "#78c19d";
    for (const i of [-1, 1]) {
      beam(p, i * 27, 1, i * 21, 42, 7, true);
      beam(p, i * 24, 40, i * 26, 95, 6, true);
      p.oval(i * 26, 98, 4, 5, gold, ink);
    }
    const back = "M-25 46L-27 90Q-27 99 -15 100Q0 118 15 100Q27 99 27 90L25 46Z";
    p.path(back, p.v(46, 102, "#54112b", velvet, light), ink, 6);
    p.path(back, "#0000", gold, 3.3);
    p.clip(back, () => {
      for (let j = -3; j < 4; j++) for (const d of [-1, 1]) p.line(j * 18, 53, j * 18 + d * 45, 106, "#511c3280", 1);
      for (let i = 0; i < 4; i++)
        for (let j = -2; j < 3; j++) {
          const a = j * 18 + 9 * (i % 2),
            b = 61 + i * 10.6;
          p.oval(a, b, 1.8, 1.9, "#42142c85");
          p.oval(a, b + 0.4, 0.95, 0.95, gold);
        }
    });
    p.star(0, 108, 7, gold, 8);
    p.box(-32, 33, 64, 10, "#96422b", 4, ink);
    p.box(-33, 38, 66, 14, p.v(36, 52, "#641027", velvet, light), 6, ink, 2);
    p.line(-27, 41, 27, 41, gold, 1);
    for (const i of [-1, 1]) {
      beam(p, i * 29, 42, i * 30, 62, 4, true);
      p.oval(i * 30, 63, 5, 3, gold, ink, 1);
    }
    for (let i = -2; i <= 2; i++) p.star(10 * i, 35, 2, gold);
  });
}
function hand(p: Pen, x: number, y: number, a: number) {
  p.group(x, y, a, 0.73, () => {
    p.path("M-18 17L-8 12Q-2 17 10 9L18 2Q20 -5 14 -5L8 0L13 -12Q11 -18 6 -14L3 -9Q-14 -10 -18 4Z", "#f2ac75", ink, 2);
    p.path("M-16 4L-33 10 -30 29 -12 19Z", "#873c5c", ink, 2);
    p.line(-19, 3, -14, 19, gold, 3);
  });
}
export function service(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("finish"),
    end = f.idx >= 6,
    start = f.phase("hook");
  const walk = 1 - shot(f, "track", 0.14, 0.42) + shot(f, "square", 0.773, 0.973),
    place = ramp(u, 0.02, 0.18),
    lift = 1 - ramp(u, 0.59, 0.731);
  const x = -80 - (1 - walk) * 373 - (end ? (1 - place) * 28 : 0);
  const tx = -170 - (1 - walk) * 373,
    ty = 55 + (end ? 17 * lift : 17 * (1 - walk));
  const arrival = walk;
  p.oval(-168, 0, 62, 7, "#14345a6e");
  for (const d of [-1, 1]) beam(p, -170 + d * 36, 0, -170 + d * 32, 51, 7);
  wood(p, -216, 40, 92, 9, true);
  wood(p, -220, 47, 100, 6);
  for (let i = 0; i < 9; i++) p.star(-207 + 9 * i, 44, 2, gold);
  if (arrival > 0) {
    player(
      p,
      t,
      "boss",
      -235 - (1 - arrival) * 373,
      5,
      0.85,
      arrival < 1 ? "walk" : u > 0.39 ? "smile" : "hand",
      false,
      -0.55,
    );
    p.oval(x, 2, 41, 6, "#39203a78");
    chair(p, x, 3 + (end ? 16 * (1 - place) : 0), 1, true, end ? -0.12 * (1 - place) : 0);
    const slap = cue(f, "hook", 12, 0.18),
      peel = ramp(u, 0.385, 0.514),
      stick = cue(f, "finish", 18, 0.18);
    const k = slap * (1 - peel) + stick;
    const px = x - 31 * (1 - slap) - 63 * peel - 26 * stick;
    const py = 78 + 46 * (1 - slap) + 51 * peel - 80 * stick;
    if (!end && arrival === 1) {
      const cheap = cue(f, "hook", 3, 0.19);
      tag(p, -170, 44, -0.03, false, 0.88 + 0.21 * sin(cheap * PI));
      pulse(p, -170, 44, cheap, 23);
    }
    p.group(tx, ty, 0, 1, () => {
      p.oval(0, 0, 49, 5, "#77372a", ink, 1.5);
      p.oval(0, 2, 49, 4, p.h(-50, 50, "#a36b32", "#ffed9c", "#a36b32"), "#ffdc88", 1);
      tea(p, -23, 5, t);
      tea(p, 21, 5, t + 0.51);
    });
    const drop = ramp(start, 0.482, 0.58),
      move =
        range(start, 0.48, 0.577, 0.61, 0.695) +
        range(u, 0.331, 0.392, 0.468, 0.515) +
        range(u, 0.79, 0.852, 0.89, 0.954);
    const size = k + 0.18 * sin(slap * PI) + 0.17 * sin(stick * PI);
    tag(p, px, py, 0.07 - 0.16 * stick, true, size);
    if (move > 0) {
      const hx = px - 20 - 20 * (1 - move) - 28 * (1 - drop),
        hy = py + 12 + 110 * (1 - move);
      p.fade(move, () =>
        p.group(hx, hy, -0.22, 1, () => {
          p.path("M-12 6 L-272 233 -253 266 -8 19Z", p.h(-106, -10, "#41273f", "#843e5a"), ink, 2);
          hand(p, 0, 0, 0);
        }),
      );
    }
    pulse(p, x, 78, slap, 47);
    pulse(p, px, py, stick, 39);
    if (start > 0.76 && !end && f.idx <= 1)
      for (let i = 0; i < 4; i++) {
        const b = ramp(start, 0.76 + i * 0.04, 0.86 + i * 0.04);
        p.fade(b, () =>
          p.group(-101 + 12 * i, 32 - b * 4 - i * 1, 0.09 * i, 0.68, () => {
            p.box(-18, -13, 36, 26, "#ffebae", 2, ink);
            p.box(-18, 6, 36, 9, "#da4235", 2, ink);
            p.path("M-9 -4L-2 -10L10 3", null, "#11806a", 4);
          }),
        );
      }
  }
}

function pour(p: Pen, f: Frame) {
  const v = range(f.phase("mirror"), 0.827, 0.91, 0.962, 1),
    fill = shot(f, "mirror", 0.899, 0.978);
  tea(p, 60, 40, f.t, 0.48, fill);
  if (!v) return;
  p.fade(ramp(f.phase("mirror"), 0.8, 0.85) * (1 - ramp(f.phase("mirror"), 0.985, 1)), () =>
    p.group(
      39,
      77 + v * 4,
      -0.14 - 0.56 * v,
      -0.65,
      () => {
        p.path("M-13 1Q-30 4 -29 17L-36 19 Q-32 -4 -13 -6Z", "#5fafaf", ink, 2);
        p.oval(18, 3, 11, 11, "#0000", ink, 5);
        p.oval(18, 3, 11, 11, "#0000", "#e09946", 2);
        p.oval(0, 0, 21, 16, p.h(-20, 21, "#174568", "#6dc8bd", "#138386", "#144366"), ink, 2);
        p.oval(0, 14, 15, 4, gold, ink, 2);
        p.oval(0, 20, 4, 4, ink);
        p.star(-2, 1, 8, gold, 8);
      },
      0.65,
    ),
  );
  p.fade(ramp(v, 0.72, 1), () => p.path("M64 76 Q64 63 60 54", null, "#a34e17", 2.1));
}
export function bench(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("escape");
  p.oval(36, 6, 74, 8, "#193a5766");
  for (const x of [-14, 85]) wood(p, x, 5, 7, 69);
  for (const y of [48, 61]) wood(p, -22, y, 122, 11, true);
  wood(p, -24, 31, 126, 9, true);
  const aged = shot(f, "mirror", 0.68, 0.78);
  p.fade(aged, () => {
    p.clip("M-22 39H74V164H-22Z", () =>
      player(
        p,
        t,
        "gramps",
        9,
        6,
        0.68,
        u > 0.28 && f.phase("track") < 0.2 ? "worry" : "hand",
        false,
        ramp(u, 0.22, 0.46),
      ),
    );
    for (const i of [1, -1]) {
      const x = 27 + 8 * i,
        y = 43 + i * 2;
      for (const [color, w] of [
        [ink, 14],
        ["#324a60", 11],
      ] as const) {
        p.line(9 + 9 * i, 46, x, y, color, w);
        p.line(x, y, x - 5, 10, color, w);
      }
      p.oval(x - 3, 8, 10, 5, "#71392e", ink, 1.5);
    }
    pour(p, f);
  });
  if (f.idx <= 1 || (f.idx === 2 && f.u < 0.1))
    sam(p, t, -23, 3, 0.62, f.idx === 1 ? "point" : "surprise", true, 0.71, 0.3);
  const back = shot(f, "square", 0.47, 0.66);
  p.fade(back, () => sam(p, t, -24, 2, 0.59, "happy", true, 0.14));
  noghl(p, t, 88, 41, 0.58, u > 0.32 && u < 0.79 ? "surprise" : "idle", true, 0.6);
}
export function queue(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("track"),
    open = shot(f, "square", 0.4, 0.74);
  if (u < 0.55) return;
  const roles = ["grandma", "maid", "post", "groom", "bride", "gramps", "post"] as const;
  roles.forEach((role, i) => {
    const progress = ramp(u, 0.55 + 0.021 * i, 0.8 + 0.026 * i);
    const x = mix(125 + 55 * i + 283 * (1 - progress), 129 + 56 * i, open);
    const y = 5 + 2 * (i % 2);
    player(p, t, role, x, y, 0.63, progress < 1 ? "walk" : open > 0.77 ? "tea" : "worry", true, 0.25);
    chair(
      p,
      x + 19 - 36 * open,
      y + 32 * (1 - open) + 2 * sin(t * 9 + i) * (1 - progress),
      0.47,
      false,
      -0.27 * (1 - open),
    );
  });
}
