import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink, gold } from "./pen";
import { drifting, pin, range, shot, type Place } from "./place";
import { sam } from "./ensemble";
import { village, shop, bakery, snow } from "./aftab-village";
import { service, bench, line } from "./aftab-tea";
import { sky } from "./sun-village";
import { rays } from "./sun-optics";
import { sunshine, shaft, lightPool, rig, panel } from "./sun-rig";
const { sin, PI } = Math;

function pathX(k: number) {
  return 310 + 68 * sin(k * PI) + 20 * sin(k * 3 * PI) - 31 * k;
}
function summit(p: Pen, f: Frame) {
  const lip = "M160 466L187 475H226L260 490H370L403 502H477";
  p.path(lip, null, "#32566c", 14);
  p.path(lip, null, "#dff4fa", 10);
  p.path(lip, null, "#fff8df", 5);
  // The stair treads and feet share a continuous centre line.
  for (let j = 0; j < 36; j++) {
    const k = j / 36,
      x = pathX(k),
      y = 24 + 466 * k;
    const X = pathX((j + 1) / 36);
    p.line(x, y - 3, X, y + 10, "#23415b", 40);
  }
  for (let j = 0; j < 36; j++) {
    const k = j / 36,
      x = pathX(k),
      y = 24 + 466 * k;
    p.box(x - 21, y - 8, 43, 9, p.v(y - 8, y, "#335271", "#718ea3"), 1, ink, 1);
    p.line(x - 21, y + 1, x + 20, y + 1, "#e7fcfc", 3.9);
    if (j % 3 === 0) {
      p.line(x + 23, y, x + 23, y + 24, "#513030", 3.3);
      p.oval(x + 23, y + 26, 3.8, 3.1, "#daf8ff");
      const end = pathX((j + 3) / 36) + 22;
      p.path(`M${x + 23} ${y + 23}Q${(end + x + 23) / 2} ${y + 28} ${end} ${y + 62}`, null, "#c77d4d", 2.4);
    }
  }
  p.box(243, 479, 60, 11, "#345773", 2);
  p.line(243, 491, 299, 491, "#f1ffff", 5);
  for (const x of [180, 455]) {
    const y = x === 180 ? 472 : 501;
    p.line(x, y, x, y + 68, "#592e35", 3);
    p.path(`M${x} ${y + 68}q15 ${sin(f.t * 6) * 4} 37 -6l-9 -6 6 -9 -34 1Z`, "#cf392c", ink, 1);
    p.star(x + 11, y + 58, 5, gold, 6);
  }
}

export function portage(f: Frame) {
  const m = f.phase("mirror"),
    c = f.phase("chase"),
    b = f.phase("track");
  const climb =
    ramp(m, 0.082, 0.46) -
    ramp(f.phase("escape"), 0.28, 0.8) +
    ramp(c, 0.018, 0.252) -
    ramp(c, 0.429, 0.692) +
    Number(f.phase("track") > 0);
  const x = pathX(climb) - 7 * ramp(climb, 0.9, 1),
    y = 24 + 466 * climb;
  const set = ramp(m, 0.44, 0.604);
  const running = climb > 0.0001 && climb < 0.9999;
  const size = 0.6;
  const step = running ? 2 * sin(f.t * 13) : 0;
  const panX = mix(x + 30, 315, set),
    panY = mix(y + 60 + step, 552, set);
  const onStage = f.id === "mirror" || f.id === "chase" || f.id === "track" || (f.id === "escape" && f.u < 0.64);
  return { x, y, panX, panY, climb, set, running, size, onStage };
}
function installer(p: Pen, f: Frame, r: ReturnType<typeof rays>[number]) {
  if (f.idx <= 1) return;
  const m = f.phase("mirror"),
    c = f.phase("chase"),
    b = f.phase("track");
  const { x, y, panX, panY, climb, set, running, size, onStage } = portage(f);
  const lower = f.id === "escape" || (f.id === "chase" && c > 0.41 && c < 0.722);
  const fixing = range(c, 0.18, 0.246, 0.379, 0.442) + range(b, 0.081, 0.119, 0.225, 0.338);
  const touching = 1 - ramp(m, 0.599, 0.66) + fixing;
  const tx = mix(21, Math.min(49, (panX - x - 8) / size), touching);
  const holding: [[number, number], [number, number]] = [
    [tx, 94],
    [tx + 2, 112 + 8 * sin(f.t * 7) * fixing],
  ];
  if (onStage) {
    sam(
      p,
      f.t * (running ? 1.47 : 1),
      x,
      y,
      size,
      running ? "walk" : b > 0.31 ? "happy" : "idle",
      lower,
      -0.05,
      0.73,
      touching > 0.005 ? holding : undefined,
    );
    if (running)
      for (let i = 0; i < 5; i++) {
        const a = frac(f.t * 3.1 + rand(i));
        p.fade(1 - a, () => p.oval(x + 17 * (rand(i) - 0.5), y + 9 * a, 1.3, 1, "#ebffff"));
      }
  }
  // Only this instance moves from Sam's grip onto the empty tripod.
  const angle = mix(-0.11 + 0.045 * sin(f.t * 6), r.normal.angle() - PI - 0.25 * (1 - r.strength), set);
  p.group(panX, panY, angle, 0.74 + 0.26 * set, () => {
    panel(p, f.t);
    p.oval(11, 0, 8, 8, "#0a5364", ink, 1.4);
    p.oval(11, 0, 4.6, 4.6, gold, ink, 1);
    p.fade(r.strength, () => {
      p.glow(-10, 22, 32, "#fff284", 0.65);
      p.star(-12, 22, 10 + sin(7 * f.t) * 3, "#ffffed");
    });
  });
}

