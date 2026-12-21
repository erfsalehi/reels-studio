import type { Frame } from "./clock";
import { mix, ramp, frac } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { chair, tag } from "./sun-tea";
import { cue, shot, range, pulse, wood, beam } from "./place";
import { player, noghl } from "./ensemble";
import { steam } from "./sun-village";
const { sin, cos, PI } = Math;

export function glass(p: Pen, x: number, y: number, t: number, k: number, fill = 1) {
  p.group(x, y, 0, k, () => {
    p.oval(0, 0, 19, 3.8, "#3d1e318e");
    p.path("M-19 2Q-8 -7 0 -5Q12 -6 19 2Z", "#e3bb76", ink, 1.3);
    p.oval(0, 2, 19, 3.7, "#ffefd2", "#bc743b", 1);
    p.oval(0, 2, 14, 2.4, "#047d81", gold, 0.8);
    const waist = "M-13 34C-13 28 -7 22 -10 15Q-15 3 -8 3H8Q15 3 10 15C7 22 13 28 13 34Z";
    p.path(waist, p.h(-12, 12, "#bbe7ee", "#fef6ddd1", "#ba644877", "#fcf7b3"), ink, 1);
    const y = 4 + 25 * fill;
    p.clip(waist, () => {
      p.box(-14, 4, 28, y - 4, p.v(4, y, "#ffb318", "#e0440a", "#8e1208", "#5a1720"));
      p.oval(0, y, 11.4, 1.5, "#96300d", "#ffac46", 0.92);
      for (const a of [6, 8, 31]) p.line(-13, a, 13, a, gold, 0.74);
      for (let j = -1; j < 2; j++) p.star(j * 7, 13, 2.6, "#ffdf78", 6);
      p.path("M-10 30Q-6 22 -9 12L-9 9", null, "#ffffd6df", 1.3);
      p.line(8, 21, 10, 29, "#ffffd7", 0.81);
    });
    p.oval(0, 34, 13, 1.7, "#fbd9916c", "#ffeeac", 1);
    p.star(-10, 30, 2.5 + sin(5 * t), "#fff");
    if (fill > 0.28) steam(p, t, 1, 35, 0.93);
  });
}

