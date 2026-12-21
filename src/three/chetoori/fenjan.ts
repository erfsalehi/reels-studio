import type { Place } from "./place";
import { lamp, pin, range, wood, drifting } from "./place";
import { ramp, mix } from "./math";
import { gold, ink } from "./pen";
import { sam } from "./ensemble";
import { glass } from "./aftab-tea";
import { sky, distance, garden, isGarden } from "./fenjan-world";
import { clockState, desk, basin, pebbles } from "./fenjan-clock";
import { keeper, payment, thief } from "./fenjan-cast";

export const fenjan: Place = {
  sky,
  distance,
  draw(p, f) {
    const u = f.u;
    if (isGarden(f)) {
      garden(p, f);
      pin(p, f, "turn", 0, 20, 19);
      pin(p, f, "release", 141, -94, 24);
      return;
    }
    const state = clockState(f);
    const finale = f.id === "finish";
    if (!finale && f.id !== "hook") keeper(p, f, state);
    if (f.id === "tea") {
      sam(p, f.t, 78, 1, 0.85, u > 0.54 ? "surprise" : "idle", true, 0.15);
    }
    if (finale) {
      payment(p, f);
      wood(p, 51, 0, 9, 47);
      wood(p, 100, 0, 9, 47);
      wood(p, 42, 45, 77, 11, true);
    } else {
      desk(p);
      basin(p, f, state);
      pebbles(p, f);
      if (f.id !== "tea") {
        wood(p, 61, 37, 8, 18);
        wood(p, 85, 37, 8, 18);
        wood(p, 48, 55, 59, 7, true);
      }
    }
    thief(p, f, state);
    if (f.id === "tea") {
      const k = range(u, 0.48, 0.62, 0.94, 1.04);
      p.fade(k, () => {
        p.oval(48, 126, 3, 3, "#f9ffdf", ink, 1);
        p.oval(39, 131, 5, 4, "#f9ffdf", ink, 1);
        p.group(17, 145, -0.12, mix(0.55, 1, k), () => {
          p.oval(0, 0, 29, 25, "#fff8dd", ink, 1.8);
          glass(p, 0, -12, f.t, 0.67);
        });
      });
    }
    if (f.id === "hook" && u > 0.69)
      for (let i = 0; i < 3; i++) {
        const d = ramp(u, 0.69 + 0.1 * i, 0.75 + 0.1 * i);
        p.fade(d, () => p.star(-22 + 11 * i, 98 + 3 * (i % 2) + d * 4, 4, gold));
      }
    if (f.id === "finish") lamp(p, -131, 152, 0.72, f.t, 0.2);
    if (!f.cover) {
      pin(p, f, "sink", state.x, state.y + 1, 4.7);
      pin(p, f, "count", -54, 42, 10);
    }
  },
  atmosphere(p, f) {
    drifting(p, f, false, 0.3);
  },
};
