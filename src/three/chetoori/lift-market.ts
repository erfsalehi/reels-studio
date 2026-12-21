import type { Frame } from "./clock";
import { mix, ramp, rand, frac } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { wood, range, pulse, shot, cue } from "./place";
import { player } from "./ensemble";
import { tiles } from "./town";
import { script } from "./lift-town";
import { lift, loading, nextOrder, stones, throwRock, hoist, recipient, returning } from "./lift-motion";
import { rinds } from "./lift-rinds";
const { sin, PI } = Math;

export function melon(p: Pen, x: number, y: number, k = 1, angle = 0) {
  p.group(x, y, angle, k, () => {
    const shape = "M-26 1C-27 30 26 31 26 1C27 -28 -26 -28 -26 1Z";
    p.path(shape, p.grad(-15, 20, 7, -22, "#c1ed58", "#75b639", "#248348", "#0b493a"), "#172e28", 1.58);
    p.clip(shape, () => {
      for (let i = -3; i <= 3; i++) {
        const a = i * 7.7;
        p.path(
          `M${a * 0.61} 23Q${a} 14 ${a} 5l-1.6 -3 1 -2 -1.3 -3Q${a} -11 ${a * 0.67} -21`,
          null,
          p.v(-22, 21, "#073a29", "#075333", "#29913e"),
          3.4,
        );
        p.line(a + 2, 3, a + 1, 9, "#d7f57891", 0.85);
      }
      p.flecks(-26, -22, 52, 44, 59, 0.96);
      p.box(-30, -25, 59, 48, p.h(-27, 25, "#2e8b451c", "#f2f56c05", "#0d392f68"));
      p.oval(-12, 10, 6, 2.1, "#fff9bdae", undefined, 0, 0.54);
      p.oval(-18, 6, 1.3, 1.1, "#fff6b8bf");
    });
    p.path("M1 22Q1 29 6 27Q10 25 7 24", null, "#5a5922", 1.45);
    p.path("M1 23Q-6 28 -12 23Q-6 19 1 23Z", "#77b839", "#26482c", 0.62);
  });
}
export function slice(p: Pen, x: number, y: number, k: number, angle = 0, empty = false) {
  p.group(x, y, angle, k, () => {
    p.path("M-30 5C-22 -29 22 -29 30 5Z", "#147849", ink, 1.5);
    p.path("M-27 5C-20 -24 20 -24 27 5Z", "#ddf797");
    p.path("M-24 5C-19 -19 19 -19 24 5Z", p.v(-14, 6, "#c31027", "#ff3e37", "#ff8067"));
    if (empty) {
      p.path("M-30 5L-24 4Q-20 -5 -16 -4Q-12 -12 -7 -8Q-4 -14 2 -10Q7 -14 11 -9Q17 -11 19 -3Q24 -2 26 5Z", "#fff8c6");
    } else {
      for (let j = -2; j < 3; j++) p.oval(j * 7, -5 + 1.5 * j * j, 1.03, 1.79, ink, undefined, 0, -0.22 * j);
      p.line(-21, 4, 19, 4, "#ffe6b7b3", 1);
    }
  });
}
export function rock(p: Pen, x: number, y: number, k: number, seed: number) {
  p.group(x, y, (rand(seed) - 0.5) * 0.51, k, () => {
    p.path(
      "M-12 -3L-9 5 -4 9 6 7 12 0 9 -7 -4 -8Z",
      p.grad(-3, 10, 5, -6, seed % 2 ? "#a8b5bd" : "#b9a593", "#635466", "#402f40"),
      ink,
      1,
    );
    p.path("M-10 2L-5 8 6 7 1 3Z", "#eddcb68e");
    p.path("M-12 -3L-6 0 6 -1 9 -7 -4 -8Z", "#32284154");
  });
}

