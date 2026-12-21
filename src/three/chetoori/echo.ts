import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, blue, type Pt } from "./pen";
import { pin, wood, lamp, beam, belt, wheel, trail, pulse, burst, drifting, shot, range, type Place } from "./place";
import { skyline, horizon, tree, bank, fir } from "./landscape";
import { tiles, masonry } from "./town";
import { sam, noghl, player } from "./ensemble";
import { clock } from "./press";
const { sin, cos, PI } = Math;
function note(p: Pen, x: number, y: number, a: number, k: number, col = gold) {
  p.group(x, y, a, k, () => {
    p.glow(0, 4, 26, col, 0.54);
    p.oval(-2, 0, 6.6, 4.6, col, ink, 1, -0.38);
    p.line(4, 0, 4, 22, col, 2.7);
    p.path("M4 23 Q23 19 12 9 Q14 16 4 15Z", col);
  });
}
function melody(p: Pen, time: number, start: number, step: number, count: number, from: Pt, to: Pt, k = 1) {
  for (let j = 0; j < count; j++) {
    const life = (time - start - step * j) / 1.35;
    if (life < 0 || life > 1) continue;
    const x = mix(from[0], to[0], life),
      y = mix(from[1], to[1], life) + 31 * sin(life * PI) + 8 * cos(j * 2.7 + life * tau);
    p.fade(range(life, 0, 0.05, 0.79, 1), () => {
      note(p, x, y, sin(life * tau) * 0.27, k, j % 2 ? "#b6fff9" : gold);
      pulse(p, from[0], from[1], Math.min(life * 2, 1), 36 * k);
    });
  }
}
function home(p: Pen, f: Frame) {
  const { t, u, id } = f;
  const reveal = id === "finish" ? ramp(u, 0.36, 0.63) : 0;
  masonry(p, -536, -33, 352, 374);
  p.box(-530, -23, 346, 361, "#2419347d");
  p.path("M-550 340L-360 434L-168 340Z", "#482235", ink, 3);
  tiles(p, -524, 304, 339, 25);
  wood(p, -546, 333, 378, 13, true);
  const win = "M-311 116V222Q-310 260 -248 286Q-190 258 -188 223V116Z";
  p.path(win, "#101831", "#e3aa66", 7);
  p.clip(win, () => {
    p.fade(reveal, () => {
      p.box(-324, 111, 161, 182, p.v(112, 288, "#b84e35", "#ffce70"));
      p.glow(-235, 205, 83, "#fff991");
      player(p, t, "grandma", -261, 103, 0.8, u < 0.77 ? "hand" : "smile", false, -0.55);
      if (u < 0.74) {
        const k = ramp(u, 0.61, 0.735);
        p.line(-243, 168, -220, 199 - 27 * k, ink, 13);
        p.line(-243, 168, -220, 199 - 27 * k, "#c66366", 10);
        harp(p, -237, 202 - 34 * k, 1.11);
      }
    });
    for (const dir of [-1, 1])
      p.group(
        -249 + dir * 60 * reveal,
        218,
        0,
        dir,
        () => {
          for (let j = 0; j < 5; j++) p.box(j * 14, -120, 14, 230, p.h(0, 65, "#153345", "#116274"), 0, ink, 1.3);
          for (const i of [-65, 10]) wood(p, 0, i, 65, 11);
          p.oval(12, -34, 3, 3, gold);
        },
        1,
      );
  });
  wood(p, -322, 109, 142, 12, true);
  tiles(p, -317, 87, 134, 19);
  p.line(-354, 310, -354, 218, ink, 3);
  lamp(p, -354, 206, 1.3, t);
  p.box(-378, 0, 92, 81, "#231b2f", 18, gold, 2);
  for (let i = 0; i < 6; i++) p.box(-371 + i * 13, 1, 13, 66, "#5d3130", 1, ink);
  p.glow(-219, 69, 186, "#ff8032", 0.21 + reveal * 0.2);
}
function harp(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0.04, k, () => {
    p.box(-20, -6, 39, 12, "#25699a", 1, "#12223e", 1.3);
    p.line(-19, 4, 18, 4, "#83effb", 1.7);
    for (let j = 0; j < 9; j++) p.box(-17 + 4 * j, -4, 2, 5, ink);
    for (const a of [-18, 16]) p.oval(a, -5, 5, 5, "#f0a766", ink, 1.1);
  });
}
function stone(p: Pen, f: Frame) {
  const d = "M7 0V189L41 207L77 277L119 364L152 382L178 303L194 214L245 170L340 -31Z";
  p.path(d, p.grad(-15, 144, 191, 253, "#39283c", "#302f49", "#62505b"), "#0c122e", 4);
  p.clip(d, () => {
    for (let i = 0; i < 70; i++) {
      const x = (i % 7) * 43 - 22 + rand(i) * 16,
        y = Math.floor(i / 7) * 43 - 13;
      p.poly(
        [
          [x, y],
          [x + 42, y - 10],
          [x + 63, y + 16],
          [x + 45, y + 47],
          [x + 10, y + 39],
        ],
        i % 2 ? "#af7f741d" : "#10223859",
        "#2d203b84",
        1.4,
      );
    }
    p.flecks(0, 0, 245, 423, 376, 2.9);
  });
  for (let i = 0; i < 3; i++) fir(p, 65 + 40 * i, 199 + 51 * i, 97, true, true);
  masonry(p, -25, 0, 49, 231);
  p.box(-26, 0, 51, 234, "#32173470");
  clock(p, -52, 185, 31, f.id === "wait" ? 8 * 3600 - 49 + 62 * ramp(f.u, 0.29, 0.62) : 8 * 3600 + f.local / 30, true);
  beam(p, -51, 222, 10, 223, 6, true);
  p.line(-55, 223, -55, 218, gold, 2);
}
const pipe: Pt[] = [
  [1, 90],
  [42, 90],
  [79, 56],
  [139, 56],
  [163, 101],
  [197, 98],
  [232, 128],
  [291, 132],
  [315, 108],
];
function speakingTube(p: Pen, f: Frame) {
  const n = f.id === "path" ? ramp(f.u, 0.38, 0.7) : f.idx > 3 ? 1 : 0;
  const pts: Pt[] = [];
  for (let i = 0; i < pipe.length; i++) {
    if (i < Math.max(1, Math.ceil(n * pipe.length))) pts.push(pipe[i]);
  }
  if (pts.length > 1) {
    const q = new Path2D();
    for (const [x, y] of pts) q.lineTo(x, y);
    p.shade(q, null, ink, 22);
    p.shade(q, null, "#d07a3d", 19);
    p.shade(q, null, "#572638", 12);
    for (const [x, y] of pts) p.oval(x, y, 10, 11, "#c57344", gold, 1.4);
    trail(p, [...pts].reverse(), f.t, 1, "#fed26a", 2.5);
  }
  p.path("M11 96Q-8 96 -20 111V71Q-7 84 11 84Z", p.v(71, 110, "#843928", "#fd9958", "#b66c36"), ink, 2);
  p.oval(-20, 91, 9, 21, "#421a2a", gold, 2.5);
  p.oval(-21, 92, 6, 16, "#1b142b");
  if (f.id === "path") pin(p, f, "path", -18, 89, 20);
}
function mill(p: Pen, f: Frame) {
  const { id, u, t, local } = f;
  const play = id === "mill" ? ramp(u, 0.28, 0.58) : id === "song" || id === "book" || id === "finish" ? 1 : 0;
  const flood = id === "wait" ? ramp(u, 0.5, 0.75) : play;
  const cut = id === "path" ? ramp(u, 0.71, 0.99) : f.idx >= 4 ? 1 : 0;
  p.box(244, 0, 222, 251, p.h(244, 470, "#3d1c2a", "#6d372c", "#292138"), 3, ink);
  for (let k = 0; k < 12; k++) wood(p, 247, 6 + k * 19, 217, 18);
  for (const x of [241, 449]) beam(p, x, 3, x, 258, 20);
  p.poly(
    [
      [209, 254],
      [346, 363],
      [503, 254],
    ],
    "#6c303d",
    ink,
    3,
  );
  beam(p, 205, 241, 345, 358, 16, true);
  beam(p, 345, 358, 506, 245, 16, true);
  p.box(261, 35, 169, 179, p.v(35, 203, "#24162b", "#613134"), 4, "#210f24", 5);
  p.line(400, 242, 400, 198, ink, 2);
  lamp(p, 400, 183, 0.93, t, cut);
  p.oval(349, 289, 23, 23, "#172539", "#c9934b", 4);
  p.line(349, 265, 349, 314, "#d69d5b", 4);
  p.line(326, 289, 372, 289, "#eeb561", 4);
  p.fade(1 - cut, () => {
    masonry(p, 272, 29, 152, 174);
    p.box(309, 26, 75, 111, "#432334", 14, ink);
    for (let j = 0; j < 5; j++) wood(p, 313 + j * 13, 24, 12, 100);
    p.oval(367, 62, 4, 4, gold);
  });
  p.box(114, 184, 111, 14, "#7f482d", 1, ink);
  p.fade(flood, () => {
    for (let j = 0; j < 9; j++) p.path(`M110 ${192 + j} h91q22 0 29 -41`, null, "#5ee3fa", 2.3);
    for (let j = 0; j < 29; j++) {
      const v = frac(t * 1.7 + rand(j));
      p.line(205 + 38 * v, 195 - 79 * v * v, 210 + 38 * v, 190 - 91 * v * v, "#daffffbd", 1.5);
    }
    burst(p, 214, 105, t * 1.42, 61, "#87eaff");
    p.path("M119 1Q248 17 548 1", null, "#4ad8f4", 8);
    p.line(101, 2, 530, 2, "#b4fcff", 1.5);
  });
  const running = id === "mill" ? Math.max(0, local / 30 - 3.1) : play * t;
  wheel(p, 232, 92, 72, -running * 2.9, "paddle");
  if (cut > 0.3) belt(p, [232, 92], [314, 82], 13, running * 0.54);
  if (id === "mill") pin(p, f, "mill", 232, 94, 69);
}
function tune(p: Pen, f: Frame) {
  const { id, u, t } = f;
  const seconds = f.local / 30;
  const show = id === "book" ? ramp(u, 0.65, 0.95) : id === "finish" ? 1 : 0;
  const score = id === "book" ? range(u, 0.05, 0.3, 0.77, 0.94) : 0;
  const roll = id === "song" ? seconds * 0.72 : t * 0.68;
  p.box(288, 50, 146, 11, "#8d4827", 2, ink);
  for (let x of [302, 414]) wood(p, x, 55, 9, 81, true);
  p.box(297, 85, 136, 9, "#a66442", 2, ink);
  p.box(311, 58, 102, 67, p.v(58, 125, "#532136", "#af4d31", "#dc8b45", "#ffcb70", "#733729"), 8, ink, 2);
  for (let x of [313, 400]) p.box(x, 57, 9, 69, p.h(x, x + 8, "#a76a34", gold, "#d58539"), 3, ink);
  p.fade(score, () => {
    p.box(322, 61, 78, 62, "#ffebc5", 2, ink);
    for (let i = 0; i < 6; i++) p.line(322, 66 + i * 10, 399, 66 + i * 10, "#6b344a", 0.8);
  });
  for (let i = 0; i < 9; i++) {
    const x = 326 + 8.45 * i,
      front = i % 3,
      old = i >= 6;
    const beat = id === "song" ? 4.15 + front * 0.77 : id === "finish" ? 0.02 + i * 0.41 : 0;
    const v = id === "song" || id === "finish" ? range(seconds, beat - 0.12, beat, beat + 0.06, beat + 0.25) : 0;
    const k = old ? 1 : ramp(show, i / 9, i / 9 + 0.27);
    const y = 90 + 26 * sin(roll + i * 0.67);
    p.oval(x, y, 2.3, 1.8, "#251828");
    if (score > 0.01) note(p, x, y, 0, 0.28, "#482537");
    p.fade(k, () => {
      p.oval(x, y, 3.8, 3.4, "#f3b64c", ink, 0.8);
      p.oval(x - 0.55, y + 0.7, 1.4, 1.4, "#ffe7a0");
      if (old || show > 0.2) p.oval(x, 123, 2.6, 3, gold, ink, 0.9);
    });
    p.line(x, 113 + 10 * v, x, 151 - i * 1.11, ink, 6);
    p.line(x, 113 + 10 * v, x, 151 - i * 1.11, "#d9b767", 4);
    if (v > 0 && k > 0) {
      p.glow(x, 120, 23, gold, v);
      p.star(x, 119, 9 * v);
    }
  }
  wood(p, 315, 144, 96, 7, true);
  if (id === "book") {
    p.fade(1 - ramp(u, 0.22, 0.46), () =>
      p.group(314, 108, 0, 1, () => {
        p.box(-44, -36, 88, 77, "#fff3cf", 2, ink);
        for (let i = 0; i < 7; i++) p.line(-40, -28 + 8 * i, 39, -28 + 8 * i, "#8b674b", 0.7);
        for (let i = 0; i < 6; i++) note(p, -28 + i * 11, i % 2 ? 7 : -9, 0.08, 0.54, "#45243b");
      }),
    );
  }
  if (id === "song") pin(p, f, "song", 382, 117, 18);
  if (id === "book") pin(p, f, "book", 364, 102, 23);
}
export const echo: Place = {
  sky: (p, f) => horizon(p, f, "coast", 1),
  distance: (p, f) => {
    p.group(0.25 * f.cam.x, 0.13 * f.cam.y, 0, 1, () => {
      skyline(p, f, -4, 0.91);
      for (let i = 0; i < 8; i++) fir(p, 360 + i * 47, 45, ri(i), false, true);
    });
    bank(p, f, 0, "rock");
    for (let i = -18; i < 18; i++) p.box(i * 37, -13, 36, 14, "#6b5260", 3, ink);
    stone(p, f);
    home(p, f);
    tree(p, -449, 0, 246, f.t);
  },
  draw: (p, f) => {
    const { t, id, u } = f,
      sec = f.local / 30;
    p.fade(shot(f, "path", 0.54, 0.87), () => mill(p, f));
    speakingTube(p, f);
    if (f.idx <= 3 || id === "finish") {
      const x = -126 + 72 * shot(f, "path", 0.08, 0.32) * (1 - f.phase("mill"));
      const clap = range(u, 0.36, 0.408, 0.411, 0.435) + range(u, 0.441, 0.454, 0.462, 0.488);
      const y = 95 - 25 * ramp(u, 0.39, 0.61);
      sam(
        p,
        t,
        x,
        1,
        0.76,
        id === "test" ? "pour" : id === "wait" ? "idle" : id === "finish" ? "happy" : "surprise",
        false,
        id === "finish" ? 1 : 0.14,
        0,
        id === "hook"
          ? [
              [5, (y - 4) / 0.76],
              [42, (y - 4) / 0.76],
            ]
          : id === "test"
            ? [
                [13 + 16 * clap, 112],
                [55 - 18 * clap, 117],
              ]
            : undefined,
      );
      if (id === "hook") {
        harp(p, -108, y, 0.81);
      }
      if (id === "test") {
        for (const at of [0.407, 0.455, 0.54, 0.59]) pulse(p, x + 36, 92, ramp(u, at, at + 0.082), 37);
      }
      if (id === "path" && u < 0.51) p.glow(-19, 91, 40, gold, 0.46);
    }
    if (f.idx >= 4) tune(p, f);
    if (id === "hook") {
      melody(p, sec, 0, 0.32, 4, [-105, 102], [121, 240]);
      melody(p, sec, 5.9, 0.34, 3, [75, 183], [-106, 133]);
    }
    if (id === "wait" || id === "test") {
      const at = f.id === "test" ? 7.77 : 7.64;
      melody(p, sec, at, 0.34, 3, [-17, 90], [-118, 126]);
      if (id === "wait") pin(p, f, "wait", -50, 188, 28);
    }
    if (id === "song") melody(p, sec, 4.15, 0.77, 3, [387, 136], [334, 210], 0.76);
    if (id === "finish") {
      melody(p, sec, 0.02, 0.41, 9, [360, 130], [4, 91], 1.2);
      melody(p, sec, 1.3, 0.41, 9, [-7, 88], [-220, 186]);
      melody(p, sec, 6.1, 0.4, 3, [-216, 191], [-95, 119]);
    }
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.74),
};
function ri(i: number) {
  return 180 + rand(i) * 116;
}
