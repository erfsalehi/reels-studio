import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { roomWall, korsi } from "./yalda-room";
import { player, sam } from "./ensemble";
import { lamp, pulse, range } from "./place";
import { glass } from "./aftab-tea";
import { rosette } from "./chapar-horse";
import { pomegranate } from "./fenjan-cast";
const { sin, cos, PI } = Math;

export function aril(p: Pen, x: number, y: number, r: number, angle = 0) {
  p.group(x, y, angle, r / 10, () => {
    p.path(
      "M-9 4Q-9 11 0 11Q10 10 9 2L5 -8Q0 -13 -6 -8Z",
      p.grad(-5, 9, 5, -10, "#ffc669", "#ff2b43", "#b00630", "#740c34"),
      "#6e1830",
      0.85,
    );
    p.path("M-7 1Q-7 9 1 9L5 7L-3 2Z", "#ffb5a796");
    p.oval(-3.7, 6, 2.4, 1.4, "#fffde0", undefined, 0, 0.4);
    p.path("M7 3L4 -6L1 -8", null, "#ff697d", 0.86);
  });
}
function cutFruit(p: Pen, x: number, y: number, r: number, rot: number, t: number) {
  p.group(x, y, rot, r / 35, () => {
    p.oval(1, -2, 36, 33, p.h(-36, 36, "#900e2b", "#f83835", "#890e38"), ink, 2.1);
    p.path("M-9 26L-13 42L-5 38L0 47L6 38L12 42L8 27Z", "#b6252f", ink, 1.6);
    p.oval(0, 1, 33, 30, "#ffe7a4", "#ff6b46", 1);
    p.oval(0, 1, 29, 26, "#95213b");
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 + 0.09;
      p.group(0, 1, a, 1, () => {
        p.path("M0 0L-1 16L-4 23L1 28L2 15L5 9Z", "#ffde94");
        for (let i = 0; i < 3; i++) aril(p, 7 + i * 7, 4 + i * 4, 4.15, -0.4);
        aril(p, 7.8, 14, 3.8, 0.65);
        aril(p, 16, 6.1, 3.64, -0.42);
        aril(p, 11, 20, 3.32, 0.93);
      });
    }
    p.star(0, 1, 7.8, "#ffe9a8", 6);
    p.star(-13, 15, 3 + 1.6 * sin(6 * t), "#fffee9");
  });
}
function melonSlice(p: Pen, x: number, y: number, r: number) {
  p.group(x, y, -0.13, r / 30, () => {
    p.path("M-32 19Q-28 -29 14 -14Q31 -8 33 19Z", "#196548", ink, 2);
    p.path("M-30 19Q-21 -23 14 -10Q27 -4 31 19Z", "#b5de73");
    p.path("M-28 19Q-16 -23 12 -6Q24 -2 29 19Z", "#fff3c8");
    p.path("M-26 19Q-20 -15 12 -4Q24 1 27 19Z", p.v(-5, 19, "#fa7353", "#d11b35"));
    p.line(-27, 19, 27, 19, "#ff9585", 1.3);
    for (let i = -2; i <= 2; i++) p.oval(8 * i, 4 + 1.6 * i * i, 1.15, 2.3, ink, undefined, 0, -0.32 * i);
  });
}
function platter(p: Pen, x: number, y: number, r: number) {
  p.oval(x, y, r, 5, "#5a172da9");
  p.oval(x, y + 3, r, 5, "#ffe6a5", ink, 1);
  p.oval(x, y + 4, r * 0.9, 4, "#007c85", gold, 0.8);
  for (let i = -4; i <= 4; i++) p.star(x + i * r * 0.195, y + 0.7 + 0.14 * i * i, 1.3, "#fff9ce");
}
export function family(p: Pen, f: Frame) {
  const { id, u, t } = f,
    closing = id === "finish",
    opening = id === "hook";
  roomWall(p, t);
  const showLight = id === "table" ? range(u, 0.48, 0.56, 0.67, 0.835) : 0;
  const split = opening && !f.cover ? ramp(u, 0.015, 0.278) : 1;
  const lean = closing ? ramp(u, 0.244, 0.48) : id === "count" ? ramp(u, 0.035, 0.23) : 0;
  const gX = -86 + lean * 9,
    gx = -48 + 10 * lean,
    gy = 81 + 19 * lean + 2 * sin(3 * t);
  player(
    p,
    t,
    "grandma",
    gX,
    3,
    0.785,
    closing && u > 0.53 ? "smile" : "idle",
    false,
    -0.38,
    [
      [gx, gy],
      [-76, 75],
    ],
    true,
  );
  const surprise = closing && u > 0.42;
  const pos = f.cover ? 87 : 84;
  const munch = closing ? range(u, 0.126, 0.42, 0.55, 0.759) : 0;
  const hand: Pt = [38 + 33 * munch, 66 + 25 * munch];
  sam(p, t, pos, 1, 0.76, surprise ? "surprise" : opening ? "happy" : "idle", true, 0.06, 0.12, [
    [(pos - hand[0]) / 0.76, (hand[1] - 1) / 0.76],
    [10, 87],
  ]);
  korsi(p);
  platter(p, 0, 53, 47);
  platter(p, 64, 53, 24);
  if (opening || id === "table" || id === "count" || id === "little") melonSlice(p, 63, 69, 18);
  for (let i = 0; i < 8; i++) {
    const x = -82 + 3.7 * i;
    p.oval(x, 54 + 3 * rand(i), 3.7, 2.8, i % 2 ? "#ffa442" : "#f4d18c", ink, 0.5, i * 0.48);
  }
  glass(p, -47, 53, t, 0.48);
  p.group(-72, 77, 0, 0.74, () => {
    p.box(-13, -32, 26, 6, "#804530", 2, ink);
    lamp(p, 0, -4, 1, t, 1);
    p.glow(0, -5, 98, "#ffae46", 0.32 + 0.41 * showLight);
  });
  const gap = 21 * split;
  if (split < 1) p.fade(1 - split, () => pomegranate(p, 0, 79, 22));
  if (split > 0)
    p.fade(Math.min(1, split * 3.1), () => {
      for (const d of [-1, 1]) cutFruit(p, d * gap, 79 + 6 * sin(PI * split), 19.6, -d * 0.29, t);
    });
  for (let i = 0; i < 12; i++) {
    const phase = opening ? ramp(u, 0.073 + rand(i) * 0.08, 0.32 + rand(i) * 0.13) : 1;
    if (phase <= 0) continue;
    const x = mix(0, (rand(i + 91) - 0.5) * 75, phase),
      y = mix(85, 56 + rand(i + 31) * 6, phase) + (31 + 19 * rand(i)) * 4 * phase * (1 - phase);
    aril(p, x, y, 2.5 + 0.55 * rand(i + 45), phase * (i - 8));
  }
  if (opening) pulse(p, 0, 81, ramp(u, 0.03, 0.256), 34);
  if (id === "count") {
    const v = ramp(u, 0.215, 0.454);
    aril(p, mix(gx + 2, 0, v), mix(gy + 4, 60, v) + 21 * sin(v * PI), 3.9, 0.45 + v * 3);
  }
  if (closing) {
    p.fade(1 - ramp(u, 0.376, 0.463), () => aril(p, hand[0] - 1, hand[1] + 4, 4.6));
    p.fade(range(u, 0.41, 0.54, 0.75, 0.93), () => {
      for (let i = 0; i < 3; i++) p.line(105 + i * 4, 106 - i * 6, 110 + i * 6, 112 - i * 9, gold, 2.1);
    });
  }
  if (f.cover) {
    p.glow(0, 83, 60, "#ffcb64", 0.2);
    p.star(-19, 91, 5, "#ffffd8");
  }
}

export function sparks(p: Pen, x: number, y: number, n: number, t: number, height: number) {
  for (let i = 0; i < n; i++) {
    const u = frac(rand(i) + (0.3 + 0.23 * rand(i + 41)) * t);
    p.fade(sin(PI * u), () => {
      p.oval(
        x + height * (0.45 * (rand(i + 66) - 0.5) + 0.086 * sin(t * 3 + i) * u),
        y + height * u,
        1 + rand(77 + i),
        1 + rand(24 + i) * 3,
        i % 2 ? "#ffbb4a" : "#fff7b2",
        undefined,
        1,
        0.3 * sin(i + t),
      );
    });
  }
}