function vendor(p: Pen, f: Frame) {
  const b = f.phase,
    { vendorX: x, hands, move } = loading(f);
  const call = ramp(b("rock"), 0.51, 0.607) * (1 - ramp(b("spring"), 0.013, 0.115));
  const talk = b("rock") > 0.515 && b("spring") < 0.105;
  const bend = range(b("basket"), 0.356, 0.46, 0.496, 0.555);
  const back = returning(f);
  const rolling = back ? 0 : range(b("garden"), 0.651, 0.72, 0.897, 0.98);
  const point = range(b("finish"), 0.042, 0.16, 0.51, 0.663);
  const k = 0.86,
    y = 11 - 28 * bend;
  const rest: Pt = [x - 13, 68];
  const presenting = back ? range(b("hook"), 0.05, 0.16, 0.46, 0.55) : range(b("hook"), 0.295, 0.419, 0.54, 0.641);
  const target: Pt = [x + 27 + 17 * presenting, 77 + sin(7 * f.t) * 3 - 14 * presenting];
  const grips: [Pt, Pt] = [
    [mix(hands[0][0], x + 43, rolling), mix(hands[0][1], 75 + 5 * sin(f.t * 11), rolling)],
    [mix(mix(rest[0], target[0], presenting), x - 20, call), mix(mix(rest[1], target[1], presenting), y + 119, call)],
  ];
  if (f.id === "basket" && f.u < 0.542) grips[1] = hands[1];
  if (point > 0) grips[1] = [x - 12 + 16 * point, 68 - 14 * point];
  p.clip("M-355 4H-34V180H-355Z", () => {
    player(
      p,
      f.t + 0.21,
      "fruiter",
      x,
      y,
      k,
      talk ? "worry" : move > 0 && move < 1 ? "walk" : b("finish") > 0.34 ? "smile" : "idle",
      false,
      -0.26,
      grips,
      false,
    );
  });
  if (call > 0) {
    const [px, py] = grips[1];
    p.group(px - 1, py + 0.5, -0.21, call, () => {
      p.box(-5, -10, 11, 23, "#155065", 2, ink, 1.2);
      p.box(-3, -8, 7, 18, "#264256", 2, "#93d1c3", 0.6);
      p.oval(-0.5, 6, 1.7, 1.7, gold, ink, 0.5);
      p.oval(-4, -5, 4, 5, "#fdb575", ink, 1);
    });
    for (let j = 0; j < 2; j++) {
      const w = frac(f.t * 1.72 + j * 0.5);
      p.fade((1 - w) * call, () =>
        p.group(px - 7 - w * 14, py + 5, 0, 0.71 + w * 0.45, () => p.path("M0 -7Q-8 0 0 7", null, gold, 1.7)),
      );
    }
  }
}
function board(p: Pen, f: Frame) {
  // Word positions of "5", "50", the strike-through and the offer in each narration.
  const back = returning(f),
    [five, fifty, struck, free] = back ? [1, 4, 3, 5] : [8, 13, 4, 7];
  const offer = cue(f, "finish", free, 0.28),
    slash = cue(f, "finish", struck, 0.3);
  const height = back ? shot(f, "finish", 0.462, 0.59) : shot(f, "finish", 0.404, 0.563);
  const price = cue(f, "hook", five, 0.17),
    fee = cue(f, "hook", fifty, 0.18);
  p.group(-216, 36, 0, 1, () => {
    // The fine print unfolds from behind the original price board.
    if (height > 0)
      p.group(
        0,
        -17,
        0,
        1,
        () => {
          p.box(-78, -29, 156, 32, "#fff1c6", 3, "#65252a", 1.5);
          script(p, back ? "پوستش رو حتماً پس بفرست!" : "پوستش رو خودت برگردون!", 0, -14, 12.7, 144, "#7f1f26");
        },
        height,
      );
    p.box(-84, -23, 168, 45, "#45232b", 6, ink, 1.1);
    p.box(-82, -20, 164, 41, "#f2b858", 5, ink, 0.9);
    p.box(0, -17, 78, 35, "#fff0c1", 3);
    p.box(-78, -17, 76, 35, "#7c1831", 3);
    script(p, "هندونه", 39, 11, 10, 60, "#8d3328");
    script(p, "۵ تومن", 39, -5, 17 * (1 + 0.1 * sin(price * PI)), 67, "#203638");
    script(p, "کرایه", -40, 11, 10, 64, "#ffe19a");
    script(p, fee > 0 ? "۵۰ تومن" : "؟", -40, -5, 17 * (1 + 0.1 * sin(fee * PI)), 70, "#fff9d6");
    p.fade(slash, () => p.line(-75, -13, -75 + 69 * slash, -13 + 27 * slash, "#ff6344", 3.9));
    if (offer > 0)
      p.group(-40, 0, 0.047 + 0.13 * sin(PI * offer), offer + 0.14 * sin(PI * offer), () => {
        p.box(-40, -20, 80, 40, "#087662", 4, "#ffe7ae", 2);
        p.box(-36, -16, 72, 32, "#0000", 2, "#efcf84", 0.84);
        script(p, "ارسال", 0, 8, 11, 61, "#fff5c3");
        script(p, "رایگان", 0, -6, 16, 65, "#fff6c4");
      });
    pulse(p, 39, 0, price, 28);
    pulse(p, -39, 0, fee, 31);
  });
}
export function shop(p: Pen, f: Frame) {
  vendor(p, f);
  p.box(-332, 3, 200, 56, p.v(5, 58, "#471c29", "#a03d20", "#be612d"), 2, ink, 2.2);
  tiles(p, -333, 2, 196, 14);
  wood(p, -339, 53, 211, 8, true);
  p.box(-340, 59, 210, 3, "#ffc467", 0.7, ink, 1);
  for (let j = 0; j < 5; j++) melon(p, -312 + j * 29, 75, 0.62, -0.52 + rand(j) * 0.82);
  for (let j = 0; j < 3; j++) melon(p, -295 + j * 28, 94, 0.58, 0.21);
  slice(p, -257, 81, 0.98, -0.21);
  p.oval(-258, 61, 28, 2.7, "#ffdc9b", ink, 1);
  for (let j = 0; j < 5; j++) {
    const x = -234 + j * 11;
    p.oval(x, 69, 6.6, 6.7, p.v(65, 75, "#a0222a", "#f5512f"), "#682433", 0.8);
    p.star(x, 76, 2.6, "#85322b", 4);
  }
  if (f.idx <= 1) p.oval(-149, 61, 30, 3, "#46182c66");
  board(p, f);
}

