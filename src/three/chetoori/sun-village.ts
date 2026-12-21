import type { Frame } from "./clock";
import { Pen, ink, gold } from "./pen";
import { frac, rand, ramp } from "./math";
import { lamp, wood } from "./place";
import { fir } from "./landscape";
import { tiles } from "./town";

const { sin, cos } = Math;
export function sky(p: Pen, f: Frame) {
  p.box(-540, -960, 1080, 1920, p.v(0, 975, "#fff5cd", "#fdd69b", "#78cbd3", "#218caf", "#156495"));
  for (let i = 0; i < 17; i++) {
    const x = frac(rand(i) + f.t * 0.003) * 1700 - 850,
      y = rand(i + 11) * 850 + 97;
    p.fade(0.34, () =>
      p.group(x, y, 0, 0.4 + rand(i + 4), () => {
        p.path(
          "M-243 0 Q-206 7 -142 6 Q-130 21 -94 13 Q-82 40 -41 34 Q14 94 58 26 Q99 36 118 16 Q174 15 207 3Z",
          p.v(0, 45, "#ffe7c0", "#fffdde"),
        );
        p.line(-156, -9, -18, -9, "#fff5d5", 3);
      }),
    );
  }
}

export function peak(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.path(
      "M-484 -711 L-292 -322 -254 -303 -149 -173 -79 -126 0 0 77 -75 112 -161 153 -187 305 -459 460 -756Z",
      p.v(0, -660, "#568bb1", "#1d466c", "#172842"),
    );
    p.path(
      "M0 0L-27 -140 -80 -172 -90 -279 -161 -251 -148 -307 -258 -433 -240 -451 -443 -668 -292 -322 -254 -303 -149 -173 -79 -126Z",
      p.v(0, -550, "#e8c8aa", "#79a9c1", "#275774"),
    );
    p.path("M0 0L77 -75 112 -161 153 -187 305 -459 184 -384 128 -270 109 -300 102 -216 36 -118Z", "#233b645c");
    p.path(
      "M-162 -189L-79 -126 0 0 77 -75 112 -161 153 -187 190 -258 119 -199 107 -221 77 -151 63 -173 10 -71 -5 -123 -25 -104 -62 -180 -59 -139Z",
      "#bedaec",
    );
    p.path("M-162 -189L-79 -126 0 0 -18 -66 -50 -84 -62 -134 -92 -140Z", "#fff5d8");
    p.path(
      "M-80 -193L-92 -251 -122 -228 -149 -261 -215 -276 -148 -199 -119 -203Z M48 -180L105 -336 43 -251Z M-215 -342L-283 -372 -340 -467 -260 -414Z",
      "#cee8f180",
    );
  });
}
export function steam(p: Pen, t: number, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    for (let i = 0; i < 3; i++) {
      const v = frac(t * 0.52 + i / 3),
        dx = sin(t * 3 + i * 8) * 3;
      p.fade(0.7 * sin(v * Math.PI), () =>
        p.group(dx - 4 * v, v * 24, 0.21, 1, () => {
          p.path("M-4 0C11 9 -15 12 1 24C-10 12 16 6 -4 0", "#fffbe1");
          p.path("M2 0 Q11 7 3 12", null, "#ffffffaa", 1.3);
        }),
      );
    }
  });
}

function house(p: Pen, x: number, y: number, k: number, t: number, seed: number) {
  p.group(x, y, 0, k, () => {
    p.box(-51, 0, 102, 83, seed % 2 ? "#466179" : "#2d4d69", 3, ink);
    for (const a of [-35, 0, 35]) {
      p.box(a - 10, 30, 20, 27, p.v(30, 57, "#e57538", "#ffdf8d"), 2, ink, 3);
      p.line(a, 30, a, 56, ink, 2);
      p.line(a - 11, 48, a + 11, 48, ink, 2);
      p.glow(a, 45, 24, "#ff9b43", 0.42);
    }
    p.box(-41, 84, 12, 35, "#502b35");
    steam(p, t + seed, -35, 118, 0.96);
    p.path("M-65 71L-7 125 64 71Z", "#352c44", ink, 3);
    p.path("M-69 71Q-68 80 -6 135L66 79Q72 64 58 67L25 84 -6 116 -50 77Q-65 60 -69 71Z", "#cef3ff", "#667d9a", 2);
    p.oval(-5, 91, 8, 8, gold, ink, 3);
  });
}

