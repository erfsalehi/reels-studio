import type { Frame } from "./clock";
import { Pen, ink, gold, steam, type Pt, type Color } from "./pen";
import { pin, shot } from "./place";
import { frac, rand } from "./math";
const { sin, cos, PI } = Math;

// Left circuit recirculates through the bed. The spring passes down the
// opposite side of the metal plate. No segment is shared between fluids.
export const hotSide: Pt[] = [
  [338, 1],
  [338, -85],
  [215, -85],
  [215, -146],
  [278, -146],
  [278, -211],
  [403, -211],
];
export const bedSide: Pt[] = [
  [181, -147],
  [181, -85],
  [119, -85],
  [119, -122],
  [-227, -122],
  [-227, -147],
  [181, -147],
];

function pipe(p: Pen, pts: Pt[], t: number, fluid: Color, fill: number) {
  const pipe = new Path2D();
  pipe.moveTo(...pts[0]);
  let len = 0;
  pts.slice(1).forEach(([x, y], i) => {
    pipe.lineTo(x, y);
    len += Math.hypot(x - pts[i][0], y - pts[i][1]);
  });
  const c = p.c;
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  p.shade(pipe, null, "#311b2a", 14);
  p.shade(pipe, null, "#cf7941", 11.6);
  p.shade(pipe, null, "#542d32", 9.6);
  p.shade(pipe, null, "#132a3b", 8.4);
  if (fill > 0) {
    c.setLineDash([fill * len, len + 12]);
    p.shade(pipe, null, fluid, 7.7);
    p.shade(pipe, null, "#fff4c648", 2);
    c.setLineDash([]);
    // A single phase follows the entire line, so bends don't duplicate markers.
    let remaining = frac(t * 0.92) * 39,
      travel = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i - 1],
        [x1, y1] = pts[i],
        d = Math.hypot(x1 - x, y1 - y);
      while (remaining < d) {
        if (travel + remaining < len * fill) {
          const a = Math.atan2(y1 - y, x1 - x);
          p.group(x + cos(a) * remaining, y + sin(a) * remaining, a, 1, () => {
            p.path("M-3 -2.4L1.4 0 -3 2.4", null, "#fffecc", 1.5);
          });
        }
        remaining += 39;
      }
      remaining -= d;
      travel += d;
    }
  }
  c.restore();
}
export function thermal(p: Pen, f: Frame) {
  const { t } = f;
  const install = shot(f, "pipes", 0.008, 0.164),
    cold = shot(f, "pipes", 0.399, 0.543);
  const energy = shot(f, "pipes", 0.575, 0.744);
  if (install > 0)
    p.fade(install, () => {
      p.box(143, -168, 110, 103, "#1d1629", 12, ink, 2);
      p.box(145, -165, 105, 100, p.h(145, 250, "#45727a", "#173246", "#2e5261"), 10, "#edc586", 2);
      p.box(159, -156, 78, 82, "#0f2333", 6, "#85a19f", 1.5);
      for (const x of [153, 243])
        for (let i = 0; i < 5; i++) {
          const y = -78 - 18 * i;
          p.oval(x, y, 3.8, 3.8, gold, ink, 1.3);
          p.line(x - 1, y - 1, x + 1, y + 1, ink, 1.1);
        }
      for (let i = 0; i < 3; i++) {
        const x = 191 + i * 6;
        p.box(x, -151, 5, 72, p.h(x, x + 5, "#798597", "#fff5d6", "#739ca3"), 1, "#112136", 0.8);
      }
      for (const x of [168, 226]) {
        p.box(x - 3.5, -150, 7, 69, x < 190 ? "#0c8ab9" : "#d15a35", 3);
        for (let j = 0; j < 7; j++) p.line(x - 2, -89 - 8 * j, x + 2, -86 - 8 * j, "#ffeca68a", 1);
      }
      p.path("M277 -205Q317 -199 339 -208T446 -205L477 -231H296Z", p.v(-234, -207, "#28334b", "#4caeb9"), "#452e3a", 2);
      pipe(p, hotSide, t, p.v(-176, -98, "#b64f35", "#fa652f", "#ffbd44"), shot(f, "pipes", 0.065, 0.44));
      p.fade(cold, () => {
        const heatColor = (r: number, g: number, b: number) =>
          `rgb(${Math.round(39 + (r - 39) * energy)},${Math.round(200 + (g - 200) * energy)},${Math.round(231 + (b - 231) * energy)})`;
        const fluid = p.v(-147, -122, "#2ab7e1", "#58e4e6", heatColor(243, 144, 43), heatColor(255, 191, 66));
        pipe(p, bedSide, t, fluid, 1);
        p.fade(energy, () => {
          p.glow(198, -113, 53, "#f27532", 0.35);
          for (let i = 0; i < 4; i++) {
            const y = -94 - 13 * i,
              x = 210 - frac(t * 0.83 + i * 0.2) * 22;
            p.path(`M${x + 4} ${y - 3}l-4 3 4 3`, null, "#ac401f", 3.7);
            p.path(`M${x + 4} ${y - 3}l-4 3 4 3`, null, "#ffeb8a", 1.9);
          }
          for (let j = 0; j < 8; j++) {
            const x = j * 42 - 208;
            p.glow(x, -110, 33, "#ff962d", 0.34);
          }
        });
      });
    });
  p.oval(340, -1, 88, 21, "#2a2a3d", ink, 3);
  p.oval(340, 4, 80, 14, p.v(-8, 17, "#13838f", "#50f2d6", "#85e4cd"), "#ecf9e3", 1.9);
  for (let i = 0; i < 21; i++) {
    const a = (2 * PI * i) / 21,
      x = 340 + cos(a) * 83,
      y = 4 + sin(a) * 16;
    p.oval(
      x,
      y,
      8 + rand(i) * 6,
      6 + rand(i + 9) * 7,
      p.v(y - 9, y + 8, "#392b3a", "#776777", "#a89686"),
      ink,
      1,
      rand(i),
    );
    if (i > 10) p.oval(x - 2, y + 7, 7, 2.4, "#dff4ff");
  }
  p.glow(350, 12, 107, "#63fdff", 0.36);
  for (let i = 0; i < 10; i++) {
    const a = frac(t * 0.67 + rand(i + 12)),
      x = 284 + rand(i + 3) * 108,
      y = 1 + rand(31 + i) * 6;
    p.fade(1 - a, () => p.oval(x, y, 2 + a * 10, 1 + a * 1.7, "#0000", "#fffcc9", 0.8));
  }
  for (let j = 0; j < 9; j++) {
    const v = frac(t * 0.45 + rand(j));
    p.fade(sin(PI * v), () =>
      p.oval(289 + j * 12 + sin(5 * v + j) * 7, 8 + v * 65, 6 + 14 * v, 10 + 19 * v, "#f4fcff4f"),
    );
  }
  steam(p, 342, 17, t * 0.68, 44, 86, "#e1fffba0");
  pin(p, f, "spring", 342, 11);
  pin(p, f, "pipes", 198, -89);
}
