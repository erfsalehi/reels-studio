import { CatmullRomCurve3, Vector3 } from "three";
import { mix, ramp, frac, rand, tau, type Frame } from "./clock";
import { Pen, ink, gold, blue, steam } from "./pen";
import { masonry, tiles, cypress } from "./town";
import type { SetDraw } from "./stage";
const { sin, cos } = Math;
const channel = new CatmullRomCurve3(
  [
    [-590, 646],
    [-314, 649],
    [-230, 648],
    [-170, 617],
    [-159, 466],
    [-159, 258],
    [-146, 113],
    [-101, 54],
    [18, 56],
    [186, 89],
    [305, 105],
    [525, 159],
  ].map(([x, y]) => new Vector3(x, y, 0)),
);
function breeze(p: Pen, f: Frame, front: number, cool: number) {
  const t = f.t;
  for (let j = 0; j < 3; j++) {
    const sign = j - 1,
      pts = new Path2D();
    for (let i = 0; i < 115; i++) {
      const v = (front * i) / 114,
        r = channel.getPointAt(v);
      const offset = sign * (17 + sin(v * 18 + t * 4) * 6) + sin(v * 31 - t * 5) * 5;
      const a = channel.getTangentAt(v);
      pts.lineTo(r.x - a.y * offset, r.y + a.x * offset);
    }
    const colour = p.v(38, 269, cool > 0.4 ? "#77ffff88" : "#ffe19f84", "#fff8c055", "#aef6ffb0");
    p.shade(pts, null, colour, 1.9);
    p.fade(0.11, () => p.shade(pts, null, colour, 17));
  }
  for (let i = 0; i < 68; i++) {
    const u = frac(i / 68 + t * 0.26);
    if (u > front) continue;
    const a = channel.getTangentAt(u),
      r = channel.getPointAt(u),
      q = 32 * sin(i * 18 + u * 5) + 6 * sin(u * 15 + t * 5);
    const v = u > 0.63 && cool < 0.4 ? "#ffe090" : u > 0.63 ? "#5cffff" : "#dbffff";
    p.group(r.x - q * a.y, r.y + q * a.x, Math.atan2(a.y, a.x), 1, () => {
      p.glow(0, 0, i % 9 === 0 ? 28 : 10, v, 0.42);
      if (i % 9 === 0) {
        p.path("M-18 -3L1 -3L-2 -10L17 0L-2 10L1 3L-18 3Z", v, "#085d77", 1.3);
      } else p.line(0, 0, rand(i) * 16, 0, v, 1.4 + rand(i));
    });
  }
}

