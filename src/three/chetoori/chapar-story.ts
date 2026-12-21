import type { Frame } from "./clock";
import { Pen, ink, gold, type Pt } from "./pen";
import { mix, ramp, frac, rand } from "./math";
import { pulse, shot, wood } from "./place";
import { sam, noghl } from "./ensemble";
import { palace, post } from "./chapar-set";
import { rosette, horse, pace } from "./chapar-horse";
import { seal, letter, paw, rider } from "./chapar-rider";
const { sin, cos, PI } = Math;

// Stylised relief map, ordered west to east. Spacing is illustrative.
export const stops: Pt[] = [
  [-199, 163],
  [-113, 107],
  [-39, 172],
  [48, 110],
  [99, 28],
  [190, 68],
];
export function relay(v: number) {
  const n = stops.length - 1,
    s = Math.min(n - 0.00001, Math.max(0, v * n)),
    i = Math.floor(s);
  const a = stops[i],
    b = stops[i + 1],
    k = frac(s);
  return { x: mix(a[0], b[0], k), y: mix(a[1], b[1], k) - 9 * sin(k * PI), i, k };
}
export function relief(p: Pen, f: Frame) {
  const u = f.u;
  const enter = ramp(u, 0.145, 0.286),
    reveal = ramp(u, 0.245, 0.521);
  const progress = 0.2 + 0.8 * ramp(u, 0.48, 0.965);
  if (!enter) return;
  // Unroll from the centre of the frame. The wood backing must never
  // slide ahead of the parchment and obscure the riders by itself.
  const roll = 378 * enter;
  p.fade(enter, () => {
    p.box(-750, -820, 1500, 1840, p.v(-270, 540, "#311327", "#964626", "#462432"));
    for (let j = 0; j < 20; j++) p.line(-760, -570 + j * 75, 780, -570 + j * 75, "#402034", 3);
  });
  p.clip(`M-340 ${116 - roll} h680 v${2 * roll} h-680Z`, () => {
    p.box(-302, -277, 604, 786, p.h(-300, 300, "#b96337", "#fff2bd", "#e3af5b", "#fbdf9d", "#b65e29"), 13, ink, 6);
    for (let i = 0; i < 3; i++) p.box(-280 + i * 6, -252 + i * 6, 560 - i * 12, 735 - i * 12, "#0000", 5, "#a3532e", 2);
    p.flecks(-247, -209, 504, 664, 700, 2.1);

    p.path(
      "M-263 299Q-241 276 -259 222L-227 197 -248 166 -214 140 -249 119 -227 86 -261 74V-129H-92L-137 6 -171 51 -143 73 -156 112 -203 140 -179 182 -228 211 -261 300Z",
      p.h(-249, -127, "#1b778f", "#48c9bd"),
      "#925431",
      2,
    );
    p.path(
      "M58 451 Q71 315 31 293 Q-11 242 26 230 L71 263 125 270Q173 357 256 298V452Z M100 -214L152 -47 212 -25 256 -62V-214Z",
      "#378ba0",
      "#985832",
      2,
    );
    for (let i = 0; i < 2; i++) {
      const x = -79 + 58 * i;
      const line = `M${x} 254 C${x - 119} 100 ${49 + i * 15} 25 ${48 + i * 14} -8 T173 -94`;
      p.path(line, null, "#166280", 7);
      p.path(line, null, "#59bcb8", 4);
    }
    for (let i = 0; i < 52; i++) {
      const x = -215 + rand(i) * 436,
        y = (i % 2 ? 271 : -137) + rand(i + 51) * 86;
      if ((y > 245 && x > 31) || (y < 0 && x < -116) || (y < 0 && x > 121)) continue;
      p.group(x, y, 0, 0.65 + rand(i) * 0.67, () => {
        p.path("M-21 0L0 32 19 0Z", "#bf7946", "#984224", 1.3);
        p.path("M-21 0L0 32 -7 0Z", "#90523c");
        p.path("M-9 18L0 32 10 16 1 21 -3 16Z", "#fff3c9");
      });
    }
    for (let j = 0; j < 94; j++) {
      const s = relay(j / 93);
      p.oval(s.x, s.y, 2.4, 2.4, j / 93 <= progress ? "#b32026" : "#905832");
    }
    stops.forEach(([x, y], j) => {
      const pop = j === 0 || j === 5 ? 1 : ramp(reveal, (j - 1) * 0.22, (j - 1) * 0.22 + 0.33);
      p.oval(x, y, 13, 6, "#953d2b63");
      if (!pop) return;
      p.group(x, y, 0, pop, () => {
        p.oval(0, 0, 9, 7, "#ffdd72", ink, 1.3);
        if (j === 0 || j === 5) palace(p, f.t, 0, 4, 0.119);
        else post(p, f.t, 0, 5, 0.127);
      });
      pulse(p, x, y, pop, 27);
    });
    for (const [x, y, text] of [
      [-196, 241, "سارد"],
      [182, 195, "شوش"],
    ] as const) {
      p.group(
        x,
        y,
        0,
        1,
        () => {
          p.box(-33, -14, 66, 28, "#07394c", 6, "#d38330", 1.3);
          p.c.font = "bold 17px Tahoma,Arial,sans-serif";
          p.c.direction = "rtl";
          p.c.textAlign = "center";
          p.c.textBaseline = "middle";
          p.c.fillStyle = "#fff6d8";
          p.c.fillText(text, 0, 0);
        },
        -1,
      );
    }
    for (const a of [-207, 206]) {
      p.group(a, -159, 0, 1, () => {
        p.oval(0, 0, 30, 30, "#eab65d", "#84382a", 1.5);
        p.star(0, 0, 33, "#9e4829", 8);
        p.star(0, 0, 24, "#ffdf94", 8);
        rosette(p, 0, 0, 11);
      });
    }
    const { x, y, i, k } = relay(progress);
    p.oval(x, y, 15, 4, "#9f3c1b");
    p.glow(x, y + 21, 51, "#ff9b0c", 0.62);
    const m = { x: 0, y: 0, distance: f.t * pace, speed: 1, coat: i % 4 };
    p.group(x, y + 1, 0, 0.305, () => {
      horse(p, f.t, m);
      rider(p, f.t, m, { index: i % 4, show: false });
    });
    p.line(x, y + 61, x, y + 76, ink, 1.6);
    letter(p, x, y + 78, 0.64, f.t, 0.12 * sin(PI * k));
    if (u > 0.84) p.glow(190, 72, 48, "#ffde68", ramp(u, 0.84, 1) * 0.71);
  });
  for (const y of [116 - roll, 116 + roll]) wood(p, -330, y - 13, 660, 26, true);
}