export function serving(f: Frame) {
  const u = f.phase("finish"),
    end = f.idx >= 6;
  // One continuous world transform per carried object, including both grips.
  const away = shot(f, "track", 0.1, 0.42) - ramp(u, 0, 0.151);
  const lower = ramp(u, 0.594, 0.711),
    land = ramp(u, 0.106, 0.183);
  const lift = end ? 1 - lower : shot(f, "track", 0.044, 0.11);
  const setting = end ? 1 - land : shot(f, "track", 0.046, 0.134);
  const step = sin(14 * f.t) * sin(PI * away);
  const owner = -141 - 352 * away - 17 * ramp(u, 0.415, 0.619);
  const seat = -80 - 352 * away - 8 * setting;
  const sy = 3 + setting * (14 + step * 1.7);
  const tray = -194 - 352 * away + 9 * lift;
  const ty = 56 + lift * (24 + step);
  const pull = ramp(u, 0.334, 0.504),
    returning = ramp(u, 0.844, 0.9);
  const flip = ramp(u, 0.378, 0.49) - returning;
  const x = mix(seat, tray, pull),
    y = mix(sy + 76, ty - 13, pull) + 17 * sin(pull * PI);
  const angle = 0.07 - 0.14 * pull + 0.18 * sin(PI * pull);
  const tilt = 0.11 + 0.89 * Math.abs(cos(flip * PI));
  const ticket = cue(f, "shade", 13, 0.186);
  const fingers = ramp(u, 0.265, 0.334),
    letGo = ramp(u, 0.901, 0.974);
  const gripX = x + tilt * mix(-20, 21, pull);
  const gripY = y + 9;
  const touch: Pt = [
    mix(mix(seat - 26, gripX, fingers), owner + 30, letGo),
    mix(mix(sy + 97, gripY, fingers), 58, letGo),
  ];
  const hold = shot(f, "track", 0.018, 0.05) - ramp(u, 0.722, 0.797);
  const support: Pt = [mix(owner - 32, tray + 6, hold), mix(57, ty - 2, hold)];
  return {
    seat,
    sy,
    owner,
    tray,
    ty,
    touch,
    support,
    hold,
    x,
    y,
    flip,
    angle,
    tilt,
    ticket,
    pull,
    returning,
    away,
    step,
  };
}
// As the grip crosses the shoulder line, turn the elbow towards the
// viewer. A planar two-link solution would flip over the owner's face.
export function elbow(sx: number, sy: number, [x, y]: Pt, side: number): Pt {
  const dx = x - sx,
    dy = y - sy,
    d = Math.max(0.001, Math.hypot(dx, dy));
  const bend = Math.sqrt(Math.max(0, 32 ** 2 - 0.25 * d * d));
  const sideWeight = Math.min(0.94, Math.abs(dy / d));
  const ex = sx + 0.5 * dx + side * bend * sideWeight;
  const ey = sy + 0.5 * dy - bend * (0.27 + 0.71 * Math.abs(dx / d));
  return [ex, ey];
}
function arm(p: Pen, sx: number, sy: number, [x, y]: Pt, side: number) {
  const [ex, ey] = elbow(sx, sy, [x, y], side);
  function stroke(A: number, B: number, X: number, Y: number, w: number) {
    p.line(A, B, X, Y, ink, w + 3);
    p.line(A, B, X, Y, "#922f31", w);
    p.line(A, B + 2, X, Y + 2, "#d95432", w * 0.56);
  }
  stroke(sx, sy, ex, ey, 16);
  stroke(ex, ey, x, y, 12);
  p.line(mix(x, ex, 0.16), mix(y, ey, 0.16), mix(x, ex, 0.32), mix(y, ey, 0.32), gold, 12.5);
  p.oval(x, y, 6.6, 7.3, "#f1a064", ink, 1.45);
}
function ownerBody(p: Pen, f: Frame, s: ReturnType<typeof serving>) {
  const t = f.t,
    u = f.phase("finish"),
    sell = range(f.phase("hook"), 0.6, 0.77, 0.94, 1);
  const walking = sin(s.away * PI);
  const grin = u > 0.358 || sell > 0.5;
  const nod = 0.067 * sin(t * 3) - 0.13 * sell - 0.18 * sin(PI * s.pull);
  p.group(s.owner, 4, 0, 0.92, () => {
    p.oval(0, 0, 32, 5, "#29224566");
    for (const d of [1, -1]) {
      const fx = d * (13 + 21 * s.step),
        fy = 6 + 14 * walking * Math.max(0, d * cos(14 * t));
      p.line(9 * d, 53, fx, fy, ink, 23);
      p.line(9 * d, 53, fx, fy, "#213349", 19);
      p.line(7 * d + 2, 46, fx + 3, fy, "#38536a", 6);
      p.oval(fx + 3, fy, 14, 6, "#572638", ink, 1.6);
      p.line(fx - 6, fy - 4, fx + 13, fy - 4, "#c17e48", 1.8);
    }
    p.group(0, walkBob(f, s), 0, 1, () => {
      p.path(
        "M-18 113Q-34 102 -30 40Q-2 30 33 41Q35 101 19 112Z",
        p.h(-28, 33, "#441e30", "#a53c2b", "#852733"),
        ink,
        2.2,
      );
      p.path(
        "M-12 116L-26 99L-29 64 1 61L-3 93 9 81 12 63 29 66 27 100 19 112Z",
        p.h(-29, 21, "#0b3043", "#165560", "#103945"),
        ink,
        1.7,
      );
      p.path("M-14 112L-5 93 -4 65 -24 67M15 111L14 95 17 66 28 69", null, "#f7c277", 2);
      for (let i = 0; i < 5; i++) p.star(-15, 71 + i * 6, 2.8, i % 2 ? gold : "#30b7aa", 6);
      for (let i = 0; i < 3; i++) p.oval(8, 74 + i * 6, 1.8, 1.8, gold);
      p.path("M-29 63Q0 56 31 64L32 51Q-2 42 -30 50Z", "#ce632e", ink, 1.3);
      for (let j = -3; j <= 3; j++) p.star(j * 8, 54 + j * j * 0.27, 3, gold, 4);
      p.path("M-24 110 Q-17 127 17 119L26 107Q16 94 -20 98Z", "#d98636", ink, 2);
      p.line(-21, 108, 16, 104, "#ffdf81", 2);
      p.group(0, 130, nod, 1, () => {
        p.oval(-3, 4, 31, 31, "#311e2b", ink, 1.5);
        p.oval(4, 0, 25, 27, p.grad(-25, -13, 15, 20, "#c36242", "#f1a661", "#ffd69b"), ink, 1.5);
        p.oval(-20, -2, 7, 9, "#f39560", ink, 1.1);
        p.oval(-22, -1, 3, 4, "#c16246");
        p.path("M-24 5Q-28 37 10 30Q30 25 28 11Q16 17 -8 16L-15 0Z", "#391c25");
        for (const a of [-2, 17]) {
          if (frac(0.32 * t) > 0.96 || (grin && u < 0.72)) p.path(`M${a - 6} 2q6 8 12 0`, null, ink, 2.4);
          else {
            p.oval(a, 2, 7.3, 8.5, "#fff5cd", ink, 1.4);
            const dx = u > 0.41 ? -1 : 2.9;
            p.oval(a + dx, 1, 4, 5.6, ink);
            p.oval(a + dx + 1.3, 3, 1.6, 1.6, "white");
          }
          p.path(`M${a - 7} 12q6 ${4 + sell * 4} 14 0`, null, "#451b22", 3.4);
        }
        p.oval(-9, -7, 6, 3, "#e17d48");
        p.path("M0 -15 Q7 -29 18 -15Z", "#ffe2a8", ink, 1.4);
        p.path(
          "M9 -9Q0 -7 -8 -13Q-18 -16 -18 -9Q-19 -22 5 -17L9 -14Q32 -24 37 -9Q32 -14 24 -11Q16 -6 9 -9",
          p.v(-17, -9, "#281728", "#623529"),
          ink,
          1.7,
        );
        p.oval(10, -6, 7, 5.5, "#ee874e", "#9f4630", 1);
        p.oval(12, -4, 2, 1.1, "#ffdb98");
        p.path("M-26 15L-28 31Q-25 43 2 43Q29 43 29 30L26 17Z", p.v(12, 44, "#201b2b", "#4c3038", "#704040"), ink, 1.8);
        p.box(-28, 15, 57, 10, "#135b5e", 3, ink);
        for (let j = -3; j <= 3; j++) p.star(j * 7.7, 20, 3.5, j % 2 ? gold : "#ef9450", 4);
        p.line(-24, 26, 26, 26, gold, 1);
      });
    });
  });
}
function walkBob(f: Frame, s: ReturnType<typeof serving>) {
  return 1.6 * sin(f.t * 3) + 2 * Math.abs(s.step);
}

