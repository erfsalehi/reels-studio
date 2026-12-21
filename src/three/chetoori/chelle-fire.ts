import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau, sat } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { lamp, drifting, wood, beam, local, pulse, range } from "./place";
import { player, sam } from "./ensemble";
import { rosette } from "./chapar-horse";
import { fir } from "./landscape";
import { sparks } from "./chelle-table";
import { phaseAt } from "./chelle-calendar";
import { script } from "./lift-town";
const { sin, cos, PI } = Math;

function flame(p: Pen, x: number, y: number, t: number, k: number) {
  if (k <= 0) return;
  p.group(x, y, 0, k, () => {
    p.glow(0, 39, 204, "#fe5415", 0.65 + 0.08 * sin(t * 7));
    p.glow(0, 13, 105, "#ffaf11", 0.95);
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 9,
        w = 17 + 4 * sin(5 * t + i),
        h = 74 + 18 * cos(6 * t + i * 1.7) + 37 * (1 - Math.abs(a) / 40);
      const tip = a + 19 * sin(t * 4 + i * 0.7);
      p.path(
        "M" +
          (a - w) +
          " 0Q" +
          (a - w - 3) +
          " " +
          h * 0.31 +
          " " +
          (a + 6) +
          " " +
          h * 0.62 +
          "Q" +
          (tip + 10) +
          " " +
          h * 0.78 +
          " " +
          tip +
          " " +
          h +
          "Q" +
          (a + w) +
          " " +
          h * 0.46 +
          " " +
          (a + w) +
          " 0Z",
        p.v(0, h, "#ffda30", "#ff8112", "#ed3620"),
        "#ffb018",
        0.8,
      );
    }
    for (let j = 0; j < 7; j++) {
      const a = (j - 3) * 10;
      p.group(a, 2, 0.19 * sin(8 * t + j), 0.55 + 0.28 * sin(5 * t + 2 * j), () => {
        p.path("M-25 0Q-28 32 0 59L-4 105Q29 58 26 0Z", p.v(0, 105, "#fff8b1", "#fff44b", "#ffa014"));
      });
    }
    p.glow(0, 19, 63, "#fff39a", 0.92);
    sparks(p, 0, 9, 47, t, 197);
  });
}

export function celebration(p: Pen, f: Frame) {
  const t = f.t,
    u = f.u;
  const start = ramp(u, 0.163, 0.445),
    heat = ramp(u, 0.395, 0.839);
  p.box(-660, -620, 1320, 1330, p.v(-210, 545, "#fa7746", "#764057", "#133468", "#061736"));
  p.glow(-168, 283, 162, "#ffc774", 0.34);
  p.oval(-168, 285, 37, 37, "#ffeab0");
  for (let j = 0; j < 110; j++) p.star(rand(j) * 1100 - 550, 118 + rand(j + 6) * 492, 1.3 + sin(t * 3 + j), "#fff3c1");
  for (let j = -4; j <= 4; j++) {
    const h = 188 + 98 * rand(j + 89);
    p.group(j * 173, 43, 0, 1, () => {
      p.poly(
        [
          [-167, 0],
          [0, h],
          [184, 0],
        ],
        "#345a80",
        "#28344f",
        2,
      );
      p.poly(
        [
          [0, h],
          [184, 0],
          [-38, 0],
        ],
        "#1b3c64",
      );
      p.poly(
        [
          [-55, h * 0.67],
          [0, h],
          [60, h * 0.67],
          [25, h * 0.75],
          [11, h * 0.65],
          [-7, h * 0.79],
          [-40, h * 0.65],
        ],
        "#ccedf7",
      );
    });
  }
  for (let i = 0; i < 18; i++) {
    const x = -480 + 55 * i,
      y = 64 + 47 * rand(i + 8);
    p.box(x, 0, 70, y, p.h(x, x + 70, "#402944", "#865651", "#533654"), 0, ink, 1.5);
    if (i % 3 === 0) p.path("M" + x + " " + y + "q9 31 35 33q27 -3 35 -33", "#6b4050", ink, 2);
    if (i % 4 === 0) {
      p.box(x + 13, y, 31, 64, "#9f6254", 0, ink, 1);
      for (let k = 0; k < 3; k++) p.box(x + 17 + k * 9, y + 33, 5, 28, "#282441");
      p.box(x + 10, y + 63, 37, 6, "#d1e6f4", 1, ink, 1);
    }
    p.box(x - 3, y - 1, 74, 5, "#def9ff", 2);
    for (let j = 0; j < 3; j++) {
      p.box(x + 8 + j * 15, y - 32, 9, 20, "#ffbe5a", 4, ink, 1.3);
      p.glow(x + 12 + j * 15, y - 22, 20, "#ff8712", 0.5);
    }
    if (i % 3 === 1) fir(p, x, 41, 97 + rand(i) * 53, true, true);
  }
  p.path("M-640 34Q-320 57 -57 39T647 44V-510H-640Z", p.v(-336, 42, "#102640", "#235782", "#c3def2"));
  p.oval(0, 0, 202, 26, "#293450ab");
  p.fade(heat, () => {
    p.oval(0, -29, 150, 22, "#ffb44c80");
    p.glow(0, 2, 239, "#ff8923", 0.6);
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (76 + i * 47);
      player(
        p,
        t + i,
        i === 0 ? "maid" : i === 1 ? "gramps" : "fruiter",
        x,
        11 - i * 4,
        0.51 + i * 0.063,
        i === 1 ? "clap" : "smile",
        s === 1,
        -0.28,
        undefined,
        true,
      );
    }
    lamp(p, s * 203, 109, 0.72, t, 1);
    p.line(s * 203, 117, s * 203, 169, ink, 2);
    p.line(s * 203, 169, s * 219, 169, ink, 4);
    p.line(s * 219, 169, s * 219, -7, ink, 6);
  }
  for (let i = 0; i < 10; i++) {
    const z = i % 2 ? 1 : -1;
    beam(p, z * (66 - i * 2), 3 + i * 1.15, -z * (13 + i * 2), 34 + i * 2, 9);
  }
  flame(p, 0, 27, t, start * (0.42 + 0.64 * heat));
  for (let j = 0; j < 4; j++) wood(p, -49 + j * 18, j * 3, 45, 8, true);
  for (let i = 0; i < 23; i++) {
    const v = frac(t * 0.485 + rand(i));
    p.oval(sin(i) * 224, 34 - 247 * v, 7 + rand(44 + i) * 10, 1.05, "#d1f6ff33");
  }
}