function fish(p: Pen, x: number, y: number, k: number, t: number) {
  p.group(x, y, 0.04 * sin(t * 4), k, () => {
    p.path("M-16 0L-30 13Q-26 0 -30 -13Z", "#e04c24", "#793523", 1);
    p.path("M-10 5Q-4 18 8 15L6 4 M-5 -3Q2 -17 9 -14L8 -3", "#e15b23", "#7b3325", 1);
    p.path("M-21 0Q-2 22 22 0Q3 -21 -21 0Z", p.v(-10, 10, "#b91b25", "#fb5726", "#ffb33a"), "#772b31", 1.6);
    p.oval(10, 2, 3.8, 4, "#fff9b8", ink, 1);
    p.oval(11, 2, 2, 2, ink);
    for (let j = 0; j < 3; j++) p.path("M" + (-10 + 5 * j) + " -4q-5 4 0 8", null, gold, 1);
    p.path("M6 6Q0 -2 6 -7", null, "#953529", 1.4);
  });
}
function bowl(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.oval(0, -2, 28, 5, "#361c2d64");
    p.box(-15, -1, 30, 6, "#e1ae46", 2, ink);
    p.path("M-30 22Q-27 -2 0 1Q27 -2 30 22Z", p.h(-30, 30, "#094451", "#0cbba9", "#0b5669"), ink, 2);
    for (let j = -2; j < 3; j++) p.star(j * 9, 11, 3.9, gold, 6);
    p.oval(0, 22, 30, 5, "#294051", gold, 2.3);
    p.oval(0, 22, 20, 2.3, "#092b3c");
  });
}
export function desk(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("finish"),
    open = shot(f, "susa", 0.728, 0.958) * (1 - ramp(u, 0.675, 0.782));
  const salute = ramp(u, 0.64, 0.77),
    ask = ramp(u, 0.81, 0.94);
  const move = shot(f, "susa", 0.462, 0.667);
  const x = 24 * (1 - move),
    y = 128 - 55 * move;
  const fold = ramp(u, 0.675, 0.782);
  p.oval(0, 1, 169, 16, "#47203166");
  sam(p, t, -77, 4, 0.93, u > 0.44 ? "surprise" : "idle", false, -0.48, 0.5, [
    [33, 79],
    [54, 78],
  ]);
  for (const a of [-104, 117]) wood(p, a, 2, 13, 58, true);
  wood(p, -126, 37, 268, 16);
  wood(p, -129, 51, 275, 9, true);
  for (let i = 0; i < 16; i++) rosette(p, -114 + i * 16, 45, 6);
  const cat = 154 - 57 * salute - 25 * ask;
  const bowlX = 70 - 39 * ask;
  p.fade(ramp(u, 0.55, 0.644), () => noghl(p, t, cat, 60, 1.05, ask > 0.95 ? "happy" : "walk", true, -0.18));
  p.fade(salute, () => {
    p.line(cat - 7, 71, bowlX + 23, 69, ink, 10);
    p.line(cat - 7, 71, bowlX + 23, 69, "#ff9b36", 7.5);
    p.oval(bowlX + 23, 69, 6.6, 4.2, "#ffe7b0", ink, 1);
    bowl(p, bowlX, 60, 0.83);
  });
  p.group(-30 * fold, 0, 0, 1, () => {
    const r = 27 + 30 * open,
      h = 7 + 20 * open;
    if (open > 0)
      p.group(x, y + 15 * open, 0, 1, () => {
        p.box(-r, -h, 2 * r, 2 * h, p.v(-h, h, "#dc933d", "#fff2bf", "#ffd184"), 2, ink, 1.4);
        p.box(-r + 4, -h + 3, 2 * r - 8, 2 * h - 6, "#0000", 2, "#b3671a", 0.8);
        p.flecks(-r, -h, r * 2, h * 2, 53, 0.9);
        for (const d of [-1, 1])
          p.group(0, h * d, 0, 1, () => {
            p.box(-r - 3, -3, r * 2 + 6, 6, p.v(-3, 3, "#b67834", "#ffe599", "#fffcd6"), 2, ink, 1);
            p.oval(r + 3, 0, 1.5, 2.7, "#61422d", gold, 0.65);
          });
        if (open > 0) fish(p, -18, 5, open * 0.99, t);
        p.fade(ramp(u, 0.165, 0.265) * open, () => bowl(p, 13 * open, -17 * open, 0.57 * open));
      });
    if (open === 0) letter(p, x, y, 0.84, t, 0.078 * (1 - move));
    if (open > 0)
      p.group(47 * open, 73 + 19 * open, 0, 0.59 + 0.41 * open, () => {
        const turn = ramp(u, 0.429, 0.549);
        p.path("M-4 -1L-14 -29 -4 -24 0 -31 5 -4L10 -27 15 -21 22 -23 6 1Z", "#d82e26", "#882339", 1.4);
        p.group(0, 0, 0, Math.abs(cos(PI * turn)) + 0.001, () => seal(p, 0, 0, 1.43, turn > 0.5), 1);
        pulse(p, 0, 0, ramp(u, 0.51, 0.64), 23);
      });
  });
  const leaving = shot(f, "susa", 0.656, 0.756);
  if (leaving < 1)
    p.group(x + 18 + 191 * leaving, y - 4 + 137 * leaving, 0.35, 1, () => {
      p.path("M12 -5L228 9V65L14 10Z", p.v(-7, 24, "#122741", "#1e678f"), ink, 2);
      p.box(11, -7, 11, 19, gold, 2, ink, 1.3);
      p.path("M14 -4Q-4 -11 -7 -3Q-9 3 -6 3H0Q-3 10 2 10L13 7Z", "#fea965", ink, 1.6);
    });
  p.fade(salute, () => {
    paw(p, cat - 14, 57, 0.49, "#bd4a25");
    if (ask > 0.49) p.star(bowlX + 19, 79, 3 + 2 * sin(7 * t), "#ffeb99");
  });
}
