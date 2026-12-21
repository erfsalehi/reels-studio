import { Pen, ink, gold, type Pt } from "./pen";
import { mix, rand, frac, ramp, type Frame } from "./clock";

export function night(f: Frame) {
  if (f.scene !== "ice") return 0;
  const { phase: b } = f;
  return ramp(b("melt"), 0.82, 1) - ramp(b("wall"), 0, 0.25) + ramp(b("layers"), 0, 0.17) * (1 - ramp(b("layers"), 0.47, 0.72));
}
// The mountains, old city and foreground travel at independent depths.
export function sky(p: Pen, f: Frame) {
  const n = night(f),
    { t, cam } = f;
  p.box(-540, -960, 1080, 1920, p.v(845, -100, "#167eae", "#60c2ca", "#ffd58a", "#ff9c5e"));
  p.fade(n, () => {
    p.box(-540, -960, 1080, 1920, p.v(850, -120, "#090e38", "#16346d", "#546397"));
    for (let i = 0; i < 190; i++)
      p.fade(0.65 + 0.32 * Math.sin(i + t * 2), () => p.star(-540 + 1080 * rand(i), rand(i + 9) * 880, i % 5 ? 2 : 6, "#ffefd2"));
  });
  const sx = 304 - cam.x * 0.19,
    sy = 527 - cam.y * 0.24;
  p.glow(sx, sy, 450, n > 0.55 ? "#a8f4ff" : "#fff7b2", 0.7);
  p.oval(sx, sy, 86, 86, "#fff8cd");
  if (n > 0.4) p.oval(sx - 26, sy + 19, 73, 71, "#192e60");
  for (let i = 0; i < 12; i++) {
    const x = frac(rand(i) + t * 0.008) * 1620 - 810 - cam.x * 0.12,
      y = rand(i + 129) * 510 + 234 - cam.y * 0.22;
    p.fade(0.23, () => p.path(`M${x} ${y}q60 3 98 18q56 23 90 10l92 -6l-74 -1l48 -7Z`, "#ffffed"));
  }
  for (let i = 0; i < 2; i++) {
    p.group(-cam.x * (0.13 + i * 0.08), -cam.y * 0.4, 0, 1, () => {
      const pts: Pt[] = [[-1000, -650]];
      for (let j = 0; j <= 60; j++) pts.push([j * 32 - 950, 122 - i * 57 + Math.sin(j * 0.47 + i) * 68 + rand(j + i * 100) * 36]);
      pts.push([990, -650]);
      p.poly(pts, i ? "#a36068" : "#c88a7c");
      for (let j = 1; j < 60; j++) {
        const [x, y] = pts[j];
        p.poly([[x, y], pts[j + 1], [x - 24, y - 47 - rand(j) * 54]], "#ffcc832f");
      }
    });
  }
  p.fade(n * 0.77, () => p.box(-540, -960, 1080, 1125 - cam.y * 0.4, "#181847"));
  for (let i = 0; i < 4; i++) {
    let x = frac(t * 0.09) * 1500 - 755 + i * 35,
      y = 385 - cam.y * 0.35 + i * 14 + Math.sin(t * 2 + i) * 6,
      h = Math.sin(9 * t + i) * 8;
    p.path(`M${x - 12} ${y + h} q9 0 12 ${-h} q5 ${h} 12 ${h}`, null, "#5d3942", 2);
  }
}
export function cypress(p: Pen, x: number, y: number, h: number) {
  p.box(x - h * 0.017, y, h * 0.036, h * 0.37, "#753c37");
  p.group(x, y, 0, h / 100, () => {
    p.path("M0 100 Q-25 16 -1 14 Q24 17 0 100", p.h(-10, 10, "#083741", "#0b5b59", "#769145"), "#263338", 0.75);
    for (let i = 0; i < 36; i++) {
      const u = rand(i),
        a = (rand(i + 71) - 0.47) * 15 * (1 - u * 0.84);
      p.line(a, 19 + u * 70, a + 1, 22 + u * 70, i % 2 ? "#ffcd681f" : "#13183722", 1.3);
    }
  });
}
export function town(p: Pen, f: Frame) {
  const floor = f.scene === "water" ? -100 : 0;
  const scale = Math.pow(f.cam.w / 600, 0.35);
  const n = night(f);
  for (let i = -12; i <= 12; i++) {
    const h = 55 + rand(i + 55) * 95,
      y = floor + h * scale,
      x = i * 100 * scale;
    if (i % 3 === 0) cypress(p, x - 70, floor, 207 * scale);
    p.group(x, floor, 0, scale, () => {
      const domed = i % 3 === 1 || i === -3;
      if (domed) {
        p.path(
          `M-62 ${h - 4}q-1 48 62 77 q64 -29 62 -77`,
          p.h(-57, 58, "#174854", "#1a9393", "#8bddd0", "#fed989"),
          "#8b5350",
          2,
        );
        p.line(0, h + 71, 0, h + 94, "#9f5639", 2);
        p.oval(0, h + 84, 4, 4, gold);
        for (let j = -3; j <= 3; j++) p.path(`M0 ${h + 72} Q${j * 19} ${h + 30} ${j * 18} ${h}`, null, "#fdc77872", 1.5);
      }
      if (i % 4 === 0) {
        p.box(-16, h - 20, 48, 118, "#c3774b");
        p.box(18, h, 14, 100, "#ffce87");
        p.box(-21, h + 92, 58, 8, "#ffcb7c");
        for (let j = 0; j < 3; j++) p.box(-13 + j * 10, h + 42, 6, 46, "#6e3c3a", 3);
      }
      p.box(-62, -460, 129, 460 + h, p.h(-62, 73, "#a55949", "#d68351", "#ffcd7c"), 3);
      p.box(-66, h - 4, 136, 8, "#ffd78a", 2);
      p.box(-60, h - 11, 126, 6, "#66374069");
      for (let j = -1; j < 2; j++) {
        p.box(j * 31 - 11, h - 64, 21, 46, n > 0.6 ? "#fda752" : "#934741", 10);
        p.box(j * 31 - 11, h - 67, 21, 21, n > 0.6 ? gold : "#934741");
      }
      p.flecks(-58, 0, 112, h, 24, 3);
    });
  }
  p.box(-2400, -1800, 4800, 1800 + floor, p.v(floor, floor - 200, "#f69d59", "#a55949"));
  p.fade(1 - n, () => p.box(-2400, -1800, 4800, 3900, "#ffba762a"));
  p.fade(n, () => p.box(-2400, -1800, 4800, 3900, p.v(10, 340, "#111d59dc", "#111d59c0", "#111d5900")));
}
export function earth(p: Pen, level: number, f: Frame) {
  const base = f.scene === "water" ? -100 : 0;
  p.box(-2500, -1950, 5000, 1950 + level, p.v(level, base - 440, "#bc6443", "#71374a", "#442441", "#201d37"));
  for (let j = 0; j < 5; j++) {
    const pts: Pt[] = [];
    for (let i = 0; i < 50; i++)
      pts.push([-1300 + i * 54, level - 29 - 85 * j + rand(i + j * 34) * 13 + 12 * Math.sin(i * 0.7 + j)]);
    p.poly([...pts, ...pts.reverse().map(([x, y]): Pt => [x, y - 8 - rand(x) * 21])], "#32133939");
  }
  for (let i = 0; i < 1100; i++) {
    const x = rand(i) * 2450 - 1225;
    if (Math.abs(x - f.cam.x) > f.cam.w * 0.55) continue;
    const y = level - 12 - rand(i + 700) * 1030,
      r = 1 + rand(33 + i) ** 3 * 8;
    p.oval(x, y, r, r * 0.65, i % 3 ? "#ffb66655" : "#3f192e85", "#190f2428", 1, i);
    if (i % 3 === 0) p.line(x - 2, y + r * 0.47, x + 2, y + r * 0.36, "#ffdea457", 0.9);
  }
  const edge = f.scene === "water" ? 454 : -2000;
  p.box(edge, level - 12, 2000 - edge, 13, p.v(level - 12, level, "#9b4c39", "#fba750", "#ffdf97"));
}
export function masonry(p: Pen, x: number, y: number, w: number, h: number, unit = 15) {
  if (h <= 0) return;
  p.box(x, y, w, h, p.h(x, x + w, "#9a4935", "#df864b", "#edac5e", "#be613e"), 1, "#613340", 2);
  for (let j = 0; j < h / unit; j++) {
    const yy = y + j * unit;
    p.line(x, yy, x + w, yy, "#7f372e81", 1.3);
    p.line(x, yy + 1, x + w, yy + 1, "#ffc77491", 1);
    for (let u = x + (j % 2 ? unit : unit * 0.25); u < x + w; u += 2.1 * unit)
      p.line(u, yy, u, Math.min(yy + unit, y + h), "#8c423873", 1);
  }
  p.flecks(x, y, w, h, Math.min(230, (w * h) / 62), 1.6);
  p.line(x + 1, y + h, x + w - 1, y + h, "#ffe4a3", 2);
}
export function tiles(p: Pen, x: number, y: number, w: number, h: number) {
  p.box(x, y, w, h, "#0a6e78", 1, "#49273a", 1);
  for (let i = 0; i < Math.floor(w / h); i++) {
    const xx = x + (i + 0.5) * h;
    p.star(xx, y + h / 2, h * 0.48, i % 2 ? "#192f52" : "#29b2af", 8);
    p.star(xx, y + h / 2, h * 0.27, gold, i % 2 ? 4 : 6);
    p.oval(xx, y + h / 2, h * 0.08, h * 0.08, "#f16632");
  }
  p.line(x, y + h - 1, x + w, y + h - 1, "#fed889", 1);
}
