import type { Frame } from "./clock";
import { Pen, gold, ink } from "./pen";
import { mix, ramp, frac, rand } from "./math";
import { shot } from "./place";

const { sin, cos } = Math;
export function night(f: Frame) {
  return (
    0.57 * (1 - shot(f, "hook", 0, 0.53)) +
    0.75 * shot(f, "chain", 0.9, 1) +
    0.25 * shot(f, "night", 0, 0.15) -
    (f.scene === "chaparRelay" ? shot(f, "night", .868, 1) : shot(f, "night", 0.666, 1))
  );
}
export function sky(p: Pen, f: Frame) {
  const n = night(f),
    t = f.t;
  p.box(-543, -963, 1086, 1926, p.v(-100, 962, "#ee9044", "#fff0ba", "#86e1de", "#2b9fc0", "#1e617f"));
  p.fade(n, () => {
    p.box(-543, -963, 1086, 1926, p.v(0, 916, "#f38158", "#a0536a", "#363462", "#061538", "#030c26"));
    for (let i = 0; i < 145; i++) {
      const x = rand(i) * 1090 - 545,
        y = rand(i + 51) * 890 + 125;
      if (i % 9) p.oval(x, y, 1.8, 1.8, "#f7f6d4bb");
      else p.star(x, y, 3.8 + 1.6 * sin(i + 3 * t), "#fff5b4");
    }
  });
  const moon = ramp(n, 0.68, 1);
  const x = 292 - 102 * n,
    y = 510 - 262 * n + 291 * moon;
  p.fade(1 - ramp(n, 0.6, 0.73), () => {
    p.glow(x, y, 385, "#ffbf35", 0.76);
    p.glow(x, y, 165, "#ffee8c", 0.92);
    p.oval(x, y, 77, 77, "#fffde0");
  });
  p.fade(moon, () => {
    p.glow(x, y, 221, "#8cb9f9", 0.68);
    p.oval(x, y, 69, 69, "#fff7ca");
    for (let j = 0; j < 21; j++)
      p.oval(x + cos(j * 8) * 57 * rand(j), y + sin(j * 8) * 52 * rand(j), 8 * rand(j), 6 * rand(j), "#c5855228");
  });
  for (let i = 0; i < 13; i++) {
    const a = frac(rand(i + 33) - t * 0.013) * 1860 - 930,
      b = 223 + rand(i + 4) * 557;
    p.fade(0.49 - n * 0.25, () =>
      p.group(a, b, 0, 0.49 + rand(i), () => {
        p.path(
          "M-194 0Q-121 10 -71 13Q-34 40 -17 29Q41 84 77 19Q129 20 145 8L219 0Z",
          p.v(0, 53, "#ffdfb098", "#fffbd6"),
        );
        p.line(-129, -10, 64, -10, "#fff0bd9e", 3);
      }),
    );
  }
  for (let i = 0; i < 4; i++) {
    const xx = frac(0.056 * t + 0.79) * 1650 - 805 + 51 * i,
      yy = 381 + 48 * cos(i) + 17 * sin(t * 3);
    const k = sin(t * 10 + i) * 13;
    p.path(`M${xx - 19} ${yy + k}q11 7 19 ${-k}q7 ${k + 4} 18 ${k}`, null, "#48233c", 2.5);
  }
}
function peaks(p: Pen, x: number, b: number, k: number, back: boolean) {
  p.group(x, b, 0, k, () => {
    p.path(
      "M-468 0L-290 133 -261 153 -187 143 -132 216 -113 207 -34 306 0 321 36 275 54 273 120 154 188 208 310 78 466 0Z",
      p.v(0, 313, back ? "#cc8d68" : "#53727c", back ? "#b47a64" : "#574866", back ? "#ba8b87" : "#8184a1"),
    );
    p.path(
      "M-447 4L-290 133 -261 153 -187 143 -132 216 -113 207 -34 306 0 321 -25 250 -48 238 -72 162 -100 180 -141 98 -172 114 -198 38Z",
      p.v(42, 280, "#e3995355", "#f8b06e", "#ffe3b1"),
    );
    p.path(
      "M-106 212L-34 306 0 321 36 275 54 273 91 206 44 252 42 227 3 278 -27 236 -20 262 -63 236 -57 250Z",
      "#fff7d1",
    );
    p.path("M0 321L-18 254 -22 286 -43 275 -45 256 -75 244 -34 306Z", "#ffffff");
    p.path(
      "M-57 43L25 224 53 198 65 167 78 182 144 98 99 135 73 97 23 157Z M142 141L187 208 254 137 183 179Z",
      "#30295866",
    );
  });
}
function cypress(p: Pen, x: number, y: number, h: number) {
  p.group(x, y, 0, h / 128, () => {
    p.box(-3, 0, 6, 30, "#522739");
    p.path(
      "M0 10Q-34 15 -13 76L0 132Q8 80 13 68Q30 11 0 10Z",
      p.h(-18, 17, "#164452", "#23786b", "#224857"),
      "#17384b",
      1.3,
    );
    p.path("M-13 30Q-18 46 -1 113Q-13 52 -7 33Z", "#99c06573");
    for (let j = 0; j < 7; j++) p.path(`M-8 ${23 + j * 10}l6 -4 7 7`, null, "#8fd08060", 1);
  });
}
export function palms(p: Pen, x: number, y: number, k: number, t: number) {
  p.group(x, y, 0, k, () => {
    p.path("M-7 0Q3 55 0 104L7 106Q11 55 7 0Z", "#83462f", ink, 1.8);
    for (let j = 0; j < 13; j++) p.line(-4 + j * 0.48, j * 7, 6, j * 7 + 6, "#cb8543", 2.3);
    for (let j = 0; j < 9; j++)
      p.group(4, 100, j * 0.39 - 1.6 + 0.044 * sin(t * 3 + j), 1, () => {
        p.path("M0 0Q28 29 60 -4L36 5 41 0 21 5 23 0Z", j % 2 ? "#0e6262" : "#319169", "#174d47", 1);
        p.path("M0 0Q22 18 58 -3", null, "#c0cb62", 1.2);
      });
  });
}
export function scenery(p: Pen, f: Frame, travel: number) {
  const n = night(f),
    t = f.t;
  for (let j = 0; j < 2; j++) {
    const scale = j ? 0.74 : 1.04;
    const shift = travel * (j ? 0.108 : 0.038);
    for (let i = -4; i <= 4; i++)
      peaks(p, (i - frac(shift / 355)) * 355, 35 + rand(i + Math.floor(shift / 355)) * 21, scale, j === 0);
  }
  p.box(-1500, -120, 3000, 380, p.v(0, 245, "#fed172", "#f6b27471", "#ec945d00"));
  p.path("M-1100 0V123Q-352 60 0 89T1120 121V0Z", p.v(-4, 145, "#e9b65b", "#b57842", "#6b743f"));
  for (let j = -10; j <= 10; j++) {
    const s = (travel * 0.26) / 91,
      x = (j - frac(s)) * 91,
      k = j + Math.floor(s);
    p.group(x, 68 + rand(k + 5) * 15, 0, 0.59 + rand(k) * 0.57, () => {
      p.box(-37, -6, 82, 42, "#c9854c", 1, "#613a3d", 0.9);
      p.box(-24, 29, 53, 22, "#c5925e");
      for (const a of [-9, 11]) p.box(a, 34, 8, 11, "#422537");
      p.box(-43, 30, 91, 5, "#f4b154");
      p.box(-14, -4, 18, 24, "#513242");
      p.box(-27, 50, 62, 4, gold);
      for (const a of [-30, 28]) p.box(a, 8, 9, 13, "#563548");
      p.fade(n, () => p.glow(0, 19, 43, "#ffba3a", 0.8));
    });
    if (k % 2 === 0) cypress(p, x + 35, 48, 122 * rand(k + 51) + 27);
  }
  p.path("M-1000 0V75Q-350 39 61 74T1100 62V0Z", p.v(0, 86, "#bd7133", "#ffda76", "#eab355"));
  p.path("M-800 52Q-329 61 27 59T891 52", null, "#a4d5b9", 5);
  for (let i = -5; i < 6; i++) {
    const k = (travel * 0.5) / 156,
      j = i + Math.floor(k);
    const x = (i - frac(k)) * 156;
    if (j % 3 !== 0) cypress(p, x, 29, 109 + rand(j + 225) * 83);
    p.oval(x + 60, 26, 81, 18, "#967039");
  }
  p.fade(n * 0.77, () => p.box(-1300, -20, 2600, 415, p.v(15, 393, "#0b1831", "#21315a", "#39416900")));
}
export function road(p: Pen, f: Frame, travel: number) {
  const n = night(f);
  p.box(-1200, -1300, 2400, 1344, p.v(-254, 43, "#712d32", "#a44c30", "#e78c3f", "#bc693a", "#fac262", "#f1b458"));
  for (let j = -17; j <= 17; j++) {
    const a = travel / 48,
      x = (j - frac(a)) * 48,
      i = j + Math.floor(a);
    for (let k = 0; k < 8; k++) {
      const q = rand(i * 14 + k),
        y = 41 - rand(i * 31 + k) * 352;
      p.oval(x + 41 * q, y, 2 + rand(i + k) * 12, 0.5 + q, k % 2 ? "#ffc45c65" : "#4223364d");
    }
    const h = 10 + 12 * rand(i);
    for (let k = -2; k < 3; k++)
      p.poly(
        [
          [x, 36],
          [x + 5 * k, 35 + h * rand(k + i)],
          [x + 4, 36],
        ],
        k % 2 ? "#916525" : "#bd8031",
      );
  }
  for (let i = 0; i < 2; i++) {
    const y = -73 - i * 39;
    p.line(-1100, y, 1120, y, "#6e29274a", 4.1);
    p.line(-1100, y - 3, 1120, y - 3, "#ffc86842", 1.8);
  }
  p.fade(n * 0.77, () => p.box(-1100, -1200, 2200, 1244, p.v(-167, 45, "#071128", "#3c2c54", "#65456a")));
}
export function dust(p: Pen, x: number, y: number, t: number, v: number) {
  p.fade(v, () => {
    for (let i = 0; i < 25; i++) {
      const u = frac(rand(i) + t * 1.72);
      p.fade(0.55 * (1 - u), () =>
        p.oval(x - 26 - 135 * u + rand(i + 10) * 50, y + 5 + u * rand(i + 3) * 54, 3 + u * 19, 3 + u * 12, "#ffc577"),
      );
    }
  });
}