export function mountains(p: Pen, f: Frame) {
  p.group(0.044 * f.cam.x, 0.045 * f.cam.y, 0, 1, () => {
    for (let j = 0; j < 10; j++) peak(p, -980 + j * 229, 468 + rand(j + 20) * 170, 0.91);
    p.box(-1300, 0, 2600, 730, p.v(0, 730, "#255a7e", "#76c8d38a", "#c8eefe00"));
  });
  peak(p, -671, 936, 1.42);
  peak(p, -392, 748, 0.99);
  peak(p, -119, 682, 1.14);
  peak(p, 690, 749, 1.28);
  p.path(
    "M-1100 0V446L-451 372 -317 259 -167 197 -110 122 39 134 99 224 155 400 180 466 442 505 521 582 1100 616V0Z",
    p.v(0, 520, "#193454", "#1b4158", "#617a91"),
    "#223d54",
    3,
  );
  p.path(
    "M180 465L224 480 192 394 216 354 151 226 152 142 47 28 116 211 135 349Z M314 474L254 323 362 399 389 473Z M399 485L468 330 579 404 515 533Z",
    "#142a4c73",
  );
  p.path(
    "M122 302L180 470 208 481 409 504 450 504 518 589 831 610 831 587 524 570 459 478 431 489 409 450 384 485 322 476 305 456 278 475 199 455 179 404 170 417Z",
    p.v(318, 500, "#7da2c7", "#e8faff", "#fff5ce"),
  );
}
export function valley(p: Pen, f: Frame) {
  mountains(p, f);
  for (let i = 0; i < 56; i++) {
    const x = rand(i + 39) * 1530 - 760;
    const h = 65 + rand(i + 88) * 135;
    fir(p, x, 65 + 0.27 * Math.abs(x), h, true, true);
  }
  for (let i = 0; i < 16; i++)
    house(p, -803 + i * 104, 72 + rand(i + 31) * 42 + Math.abs(i - 8) * 9, 0.65 + rand(i) * 0.45, f.t, i);
  p.box(-1000, 0, 2000, 380, p.v(0, 380, "#255577", "#4c97b633", "#6dbfd600"));
  for (const x of [-487, -338, -64, 118, 301, 423, 569]) fir(p, x, 13, 141 + rand(x) * 92, true);
  for (const x of [-454, -368, 356, 458, 545]) house(p, x, 9, 1.4, f.t, x);
  p.path(
    "M-1150 -2V80 Q-431 17 -330 62 T-102 44 T131 40 T316 72 T790 51 L1150 62V-2Z",
    p.v(0, 73, "#6796bf", "#d0eef6"),
  );
}
export function plaza(p: Pen) {
  p.box(-1400, -2000, 2800, 2018, p.v(-520, 25, "#195882", "#3477a1", "#76acce", "#c4e7ef"));
  p.path("M-1020 21Q-677 85 -360 24 T70 33 Q194 67 411 35 T951 50V0H-1020Z", "#b9dbe6");
  for (let i = 0; i < 320; i++) {
    const x = rand(i) * 1900 - 950,
      y = 15 - 620 * rand(i + 6) ** 2;
    p.oval(x, y, rand(i + 9) * 18 + 1, rand(i + 7) * 2, i % 3 ? "#d3fdff48" : "#334b8850");
  }
  for (let i = 0; i < 33; i++) {
    const y = -18 - i * 11,
      x = -50 + sin(i * 0.18) * 83 + 6 * (i % 2 ? 1 : -1);
    p.oval(x, y, 4.6, 2.1, "#34618c83", undefined, 0, 0.17 * cos(i * 0.18));
  }
  for (const x of [-340, 360]) fir(p, x, -68, 192, true, true);
}