export function cargo(p: Pen, f: Frame) {
  const { x, y, move, reach } = loading(f);
  const l = lift(f),
    r = f.phase("rock"),
    g = f.phase("garden");
  if (f.idx <= 1) {
    melon(p, x, y, 1, 0.05 - 0.28 * sin(move * PI));
    p.fade(reach, () => {
      p.oval(x - 19, y - 4, 6, 6, "#f6ad6b", ink, 1);
      p.oval(x - 15, y - 2, 4.6, 2.4, "#ffd397", ink, 0.8, 0.67);
    });
  } else if (f.id === "rock" && r > 0.51) {
    // The first load is collected off camera. The sling comes back
    // empty, then the next melon rolls out from behind the pile.
    const add = ramp(r, 0.855, 0.971);
    if (add > 0) melon(p, mix(-163, -65, add), mix(51, 45, add) + 29 * sin(add * PI), 1, 0.05 + 3.3 * (1 - add));
  } else if (returning(f) && g > 0.1) {
    rinds(p, f, f.phase("finish") >= 0.921 ? 1 : 0);
  } else if (g < 0.442) {
    // The same melon continues from the basket to the upper landing.
    const { fx, fy, take, liftOut } = recipient(f);
    melon(p, fx, fy, 1, 0.05 + 0.34 * liftOut);
    p.fade(take, () => {
      p.oval(fx + 18, fy - 7, 5.6, 5.4, "#f7b371", ink, 1.1);
      p.oval(fx + 15, fy - 4, 4.6, 2.1, "#ffd78a", ink, 0.8, -0.4);
    });
  } else if (g > 0.68) {
    for (let i = 0; i < 3; i++) {
      const fruit = nextOrder(g, i);
      const enter = ramp(g, 0.658 + i * 0.074, 0.68 + i * 0.074);
      if (enter > 0) melon(p, fruit.x - 7 * (1 - enter), fruit.y + 4 * (1 - enter), 0.739 * enter, -2.8 * fruit.v);
    }
  }
  if (f.id === "rock") {
    for (let i = 0; i < stones.length; i++) {
      const w = throwRock(r, i);
      const unload = ramp(r, 0.46 + i * 0.012, 0.575 + i * 0.012);
      if (w.v <= 0 || unload === 1) continue;
      const target = -129 - i * 13;
      const height = mix(w.y + l.right - hoist.high, 16, unload) + (16 + i * 3) * sin(PI * unload);
      rock(p, mix(w.x, target, unload), height, 0.88, i);
    }
  }
}

export function heap(p: Pen, f: Frame) {
  const b = f.phase;
  if (b("rock") < 0.459 || b("spring") > 0.65) return;
  const progress = ramp(b("rock"), 0.46, 0.848);
  for (let j = 0; j < 7; j++) {
    const n = 10 - j;
    for (let i = 0; i < n; i++) {
      const index = j * 10 + i;
      const v = ramp(progress, index / 79, index / 79 + 0.112);
      if (v === 0) continue;
      const a = (i - (n - 1) / 2) * 18 - 170;
      const x = a + rand(index) * 4 + 32 * (1 - v);
      const y = 13 + j * 12 + 3 * rand(index + 8) + 16 * (1 - v) ** 2;
      rock(p, x, y, Math.min(1, 2.5 * v), index);
    }
  }
}
