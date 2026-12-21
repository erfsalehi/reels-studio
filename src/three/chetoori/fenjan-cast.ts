import type { Frame } from "./clock";
import { mix, ramp, frac, tau } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { range } from "./place";
import { clockState, pebblePos } from "./fenjan-clock";
const { sin, cos, PI } = Math;
const ivory = "#fff2c6";
function eye(p: Pen, x: number, y: number, gaze: number, blink: number, down = 0, cat = false) {
  p.group(x, y, 0, 1, () => {
    if (blink > 0.86) {
      p.path("M-6 0Q0 -5 6 0", null, ink, 1.9);
      return;
    }
    const h = 1 - blink;
    p.oval(0, 0, 6.6, 8 * h, ivory, ink, 1.3);
    p.oval(gaze * 1.9, -down * h, 4.75, 6.55 * h, cat ? "#508073" : "#804526", ink, 1);
    p.oval(gaze * 1.95, -down * h, cat ? 3.5 : 3.85, 5.75 * h, "#231933");
    p.oval(gaze * 2 - 1.42, (2.21 - down) * h, 1.6, 1.72 * h, "white");
    p.oval(gaze * 2 + 1.6, (-2.2 - down) * h, 0.62, 0.65 * h, "#ffeab4");
  });
}
function blink(t: number) {
  return Math.max(0, 1 - Math.abs(frac(t * 0.31) - 0.47) * 28);
}
export function thief(p: Pen, f: Frame, c: ReturnType<typeof clockState>) {
  const u = f.u,
    hook = f.id === "hook",
    morning = f.id === "finish",
    t = f.t;
  const enter = hook || morning ? 1 : ramp(f.phase("thief"), 0.57, 0.79);
  if (!enter) return;
  const lap = c.tongue;
  const crouch = hook ? 0.24 + 0.72 * lap : lap;
  const scale = morning ? 1.13 : 1;
  const dx = (1 - enter) * 194 + (morning ? 12 : 0),
    dy = morning ? -8 : 0;
  const step = sin(21 * t) * (enter < 1 ? 1 : 0);
  const x = dx + mix(51, 17, crouch);
  const y = dy + mix(106 + 1.8 * sin(4 * t), c.surface + 29.6 + 1.5 * cos(16 * t), crouch);
  const fur = p.grad(58, 62, 82, 105, "#b34724", "#f48022", "#ffbd45");
  const ear = sin(4 * t);
  p.group(dx, dy, 0, 1, () => {
    p.oval(75, 63, 38, 5, "#23143194");
    const tail = "M88 74C139 42 147 130 120 117Q111 114 118 105";
    p.group(87, 75, 0.22 * sin(t * 3), 1, () =>
      p.group(-87, -75, 0, 1, () => {
        p.path(tail, null, ink, 15);
        p.path(tail, null, "#f08426", 11.8);
        p.path("M120 117Q111 114 118 105", null, ivory, 11.9);
        p.path("M130 115L133 111M134 98L134 95M130 83L127 80", null, "#bd472d", 11.6);
      }),
    );
    const lean = 12 * crouch;
    p.oval(76 - lean * 0.55, 82, 30 + lean * 0.53, 22 + 1.3 * sin(4 * t), fur, ink, 2);
    p.oval(59 - lean * 0.9, 81, 15, 16, ivory);
    p.oval(52 - lean * 0.92, 87, 16.9, 14, fur);
    for (let i = 0; i < 3; i++) p.line(69 + i * 9 - lean * 0.38, 102 - i * i, 66 + i * 9 - lean * 0.38, 94 - i * i, "#bc4728", 4.1);
    p.oval(55 - lean * 0.4, 74, 7.6, 12.6, ivory, ink, 1.2, -0.18);
    for (const a of [-1, 1]) {
      const foot = 72 + a * 17 + step * 8 * a;
      p.oval(foot, 65 + Math.max(0, step * 5 * a), 10, 5.1, ivory, ink, 1.7);
      for (const h of [-4, 0]) p.line(foot + h, 62, foot + h, 65, "#cc8968", 0.86);
    }
    p.group(x - dx + 12 + 11 * crouch, y - dy - 18 + 10 * crouch, 0.29 + 0.96 * crouch, 1, () => {
      p.box(-15, -3, 30, 8, "#07968e", 3, ink, 1.4);
      p.oval(-6, -5, 4.3, 4.8, gold, ink, 1.2);
      p.line(-8, -5, -4, -5, "#853927", 1.3);
    });
  });
  const a = 0.09 * sin(t * 2.7) + 0.16 * crouch + (morning ? 0.16 : 0);
  const glance = hook ? -1 + 0.93 * range(u, 0.08, 0.23, 0.54, 0.67) : morning ? -1 : -0.7;
  const happy = morning ? ramp(u, 0.63, 0.77) : ramp(f.phase("release"), 0.06, 0.24);
  p.group(x, y, a, scale, () => {
    const coat = p.grad(-16, -19, 6, 27, "#f76922", "#ff9c25", "#ffce70");
    p.path("M-26 4Q-31 16 -28 34Q-26 38 -9 21Q-1 24 11 21Q23 34 29 34L27 5C42 -18 9 -26 -4 -24Q-43 -21 -26 4Z", coat, ink, 2.4);
    for (const s of [-1, 1]) {
      p.poly(
        [
          [s * 23, 12],
          [s * (24 + ear), 27],
          [s * 13, 17],
        ],
        "#e46754",
        "#aa422c",
        0.92,
      );
      for (let j = 0; j < 2; j++) p.line(27 * s, -4 - j * 5, s * (19 + j * 2), -7 - j * 4, "#bf5129", 2.5);
    }
    for (let k = -1; k <= 1; k++) p.path("M" + (k * 7 - 1) + " 20l" + (-k * 2 - 1) + " -7", null, "#be4723", 3.3);
    for (const side of [-1, 1]) {
      const xx = side * 12 - 1;
      p.oval(side * 7 - 3, -12, 12, 10, "#fff4d8");
      eye(p, xx, 2, glance, Math.max(happy, blink(t + 0.8)), 1.18 * lap, true);
      p.path("M" + (xx - 4) + " " + (12 + side * ear) + "q5 3 8 .1", null, "#99351f", 1.55);
      p.oval(side * 21, -7, 4.8, 2, "#f16a4aa0");
      for (let j = 0; j < 3; j++)
        p.path(
          "M" + (side * 16 - 3) + " " + (-10 - j * 2) + "q" + side * 13 + " " + (3 - j * 3) + " " + side * 23 + " " + (4 - j * 5),
          null,
          "#562837",
          0.92,
        );
    }
    p.path("M-9 -6Q-3 -4 1 -6Q-3 -14 -9 -6", "#73313a", ink, 1.1);
    p.oval(-5.3, -6.8, 1.5, 0.7, "#ffab98");
    if (lap > 0.07) {
      const len = (3 + 13 * c.lick) * lap;
      p.path("M-9 -14Q-4 -20 1 -14", "#462235", ink, 1.4);
      p.path("M-7 -15 Q-9 " + (-17 - len) + " -5 " + (-17 - len) + " Q-1 " + (-17 - len) + " -2 -15", "#ff8496", ink, 1);
      p.line(-5, -15, -5, -15 - len * 0.7, "#ca4864", 0.7);
    } else if (happy > 0.7) p.path("M-10 -13Q-5 -24 2 -13Z", "#dc5257", ink, 1);
    p.path("M-13 -12 Q-7 -18 -4 -10Q0 -17 5 -12", null, ink, 1.4);
    if (!morning)
      for (let j = 0; j < 3; j++) {
        const n = frac(t * 1.35 + j * 0.33);
        p.fade(1 - n, () => {
          p.oval(-15 + 10 * j, -16 - n * n * 22, 1.25, 2.1, "#69faff", ink, 0.54);
          p.oval(-15.35 + 10 * j, -15 - n * n * 22, 0.44, 0.69, "white");
        });
      }
  });
  if (hook && u < 0.65) {
    p.fade(range(u, 0.07, 0.17, 0.48, 0.65), () => {
      for (let k = -1; k <= 1; k++) p.line(x - 37 + k * 5, y + 20 - k * 7, x - 46 + k * 6, y + 26 - k * 10, gold, 2.6);
    });
  }
}
function arm(p: Pen, from: Pt, to: Pt, col: string, lit: string) {
  const elbow: Pt = [mix(from[0], to[0], 0.49) - 3, Math.min(from[1], to[1]) - 6];
  for (const [w, c] of [
    [17, ink],
    [13.4, col],
    [7, lit],
  ] as const) {
    p.line(...from, ...elbow, c, w);
    p.line(...elbow, ...to, c, w);
  }
  p.oval(...to, 7.1, 6.5, "#eba266", ink, 1.3);
  p.oval(to[0] + 3, to[1] + 3, 4, 2.7, "#ffc287", "#87432e", 0.76, 0.36);
}
export function man(p: Pen, f: Frame, farmer: boolean, grip?: Pt) {
  const t = f.t,
    u = f.u;
  const sleep = farmer || f.scene === "abgardesh" ? 0 : ramp(f.phase("thief"), 0.51, 0.676) * (1 - ramp(f.phase("release"), 0.33, 0.41));
  const blinkNow = blink(t + 1.87);
  const coat = farmer ? "#91202c" : "#254077",
    trim = farmer ? "#da412a" : "#28758e";
  const headY = 108 - 8 * sleep + 1.1 * sin(t * 3.2);
  for (const s of [-1, 1]) {
    p.box(-11 + s * 12, 2, 19, 47, "#323240", 7, ink, 2);
    p.path("M" + (s * 12 - 12) + " 4q1 15 15 10l13 -6q4 -9 -26 -6Z", "#73372a", ink, 2);
  }
  p.path("M-22 77Q-1 94 24 77L32 35Q0 24 -34 35Z", p.h(-28, 29, coat, trim, coat), ink, 2);
  p.path("M-8 81L3 68L16 81L8 36H-3Z", "#ffe8b7", ink, 1.4);
  p.path("M-31 49Q0 42 28 48L30 39Q-3 32 -32 40Z", "#009384", ink, 1.5);
  for (let j = -2; j < 3; j++) p.star(j * 11, 42 + 0.18 * j * j, 3, gold, 4);
  arm(p, [-21, 71], [-25, 48], coat, trim);
  if (grip) arm(p, [20, 72], grip, coat, trim);
  p.group(4 + sleep * 8, headY, -0.28 * sleep + 0.04 * sin(t * 2.3), 1, () => {
    const hair = farmer ? "#362134" : "#fff0ce";
    p.oval(0, -3, 35, 34, hair, ink, 2);
    p.oval(5, -1, 33, 29, p.v(-27, 25, "#bf5b32", "#f6aa66", "#ffdf90"), ink, 1.9);
    p.oval(-29, -4, 7, 9, "#f8a365", ink, 1.6);
    p.oval(-29, -5, 3.8, 4.5, "#ce6549");
    p.path("M-19 -15Q4 -55 31 -15Q24 -35 5 -35Q-18 -32 -19 -15", hair, ink, 1.3);
    for (const s of [-1, 1]) {
      const xx = 11 + 12 * s;
      const wink = farmer && f.id === "finish" && s === 1 ? range(u, 0.805, 0.85, 0.904, 0.949) : 0;
      eye(p, xx, 2, 0.8, Math.max(blinkNow, sleep, wink), sleep ? 0 : 1);
      p.path("M" + (xx - 7) + " 12q6 5 13 1", null, hair, 3.6);
      p.oval(xx + 2 * s, -9, 6.1, 3, "#df6943ad");
    }
    p.oval(12, -10, 7, 5.9, "#f1935a", "#8e392c", 1.1);
    p.oval(10, -8, 2.2, 1.3, "#ffd293");
    p.oval(11, -22, 5.3, 2.6 + sleep * 3, "#612238", ink, 1.4);
    for (const s of [-1, 1])
      p.group(
        11,
        -15,
        0.025 * sin(t * 4),
        s,
        () => {
          p.path("M0 0Q7 6 16 -1Q23 -5 25 3Q28 -10 13 -8Q4 -7 0 0Z", hair, ink, 1.45);
        },
        1,
      );
    if (farmer) {
      p.path("M-33 20Q-36 45 -14 48Q26 54 34 32L35 17Z", p.h(-24, 30, "#3e2634", "#864032", "#472532"), ink, 2.2);
      p.box(-35, 14, 72, 13, "#af242a", 4, ink, 1.7);
      for (let i = -3; i <= 3; i++) p.star(i * 9, 20, 3.8, i % 2 ? gold : "#51dace", 4);
      pomegranate(p, 2, 35, 8.5);
    } else {
      p.path("M-34 7C-52 37 -18 55 12 50Q47 47 40 14Q16 22 -6 15Q-22 7 -34 7Z", p.v(5, 48, "#d18b50", "#ffeda3", "#fff8d9"), ink, 2.1);
      for (const [d, c] of [
        ["M-35 22Q-4 49 34 27", "#f9dc97"],
        ["M-33 14Q-10 38 24 42", "#fff4c9"],
        ["M-24 43Q-6 22 37 18", "#fff7d9"],
      ]) {
        p.path(d, null, "#ad6e46", 10.8);
        p.path(d, null, c, 8.5);
      }
      p.oval(15, 24, 5.8, 7.8, "#009c9c", "#feab32", 1.75);
      p.oval(14, 26, 2, 2.9, "#99fff5");
    }
  });
  if (!grip) arm(p, [18, 71], [36, 50], coat, trim);
  if (sleep > 0.2) {
    const b = frac(t * 0.91);
    p.oval(27 + 10 * b, 91 + 8 * b, 7 * b, 7 * b, "#94d4eb5c", "#d6feff", 0.85);
    p.oval(24 + 10 * b, 92 + 9 * b, b * 1.7, b * 1.1, "#ffffff");
  }
}
export function keeper(p: Pen, f: Frame, c: ReturnType<typeof clockState>) {
  const left = -87,
    [x, y] = pebblePos(f);
  const reset = range(f.phase("count"), 0.477, 0.55, 0.984, 1.08) * (1 - ramp(f.phase(f.scene === "abgardesh" ? "second" : "thief"), 0, 0.15));
  const follow = Math.max(reset, f.id === "sink" ? 1 - ramp(f.u, 0.28, 0.46) : 0);
  const stone = range(f.phase("count"), 0.18, 0.283, 0.45, 0.53);
  let grip: Pt = [mix(-52, x, stone), mix(56, y + 5, stone)];
  grip = [mix(grip[0], c.grip[0], follow), mix(grip[1], c.grip[1], follow)];
  if(f.id==="second"){
    const reach=range(f.u,.29,.39,.51,.61), k=ramp(f.u,.39,.51);
    grip=[mix(grip[0],-91+28*k,reach),mix(grip[1],47+11*sin(PI*k),reach)];
  }
  p.group(left, 0, 0, 1, () => man(p, f, false, [grip[0] - left, grip[1]]));
}
export function pomegranate(p: Pen, x: number, y: number, r: number) {
  p.group(x, y, 0, r / 10, () => {
    p.oval(0, 0, 10, 9.3, p.grad(-4, 7, 4, -7, "#ffb03d", "#f93132", "#a5102f"), ink, 1.15);
    p.path("M-3 8L-5 14L-1 11L1 15L2 11L6 13L4 7Z", "#df402a", ink, 1);
    p.oval(-4, 3, 2.5, 1.82, "#ffdb8e", undefined, 1, 0.6);
  });
}
export function payment(p: Pen, f: Frame) {
  const u = f.u,
    t = f.t,
    k = ramp(u, 0.025, 0.42);
  const fx = -108 + 41 * k;
  const x = fx + 63,
    y = 54 + 2 * sin(10 * t) * (1 - k);
  p.group(fx, 0, 0, 1, () => man(p, f, true, [60, y - 6]));
  p.group(x, y, -0.04 + 0.04 * k, 1, () => {
    p.oval(0, 0, 51, 7, p.h(-51, 50, "#0b5372", "#38cdc7", "#116485"), ink, 2);
    p.oval(0, 3, 51, 5, ivory, "#f6ae4b", 1.7);
    for (let i = -5; i <= 5; i++) p.star(8 * i, -2, 2.45, gold, 4);
    p.group(-3, 19, 0.085 * sin(t * 4), 1, () => {
      p.path("M-21 0Q-39 16 -45 15Q-48 5 -42 1Q-47 -4 -46 -12Q-34 -11 -21 0Z", "#e6573e", ink, 1.6);
      p.path("M-13 12L2 22L20 12Z", "#fb6d30", ink, 1.6);
      p.path("M-32 0C-7 24 23 19 39 1Q12 -23 -32 0Z", p.v(-12, 16, "#ffde84", "#8fe8d7", "#1397ae", "#12527c"), ink, 1.8);
      for (let i = -2; i < 3; i++)
        for (let j = 0; j < 2; j++) p.path("M" + (i * 6 + 3 * j) + " " + (j * 6 - 4) + "q-6 3 0 6", null, "#edffcf99", 1.18);
      p.oval(26, 3, 4, 4, ivory, ink, 1);
      p.oval(27, 3, 2, 2, ink);
      p.path("M18 10Q11 2 17 -7M32 -3L37 -2", null, ink, 1.2);
    });
  });
  if (u > 0.7)
    for (let j = 0; j < 4; j++)
      p.star(8 + 23 * cos((tau * j) / 4), 99 + 19 * sin((tau * j) / 4), 3 + 2 * sin(11 * t + j * 2), "#fff5b1");
}