function tray(p: Pen, f: Frame, s: ReturnType<typeof serving>) {
  p.group(s.tray, s.ty, 0, 1, () => {
    p.oval(0, 0, 46, 5, "#602635", ink, 1);
    p.oval(0, 2, 46, 4, p.h(-46, 46, "#ad6a30", "#ffdf97", "#ffefa5", "#ac5c24"), ink, 1.2);
    p.line(-41, 1, 40, 1, "#ffe887", 1.6);
    glass(p, -20, 4, f.t, 0.94);
    glass(p, 20, 4, f.t + 0.5, 0.94);
  });
}
export function service(p: Pen, f: Frame) {
  const s = serving(f),
    u = f.phase("finish"),
    h = f.phase("hook");
  const x = s.seat,
    y = s.sy;
  p.oval(-192, 2, 58, 8, "#28173371");
  for (const i of [-1, 1]) beam(p, -194 + i * 36, 1, -194 + i * 32, 51, 7);
  wood(p, -237, 40, 86, 9, true);
  wood(p, -243, 47, 98, 6);
  for (let i = 0; i < 10; i++) p.star(-233 + i * 8.6, 43, 2.4, gold);
  if (s.away >= 1) return;
  ownerBody(p, f, s);
  const shoulder = 4 + 0.92 * (103 + walkBob(f, s));
  arm(p, s.owner - 14, shoulder, s.support, -1);
  arm(p, s.owner + 13, shoulder, s.touch, 1);
  p.oval(x, 2, 40, 6, "#20233474");
  chair(p, x, y, 1);
  // The reservation seal stays on the chair until the price reveal.
  p.fade(1 - s.ticket, () => {
    p.oval(x, y + 76, 16, 16, "#a42721", "#f7c454", 1.2);
    p.star(x, y + 76, 15, "#ffdf75", 12);
    p.oval(x, y + 76, 7, 7, "#ff922f", "#fff1a9", 1.2);
  });
  p.fade(range(h, 0.275, 0.45, 1, 1.1) * (1 - shot(f, "shade", 0.03, 0.22)), () => {
    for (let i = -1; i <= 1; i++)
      p.group(x + i * 15, y + 35 + Math.abs(i) * 2, -i * 0.18, 0.67, () => {
        p.box(-11, -9, 22, 18, "#ffecc5", 2, ink);
        p.box(-11, 5, 22, 6, "#df4b27", 2, ink);
        p.path("M-6 -1L-2 -5 5 3", null, "#08755f", 2.4);
      });
  });
  tray(p, f, s);
  if (f.idx < 6) {
    const cheap = shot(f, "shade", 0.462, 0.548);
    tag(p, s.tray, s.ty - 13, -0.04, false, cheap + 0.09 * sin(PI * cheap));
  } else if (s.hold > 0) p.fade(s.hold, () => p.oval(s.support[0], s.support[1], 6, 4, "#ffa76a", ink, 1));
  const size = s.ticket + 0.16 * sin(s.ticket * PI) + 0.084 * sin(s.returning * PI);
  if (size > 0)
    p.group(
      s.x,
      s.y,
      s.angle,
      s.tilt,
      () => {
        if (s.flip > 0.5) {
          p.box(-26, -13, 52, 26, p.h(-26, 26, "#873127", "#d46230", "#8d2a27"), 5, ink);
          for (const i of [-1, 0, 1]) p.star(14 * i, 0, i === 0 ? 10 : 4, gold, 8);
        } else tag(p, 0, 0, 0, true, size);
      },
      1,
    );
  // The inside of the thumb wraps around the chair rail or the card.
  const wrap = 1 - ramp(u, 0.903, 0.921);
  p.fade(wrap, () => {
    const [hx, hy] = s.touch;
    p.oval(hx, hy, 5.8, 6.2, "#f5a46b", ink, 1.1);
    p.oval(hx + 3, hy + 1, 4.3, 2.8, "#ffbf77", ink, 0.8, -0.4);
  });
  pulse(p, x, y + 76, s.ticket, 34);
  pulse(p, s.tray, s.ty - 13, s.returning, 35);
}