function shah(p: Pen, f: Frame, arm: number) {
  const t = f.t;
  p.group(-107, 40, 0, 0.849, () => {
    p.oval(0, 0, 60, 8, "#32152c4e");
    p.path("M-12 93Q-60 92 -83 33L-21 17L11 58Z", p.v(0, 97, "#71142c", "#de3839"), ink, 2);
    p.line(-21, 51, -40, 7, ink, 23);
    p.line(-21, 51, -40, 7, "#355c6a", 19);
    p.line(8, 50, 43, 10, ink, 23);
    p.line(8, 50, 43, 10, "#387186", 19);
    for (const a of [-41, 44]) p.box(a - 12, 0, 37, 14, "#7d3b27", 6, ink, 1.7);
    p.path("M-29 89Q-22 115 18 105L36 38Q0 24 -32 40Z", p.h(-28, 37, "#074360", "#17837c", "#093e62"), ink, 2);
    p.path("M-29 53L32 62L34 50L-30 43Z", "#cb492b", gold, 1.3);
    for (let i = -2; i < 3; i++) rosette(p, 3 + 12 * i, 52 + i * 2, 4.3);
    p.line(-18, 91, -33, 64, ink, 19);
    p.line(-18, 91, -33, 64, "#008c92", 15);
    p.oval(-33, 64, 8, 7, "#ffb273", ink, 1.75);
    p.group(-4 + 4 * arm, 128, -0.08 * arm + 0.024 * sin(t * 4), 1, () => {
      p.oval(-6, 0, 34, 36, "#302037", ink, 2);
      p.oval(5, 0, 28, 30, p.v(-29, 27, "#bc612c", "#f4a458", "#ffdb86"), ink, 2);
      p.path("M-19 4Q-4 -29 30 -9Q34 -42 8 -48Q-25 -37 -19 4Z", "#321c33", ink, 2);
      for (let i = 0; i < 7; i++) p.oval(-12 + i * 6, -26 - 8 * sin(i * 0.5), 5, 7, "#4f2c32", ink, 1.15);
      for (const x of [3, 23]) {
        p.oval(x, 2, 6.6, 8, "#fff8dc", ink, 1.5);
        p.oval(x + 2, 1, 4, 6, ink);
        p.oval(x + 3, 4, 1.5, 1.5, "white");
        p.line(x - 6, 14, x + 6, 10, ink, 3.8);
      }
      p.path("M12 2L19 -7L12 -7", "#ea934f", "#7d3327", 1);
      p.path("M14 -12Q6 -8 -2 -17Q9 -19 14 -14Q22 -18 30 -14Q25 -8 14 -12Z", "#391b22", ink, 1);
      p.oval(-19, 0, 5, 7, "#f7ad59", ink, 1);
      p.oval(-20, -8, 3, 4, gold, ink, 1);
      p.path(
        "M-34 40L-18 29L-11 45L1 36L12 54L19 34L34 43L30 17Q-1 24 -25 16Z",
        p.h(-31, 29, "#c15815", "#fff479", "#ffc13a"),
        ink,
        2,
      );
      p.path("M-26 24L30 25L30 15L-26 13Z", "#b81c37", gold, 2);
      for (let i = -2; i < 3; i++) p.oval(2 + i * 11, 19, 2.4, 3, "#1bb8b6", gold, 0.8);
      rosette(p, 10, 31, 8);
    });
    const [x, y] = grip(arm),
      ex = mix(0, 46, arm),
      ey = 81 + 35 * sin(PI * arm) + 27 * arm;
    for (const [w, c] of [
      [21, ink],
      [17, "#087378"],
      [10, "#269893"],
    ] as const) {
      p.line(16, 87, ex, ey, c, w);
      p.line(ex, ey, x, y, c, w);
    }
    p.oval(x, y, 9, 8, "#ffbb7d", ink, 1.7);
  });
}
function grip(a: number): Pt {
  return [mix(-38, 72, a), mix(142, 111, a) + 27 * sin(PI * a)];
}
export function shotRock(f: Frame) {
  const { u } = f;
  const extended = f.starts.length === 37;
  const windup = phaseAt(f, extended ? 17 : 7),
    release = phaseAt(f, extended ? 21 : 9),
    hit = phaseAt(f, extended ? 25 : 11);
  const a = ramp(u, windup - 0.09, release),
    k = sat((u - release) / (hit - release));
  const [x, y] = grip(a);
  return { a, hit, k, x: mix(-107 + 0.849 * x, 84, k), y: mix(40 + 0.849 * y + 5, 73, k) + 46 * 4 * k * (1 - k) };
}
export function epic(p: Pen, f: Frame) {
  const { t, u } = f;
  p.box(-750, -600, 1500, 1400, p.h(-300, 280, "#341e30", "#7c342d", "#3e2536"));
  for (let i = 0; i < 10; i++) p.line(-430, -310 + 64 * i, 430, -310 + 64 * i, ink, 1);
  p.box(-221, -214, 442, 628, "#631f29", 14, gold, 3);
  p.box(-213, -203, 426, 608, p.h(-210, 211, "#de9851", "#fff3ba", "#f1b668", "#ffdf98"), 5, ink, 2);
  for (let i = 0; i < 3; i++)
    p.box(-208 + 4 * i, -196 + 4 * i, 416 - 8 * i, 596 - 8 * i, "#0000", 5, i === 1 ? "#c52d25" : "#18536a", 1.3);
  for (let i = 0; i < 9; i++) for (const d of [-1, 1]) rosette(p, -165 + i * 41, d === 1 ? 324 : -125, 10);
  const field = "M-192 -36V242Q-143 249 -136 264Q-96 250 -66 268Q-36 292 0 305Q32 295 60 268Q103 250 137 264Q146 245 192 242V-36Z";
  p.path(field, p.v(10, 300, "#ffe298", "#47aaa1", "#00537a"), gold, 3);
  p.clip(field, () => {
    p.oval(71, 219, 24, 24, "#ffda66", "#fff195", 2);
    p.glow(71, 219, 70, "#ffe476", 0.6);
    for (let j = -3; j <= 3; j++) {
      const b = 71 * j,
        h = 159 + 63 * rand(j + 54);
      p.poly(
        [
          [b - 77, 22],
          [b - 60, 112],
          [b - 33, h - 14],
          [b, h],
          [b + 51, 115],
          [b + 94, 22],
        ],
        j % 2 ? "#cb7053" : "#f2b569",
        "#753126",
        1.7,
      );
      for (let i = 0; i < 6; i++) p.oval(b + sin(j * 3 + i) * 16, h - 15 - i * 15, 12, 6, "#fbd9916d", "#93513c61", 1.1, 0.33 * i);
    }
    p.path("M-232 85Q-112 52 -26 81T233 65V-70H-223Z", p.v(-44, 77, "#144756", "#329377"), ink, 1.8);
    for (let i = 0; i < 67; i++) {
      const x = rand(i) * 388 - 194,
        y = -31 + rand(i * 3) * 58;
      p.oval(x, y, 3.4, 1.3, "#75c177", ink, 0.4, i);
      if (i % 3 === 1) p.star(x, y + 3, 3.3, i % 2 ? "#f13139" : "#ffdc60", 6);
    }
    if (f.id === "feast") {
      const dusk = ramp(u, 0, 0.24),
        gather = ramp(u, 0.26, 0.56);
      p.fade(dusk, () => {
        p.box(-200, -50, 400, 410, p.v(-45, 310, "#11223780", "#16143edd"));
        p.oval(71, 219, 24, 24, "#fff7bd");
        p.oval(80, 224, 21, 21, "#1a2043");
        for (let i = 0; i < 42; i++) p.star(340 * rand(i) - 170, 171 + rand(i + 9) * 108, 1.8 + sin(t * 3 + i), "#fce29b");
      });
      shah(p, f, 1);
      for (let i = 0; i < 3; i++) {
        const x = 185 + 46 * i - gather * 105;
        player(
          p,
          t + i,
          i === 0 ? "maid" : i === 1 ? "gramps" : "fruiter",
          x,
          29 - i * 12,
          0.53 + i * 0.04,
          i === 1 ? "clap" : "smile",
          true,
          -0.18,
          undefined,
          true,
        );
      }
      const x = mix(84, 0, dusk),
        y = mix(70, 34, dusk);
      for (let j = 0; j < 4; j++) wood(p, x - 46 + j * 17, y - 13 + j * 3, 42, 7, true);
      flame(p, x, y, t, 0.88 + 0.59 * ramp(u, 0.1, 0.4));
      return;
    }
    const stone = shotRock(f);
    const escape = ramp(u, stone.hit - 0.025, phaseAt(f, f.starts.length === 37 ? 31 : 17) + 0.045);
    const path = new Path2D();
    for (let i = 0; i <= 37; i++) {
      const x = 42 + i * 2.35 + escape * 175,
        y = 48 + 9 * sin(i * 0.34 - 10 * t) + 37 * (i / 37) ** 8;
      path.lineTo(x, y);
    }
    p.shade(path, null, "#152638", 13);
    p.shade(path, null, "#0a594b", 9);
    p.shade(path, null, "#e5a944", 2);
    p.group(129 + escape * 175, 85 + 9 * sin(37 * 0.34 - 10 * t), 0, 1, () => {
      p.oval(0, 0, 12, 7, "#12816b", ink, 1.5);
      p.oval(-4, 1, 2.9, 3, gold);
      p.oval(-4, 1, 1.35, 2.3, ink);
      p.line(-10, -2, -18, -4 + sin(t * 19), "#bd1335", 1.1);
    });
    p.path("M43 32L49 56L75 71L103 62L115 35Z", p.v(28, 78, "#493454", "#838193", "#f0d7a2"), ink, 1.8);
    p.path("M49 56L75 71L90 67L71 53Z", "#fff5bc");
    shah(p, f, stone.a);
    if (stone.k < 1) p.oval(stone.x, stone.y, 9, 7, "#92847a", ink, 1.6, stone.k * 5);
    else {
      const q = ramp(u, stone.hit, stone.hit + 0.16);
      for (let j = 0; j < 16; j++) {
        const a = 0.25 + rand(j + 51) * 2.6;
        p.fade(1 - q, () =>
          p.line(84 + q * 65 * cos(a), 73 + q * 65 * sin(a), 84 + q * 91 * cos(a), 73 + q * 91 * sin(a), "#fff4ab", 2.5),
        );
      }
      pulse(p, 84, 73, q, 54);
      flame(p, 84, 70, t, 0.88 * ramp(u, stone.hit + 0.025, phaseAt(f, f.starts.length === 37 ? 35 : 19)));
    }
  });
  p.path(field, null, "#22435a", 2);
  for (let j = 0; j < 11; j++) rosette(p, -170 + j * 34, -65, 8.2);
  if (f.id === "feast")
    p.fade(ramp(u, 0.5, 0.66), () => {
      p.box(-169, 204, 338, 45, "#ffe7aa", 9, "#812933", 2.5);
      script(p, "سده نام آن جشن فرخنده کرد", 0, 226, 22, 313, "#62162a");
    });
}
