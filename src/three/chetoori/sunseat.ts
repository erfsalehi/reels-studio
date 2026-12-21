import type { Place } from "./place";
import { drifting, pin, shot } from "./place";
import { sky, valley, cafe, plaza, bakeryWindow } from "./sun-village";
import { lightPool, ridge, rider, rig, shaft, sunshine } from "./sun-rig";
import { service, bench, queue } from "./sun-tea";
import { rays } from "./sun-optics";
import { ramp, rand } from "./math";

export const sunseat: Place = {
  sky,
  distance(p, f) {
    valley(p, f);
    sunshine(p, f, rays(f)[0]);
  },
  draw(p, f) {
    const mirrors = rays(f),
      main = mirrors[0],
      { sun } = main;
    const slit = 1 - shot(f, "mirror", 0.47, 0.74);
    ridge(p, f);
    rider(p, f);
    for (const [i, r] of mirrors.entries()) {
      const { mount, strength } = r;
      shaft(p, f.t, sun.x, sun.y, mount.x, mount.y, 14, 32, strength);
      rig(p, f, r, i);
    }
    plaza(p);
    cafe(p, f);
    bakeryWindow(p, f);
    shaft(p, f.t, sun.x, sun.y, -80, 9, 10, 46, slit);
    lightPool(p, -80, 6, 47, slit, f.t);
    for (const { strength, end } of mirrors) lightPool(p, end.x, 7, 60, strength * (1 - ramp(end.y, 38, 77)), f.t);
    service(p, f);
    bench(p, f);
    queue(p, f);
    p.glow(-80, 76, 106, "#ffc649", 0.19 * slit);
    for (const { mount, end, strength } of mirrors) {
      if (!strength) continue;
      shaft(p, f.t, mount.x, mount.y, end.x, end.y, 9, 46, (0.86 - 0.48 * ramp(f.cam.w, 400, 182)) * strength);
      p.fade(strength, () => {
        const h = ramp(end.y, 38, 116);
        p.glow(end.x, end.y, 72, "#ffb511", 0.33);
        p.oval(end.x, end.y, 43 - 10 * h, 13 + 17 * h, "#ffec6e25", "#fff49ebc", 1.3);
        for (let j = 0; j < 9; j++) {
          const a = f.t + j * 1.1;
          p.star(end.x + Math.sin(a) * 31, end.y + rand(j) * 40, 2 + 1.5 * Math.sin(a * 6), "#fffdb7");
        }
      });
    }
    pin(p, f, "shade", -265, 617, 49);
    pin(p, f, "mirror", 303, 582);
    pin(p, f, "escape", 214, 218);
    pin(p, f, "chase", 351, 519);
    pin(p, f, "track", 318, 602);
    pin(p, f, "square", 416, 600);
  },
  atmosphere(p, f) {
    const dusk = ramp(f.phase("track"), 0.5, 0.57) * (1 - ramp(f.phase("track"), 0.57, 0.665));
    p.fade(0.64 * dusk, () => p.box(-1500, -1200, 3000, 3500, p.v(0, 1000, "#29244b", "#10223f")));
    drifting(p, f, true, 0.21 + 0.38 * ramp(f.cam.w, 200, 635));
  },
};