export function brew(f: Frame) {
  const u = f.phase("escape");
  const raised = shot(f, "mirror", 0.82, 0.979) * (1 - ramp(u, 0.127, 0.258));
  const tilt = shot(f, "mirror", 0.936, 1) * (1 - ramp(u, 0.114, 0.171));
  const a = -0.69 * tilt;
  const x = 44 - 3 * raised,
    y = 54 + 26 * raised;
  const point = (dx: number, dy: number): Pt => [x + dx * cos(a) - dy * sin(a), y + dx * sin(a) + dy * cos(a)];
  const tip = point(28, 12);
  const handle = point(-18, 1);
  return { x, y, a, tip, handle, raised, tilt, fill: shot(f, "escape", 0, 0.154) };
}
function kettle(p: Pen, f: Frame, pot: ReturnType<typeof brew>) {
  const { x, y, a, tip, handle, fill, tilt } = pot;
  glass(p, 68, 41, f.t, 0.45, fill);
  p.group(x, y, a, 0.79, () => {
    p.oval(-20, 1, 9, 10, "#0000", ink, 5);
    p.oval(-20, 1, 9, 10, "#0000", "#df9241", 3);
    p.path("M13 1Q25 -2 29 13L36 16Q30 -11 14 -6Z", "#49babb", ink, 1.8);
    p.oval(0, 0, 20, 16, p.h(-21, 20, "#0e4558", "#39b5ae", "#99d7ad", "#136574"), ink, 2);
    p.oval(0, 14, 15, 4, gold, ink, 1.6);
    p.oval(0, 19, 4, 4, ink);
    for (const i of [-1, 0, 1]) p.star(12 * i, 0, i === 0 ? 8 : 4, gold, 8);
    p.oval(0, -15, 11, 2, "#df9546", ink, 1);
  });
  p.oval(handle[0], handle[1], 4.6, 4.7, "#ffca88", ink, 0.8);
  p.fade(ramp(tilt, 0.47, 0.86), () => {
    const stream = `M${tip[0]} ${tip[1]} Q69 ${tip[1]} 68 ${43 + fill * 11.4}`;
    p.path(stream, null, "#68242a", 2.4);
    p.path(stream, null, "#ffaf2b", 1.3);
  });
  steam(p, f.t, ...tip, 0.23);
}

