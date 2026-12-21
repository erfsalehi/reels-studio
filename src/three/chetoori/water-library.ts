import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink, gold } from "./pen";
import { falls, crag, afterDark } from "./falls";
import { shot, range, beam, wood, trail, lamp, pulse, drifting, type Place } from "./place";
import { river } from "./landscape";
import { tiles } from "./town";
import { book, library } from "./press";
import { sam, noghl } from "./ensemble";
import { cascade, fallingSpray, pane, spill } from "./library-water";
import { vents, machine, landing, card } from "./library-machines";
const { sin, PI } = Math;

function leaves(p: Pen, f: Frame) {
  const u = f.u;
  const warp = range(u, 0.184, 0.284, 0.56, 0.804);
  const a = range(u, 0.093, 0.231, 0.638, 0.88);
  const x = -109,
    y = 64;
  book(p, x, y, 1, f.t);
  p.group(x - 36, y + 22, 0, 1, () => {
    p.group(0, 0, a * 1.93, 1, () => {
      p.box(0, 0, 75, 5, "#db4325", 1, ink, 1.3);
      p.line(4, 3, 71, 3, gold, 0.8);
    });
    p.fade(a, () => {
      for (let j = 0; j < 5; j++) {
        const d = 9 * warp;
        const h = a * (20 - 4 * j);
        let path = "M0 0";
        for (let i = 1; i <= 38; i++) {
          const s = i / 38;
          path += "L" + s * 76 + " " + (h * s + sin(11 * s + f.t * 2 + j * 0.4) * d * s);
        }
        path += "l0 -3Q37 -3 0 0Z";
        p.path(path, "#fff9d9", "#a5643a", 0.84);
      }
    });
  });
  const fog = range(u, 0.277, 0.488, 0.704, 0.938);
  p.fade(fog, () => {
    for (let i = 0; i < 16; i++) {
      const v = frac(rand(i) + f.t * 0.23);
      p.glow(-176 + rand(i + 9) * 166, 61 + 115 * v, 24, "#b5fcea", 0.26 * sin(v * PI));
    }
  });
}
function drain(p: Pen, f: Frame) {
  const u = f.phase("gutter"),
    built = ramp(u, 0.528, 0.875);
  if (u === 0) return;
  p.fade(1 - shot(f, "pages", 0.01, 0.24), () => {
    p.path("M-128 430L-168 345L-201 318L-192 280L-236 235L-236 180", null, "#0a1f33", 9);
    trail(
      p,
      [
        [-128, 430],
        [-168, 345],
        [-201, 318],
        [-192, 280],
        [-236, 235],
        [-236, 180],
      ],
      f.t,
      ramp(u, 0.016, 0.281),
      "#57eafa",
      5,
    );
    p.fade(ramp(u, 0.24, 0.31), () => {
      for (let i = 0; i < 3; i++) {
        const q = frac(f.t * 0.94 + i / 3),
          x = -236 + 3 * sin(i + q * 3);
        p.oval(x, 180 - 169 * q * q, 2, 3 + q * 2, "#b5ffff", "#127fa6", 0.65);
      }
      p.oval(-236, 175, 3.8, 4, "#9befff");
      p.oval(-236, 12, 22, 3, "#99e7ff80");
      p.oval(-236, 12, 24 * frac(f.t * 2), 3.7 * frac(f.t * 2), "#fff0", "#ceffff", 0.9);
    });
  });
  if (built > 0) {
    p.clip("M-276 -133h" + 439 * built + "v158h-439Z", () => {
      p.path("M-237 12V-17L131 -79L156 -120", null, "#3d2132", 20);
      p.path("M-237 12V-17L131 -79L156 -120", null, "#c7a375", 15);
      p.path("M-237 12V-17L131 -79L156 -120", null, "#124766", 11);
    });
    p.fade(1 - shot(f, "wheel", 0.225, 0.49), () =>
      trail(
        p,
        [
          [-237, 12],
          [-237, -17],
          [131, -79],
          [156, -120],
        ],
        f.t,
        ramp(u, 0.577, 0.963),
        "#40efff",
        5,
      ),
    );
  }
}
function midnight(p: Pen, f: Frame) {
  const u = f.u,
    t = f.t;
  const mark = ramp(u, 0.263, 0.285),
    press = range(u, 0.162, 0.277, 0.314, 0.423);
  const nap = ramp(u, 0.84, 0.945);
  const tip = -101;
  // The card starts blank. The print and paw share the point of contact.
  book(p, -120, 64, 0.85, t);
  p.group(-108, 0, 0, 1, () => {
    noghl(p, t, 7, 82, 1.04, nap > 0.53 ? "sleep" : "happy", false, -0.3);
  });
  const drop = ramp(u, 0.429, 0.594);
  const slide = mix(-109, -144, drop);
  card(p, slide, 71 - 0.5 * drop, 1, mark);
  const x = tip + 15 * (1 - press) + 7 * drop,
    y = 87 + 28 * (1 - press) - 25 * drop - 9 * nap;
  p.fade(1 - drop, () => {
    p.line(-88, 97, x, y, ink, 10);
    p.line(-88, 97, x, y, "#fb8d28", 7.5);
    p.oval(x, y, 7.3, 5.1, "#fff3d4", ink, 1.12, -0.17);
    for (let j = -1; j <= 1; j++) p.line(x + j * 2.7, y - 4, x + j * 2.7, y - 2, "#d18b5c", 0.7);
  });
  pulse(p, tip, 90, ramp(u, 0.341, 0.435), 25);
}
function shelving(p: Pen, f: Frame) {
  const { t, u, id } = f;
  const q = shot(f, "cave", 0.12, 0.33),
    lit = shot(f, "cave", 0.16, 0.411);
  const edge = "M-342 -9L-342 147Q-312 215 -206 223L-71 223Q85 226 140 177L145 -4Z";
  p.path(edge, p.v(0, 231, "#3d2232", "#6e3732", "#181628"), "#110f24", 9);
  p.clip(edge, () => {
    for (let a = -349; a < 145; a += 22) p.box(a, -7, 22, 242, p.h(a, a + 22, "#3a2234", "#6c3a32"), 0, "#2a1921", 0.9);
    p.flecks(-338, 5, 468, 216, 320, 1.8);
    for (let j = 0; j < 4; j++) wood(p, -352, 190 + j * 13, 525, 12, j === 0);
    tiles(p, -249, 173, 358, 13.3);
    wood(p, -351, -5, 507, 14, true);
    for (let j = 0; j < 11; j++) p.line(-332 + j * 47, 2, -327 + j * 47, 8, ink, 1);
    library(p, -219, 10, 101, 150, lit);
    library(p, -90, 10, 118, 150, lit);
    for (const x of [-105, 75]) {
      p.line(x, 218, x, 169, ink, 1.8);
      lamp(p, x, 154, 0.93, t, lit);
    }
    p.glow(-99, 94, 171, "#ff9840", 0.34 * lit);
    for (const a of [-176, -57]) beam(p, a, 8, a, 57, 9);
    wood(p, -192, 53, 151, 10, true);
    wood(p, -190, 36, 147, 15);
    tiles(p, -190, 40, 147, 10.5);
    if (f.cover) {
      p.glow(-107, 108, 121, "#ffb542", .45);
      book(p,-107,64,1.52,t,.39);
      for (let j=0; j<3; j++) p.star(-190+j*13,100+j*14,5+j,gold);
    } else if (id === "finish") midnight(p, f);
    else if (id === "pages") {
      leaves(p, f);
      sam(p, t, -9, 10, 0.74, "surprise", true, -0.77);
    } else if (id !== "lift" && id !== "stamp") book(p, -109, 64, 0.84, t);
    if (id === "gutter" && u < 0.26) sam(p, t, -15, 10, 0.755, "surprise", true, -0.3);
    if (id === "glass" || id === "cave") {
      const install = id === "glass",
        back = install ? ramp(u, 0.343, 0.747) : 0;
      const wind = shot(f, "cave", 0.664, 0.74) * (1 - shot(f, "glass", 0, 0.155));
      const x = install ? mix(67, -15, back) : mix(-21, 67, ramp(u, 0.313, 0.704));
      sam(
        p,
        t,
        x,
        10,
        0.755,
        install
          ? u < 0.26
            ? "point"
            : back > 0.98
              ? "surprise"
              : back > 0
                ? "walk"
                : "happy"
          : wind > 0.3
            ? "surprise"
            : u > 0.313 && u < 0.704
              ? "walk"
              : "idle",
        back > 0.005,
        wind ? 0.9 : -0.3,
        wind,
      );
    }
    if (id === "wheel") sam(p, t, -18, 10, 0.7, "point", false, 0.8);
    fallingSpray(p, f);
    spill(p, f);
    p.fade((1 - q) * 0.84, () => p.box(-360, -10, 540, 260, "#0c1828"));
  });
  pane(p, f);
  drain(p, f);
}
export const waterLibrary: Place = {
  sky: falls.sky,
  distance: falls.distance,
  draw(p, f) {
    const n = afterDark(f);
    crag(p, f);
    cascade(p, f, n);
    if (f.id !== "hook") {
      p.fade(shot(f, "cave", 0.081, 0.27), () => shelving(p, f));
      vents(p, f);
      machine(p, f);
    }
    landing(p, f);
    river(p, f, -122, n, false);
    if (f.id === "wheel") {
      p.fade(range(f.u, 0.461, 0.517, 0.622, 0.71), () => p.glow(214, -47, 39, "#ffce6b", 0.48));
    }
  },
  atmosphere(p, f) {
    drifting(p, f, false, 0.18);
  },
};
