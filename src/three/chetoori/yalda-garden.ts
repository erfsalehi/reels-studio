import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold } from "./pen";
import { pin, range, shot } from "./place";
import { melon } from "./yalda-room";
const { sin, cos, PI } = Math;

function leaf(p: Pen, x: number, y: number, a: number, k: number) {
  if (k <= 0) return;
  p.group(x, y, a, k, () => {
    p.path(
      "M0 0Q1 8 6 10L7 7Q10 13 14 12L15 10 21 10Q19 3 12 1L14 -2 Q4 -3 0 0",
      p.grad(7, 12, 11, -2, "#b7d845", "#388843", "#115941"),
      "#173e33",
      1,
    );
    p.line(0, 0, 17, 8, "#ddf18a", 0.8);
    for (let i = 1; i < 4; i++) p.line(i * 4, i * 1.9, 5 * i, 3 + 2 * i, "#ccda7677", 0.7);
  });
}
function blossom(p: Pen, x: number, y: number, k: number, t: number) {
  if (k <= 0) return;
  p.group(x, y, 0.06 * sin(3 * t), k, () => {
    p.glow(0, 0, 24, "#ffdf5b", 0.45);
    for (let i = 0; i < 5; i++) {
      p.group(0, 0, (tau * i) / 5, 1, () => {
        p.path(
          "M0 0Q-12 8 -6 15Q-2 17 0 14Q6 18 7 11Q8 6 0 0",
          p.v(0, 16, "#ff7c15", "#ffd12b", "#fff87d"),
          "#a95720",
          0.75,
        );
        p.path("M0 2L-2 11M1 4L4 10", null, "#ffad38", 0.8);
      });
    }
    p.oval(0, 0, 5.3, 5.3, "#a34c1e", "#fee490", 1);
    for (let i = 0; i < 9; i++) p.oval(3.2 * cos(i * 2.7), 3.2 * sin(i * 2.7), 1.2, 1.15, i % 2 ? gold : "#ff991a");
    p.star(0, 0, 2.4, "#fff9a6");
  });
}

export function tip(u: number) {
  const k = ramp(u, 0.612, 0.732);
  const reach = range(u, 0.331, 0.478, 0.763, 0.854);
  return {
    x: mix(-116, -35, k) + 30 * (1 - reach),
    y: -40 + 23 * sin(PI * k) + 161 * (1 - reach) + 1.4 * sin(u * 138),
    reach,
  };
}
function brush(p: Pen, f: Frame) {
  const { x, y, reach } = tip(f.u);
  if (!reach) return;
  const pollen = range(f.u, 0.49, 0.56, 0.737, 0.779);
  p.group(x, y, -0.6 + 0.065 * sin(f.u * 56), 1, () => {
    p.path("M-8 54L-4 86 8 113 31 109 26 74 9 50Z", "#efa268", ink, 1.5);
    p.path("M4 75 L38 68 170 273 78 286Z", p.h(5, 43, "#704638", "#bb6a38", "#673b31"), ink, 2);
    p.line(10, 78, 38, 72, gold, 2);
    for (let i = 0; i < 3; i++) {
      p.oval(3, 62 - 6 * i, 7.6, 4.7, "#ffb170", ink, 1, -0.38);
    }
    p.box(-2.2, 17, 4.4, 71, p.h(-2, 2, "#733728", "#ffb14f", "#b95525"), 2, ink, 0.9);
    p.path(
      "M-4 49 Q-14 58 -8 68 L-4 74 Q0 76 1 71 L-2 63 Q5 56 5 52 Q4 47 -4 49Z",
      p.h(-8, 3, "#dc784e", "#ffca85"),
      ink,
      1.1,
    );
    p.oval(1, 52, 2.5, 2, "#ffddac");
    p.path("M-4 14Q-6 7 0 -1Q6 7 4 14Z", p.v(-1, 15, "#fbd790", "#a96a41", "#4d2e2c"), ink, 0.82);
    p.box(-4, 12, 8, 11, p.h(-4, 4, "#538990", "#f0f3db", "#598495"), 1, ink, 0.9);
    p.fade(pollen, () => p.oval(0, 2, 2.6, 3, "#ffcd1b"));
  });
  const dust = range(f.u, 0.488, 0.54, 0.633, 0.677) + range(f.u, 0.72, 0.743, 0.779, 0.835);
  const cx = f.u < 0.7 ? -116 : -35;
  p.fade(dust, () => {
    for (let i = 0; i < 20; i++) {
      const v = frac(f.t * 1.17 + rand(i));
      p.oval(cx + (rand(i + 7) - 0.5) * 29 * v, -41 + 17 * v + sin(i) * 3, 0.88, 0.79, "#fff981");
    }
  });
}