function arch(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    const d = "M-65 0V98 Q-65 134 0 170 Q65 134 65 98V0Z";
    p.path(d, p.v(0, 169, "#7f3941", "#56293a", "#381e35"), "#f9cb8b", 7);
    p.clip(d, () => {
      p.oval(0, 69, 67, 84, p.v(21, 167, "#ffcf6a", "#ff6f36", "#65d0bb"));
      for (let i = -6; i <= 6; i++) {
        p.line(-68, i * 27, 67, i * 27 + 142, "#603340", 3);
        p.line(67, i * 27, -68, i * 27 + 142, "#603340", 3);
        p.line(i * 27, -1, i * 27, 169, "#5b2a34", 3);
      }
      for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) p.star(i * 27, j * 27 + 18, 7, j % 2 ? "#24afa0" : "#9d283e", 8);
    });
    p.path(d, null, "#5a2a3a", 3);
    p.box(-68, -5, 136, 9, "#f1a459", 2, ink);
  });
}
function room(p: Pen, f: Frame, door: number, window: number, cool: number) {
  const { t } = f;
  p.box(-307, -9, 609, 320, p.grad(-99, 280, 2, -45, "#623244", "#9d4c3b", "#f1a55c", "#b25c47"), 9, ink, 4);
  p.flecks(-302, 0, 594, 291, 800, 2);
  p.box(-304, 4, 595, 51, p.v(0, 58, "#10374c", "#047e83"));
  tiles(p, -306, 39, 603, 16);
  for (const x of [-176, 15, 201]) arch(p, x, 69, 1.15);
  p.box(-299, 47, 576, 220, p.v(45, 268, "#44223863", "#4a203348", "#2f193755"));
  p.box(-303, 267, 591, 26, p.v(266, 295, "#53263800", "#31162cca"));
  // Light spilling through the coloured glass.
  for (let i = -1; i <= 1; i++)
    p.poly(
      [
        [i * 190 + 84, 191],
        [i * 190 + 40, 148],
        [i * 190 - 107, 0],
        [i * 190 - 6, 0],
      ],
      "#ffc26133",
    );
  p.glow(-4, 49, 194, "#ffb657", 0.26);
  p.box(-302, 0, 609, 24, p.v(0, 25, "#56202b", "#c7663b", "#ffb962"));
  p.box(-302, 0, 609, 7, "#ffda78");
  p.box(-66, -6, 273, 19, "#a02636", 3, ink);
  for (let i = 0; i < 25; i++) p.star(-60 + i * 10.8, 4, 5, i % 2 ? gold : "#51d5ba");
  // Copper lantern, brass chain, flame and halo.
  p.line(-71, 288, -71, 222, ink, 2);
  p.group(-71, 225, 0.09 * sin(t * 3) * door, 1, () => {
    p.path("M0 0L-16 -21L-10 -49L0 -60L10 -49L16 -21Z", "#773134", ink, 2);
    p.box(-10, -44, 20, 23, "#ffb236", 2, ink);
    for (let i = -1; i < 2; i++) p.line(i * 7, -44, i * 7, -21, "#96412d", 2);
    p.glow(0, -35, 60, "#ffae25", 0.74 + 0.05 * sin(17 * t));
    p.glow(0, -35, 16, "#fff9b8");
  });
  masonry(p, -334, -8, 34, 298);
  masonry(p, -335, 278, 671, 30);
  tiles(p, -330, 275, 660, 12);
  masonry(p, 281, 186, 35, 102);
  const h = 184 * (1 - door);
  if (h > 1) {
    p.box(278, 1, 35, h, "#743735", 3, ink, 3);
    for (let j = 0; j < h / 25; j++) p.line(280, j * 25, 311, j * 25, "#b5643d", 4);
    p.oval(279, h * 0.44, 5, 5, gold, ink);
  }
  if (window > 0.01 && door < 1)
    p.fade(window * (1 - door), () => p.box(274, 122, 46, 46, p.v(122, 168, "#ffdd8e", "#7fccbe"), 2, "#883536", 2));
  // Fabric deforms down its length, pinned at the lintel.
  for (let i = 0; i < 6; i++) {
    const x = 226 + i * 8,
      d = door * (70 + 18 * sin(t * 7 + i * 0.23));
    p.path(
      `M${x} 211 q-4 -46 7 -85 t${d} ${-87 + d * 0.4} l9 4 q${-d} ${70 - d * 0.25} -5 ${90 - d * 0.4} Q${x + 4} 161 ${x + 9} 211`,
      i % 2 ? "#bc3934" : "#e05b37",
      "#8f3936",
      1,
    );
  }
  p.line(216, 210, 284, 210, gold, 5);
  p.fade(cool * 0.59, () => p.box(-298, 4, 573, 266, p.v(0, 182, "#0ad5ed99", "#06325200")));
}