export function eaves(p: Pen, x: number, y: number, w: number) {
  wood(p, x, y - 6, w, 13);
  tiles(p, x + 2, y - 19, w - 4, 12);
  for (let i = 0; i < w / 12; i++) {
    const a = x + 6 + 12 * i;
    p.poly(
      [
        [a - 4, y + 4],
        [a + 3, y + 3],
        [a, y - rand(i) * 17 - 6],
      ],
      "#afe6f6",
      "#386793",
      0.6,
    );
    p.oval(a, y + 9, 13, 6 + rand(i) * 5, "#dbf7ff");
  }
}
export function cafe(p: Pen, f: Frame) {
  p.box(-323, 16, 214, 209, p.h(-323, -109, "#48273a", "#a45132", "#552d38"), 5, ink, 3);
  for (let i = 0; i < 14; i++) p.line(-320, 22 + i * 14, -113, 22 + i * 14, "#35203777", 1.5);
  for (const x of [-269, -166])
    p.group(x, 31, 0, 1, () => {
      const arch = "M-39 0V93Q-39 120 0 141Q39 120 39 93V0Z";
      p.path(arch, p.v(0, 141, "#6b2031", "#d96234", "#ffcb63"), "#341d33", 9);
      p.clip(arch, () => {
        for (let j = -5; j < 6; j++) {
          p.line(j * 22, 74, j * 22 + 76, 150, "#713931", 3);
          p.line(j * 22, 74, j * 22 - 76, 150, "#713931", 3);
        }
        for (let i = -1; i <= 1; i++) p.line(i * 18, 0, i * 18, 86, "#3d1c28", 4);
        p.line(-42, 82, 42, 82, "#3d1c28", 6);
      });
      p.path(arch, "#ffffff00", "#fab058", 1);
      wood(p, -43, -5, 86, 9);
      p.glow(0, 84, 64, "#ff9a2c", 0.27);
    });
  for (const x of [-319, -216, -112]) wood(p, x - 5, 21, 10, 162);
  eaves(p, -338, 202, 240);
  for (const x of [-312, -218, -114]) {
    p.line(x, 184, x, 163, ink, 1.5);
    lamp(p, x, 152, 0.72, f.t);
  }
  steam(p, f.t, -277, 284, 2.3);
  p.box(-287, 239, 21, 46, "#5a3440", 1, ink);
  p.box(-292, 277, 31, 8, "#f0fcff", 3, ink);
  p.path("M-346 214L-242 274 -91 214Z", "#392332", ink, 2);
  p.path("M-351 214L-248 284Q-241 288 -226 281L-94 226Q-82 204 -103 210L-241 268 -338 209Z", "#c0e0ea", ink, 2);
  p.oval(-217, 232, 19, 19, "#30515c", "#efa957", 3);
  p.path("M-230 236H-207Q-209 219 -219 220Q-227 220 -230 236ZM-208 234Q-196 237 -209 227", gold, gold, 1.6);
  steam(p, f.t, -218, 237, 0.25);
}

