import { Pen, type Pt, ink, gold } from "./pen";
import { mix, ramp, frac, rand, tau } from "./math";
import type { Frame } from "./clock";
const { sin, cos } = Math;
export type SkyMode = "coast" | "spring" | "canyon" | "frost" | "dawn";
const horizons = {
  coast: ["#2374a4", "#7bcacf", "#ffe3ae", "#ffad78"],
  spring: ["#2a779d", "#5cb9bf", "#fce2a8", "#ffb175"],
  canyon: ["#495195", "#ee8f75", "#ffda88", "#e88b64"],
  frost: ["#4c70a3", "#a0c9df", "#ffe6cd", "#ffc4a0"],
  dawn: ["#49497b", "#b46777", "#ffb467", "#fcdf9c"],
};
export function horizon(p: Pen, f: Frame, mode: SkyMode, n = 0) {
  const { t, cam } = f;
  p.box(-550, -970, 1100, 1940, p.v(910, 25, ...horizons[mode]));
  p.fade(n, () => {
    p.box(-550, -970, 1100, 1940, p.v(946, -136, "#080f2b", "#11214a", "#243b65", "#306072"));
    for (let i = 0; i < 228; i++) {
      const x = frac(rand(i) - cam.x * 0.0001) * 1080 - 540,
        y = rand(i + 426) * 1090 - 56;
      p.fade(0.58 + 0.26 * sin(t * 3 + i), () => {
        if (i % 8 === 0) p.star(x, y, 3.8 + 2 * sin(t * 2 + i), "#fdf7d4");
        else p.oval(x, y, 1.3, 1.3, "#f8f6df");
      });
    }
  });
  const moon = mode === "coast" ? -1 : 1,
    sx = moon * 324 - cam.x * 0.124,
    sy = 491 - cam.y * 0.3 + 33 * n;
  p.fade(1 - n, () => {
    p.glow(sx, sy, 458, "#ffca60", 0.61);
    p.glow(sx, sy, 180, "#fff190", 0.63);
    p.oval(sx, sy, 73, 73, "#fff6ca");
  });
  p.fade(n, () => {
    p.glow(sx, sy, 208, "#99ceff", 0.45);
    p.oval(sx, sy, 62, 62, "#ffeece");
    p.oval(sx - 21, sy + 19, 53, 53, "#213a61");
  });
  for (let i = 0; i < 13; i++) {
    const x = frac(rand(i + 6) * 3 + 0.011 * t - cam.x * 0.00014) * 1940 - 967,
      y = 241 + rand(i + 111) * 524 - cam.y * 0.29;
    p.group(x, y, 0.035 * sin(i), 0.6 + rand(i + 3), () =>
      p.fade(0.16 + rand(i) * 0.27, () => {
        p.path(
          "M-204 0 Q-173 8 -101 12 Q-90 37 -41 31 Q5 89 65 34 Q127 38 139 16 Q170 12 229 4Q116 -6 15 0Z",
          p.v(0, 51, "#fac4a725", n > 0.5 ? "#c3c2db88" : "#fff7dd"),
        );
      }),
    );
  }
  for (let layer = 0; layer < 3; layer++) {
    const off = layer * 0.07 + 0.12,
      dy = cam.y * (0.3 + layer * 0.095),
      x0 = cam.x * off;
    const pts: Pt[] = [];
    for (let j = -38; j <= 38; j++) {
      const x = j * 26;
      const h = mode === "coast" ? 104 : 286;
      const peak = h * (0.63 + 0.39 * cos(j * 0.32 + layer * 7) + 0.13 * sin(j * 0.92) + rand(j + layer * 77) * 0.17);
      pts.push([x - x0, peak - layer * 52 - dy]);
    }
    const hot =
      mode === "frost"
        ? ["#879bbc", "#607da0", "#37617f"]
        : mode === "spring"
          ? ["#8b9895", "#567880", "#285367"]
          : ["#b77877", "#9c5361", "#643857"];
    p.poly([...pts, [1300, -1080], [-1300, -1080]], p.v(325 - dy, -310 - dy, hot[layer], "#163758"));
    if (mode === "frost")
      for (let j = 1; j < pts.length; j++) {
        const [a, b] = pts[j];
        p.poly([[a, b], pts[j - 1], [a - 13, b - 37 - rand(j) * 74]], "#f2f3ffac");
      }
    p.fade(n * 0.84, () => p.poly([...pts, [1300, -1080], [-1300, -1080]], ["#17294f", "#102242", "#0b1936"][layer]));
  }
  for (let j = 0; j < 5; j++) {
    const x = frac(t * 0.039 + 0.13) * 1630 - 750 + j * 37,
      y = 374 - cam.y * 0.33 + 23 * sin(j * 0.94) + 15 * cos(t * 1.6 + j);
    const a = sin(9 * t + j) * 9;
    p.path(`M${x - 13} ${y + a}q7 1 13 ${-a} q7 ${a} 13 ${a}`, null, n > 0.4 ? "#a5bacd" : "#613548", 2.5);
  }
}
// Stone strata and inclusions are fixed to the world, not screen coordinates.
export function bank(p: Pen, f: Frame, top: number, style: "rock" | "sand" | "snow" = "rock") {
  const { x, y, w } = f.cam,
    L = x - w * 0.53,
    R = x + w * 0.53;
  const bg =
    style === "rock"
      ? ["#4a4657", "#312f46", "#1c2035", "#0e1728"]
      : style === "sand"
        ? ["#a76544", "#683937", "#3b2641", "#20192b"]
        : ["#715651", "#4e3642", "#32253c", "#1a1831"];
  p.box(L, top - 3000, R - L, 3000, p.v(top, top - 760, ...bg));
  for (let k = 0; k < 12; k++) {
    const h = top - k * 123 - 23;
    if (h > y + w + 154 || h < y - w - 132) continue;
    const pts: Pt[] = [];
    for (let i = Math.floor(L / 58); i <= Math.ceil(R / 58); i++)
      pts.push([i * 58, h - 11 * sin(0.4 * i + k * 1.6) - rand(i + k * 32) * 14]);
    p.poly(
      [...pts, ...pts.reverse().map(([cx, cy]): Pt => [cx, cy - 31 - 13 * sin(cx * 0.031)])],
      k % 2 ? "#de926e0f" : "#070f222a",
    );
  }
  for (let j = 0; j < 840; j++) {
    const a = rand(j) * 2640 - 1320,
      b = top - 8 - rand(j + 316) * 1240;
    if (a < L || a > R || b > y + w || b < y - w) continue;
    const r = 0.8 + rand(j + 147) ** 4 * 13;
    p.poly(
      [
        [a - r, b],
        [a - r * 0.35, b + r * 0.6],
        [a + r, b + r * 0.1],
        [a + r * 0.6, b - r * 0.5],
        [a, b - r * 0.66],
      ],
      j % 3 ? "#ffdea11e" : "#140d2388",
      "#13132940",
      0.9,
    );
    if (r > 4) p.line(a - r, b, a - r * 0.35, b + r * 0.55, "#ffd5a530", 1.3);
  }
  p.box(
    L,
    top - 13,
    R - L,
    13,
    p.v(top - 13, top, style === "snow" ? "#557294" : "#50282b", style === "snow" ? "#ebfafd" : "#d68449"),
  );
}
export function fir(p: Pen, x: number, y: number, h: number, snow = false, night = false) {
  p.group(x, y, 0, h / 128, () => {
    p.box(-4, 0, 8, 90, "#512f32");
    for (let i = 0; i < 6; i++) {
      const a = 12 + i * 16,
        r = 31 - i * 3.8;
      p.poly(
        [
          [-r, a],
          [0, a + 48],
          [r, a],
          [6, a + 6],
          [0, a - 1],
          [-9, a + 5],
        ],
        night ? "#0f2335" : p.h(-r, r, "#142c3c", "#185356", "#45917b"),
        "#142232",
        1,
      );
      if (snow)
        p.poly(
          [
            [-r, a],
            [0, a + 48],
            [r * 0.89, a + 5],
            [r * 0.33, a + 16],
            [r * 0.15, a + 14],
            [-4, a + 24],
          ],
          night ? "#677a96" : "#d7f0f3",
        );
    }
  });
}
export function tree(p: Pen, x: number, y: number, h: number, t: number, warm = false) {
  p.group(x, y, 0, h / 140, () => {
    p.path("M-9 0L-3 72L-23 96L-1 80L9 114L6 66L34 85L6 51L9 0Z", "#512c35");
    for (let i = 0; i < 56; i++) {
      const u = (i + 1) / 56,
        X = (rand(i) - 0.5) * 82 * (0.9 - u * 0.45) + sin(t * 1.8 + i) * 1.3,
        Y = u * 59 + 65 + rand(i + 1) * 9,
        r = 7 + rand(i + 8) * 12;
      p.oval(
        X,
        Y,
        r,
        r * 0.79,
        warm
          ? ["#813834", "#b94a28", "#d7722d", "#e69030", "#ffbf50"][Math.floor(u * 4.99)]
          : ["#153740", "#125352", "#27715b", "#40935e", "#78a955"][Math.floor(u * 4.99)],
      );
    }
  });
}
export function skyline(p: Pen, f: Frame, y: number, n: number) {
  for (let j = -14; j <= 14; j++) {
    const x = j * 92 - f.cam.x * 0.58,
      h = 62 + rand(j + 80) * 133;
    if (Math.abs(x) > 1000) continue;
    p.group(x, y, 0, 1, () => {
      p.box(-54, -420, 105, 420 + h, p.h(-54, 51, "#9f5943", "#f3ac67"));
      if (j % 3 === 0) p.path(`M-44 ${h}q5 38 46 64q40 -22 44 -64`, p.h(-41, 45, "#155268", "#61bbb0", "#f1d385"));
      p.box(-58, h - 4, 115, 8, "#ffdb8d", 1);
      for (let i = -1; i < 2; i++) p.box(i * 29 - 8, h - 58, 17, 39, "#763e43", 8);
      p.fade(n, () => {
        p.box(-54, -420, 105, 420 + h, "#102549cc");
        for (let i = -1; i < 2; i++) if ((j + i) % 2) p.box(i * 29 - 8, h - 58, 17, 39, "#f39e5a", 8);
      });
    });
  }
}
export function river(p: Pen, f: Frame, level: number, n = 0, front = false) {
  const { x, y, w } = f.cam,
    t = f.t,
    L = x - w * 0.55;
  const path = new Path2D();
  path.moveTo(L, y - w - 600);
  const wave = (x: number) => level + 2 * sin(x * 0.047 + t * 3) + 1.2 * sin(x * 0.086 - t * 5);
  for (let i = Math.floor(L / 6); i <= Math.ceil((x + w * 0.57) / 6); i++) path.lineTo(i * 6, wave(i * 6));
  path.lineTo(x + w * 0.6, y - w - 600);
  path.closePath();
  const grad = p.v(level, level - 397, n > 0.5 ? "#33748d" : "#2fa9ad", "#155479", "#092644", "#07132c");
  p.fade(front ? 0.48 : 0.98, () => p.shade(path, grad));
  p.shade(path, null, "#abfff1bf", 1.7);
  for (let i = 0; i < 155; i++) {
    const xx = frac(rand(i + 53) + t * 0.03) * 2300 - 1150;
    if (Math.abs(xx - x) > 0.59 * w) continue;
    const yy = wave(xx) - 1 - rand(i) ** 2 * 210;
    p.line(xx, yy, xx + 4 + rand(i + 1) * 35, yy + sin(t + i) * 1.5, i % 4 ? "#8af9ff60" : "#f2ffe397", 0.6 + rand(i));
  }
  for (let i = 0; i < 11; i++) {
    let k = frac(0.036 * t + rand(7 + i)),
      xx = rand(436 + i) * 1470 - 746 + 54 * sin(t * 0.4 + i);
    const yy = level - 57 - rand(i + 98) * 416 + 9 * cos(t * 0.88 + i);
    if (Math.abs(x - xx) > 0.55 * w) continue;
    p.group(
      xx,
      yy,
      0,
      (cos(t * 0.4 + i) > 0 ? 1 : -1) * (0.5 + rand(i)),
      () => {
        p.poly(
          [
            [-4, 0],
            [-16, 6 + sin(t * 12) * 3],
            [-16, -5],
          ],
          "#052b45",
        );
        p.oval(1, 0, 11, 5, "#0a3854");
        p.oval(8, 1, 1.2, 1.2, "#b2d8d1");
        p.oval(14, 7 + k * 34, 1.3, 1.4, "#85f6ff63");
      },
      0.6 + rand(i),
    );
  }
}
