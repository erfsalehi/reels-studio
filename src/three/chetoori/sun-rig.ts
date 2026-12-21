import type { Frame } from "./clock";
import { Pen, gold, ink } from "./pen";
import { tau, frac, mix, rand, ramp } from "./math";
import { beam, pulse, range, shot, wheel, wood } from "./place";
import { clock } from "./press";
import { lightOrigin, rays } from "./sun-optics";
import { sam } from "./ensemble";
type Ray = ReturnType<typeof rays>[number];
const { sin, cos, PI } = Math;

export function sunshine(p: Pen, f: Frame, { sun }: Ray) {
  const u = f.phase("track"),
    k = f.scene === "aftab" ? range(u, 0.36, 0.51, 0.84, 0.93) : range(u, 0.12, 0.27, 0.54, 0.66);
  p.fade(k, () => {
    if (f.scene !== "aftab")
      for (let i = 1; i < 34; i++)
        p.line(pathX((i - 1) / 33), 11.45 + 13.55 * i, pathX(i / 33), 25 + 13.55 * i, "#364c6a", 18);
    for (let i = 0; i < 34; i++) {
      const s = lightOrigin(0.89 - 0.37 * (i / 33));
      p.oval(s.x, s.y, 2.7, 2.7, "#fffecc");
      if (i % 11 === 0) {
        p.oval(s.x, s.y, 34, 34, "#ffeaa354", "#fffad7", 2);
        p.line(s.x, s.y, 315, 552, "#fff9c56b", 2);
      }
    }
  });
  const { x, y } = sun;
  p.glow(x, y, 298, "#ffb326", 0.66);
  p.glow(x, y, 132, "#ffe660", 0.94);
  for (let i = 0; i < 18; i++)
    p.group(x, y, (i * tau) / 18 + f.t * 0.04, 1, () => {
      p.line(66, 0, 77 + 11 * sin(f.t * 2 + i), 0, "#fff9c6", 4);
    });
  p.oval(x, y, 53, 53, "#feea84", "#fff9b6", 5);
  p.oval(x, y, 46, 46, "#fffbe1");
}

export function shaft(
  p: Pen,
  t: number,
  x: number,
  y: number,
  X: number,
  Y: number,
  a: number,
  b: number,
  alpha: number,
) {
  const d = Math.hypot(X - x, Y - y),
    theta = Math.atan2(Y - y, X - x);
  p.fade(alpha, () =>
    p.group(x, y, theta, 1, () => {
      p.poly(
        [
          [0, -a],
          [d, -b],
          [d, b],
          [0, a],
        ],
        p.v(-b, b, "#ffc33a24", "#ffdf6e70", "#fff8a199", "#ffcf556c", "#ffac1221"),
      );
      for (const k of [-0.9, -0.77, 0.4, 0.94]) {
        p.line(0, a * k, d, b * k, k < 0 ? "#fff1a7aa" : "#ffffc468", k === -0.9 ? 2.3 : 1.1);
      }
      for (let i = 0; i < 25; i++) {
        const u = frac(rand(i) + t * (0.22 + 0.26 * rand(i + 9))),
          w = mix(a, b, u),
          dy = (rand(i + 31) * 1.8 - 0.9) * w;
        p.fade(sin(u * PI), () => {
          p.line(d * u, dy, d * u + 11, dy, "#fffcad", 2);
          if (i % 3 === 0) p.star(d * u, dy, 4, "#fffde6");
        });
      }
    }),
  );
}