function tower(p: Pen, t: number, b: number) {
  if (b < 0.11) return;
  const x = -161,
    h = Math.floor(ramp(b, 0.14, 0.67) * 29) * 15;
  if (!h) return;
  p.box(x - 64, 278, 128, h + 29, p.h(-225, -97, "#4c2639", "#875044", "#5b313d", "#33192e"));
  for (const dir of [-1, 1]) {
    const X = x + (dir < 0 ? -86 : 60);
    masonry(p, X, 298, 26, h);
    for (let i = 1; i < 8; i++) if (i * 52 < h) p.box(X - 5, 301 + i * 52, 36, 6, "#67333c", 1, ink, 1);
  }
  if (b < 0.68) {
    for (let j = 0; j < 2; j++) {
      const u = frac(t * 3 + j * 0.31),
        X = x + (j === 0 ? -86 : 60);
      p.group(X + 13, 305 + h + 70 * (1 - u) ** 2, 0.18 * (1 - u), 1, () => p.box(-13, 0, 26, 13, "#eeae65", 1, ink));
      p.glow(X, 304 + h, 45, "#ffda76", 0.65);
    }
  }
  if (h >= 427) {
    masonry(p, -262, 720, 202, 26);
    tiles(p, -266, 715, 210, 15);
    p.box(-269, 743, 216, 8, "#ffbd67", 1, ink);
    p.box(-259, 564, 195, 9, "#643440", 1, ink);
    const slit = ramp(b, 0.73, 0.93);
    p.fade(slit, () => {
      p.box(-252, 581, 67, 121, p.h(-252, -185, "#8accc9", "#533143"), 3);
      for (let i = 0; i < 4; i++) p.box(-205 + i * 29, 577, 9, 131, "#df8b46", 1, "#61343b");
      p.path("M-256 580L-226 580L-226 700L-256 700", null, gold, 3);
      p.glow(-231, 654, 75, "#97ffea", 0.45);
    });
  }
}
function pool(p: Pen, t: number, pct: number, cool: number) {
  if (pct <= 0) return;
  p.group(
    -153,
    0,
    0,
    1,
    () => {
      masonry(p, -91, -35, 182, 57);
      tiles(p, -96, -19, 192, 17);
      p.box(-81, -27, 162, 50, p.v(-27, 23, "#042b53", "#037ba9", "#64ffef"), 4, ink, 2);
      p.line(-87, 23, 87, 23, "#bff8e9", 3);
      for (let i = 0; i < 21; i++) {
        const x = 140 * rand(i) - 70 + 6 * sin(3 * t + i),
          y = 45 * rand(i + 8) - 24;
        p.line(x - 6, y, x + 6, y + 0.5, "#78ffff8f", 1.2);
      }
      for (let j = 0; j < 5; j++) p.star(-66 + j * 31, 22, 3 + 2 * sin(5 * t + j), "#edffff");
      p.glow(0, 24, 89, "#13e9ff", 0.37);
      p.fade(cool, () => steam(p, 1, 23, t, 49, 140, "#afffff"));
    },
    pct,
  );
}
export const wind: SetDraw = (p, f, actors) => {
  const { phase: b, t, id, u } = f;
  const door = ramp(b("exit"), 0.23, 0.51),
    cool = ramp(b("cool"), 0, 0.54),
    rise = b("build");
  for (let i = 0; i < 2; i++) cypress(p, i ? -407 : 388, 0, i ? 332 : 248);
  masonry(p, -359, -53, 718, 51);
  room(p, f, door, ramp(b("window"), 0.04, 0.21), cool);
  tower(p, t, rise);
  p.line(22, 308, 22, 492, ink, 6);
  p.oval(22, 496, 6, 6, gold, ink);
  const cloth = new Path2D("M22 489");
  for (let i = 0; i <= 28; i++) cloth.lineTo(22 + i * 4, 489 + sin(i * 0.28 - 8 * t) * i * 0.25);
  for (let i = 28; i >= 0; i--) cloth.lineTo(22 + i * 4, 435 + i * 1.6 + sin(i * 0.28 - 8 * t) * i * 0.25);
  p.shade(cloth, "#e0392a", ink, 1.6);
  p.star(42, 466, 10, gold, 8);
  if (id === "window" || id === "build")
    for (let i = 0; i < 13; i++) {
      const a = -510 + frac(t * 0.6 + i * 0.174) * 1090,
        y = 398 + 180 * rand(i);
      p.line(a, y, a + rand(i + 2) * 81, y + 2, "#fffce99f", 2);
    }
  if (id === "window" && u < 0.68) {
    const q = ramp(u, 0.18, 0.48);
    p.fade(ramp(u, 0.15, 0.25) * (1 - ramp(u, 0.45, 0.62)), () => {
      for (let i = 0; i < 54; i++) {
        const x = 279 - q * (125 + rand(i) * 220),
          y = 142 + q * (rand(i + 2) - 0.65) * 162;
        p.glow(x, y, 12 + rand(i) * 33, "#ecad54", 0.49);
        p.oval(x, y, 2, 1.2, "#a6602e");
      }
    });
  }
  pool(p, t, ramp(b("pool"), 0.38, 0.67), cool);
  if (b("gust") > 0) breeze(p, f, ramp(b("gust"), 0, 0.73) * (0.72 + 0.28 * door), cool);
  const walk = ramp(b("cool"), 0.45, 1);
  const work = id === "build" && u < 0.77;
  actors.push({
    kind: "sami",
    x: work ? -46 : 70 + 25 * ramp(b("finish"), 0.56, 0.74),
    y: work ? 312 : 14,
    flip: work || b("gust") > 0,
    hot: b("cool") < 0.36,
    look: id === "window" && u > 0.56 ? 1 : id === "finish" ? -1 : 0,
    move: work
      ? "swing"
      : id === "heat"
        ? "fan"
        : id === "window"
          ? u > 0.52
            ? "point"
            : "surprise"
          : cool > 0.3
            ? "happy"
            : id === "exit"
              ? "point"
              : "idle",
  });
  actors.push({
    kind: "noghl",
    x: mix(156, -35, walk),
    y: 14,
    flip: true,
    look: id === "window" ? 1 : 0,
    move: walk > 0 && walk < 1 ? "walk" : id === "finish" && u > 0.68 ? "sleep" : "idle",
  });
};
