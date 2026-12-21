import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink, gold } from "./pen";
import { range } from "./place";
import { slice } from "./lift-market";
import { returning } from "./lift-motion";
import { rind } from "./lift-rinds";
const { sin, cos, PI } = Math;

function goat(p: Pen, x: number, y: number, k: number, d: number, t: number, walk: number, bite: number, kid: boolean) {
  p.group(
    x,
    y,
    0,
    k * d,
    () => {
      const cream = kid ? "#d97539" : "#f9e9bd",
        light = kid ? "#ffbf6a" : "#fffde0",
        patch = kid ? "#66312f" : "#472437";
      const phase = 13 * t + (kid ? 1.7 : 0),
        height = 3 * walk * Math.abs(sin(phase));
      p.oval(0, 0, 40, 5, "#441e3177");
      function leg(front: number, behind: number) {
        const base = front * 23 + behind * 4;
        const a = phase + front * 0.54 + (behind === 1 ? PI : 0);
        const fx = base + walk * 14 * sin(a),
          fy = 4 + walk * 10 * Math.max(0, cos(a));
        const knee = base + front * (2 + 6 * walk * cos(a));
        p.line(base, 41 + height, knee, 22, ink, 10);
        p.line(knee, 22, fx, fy, ink, 7.6);
        p.line(base, 41 + height, knee, 22, behind === 1 ? "#a97851" : cream, 7.2);
        p.line(knee, 22, fx, fy, behind === 1 ? "#785341" : light, 5.1);
        p.path(`M${fx - 4} ${fy}l4 2 7 -5h-11Z`, patch, ink, 0.96);
      }
      for (const a of [-1, 1]) leg(a, 1);
      p.group(0, height + 0.65 * sin(4 * t), 0, 1, () => {
        p.group(-30, 47, sin(12 * t) * 0.28, 1, () => p.path("M1 -4Q-16 0 -13 14Q-4 14 4 2Z", cream, ink, 1.8));
        p.path(
          "M-32 31Q-45 63 -14 60Q5 58 26 61Q41 51 31 30Q12 17 -17 23L-21 17 -25 24 -30 20Z",
          p.v(19, 63, "#b17953", cream, light),
          ink,
          2.1,
        );
        p.path("M-31 45Q-28 62 -8 59Q-11 38 -21 44Q-25 34 -31 45Z", patch);
        p.oval(-1, 43, 4, 5, patch);
        p.group(23, 43, -1.23 * bite + 0.046 * sin(t * 4.2), 1, () => {
          p.path("M-8 -8Q-15 18 2 32L19 24L13 5Q15 -4 5 -11Z", cream, ink, 1.8);
          p.path("M-7 14L16 11", null, ink, 7);
          p.path("M-7 14L16 11", null, kid ? "#05817c" : "#d93225", 4);
          p.group(16, 11, -0.26 * sin(t * 6) + bite, 1, () => {
            p.path("M0 0L-5 -9H6L3 -1Z", gold, ink, 1.3);
            p.oval(1, -10, 2.1, 2.3, "#bb5929", ink, 0.7);
          });
          p.group(9, 36, -0.09 + 0.13 * sin(3 * t), 1, () => {
            for (const z of [-8, 2])
              p.group(z, 8, 0.1, z === -8 ? 1 : 0.87, () =>
                p.path("M0 5Q-4 21 -19 23Q-6 28 5 17L9 6Z", p.v(6, 23, "#8d5d35", "#ffe792"), ink, 1.75),
              );
            p.path("M-8 9Q-14 3 -8 -9L3 -17 9 -26 11 -16Q28 -13 18 6Q14 21 -4 17Z", light, ink, 2);
            p.path("M-5 16Q2 20 9 14L5 9Q4 3 -1 0Q-10 -1 -9 8Z", patch);
            p.group(-5, 9, 0.14 * sin(6 * t), 1, () => {
              p.path("M0 2Q-10 10 -24 0Q-17 -12 0 -3Z", cream, ink, 1.5);
              p.path("M-5 0Q-16 4 -19 -1Q-14 -6 -5 0Z", "#e99782");
            });
            const blinking = frac(t * 0.38 + (kid ? 0.19 : 0)) > 0.957;
            if (!blinking) {
              p.oval(9, 5, 6.75, 7.1, "#fffdf3", ink, 1.7);
              p.oval(11, 3, 4, 5, ink);
              p.oval(12, 5, 1.6, 1.8, "#ffffff");
            } else p.path("M3 4Q9 0 15 5", null, ink, 2);
            p.path("M4 13Q10 19 15 13", null, ink, 2);
            p.oval(15, -9, 12.5, 8.7, "#ffbc8f", ink, 1.55);
            p.oval(22, -6, 2.5, 1.6, ink, undefined, 0, 0.4);
            p.group(11, -12, 0.17 * sin(22 * t) * bite, 1, () => {
              p.path("M0 1Q7 -4 12 0", null, ink, 1.5);
              if (!kid) p.path("M-9 1Q-9 -10 -3 -12L-3 -8 1 -11 4 -4Z", "#fff7d6", ink, 1);
            });
          });
        });
      });
      for (const a of [-1, 1]) leg(a, -1);
    },
    k,
  );
}

