import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { lamp, wood } from "./place";
import { tiles, cypress } from "./town";
import { man, pomegranate } from "./fenjan-cast";
import { ripple } from "./fenjan-clock";
const { sin, cos, PI } = Math;
export function isGarden(f: Frame) {
  return f.id === "turn" || (f.id === "extra" && f.u >= 0.675) || (f.id === "release" && f.u >= 0.527);
}
export function sky(p: Pen, f: Frame) {
  const day = f.id === "finish",
    t = f.t;
  p.box(
    -550,
    -970,
    1100,
    1940,
    day ? p.v(-50, 960, "#fff4bf", "#5fdfde", "#1573a0") : p.v(-500, 965, "#cf6757", "#22618b", "#13385c", "#151c43", "#121633"),
  );
  if (!day)
    for (let j = 0; j < 93; j++) {
      const x = rand(j) * 1100 - 550,
        y = 120 + rand(j + 66) * 870;
      p.star(x, y, (2 + 1.6 * sin(2 * t + j)) * (j % 10 ? 1 : 2.4), "#fdffd7ce");
    }
  for (const [x, y, k] of [
    [-343, 632, 1],
    [264, 480, 0.77],
    [185, 736, 0.93],
  ]) {
    p.group(x + sin(0.18 * t) * 35, y, 0, k, () => {
      p.path("M-154 0Q-130 21 -83 18Q-54 74 9 44Q31 21 41 22Q104 28 126 0Z", day ? "#fffad89c" : "#7091b843");
    });
  }
}
export function village(p: Pen, f: Frame, orb = true) {
  const day = f.id === "finish",
    t = f.t;
  const x = -35 - f.cam.x * 0.08,
    y = 244 + f.cam.y * 0.12;
  if(orb){
    p.glow(x, y, 100, day ? "#ff992a" : "#99e5ff", 0.45);
    if (day) p.oval(x, y, 21, 21, "#fff1a8");
    else p.group(x, y, 0.4, 1, () => p.path("M-8 22 A24 24 0 1 1 -18 -16 A22 22 0 0 0 -8 22", "#ffedb9"));
  }
  p.group(-f.cam.x * 0.18, 0, 0, 1, () => {
    for (let i = 0; i < 2; i++) {
      const path = new Path2D();
      path.moveTo(-600, -60);
      for (let j = -13; j <= 13; j++) {
        const X = j * 48,
          Y = 154 + rand(j + i * 93) * 97 - 41 * i;
        path.lineTo(X, Y);
      }
      path.lineTo(620, -60);
      path.closePath();
      p.shade(path, day ? (i ? "#b39682" : "#7bbac4") : i ? "#213553" : "#426089");
    }
    for (let j = 0; j < 21; j++) {
      const x = -420 + 43 * j,
        y = 50 + rand(j + 22) * 75;
      const col = day ? "#ffcf83" : "#586583";
      p.box(x, 0, 54, y, day ? p.h(x, x + 54, "#a56349", "#e6a364") : p.h(x, x + 54, "#24314b", "#424872"), 0, ink, 1);
      if (j % 2) p.path("M" + x + " " + y + "q4 23 25 30q26 -7 28 -30", col, ink, 1.3);
      if (j % 4 === 0) {
        p.box(x + 13, y, 25, 48, col, 0, ink, 1);
        for (let z = 0; z < 3; z++) p.box(x + 16 + 7 * z, y + 28, 4, 18, "#232e47");
        p.box(x + 9, y + 47, 32, 4, col, 0, ink);
      }
      p.box(x - 2, y - 2, 58, 4, col, 1, ink, 1);
      for (let i = 0; i < 3; i++) {
        p.box(x + 4 + i * 14, y - 28, 10, 17, "#29385c", 4, ink, 1);
        if ((i + j) % 3 !== 0) {
          p.box(x + 6 + i * 14, y - 26, 6, 13, day ? "#35b8ad" : "#ffba61", 3);
          if (!day) p.glow(x + 9 + i * 14, y - 23, 18, "#ff8919", 0.31 + 0.041 * sin(t * 4 + j));
        }
      }
      if (j % 3 === 0) cypress(p, x + 2, 20, 60 + 71 * rand(2 * j));
    }
  });
}
function pattern(p: Pen, x: number, y: number, r: number) {
  p.star(x, y, r, "#e3973e", 8);
  p.star(x, y, 0.86 * r, "#d13d27", 8);
  p.star(x, y, 0.61 * r, "#fbd678", 8);
  p.star(x, y, 0.43 * r, "#0da297", 8);
  p.star(x, y, 0.23 * r, ink, 4);
}
export function portico(p: Pen, f: Frame) {
  const day = f.id === "finish";
  // A deep brick iwan opens onto the moonlit village. Two flanking orsi panels.
  const arch = "M-146 -4V129C-146 186 -75 226 0 267C75 226 146 186 146 129V-4";
  p.box(-510, -460, 1020, 780, day ? p.v(10, 310, "#7f392b", "#d78340", "#ffd481") : p.v(0, 320, "#2d233a", "#85432e", "#c4763d"));
  for (let j = 0; j < 20; j++) {
    p.line(-310, j * 16, 310, j * 16, "#341c2970", 1);
    for (let h = -8; h < 9; h++) p.line(h * 40 + (j % 2) * 20, j * 16, h * 40 + (j % 2) * 20, j * 16 + 16, "#efab6140", 1);
  }
  p.clip(arch, () => {
    p.box(-145, -2, 290, 271, day ? p.v(-2, 269, "#fe9553", "#ffefac", "#33b2ce") : p.v(-2, 269, "#effbd2", "#246398", "#182654"));
    village(p, f);
    if(!day) for (let i = 0; i < 35; i++) p.star(246 * rand(i) - 123, 157 + 93 * rand(i + 41), 0.6 + rand(i + 28), "#ffffda");
    for (let j = -4; j <= 4; j++) {
      if (Math.abs(j) < 2) continue;
      p.line(j * 34, 9, j * 34, 92, "#4c2638", 5.5);
      p.oval(j * 34, 94, 4, 5, "#f7af59", ink, 1);
    }
    wood(p, -145, 72, 290, 7);
    p.box(-146, 0, 292, 64, "#542a36");
    tiles(p, -144, 43, 288, 16);
  });
  for (const [k, c] of [
    [25, ink],
    [21, "#ed9f4d"],
    [17, "#066879"],
    [11, "#133453"],
    [5, "#1cb2b9"],
    [1, gold],
  ] as const)
    p.path(arch, null, c, k);
  for (const s of [-1, 1]) {
    p.group(
      s * 145,
      0,
      0,
      s,
      () => {
        p.box(-11, -1, 24, 142, p.h(-11, 13, "#612134", "#cd6035", "#862e2d"), 3, ink, 2);
        for (let j = 0; j < 6; j++) pattern(p, 0, 14 + j * 22, 10);
        wood(p, -17, 133, 34, 13, true);
        p.path("M27 7V150Q28 187 68 206Q109 187 109 150V7Z", "#113953", gold, 4);
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 6; j++) {
            const x = 36 + i * 16,
              y = 21 + j * 22;
            p.poly(
              [
                [x - 8, y],
                [x, y + 11],
                [x + 8, y],
                [x, y - 11],
              ],
              ["#008a95", "#aa3739", "#ce7d31"][(i + j) % 3],
              gold,
              0.85,
            );
          }
        pattern(p, 68, 158, 29);
        p.line(-50, 172, -50, 236, "#3d2133", 2);
        lamp(p, -50, 158, 0.93, f.t, day ? 0.25 : 1);
        p.glow(-50, 153, 85, "#ffa223", 0.24);
      },
      1,
    );
  }
  wood(p, -284, 272, 568, 13);
  tiles(p, -284, 284, 568, 17);
  p.box(-346, 300, 692, 12, p.v(300, 312, "#813e33", "#ffc373"), 2, ink, 1.5);
  p.box(-451, -406, 902, 405, p.v(-280, 2, "#201937", "#492039", "#bb633f"));
  for (let j = 1; j <= 9; j++) p.line(-400, -j * 24, 400, -j * 24, "#210f254d", 1.4);
  p.box(-155, -95, 310, 96, "#872334", 2, ink, 2);
  for (let k = 0; k < 4; k++) p.box(-152 + k * 4, -92 + k * 4, 304 - k * 8, 90 - k * 8, "#0000", 2, k % 2 ? "#dfab65" : "#154454", 2.5);
  for (const i of [-2, -1, 0, 1, 2]) pattern(p, i * 53, -47, i === 0 ? 32 : 22);
  for (let k = -30; k <= 30; k++) p.line(k * 5, -95, k * 5, -100 - 4 * rand(k), ivory, 1.7);
}
const ivory = "#ffefbc";
export function distance(p: Pen, f: Frame) {
  if (isGarden(f)) village(p, f);
  else portico(p, f);
}
function tree(p: Pen, x: number, y: number, size: number, t: number, dry = false) {
  p.group(x, y, 0, size, () => {
    p.oval(0, 0, 40, 9, "#1b152a6c");
    p.path(
      "M-13 0Q-6 7 -6 33L-33 62L-27 63L-5 44L1 78L8 75L5 42L30 60L34 56L6 32Q3 13 14 0Z",
      p.h(-14, 12, "#54272f", "#b16028", "#542636"),
      ink,
      2,
    );
    p.path("M-3 7L-1 35M2 32L19 49", null, "#f7a94c", 1.25);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.39,
        X = 32 * cos(a),
        Y = 64 + sin(a) * 21;
      if (dry) {
        p.path("M" + X + " " + Y + "l" + -X * 0.43 + " -9l" + -X * 0.53 + " -15", null, "#75332c", 3.3);
        p.oval(X, Y, 7, 3, "#d18324", ink, 1, a + sin(t) * 0.12);
        continue;
      }
      p.oval(X, Y, 23, 21, p.v(Y - 19, Y + 24, "#042b43", "#107258", "#68a33f"), "#1e2936", 1.4);
    }
    if (!dry)
      for (let j = 0; j < 21; j++) {
        const a = j * 2.4,
          X = 40 * cos(a) * (0.44 + 0.6 * rand(j + 63)),
          Y = 64 + sin(a) * 30;
        for (let i = 0; i < 2; i++)
          p.oval(X + i * 8, Y + 6, 7, 2.4, i ? "#49ae66" : "#97b248", "#193744", 0.8, (i ? -0.46 : 0.55) + 0.12 * sin(t + j));
        if (j % 2 === 0) pomegranate(p, X, Y, 7 + 2 * rand(j + 23));
      }
  });
}
function terraces(p: Pen, f: Frame) {
  const t = f.t;
  p.box(-520, -496, 1040, 582, p.v(-285, 87, "#3a2341", "#c66336", "#efad55"), 2, ink);
  p.path(
    "M-390 76L-200 96L-110 87L-70 105L-50 154L-30 177L12 184L45 162L78 113L130 99L320 69Z",
    p.v(70, 170, "#66372c", "#d97740", "#ffbd60"),
    ink,
    2,
  );
  p.flecks(-200, -160, 400, 252, 205, 4);
  for (let j = -2; j < 3; j++) {
    if (!j) continue;
    cypress(p, j * 95, 67, 103 + rand(j) * 58);
    cypress(p, j * 117, 74, 60 + rand(j) * 41);
  }
  p.path("M-42 94V130C-41 153 0 166 0 166C0 166 41 153 42 130V94Z", "#1c2036", "#603133", 13);
  p.path("M-42 94V130C-41 153 0 166 0 166C0 166 41 153 42 130V94", null, "#fbb447", 8);
  for (let i = 0; i < 9; i++) {
    const a = (PI * i) / 8;
    p.line(38 * cos(a), 126 + 34 * sin(a), 46 * cos(a), 126 + 42 * sin(a), "#97492b", 1.3);
  }
  p.oval(0, 101, 32, 10, "#35d9db");
  for (let s of [-1, 1]) {
    p.box(
      s * 146 - 105,
      -145,
      210,
      176,
      s < 0 ? p.v(-136, 30, "#155453", "#5e9d47", "#879e3f") : p.v(-135, 40, "#9f573c", "#df9d59", "#f1bd76"),
      14,
      "#7c422c",
      3,
    );
    for (let i = 0; i < 32; i++) {
      const x = s * 146 - 80 + rand(i) * 160,
        y = -109 + rand(i + 45) * 124;
      p.line(x, y, x + 8, y + 1, s < 0 ? "#2338224d" : "#81482e54", 1.5);
    }
    for (let i = 0; i < 4; i++) tree(p, s * (81 + i * 43), 14 + rand(i) * 10, 0.52 + 0.11 * rand(i + 12), t, s > 0);
    tree(p, s * 203, -64, 0.79, t, s > 0);
    if (s < 0) tree(p, -72, -17, 0.61, t);
    tree(p, 139 * s, -82, 1.02, t, s > 0);
    wood(p, s * 148 - 104, -149, 208, 9);
    tiles(p, s * 148 - 104, -154, 208, 8);
    for (let i = 0; i < 6; i++) tree(p, s * (58 + i * 38), -194 + rand(i + 32) * 12, 0.51, t, s > 0);
    for (let j = 0; j < 19; j++) {
      const x = s * (63 + rand(j + 18) * 175),
        y = -136 + rand(j + 40) * 30;
      if (s > 0) p.path("M" + x + " " + y + "l-4 3l2 3l-5 5", null, "#97442e91", 1.2);
      else {
        p.oval(x, y, 2, 6, "#237155", ink, 0.7, 0.54);
        p.oval(x + 5, y, 2, 5, "#adc447", ink, 0.7, -0.63);
        p.star(x + 2, y + 5, 3.8, gold, 5);
      }
    }
  }
}
function channel(p: Pen, pts: Pt[], k: number, t: number, width: number) {
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = lens.at(-1)!;
  const point = (d: number): Pt => {
    let i = 1;
    while (i < pts.length - 1 && lens[i] < d) i++;
    const v = (d - lens[i - 1]) / (lens[i] - lens[i - 1]);
    return [mix(pts[i - 1][0], pts[i][0], v), mix(pts[i - 1][1], pts[i][1], v)];
  };
  const path = (n: number) => {
    const d = new Path2D();
    d.moveTo(...pts[0]);
    for (let i = 1; i < pts.length && n > lens[i]; i++) d.lineTo(...pts[i]);
    d.lineTo(...point(n));
    return d;
  };
  for (const [dw, col] of [
    [8, "#613138"],
    [5, "#faca81"],
    [0, "#87482f"],
  ] as const)
    p.shade(path(L), null, col, width + dw);
  if (k <= 0) return;
  p.shade(path(L * k), null, "#077eaf", width);
  p.shade(path(L * k), null, "#21d4da", width * 0.69);
  for (let j = 0; j < L / 4; j++) {
    const pos = frac(t * 0.67 + rand(j + 125)) * L;
    const len = 2 + 9 * rand(j + 72);
    if (pos + len > k * L) continue;
    const [x, y] = point(pos),
      [X, Y] = point(pos + len);
    const d = (width * (rand(j + 46) - 0.5) * 0.8) / len,
      a = (Y - y) * d,
      b = (x - X) * d;
    p.line(x + a, y + b, X + a, Y + b, j % 4 ? "#ceffffbb" : "#1191bcc9", 0.62 + 1.55 * rand(j + 9));
  }
  p.glow(...point(L * k), width * 1.6, "#43f9e8", 0.47);
}
export function waterSplit(f: Frame) {
  const u = f.phase("release");
  return { gate: ramp(u, 0.535, 0.662), left: 1 - ramp(u, 0.62, 0.9), right: ramp(u, 0.617, 0.93) };
}
export function garden(p: Pen, f: Frame, split = waterSplit(f)) {
  const { gate, left, right } = split,
    t = f.t;
  terraces(p, f);
  channel(
    p,
    [
      [0, 99],
      [0, 19],
    ],
    1,
    t,
    37,
  );
  for (const s of [-1, 1]) {
    channel(
      p,
      [
        [0, 21],
        [s * 31, -3],
        [s * 32, -72],
        [s * 52, -96],
        [s * 150, -96],
      ],
      s < 0 ? left : right,
      t,
      17,
    );
    if (s < 0 ? left > 0.96 : right > 0.96) {
      p.oval(s * 149, -96, 34, 11, "#01adaf", "#8ffaff", 1);
      ripple(p, s * 149, -96, 31, t * 1.18);
      for (let i = 0; i < 8; i++) {
        const v = frac(t * 1.5 + rand(i));
        p.oval(s * 149 + (i - 4) * 6 * v, -96 + 53 * v * (1 - v), 0.86, 1.73, "#dcffff", undefined, 0, 0.4);
      }
    }
  }
  p.group(0, 22, 0.86 - 1.72 * gate, 1, () => {
    wood(p, -5, -47, 10, 49, true);
    p.oval(0, 0, 7, 7, gold, ink, 1.6);
    p.oval(0, 0, 3.8, 3.8, "#05516c", ink, 1.2);
  });
  p.group(-80, -78, 0, 0.51, () => man(p, f, true));
  for (let i = 0; i < 3; i++) pomegranate(p, -175 + 10 * i, -74 + (i % 2) * 4, 6);
  if (right > 0.98)
    for (let j = 0; j < 6; j++) p.star(145 + 38 * sin((tau * j) / 6), -92 + 22 * cos((tau * j) / 6), 2.6 + sin(t * 12 + j), gold);
}