export function garden(p: Pen, f: Frame) {
  const { phase: b, t } = f,
    sow = b("soil"),
    pollen = b("flower"),
    end = b("finish");
  const flowers = ramp(sow, 0.634, 0.774);
  const fruit = ramp(pollen, 0.778, 1);
  p.box(-268, -111, 362, 26, p.v(-111, -85, "#522b28", "#b46d3b"), 1, ink, 2);
  for (let i = 0; i < 12; i++) p.box(-265 + i * 30, -110, 29, 14, "#7f4729", 1, "#422331", 1);
  p.box(-229, -100, 291, 17, p.v(-100, -83, "#492031", "#87442e"), 3, ink);
  p.flecks(-221, -97, 272, 14, 132, 2);
  for (let i = 0; i < 8; i++) {
    const x = -211 + i * 35,
      phase = rand(i) * 0.1,
      grow = ramp(sow, 0.32 + phase, 0.604 + phase);
    p.fade(ramp(sow, 0.24, 0.31), () => {
      p.fade(1 - grow * 0.88, () => p.oval(x, -89, 3, 1.7, "#ffcf8d", "#331a29", 0.72, -0.3));
      if (!grow) return;
      p.group(x, -89, 0, grow * (0.8 + phase * 2), () => {
        p.path("M0 7Q-2 2 0 0Q-1 -2 1 -3T0 -10M0 -5Q-4 -4 -6 -8M1 -3Q4 -2 5 -6M0 -8L4 -10", null, "#f1bc86", 0.64);
      });
    });
    if (!grow) continue;
    const h = (33 + rand(i + 3) * 17) * grow;
    p.group(x, -84, 0.036 * sin(2 * t + i), 1, () => {
      p.path(`M0 0 q-6 ${h * 0.4} 0 ${h * 0.71} t5 ${h * 0.29}`, null, "#12432e", 2.5);
      leaf(p, 3, h - 0.8, -0.25, grow * 0.88);
      leaf(p, 0, h * 0.65, 2.34, grow * 0.86);
      leaf(p, -2, h * 0.33, -0.4, grow * 0.84);
    });
  }
  const creep = ramp(sow, 0.46, 0.696);
  p.group(-197, -81, 0, 1, () => {
    p.c.save();
    p.c.setLineDash([251 * creep, 305]);
    if (creep > 0) p.path("M0 0Q15 12 36 7T82 5 T133 5 T180 4T239 5", null, "#98b73a", 3.1);
    p.c.restore();
    for (let i = 0; i < 5; i++) {
      const v = ramp(creep, i * 0.17, i * 0.17 + 0.31);
      if (v > 0)
        p.group(22 + 41 * i, 5, 0, v, () =>
          p.path("M0 0Q6 1 6 10C5 32 28 16 19 10C12 6 10 16 16 15", null, "#89ae33", 1.9),
        );
    }
  });
  if (flowers > 0)
    for (const x of [-116, -35]) {
      const second = x === -35;
      p.group(x, -79, 0, flowers, () => {
        p.path("M0 0Q10 21 0 38", null, "#204323", 4);
        p.path("M0 0Q10 21 0 38", null, "#99c32f", 2.2);
        leaf(p, 3, 8, 2, 0.8);
        if (second) p.oval(0, 30, 4, 6, "#85c635", "#18502b", 1);
      });
      blossom(p, x, -79 + 38 * flowers, flowers * (second ? 1 - ramp(pollen, 0.753, 0.829) : 1), t);
    }
  if (f.id === "flower") brush(p, f);
  const mold = ramp(pollen, 0.794, 0.915) * (1 - ramp(end, 0.344, 0.476));
  if (mold > 0)
    p.fade(mold, () => {
      p.box(-71, -83, 75, 64, "#80efff29", 3, "#edfffc", 1.25);
      for (const x of [-71, 4]) p.line(x, -19, x + 6, -13, "#fff7dd", 1.5);
      p.path("M-65 -13H10V-77L4 -83", null, "#abecff", 1.4);
    });
  if (fruit > 0) {
    // The tiny ovary starts at the flower and settles into the mould as it gains weight.
    const size = 0.875 * fruit;
    const y = mix(-49, -83, ramp(fruit, 0, 0.67));
    p.oval(-35, -83, 37 * fruit, 3 * fruit, "#280f20a5");
    melon(p, -35, y, size, ramp(fruit, 0.49, 0.985));
  }
  p.fade(mold, () => {
    const gap = ramp(end, 0.32, 0.49) * 48;
    p.group(-35, -83, 0, 1, () => {
      for (const d of [-1, 1])
        p.group(
          d * gap,
          0,
          0,
          d,
          () => {
            p.path("M0 0H37V64H0", null, "#d4f9fa", 1.65);
            p.box(34, 28, 5, 10, gold, 1, ink, 0.75);
            p.path("M15 16L26 27M23 17L29 23", null, "#fffff879", 1.4);
          },
          1,
        );
    });
  });
  pin(p, f, "soil", -100, -83);
  pin(p, f, "flower", -130, -33);
}