export const aftab: Place = {
  sky,
  distance(p, f) {
    village(p, f);
    sunshine(p, f, rays(f)[0]);
  },
  draw(p, f) {
    const mirrors = rays(f),
      main = mirrors[0],
      { sun } = main;
    const slit = 1 - shot(f, "mirror", 0.427, 0.745);
    summit(p, f);
    for (const [i, r] of mirrors.entries()) {
      const { mount, strength } = r;
      shaft(p, f.t, sun.x, sun.y, mount.x, mount.y, 14, 32, strength);
      rig(p, f, r, i);
    }
    snow(p, f);
    shop(p, f);
    bakery(p, f);
    shaft(p, f.t, sun.x, sun.y, -80, 9, 10, 46, slit);
    lightPool(p, -80, 6, 47, slit, f.t);
    for (const { strength, end } of mirrors) lightPool(p, end.x, 7, 60, strength * (1 - ramp(end.y, 38, 77)), f.t);
    service(p, f);
    bench(p, f);
    line(p, f);
    if (f.id === "hook" || f.id === "shade" || (f.id === "mirror" && f.local === 0) || f.phase("square") > 0.655) {
      sam(p, f.t, -24, 0, 0.62, f.id === "hook" ? "surprise" : f.id === "shade" ? "point" : "happy", true, 0.25, 0.3);
    }
    p.glow(-80, 76, 101, "#ffc649", 0.148 * slit);
    for (const { mount, end, strength } of mirrors) {
      if (!strength) continue;
      shaft(p, f.t, mount.x, mount.y, end.x, end.y, 9, 45, (0.34 + 0.49 * ramp(f.cam.w, 225, 617)) * strength);
      p.fade(strength, () => {
        const h = ramp(end.y, 38, 116);
        p.glow(end.x, end.y, 72, "#ffb511", 0.33);
        p.oval(end.x, end.y, 42 - 11 * h, 13 + 17 * h, "#ffec6e25", "#fff49ebc", 1.3);
        for (let j = 0; j < 9; j++) {
          const a = f.t + j * 1.1;
          p.star(end.x + sin(a) * 31, end.y + rand(j) * 40, 2 + 1.5 * sin(a * 6), "#fffdb7");
        }
      });
    }
    installer(p, f, main);
    pin(p, f, "shade", -265, 617, 49);
    if (f.phase("mirror") > 0.47) pin(p, f, "mirror", 322, 589);
    pin(p, f, "escape", 214, 218);
    pin(p, f, "track", 345, 523);
    pin(p, f, "square", 416, 600);
  },
  atmosphere(p, f) {
    const night = ramp(f.phase("track"), 0.925, 1) * (1 - ramp(f.phase("square"), 0, 0.089));
    p.fade(0.64 * night, () => p.box(-1500, -1200, 3000, 3500, p.v(0, 1000, "#29244b", "#10223f")));
    drifting(p, f, true, 0.195 + 0.34 * ramp(f.cam.w, 226, 634));
  },
};