export function lightPool(p: Pen, x: number, y: number, r: number, strength: number, t: number) {
  p.fade(strength, () => {
    p.oval(x, y, r, 12, p.v(y - 13, y + 13, "#ff9630", "#ffe66a", "#fffacd"), "#fffdc3", 2);
    p.glow(x, y + 21, r * 1.6, "#ffb016", 0.72);
    for (let j = 0; j < 12; j++) {
      const v = frac(t * 0.6 + rand(j));
      p.star(x + r * (rand(j + 6) * 1.9 - 0.95), y + 46 * v, 3 * sin(v * PI), "#ffffb3");
    }
  });
}
export function ridge(p: Pen, f: Frame) {
  const path = "M159 467L191 477 226 477 262 490 370 490 403 502 459 502";
  p.path(path, null, "#89bacc", 14);
  p.path(path, null, "#fff9d8", 9);
  for (let i = 0; i < 41; i++) {
    const x = 162 + i * 7,
      y = 470 + ((i * 0.86) | 0) + 5 * rand(i + 2);
    p.oval(x, y, 6, 2, "#fdfadd");
  }
  for (const x of [180, 452]) {
    p.line(x, 490, x, 538, "#643440", 3);
    p.path("M" + x + " 537q12 " + sin(6 * f.t) * 5 + " 32 -5l-33 -10Z", "#e84d36", ink, 1);
  }
  for (let i = 1; i < 34; i++)
    p.line(pathX((i - 1) / 33), 11.45 + 13.55 * i, pathX(i / 33), 25 + 13.55 * i, "#364c6a", 18);
  for (let i = 0; i < 34; i++) {
    const y = 25 + 13.55 * i,
      x = pathX(i / 33);
    p.line(x - 12, y - 4, x + 12, y - 4, "#283e59", 6);
    p.line(x - 13, y, x + 12, y, "#bbd2d7", 4);
    if (i % 4 === 0) {
      p.line(x + 10, y, x + 10, y + 23, "#4f2e39", 3);
      if (i < 30) p.line(x + 10, y + 23, pathX((i + 4) / 33) + 10, y + 77, "#d4ab70", 1.7);
    }
  }
}
export function pathX(k: number) {
  return 232 + 134 * sin(k * PI) + 24 * sin(k * 4 * PI) - 11 * k;
}
export function rider(p: Pen, f: Frame) {
  const u = f.phase("chase"),
    m = f.phase("mirror");
  const climb = ramp(m, 0.08, 0.32) - ramp(u, 0.215, 0.405) + ramp(u, 0.49, 0.648);
  const x = pathX(climb) + 22 * ramp(climb, 0.95, 1),
    y = 25 + 465 * climb;
  if (m <= 0.06 || f.phase("track") > 0.68) return;
  const walking = climb > 0 && climb < 1;
  p.fade(ramp(m, 0.06, 0.12) * (1 - shot(f, "track", 0.55, 0.68)), () => {
    const k = 0.48 - 0.18 * sin(PI * climb);
    sam(
      p,
      f.t * (walking ? 2 : 1),
      x,
      y,
      k,
      walking ? "walk" : u > 0.92 ? "happy" : "point",
      u > 0.215 && u < 0.405,
      0.5,
      0.75,
    );
    if (m < 0.405) p.group(x - 13, y + 42, 0.3, 0.38, () => panel(p, f.t));
  });
}
export function panel(p: Pen, t: number) {
  p.box(-16, -51, 32, 102, p.h(-16, 16, "#ea9a3e", "#ffed9f", "#ee9245", "#84452d"), 6, ink, 2.4);
  p.box(-13, -47, 22, 94, p.v(-45, 45, "#15587f", "#4dbece", "#e6fffa", "#42b5cb", "#237396"), 3, "#2b2840", 1.7);
  const shine = frac(t * 0.38) * 148 - 74;
  p.clip("M-12 -46H8V46H-12Z", () => {
    p.line(-21, shine, 16, shine + 32, "#ffffffa8", 14);
    p.line(-21, shine - 13, 16, shine + 19, "#ffffff99", 4);
    p.line(-11, -43, -11, 43, "#fffedb", 1.4);
  });
  for (const y of [-25, 24]) p.line(-13, y, 8, y, "#24415a", 1.3);
  for (const y of [-46, 46]) p.oval(12, y, 2, 2, gold, ink, 0.8);
}
export function rig(p: Pen, f: Frame, r: Ray, i: number) {
  const { mount, normal, strength } = r,
    { x, y } = mount;
  const add =
    f.scene === "aftab"
      ? i
        ? ramp(f.phase("square"), 0.556 + i * 0.042, 0.632 + i * 0.046)
        : shot(f, "mirror", 0.412, 0.549)
      : i
        ? ramp(f.phase("square"), 0.014 + i * 0.072, 0.158 + i * 0.073)
        : shot(f, "mirror", 0.335, 0.462);
  const motor = i ? add : f.scene === "aftab" ? shot(f, "track", 0.083, 0.245) : shot(f, "chase", 0.59, 0.78);
  if (!add) return;
  p.group(x, y - 62, 0, add, () => {
    p.oval(0, 0, 44, 5, "#29366077");
    beam(p, -28, 3, 7, 62, 7, true);
    beam(p, 28, 3, 7, 62, 7, true);
    wood(p, -34, -2, 68, 7);
    if (motor > 0)
      p.group(29, 7, 0, motor, () => {
        p.path("M32 13Q46 66 -21 55", null, ink, 4);
        p.path("M32 13Q46 66 -21 55", null, "#f0633a", 2);
        p.box(-6, -1, 48, 30, p.v(0, 28, "#092a40", "#39979c", "#83ebcd"), 5, ink, 2);
        for (let j = 0; j < 4; j++) p.line(25, 6 + j * 4, 35, 6 + j * 4, "#11344a", 2);
        wheel(p, 10, 26, 15, f.t * 1.7, "iron");
        clock(p, 3, 14, 17, 28700 + f.t * 68 + f.phase("track") * 17400, true);
        p.oval(31, 23, 2, 2, "#48ff9e", ink, 1);
        p.glow(31, 23, 7, "#32ff65", 0.75);
      });
    if (f.scene !== "aftab" || i !== 0)
      p.group(0, 62, normal.angle() - PI - 0.65 * (1 - strength), 1, () => {
        panel(p, f.t);
        p.oval(11, 0, 8, 8, "#31617b", ink, 1.8);
        p.oval(11, 0, 4, 4, gold, ink);
        p.fade(strength, () => {
          p.glow(-10, 22, 38, "#fffbb0", 0.77);
          p.star(-12, 22, 9 + sin(f.t * 6) * 4, "white");
        });
      });
  });
  pulse(p, x, y, strength, 57);
}