export function bench(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("escape");
  p.oval(36, 6, 74, 8, "#193a5766");
  for (const x of [-14, 94]) wood(p, x, 5, 7, 69);
  for (const y of [48, 61]) wood(p, -22, y, 133, 11, true);
  wood(p, -24, 31, 141, 9, true);
  // Keep the pot present even after the tea has been served.
  if (f.phase("mirror") < 0.43) return;
  const pot = brew(f);
  const { handle, raised } = pot;
  p.clip("M-22 39H74V164H-22Z", () =>
    player(
      p,
      t,
      "gramps",
      6,
      6,
      0.68,
      u > 0.26 && f.phase("track") < 0.2 ? "worry" : "idle",
      false,
      ramp(u, 0.22, 0.46),
      [[20, 62 + 6 * raised], handle],
      true,
    ),
  );
  for (const i of [1, -1]) {
    const x = 24 + 8 * i,
      y = 43 + i * 2;
    for (const [color, w] of [
      [ink, 14],
      ["#324a60", 11],
    ] as const) {
      p.line(6 + 9 * i, 46, x, y, color, w);
      p.line(x, y, x - 5, 10, color, w);
    }
    p.oval(x - 3, 8, 10, 5, "#71392e", ink, 1.5);
  }
  kettle(p, f, pot);
  noghl(p, t, 94, 41, 0.63, u > 0.32 && u < 0.79 ? "surprise" : "idle", true, 0.62);
}
export function line(p: Pen, f: Frame) {
  const u = f.phase("square"),
    open = ramp(u, 0.741, 0.948);
  if (u === 0) return;
  const roles = ["grandma", "maid", "post", "groom", "bride", "post"] as const;
  roles.forEach((role, i) => {
    const progress = ramp(u, 0.018 + 0.022 * i, 0.282 + 0.023 * i);
    const x = 156 + i * 58 + 292 * (1 - progress) + 5 * open,
      y = 6 + (i % 2) * 4;
    if (x > f.cam.x + f.cam.w * 0.55 + 63) return;
    const hy = y + 26 * (1 - open) + 2 * (1 - progress) * sin(f.t * 9 + i);
    const grips: [Pt, Pt] = [
      [x - 31, hy + 43],
      [x - 11, hy + 36],
    ];
    player(
      p,
      f.t + i,
      role,
      x,
      y,
      0.64,
      progress < 1 ? "walk" : open > 0.77 ? "smile" : "worry",
      true,
      0.2,
      grips,
      true,
    );
    chair(p, x - 23, hy, 0.45, false, 0.08 * (1 - open));
    p.oval(x - 11, hy + 37, 3.8, 4, "#eeb276", ink, 0.7);
  });
}