export function bakeryWindow(p: Pen, f: Frame, terrace = false) {
  const u = f.phase("escape"),
    hot = terrace ? ramp(u, 0.62, 0.69) : ramp(u, 0.76, 0.82),
    duck = ramp(u, 0.85, 0.96),
    t = f.t;
  p.box(132, 16, 148, 251, p.h(132, 280, "#613444", "#ba7252", "#713644"), 4, ink, 3);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 5; j++) {
      const x = 134 + j * 30 - (i % 2 ? 0 : 8),
        y = 17 + i * 10;
      if (x > 133 && x < 253) p.box(x, y, 28, 8, i % 3 ? "#4321363c" : "#ffdcac21", 2);
    }
  if (!terrace) {
    p.path("M127 255L206 319 284 255Z", "#363047", ink, 3);
    p.path("M118 256L201 327 Q207 331 215 322L291 258 Q296 246 276 251L206 310 134 251Z", "#d3f0fa", ink, 2);
  }
  eaves(p, 122, 254, 168);
  lamp(p, 262, 109, 0.72, t);
  p.box(151, 21, 91, 93, p.v(18, 114, "#472333", "#f59940"), 3, ink, 5);
  for (let j = 0; j < 2; j++) {
    wood(p, 149, 44 + j * 30, 95, 6);
    for (let i = 0; i < 4; i++) {
      const x = 163 + i * 22,
        y = 57 + j * 30;
      p.oval(x, y, 12, 6, p.v(y - 6, y + 6, "#a55725", "#fbb64c", "#ffeb93"), ink, 1, 0.29);
      for (let k = -1; k <= 1; k++) p.line(x + k * 5 - 1, y + 1, x + k * 5 + 2, y + 4, "#9f4b24", 1.3);
    }
  }
  p.group(206, 180, 0, 1, () => {
    const arch = "M-42 -46V7Q-40 42 0 49Q40 42 42 7V-46Z";
    p.path(arch, p.v(-44, 45, "#5a3b54", "#1c203d", "#0f2c46"), ink, 9);
    p.clip(arch, () => {
      p.oval(31, 22, 10, 10, "#fbd37e");
      p.oval(26, 25, 9, 10, "#192840");
      p.oval(-10, -19, 37, 21, "#fff4cb", "#84505a", 2);
      const bounce = sin(hot * Math.PI) * 9;
      p.group(-6, -5 + sin(3 * t) + bounce + 5 * hot, 0.23 - 0.35 * hot, 1, () => {
        p.oval(0, 0, 24, 24, "#ffb477", ink, 2);
        p.path(
          "M-23 11Q-41 22 -28 30Q-27 44 -10 39Q-2 53 12 41Q31 44 31 30Q40 20 24 11Z",
          p.v(12, 44, "#c5ceda", "#fffceb"),
          ink,
          2,
        );
        p.box(-25, 9, 50, 9, "#f3eddb", 3, ink);
        for (const x of [-10, 9]) {
          p.oval(x, 0, 7, 1 + 8 * hot, "#ffffff", ink, 1.3);
          p.oval(x - 2, 2 * hot, 3.8, 0.7 + 5 * hot, ink);
          p.oval(x - 3, 4 * hot, 1.3, hot, "#ffffff");
        }
        p.oval(0, -17, 4, 2 + hot * 4, ink);
        p.path("M0 -9Q-11 -5 -18 -14Q-9 -18 0 -12Q11 -18 18 -14Q11 -5 0 -9", ink);
        p.oval(0, -7, 7, 5, "#f48255", "#803840", 1);
      });
      p.path("M-44 -11Q-4 -40 45 -10V-58H-44Z", "#207987", ink, 2);
      for (let j = 0; j < 7; j++) p.star(-35 + j * 12, -34, 5, "#ffdfa0", 6);
      p.group(0, -69 + duck * 72, 0.17 * duck, 1, () => {
        p.path(
          "M-32 -22Q-27 0 -32 23Q0 16 32 23Q27 0 32 -22Q0 -17 -32 -22Z",
          p.v(-23, 23, "#d4b8aa", "#fff9db"),
          ink,
          1.5,
        );
        for (const x of [-29, 29]) p.oval(x, 0, 6, 9, "#f9a464", ink, 1.5);
      });
    });
    p.path(arch, "#0000", gold, 1.6);
    wood(p, -52, -53, 104, 8, true);
    for (let j = 0; j < 2; j++) {
      const v = frac(t * 0.5 + j * 0.5);
      p.fade((1 - hot) * sin(v * Math.PI), () =>
        p.oval(16 + v * 15, 1 + v * 34, 3 + v * 3, 3 + v * 3, "#a3c4d533", "#ffeece", 0.9),
      );
    }
  });
}