/** Episode 42: the goats help themselves from the basket of rinds that has just come down. */
function feast(p: Pen, f: Frame) {
  const u = f.phase("finish");
  if (u < 0.7) return;
  const a = ramp(u, 0.74, 0.885),
    b = ramp(u, 0.8, 0.9), // the kid stays out of frame until the fine print has been read
    chew = 0.42 * range(u, 0.872, 0.915, 0.93, 0.985),
    t = f.t;
  const x = mix(230, 40, a);
  if (b > 0) goat(p, mix(-345, -157, b), 1, 0.86, 1, t + 0.35, 4 * b * (1 - b), 0.8 * chew, true);
  goat(p, x, 0, 1.05, -1, t, 4 * a * (1 - a), chew, false);
  if (u >= 0.921) {
    const bend = -1.23 * chew + 0.046 * sin(t * 4.2);
    const hx = 23 + 24 * cos(bend) - 27 * sin(bend),
      hy = 43 + 24 * sin(bend) + 27 * cos(bend);
    rind(p, x - hx * 1.05 - 5, hy * 1.05 - 5, 0.6 - 0.2 * ramp(u, 0.975, 1), 0.115 * sin(t * 13));
  }
  for (let j = 0; j < 7; j++) {
    const k = frac(t * 2 + rand(j));
    p.fade((chew / 0.42) * (1 - k), () =>
      p.oval(-27 + k * (rand(j + 6) - 0.5) * 34, 47 + 11 * sin(k * PI), 1.6, 1.1, j % 2 ? "#8abe37" : "#ff8674"),
    );
  }
}

export function customers(p: Pen, f: Frame) {
  if (returning(f)) return feast(p, f);
  const u = f.phase("finish");
  if (u < 0.5) return;
  const t = f.t;
  const a = ramp(u, 0.68, 0.861),
    b = ramp(u, 0.694, 0.842);
  const chew = range(u, 0.847, 0.896, 0.928, 0.991);
  // A separate rind at the edge of the market, never the paid-for load.
  p.oval(65, -5, 37, 5, "#56253169");
  p.oval(65, 1, 33, 6, "#ab6236", ink, 1.6);
  p.oval(65, 3, 31, 5, "#286574", gold, 1.4);
  if (u < 0.921) slice(p, 71, 20, 0.67, -0.05, true);
  goat(p, mix(317, 138, a), 2, 1.05, -1, t, 4 * a * (1 - a), chew, false);
  goat(p, mix(-65, -7, b), 3, 0.86, 1, t + 0.35, 4 * b * (1 - b), 0.24 * chew, true);
  if (u >= 0.921) {
    const bend = -1.23 * chew + 0.046 * sin(t * 4.2);
    const hx = 23 + 24 * cos(bend) - 27 * sin(bend),
      hy = 43 + 24 * sin(bend) + 27 * cos(bend);
    slice(p, 138 - hx * 1.05 - 5, hy * 1.05 - 5, 0.64 - 0.24 * ramp(u, 0.975, 1), 0.115 * sin(t * 13), true);
  }
  for (let j = 0; j < 7; j++) {
    const k = frac(t * 2 + rand(j));
    p.fade(chew * (1 - k), () =>
      p.oval(67 + k * (rand(j + 6) - 0.5) * 34, 17 + 11 * sin(k * PI), 1.6, 1.1, j % 2 ? "#8abe37" : "#d73224"),
    );
  }
}
