import { Pen, ink, gold, blue } from "./pen";
import { mix, ramp, frac, rand, type Frame } from "./clock";
import { cypress, masonry, tiles, night } from "./town";
import type { SetDraw } from "./stage";
const { sin, cos } = Math;
function cube(p: Pen, x: number, y: number, w: number, h: number, t: number) {
  if (h <= 0.1 || w < 0.1) return;
  p.group(
    x,
    y,
    0,
    w / 50,
    () => {
      p.path(
        "M-25 2L-25 27L-16 35L20 35L25 31L24 4L17 0L-21 0Z",
        p.grad(-14, 38, 10, 0, "#ecffff", "#68eeff", "#45bde8", "#2c74be"),
        "#1e446f",
        1.3,
      );
      p.path("M-25 27L16 27L23 34L-15 35Z", "#d9ffff");
      p.path("M16 27 L24 33 L24 5 L16 1Z", "#084caae0");
      p.path("M-20 24 L-12 24 L-23 13L-23 20Z M-21 8L-5 25L0 25L-20 3Z", "#ffffff92");
      p.line(-23, 27, 17, 27, "#ffffff", 1.3);
      p.star(16, 26, 3.8 + 2.6 * sin(t * 4 + x), "#ffffff");
    },
    h / 35,
  );
}
function pit(p: Pen, f: Frame, depth: number, fill: number) {
  if (depth <= 0) return;
  p.group(
    156,
    0,
    0,
    1,
    () => {
      const cut = "M-203 4Q-202 -239 -97 -243 L107 -243 Q201 -239 203 4Z";
      p.path(cut, p.v(0, -242, "#352038", "#211c3a", "#0e567e"), "#4e2a35", 5);
      p.path("M-198 -1Q-194 -239 -97 -240 L107 -240 Q199 -239 199 -1", null, "#a95636", 10);
      p.clip(cut, () => {
        p.glow(0, -194, 222, "#19e5ff", 0.52);
        for (let i = 0; i < 34; i++) {
          const row = Math.floor(i / 7),
            col = i % 7;
          const x = (col - 3) * 49 + (row % 2 ? 7 : -7),
            y = -222 + row * 35;
          const k = ramp(fill, i * 0.025, i * 0.025 + 0.17);
          if (k > 0) cube(p, mix(-225, x, k), mix(56, y, k), 48, 35, f.t);
        }
        const melt = ramp(f.phase("dome"), 0.69, 0.99);
        p.fade(melt, () => {
          p.box(-116, -235, 232, 13, p.v(-235, -222, "#0753af", "#68ffff"), 5);
          for (let j = 0; j < 4; j++) {
            const u = frac(f.t * 1.7 + j * 0.23);
            p.oval(-72 + 46 * j, -192 - u * 32, 2.2, 3.6, "#cbffff");
          }
          p.line(-101, -223, 107, -223, blue, 1.3);
        });
      });
    },
    depth,
  );
  const drain = ramp(f.phase("drain"), 0.12, 0.51);
  if (drain > 0) {
    const pipe = "M156 -228L156 -260L345 -302";
    p.fade(drain, () => {
      p.path(pipe, null, ink, 18);
      p.path(pipe, null, "#159bcc", 11);
      for (let j = 0; j < 11; j++) {
        const u = frac(f.t * 1.25 + j * 0.09);
        p.line(157 + u * 179, -260 - u * 40, 164 + u * 179, -261 - u * 40, "#9cffff", 2);
      }
      p.glow(156, -234, 33, blue, 0.56);
    });
  }
}
function dome(p: Pen, f: Frame, k: number) {
  if (!k) return;
  p.group(156, 0, 0, 1, () => {
    const count = Math.floor(23 * k);
    const radius = (j: number) => Math.max(14, 230 - 5.3 * j - 0.19 * j * j);
    let path = "M-220 0";
    for (let j = 0; j < count; j++) path += " L" + -radius(j) + " " + j * 17;
    for (let j = count - 1; j >= 0; j--) path += " L" + radius(j) + " " + j * 17;
    p.path(path + "L220 0Z", p.v(0, 393, "#271e37", "#55303b", "#985343"), ink, 3);
    for (let j = 0; j < count; j++) {
      const x = radius(j),
        h = j * 17;
      p.box(-x + 19, h, x * 2 - 38, 16, "#ffc9900c", 1, "#eeb87e1e", 1);
      for (const side of [-1, 1]) {
        const X = side < 0 ? -x : x - 36;
        masonry(p, X, h, 36, 17, 17);
        p.box(X - 2, h, 40, 4, "#9b4e34", 0.7);
        if (j % 4 === 0) p.line(X, h + 5, X + 36, h + 5, gold, 2);
      }
    }
    if (k < 1) {
      const y = count * 17;
      for (const dir of [-1, 1]) {
        const x = dir * (radius(count) - 17);
        p.glow(x, y, 52, "#ffb73f", 0.67);
        p.box(x - 15, y + 50 * frac(f.t * 3), 31, 14, "#d18a48", 2, ink);
      }
    } else {
      masonry(p, -36, 383, 72, 16);
      p.box(-13, 395, 26, 6, "#593239", 3);
      p.poly(
        [
          [-10, 382],
          [11, 382],
          [70, 0],
          [-65, 0],
        ],
        p.v(384, 0, "#ffbc6934", "#fff0bc00"),
      );
      p.path("M-16 391L-9 391L-6 399H8L10 391L17 391", null, ink, 2);
      for (let j = 0; j < 42; j++) p.oval(58 * sin(j) + 4 * sin(f.t + j), frac(f.t * 0.13 + rand(j)) * 297, 1.3, 1, gold);
      p.glow(0, 22, 146, "#43cef9", 0.31);
      p.path("M-37 0V61 Q-37 90 0 111Q37 90 37 61V0", p.v(0, 99, "#f8c675", "#964935", "#512b3c"), "#c9874d", 5);
      for (let i = 0; i < 5; i++) p.box(-29 + i * 13, 1, 10, 63, "#8b4030", 1, ink, 1);
      p.oval(11, 28, 4, 4, gold, ink);
      tiles(p, -193, 2, 386, 11);
    }
  });
}
function winter(p: Pen, f: Frame) {
  const b = f.phase,
    n = night(f),
    w = ramp(b("wall"), 0.23, 0.56);
  // Ice-making basin with a separate rear shading wall.
  if (w > 0) {
    masonry(p, -474, 0, 48, 270 * w);
    masonry(p, -481, 270 * w, 62, 12);
    p.poly(
      [
        [-426, 264 * w],
        [-426, 1],
        [-114, 1],
      ],
      p.grad(-407, 133, -386, 6, "#30254224", "#152d587c"),
    );
  }
  p.box(-425, -39, 313, 45, "#532b37", 4, ink);
  const filled = ramp(b("night"), 0.27, 0.64);
  p.box(-417, -31, 298, 34 * filled, p.v(-31, 5, "#064a94", "#2dd8ee"), 3);
  const frozen = ramp(b("night"), 0.65, 0.96);
  p.box(-417, -31, 298 * frozen, 34 * filled, p.v(-31, 3, "#1d91e2", "#87e9fc", "#edfff9"), 2);
  if (filled > 0 && frozen < 1) {
    for (let j = 0; j < 22; j++) {
      const x = -415 + rand(j) * 280;
      p.line(x, -31 + 33 * filled + sin(j + f.t * 7), x + 10, -31 + 33 * filled, "#dcffff", 1.7);
    }
  }
  const depth = ramp(b("layers"), 0.18, 0.69);
  const blocks = 1 - ramp(b("pit"), 0.32, 0.93);
  for (let j = 0; j < 6; j++) {
    const x = -389 + j * 48;
    for (let l = 0; l < 3; l++) cube(p, x, 3 + l * 8, 46, 8 * ramp(depth, l / 3, (l + 1) / 3) * blocks, f.t);
    if (frozen > (j + 0.25) / 6) {
      p.path(`M${x} 3l8 -13l-12 -6l2 -13`, null, "#136bb7", 1);
      p.star(x, 4, 4 + 3 * sin(j + f.t * 4), "#ffffff");
    }
  }
  if (n > 0.01)
    p.fade(n, () => {
      for (let i = 0; i < 118; i++) {
        const x = -700 + rand(i) * 1000 + 12 * sin(i + f.t),
          y = frac(rand(i + 20) - 0.19 * f.t) * 607;
        p.star(x, y, i % 3 === 0 ? 2.3 : 1.2, "#f7ffff", 6);
      }
      p.glow(-290, 1, 148, "#14adff", 0.23);
    });
}
export const ice: SetDraw = (p, f, actors) => {
  const { phase: b, u, id, t } = f;
  cypress(p, -534, 0, 272);
  cypress(p, 411, 0, 255);
  cypress(p, 457, 0, 171);
  if (id === "melt" || (id === "finish" && u > 0.63)) {
    const first = id === "melt";
    if (!first) {
      winter(p, f);
      pit(p, f, 1, 1);
      dome(p, f, 1);
    }
    const progress = first ? ramp(u, 0.03, 0.43) : 1;
    p.box(-32, 0, 10, 40, "#723733", 2, ink);
    p.box(24, 0, 10, 40, "#723733", 2, ink);
    p.box(-43, 38, 90, 9, "#d99d4e", 2, ink);
    tiles(p, -41, 38, 86, 9);
    if (first) {
      p.oval(0, 48, 41 * progress, 4 * progress, blue);
      cube(p, 1, 47, 51 * (1 - progress), 41 * (1 - progress), t);
      if (u > 0.3 && u < 0.6) p.oval(43, 44 - ramp(u, 0.32, 0.6) * 42, 2, 4, blue);
      p.glow(0, 60, 55, "#fff2bb", 0.29);
    } else {
      p.path("M-12 79H13L9 47H-8Z", "#89dfec9c", ink, 1.6);
      p.line(-9, 51, 9, 51, "#dc3731", 3);
      p.path("M-3 54L9 89L19 91", null, "#ffbb36", 3);
    }
    actors.push({ kind: "sami", x: -63, y: 0, size: 0.75, look: -1, move: "surprise", hot: true });
    actors.push({ kind: "noghl", x: 63, y: 0, size: 1.02, flip: true, look: 0.6, move: first ? "idle" : "happy" });
    if (!first) p.oval(51, 26, 4, 2, "#b72e32");
    return;
  }
  winter(p, f);
  const depth = ramp(b("pit"), 0.1, 0.42),
    fill = ramp(b("pit"), 0.42, 0.97);
  pit(p, f, depth, fill);
  if (fill > 0 && fill < 1)
    for (let i = 0; i < 3; i++) {
      const z = frac(fill * 3 + i / 3);
      cube(p, mix(-188, 156, z), 33 + 94 * sin(z * Math.PI) - z * 58, 42, 26, t);
    }
  dome(p, f, ramp(b("dome"), 0.03, 0.51));
  if (id === "night" || id === "wall" || id === "layers") {
    actors.push({ kind: "sami", x: -94, y: 0, size: 0.79, flip: true, move: id === "wall" ? "point" : "pour" });
    actors.push({ kind: "noghl", x: -56, y: 0, size: 0.76, flip: true });
    const flow =
      ramp(b("night"), 0.19, 0.28) * (1 - ramp(b("night"), 0.49, 0.62)) +
      ramp(b("layers"), 0.03, 0.15) * (1 - ramp(b("layers"), 0.26, 0.34));
    p.fade(flow, () => {
      p.path("M-165 78Q-206 83 -223 1", null, blue, 5);
      p.glow(-221, 1, 44, blue, 0.6);
      for (let i = 0; i < 8; i++) p.oval(-223 + 26 * sin(i), frac(t * 4 + i * 0.26) * 10, 1.8, 2, blue);
    });
    if (id !== "wall")
      p.group(-148, 72, 0.25 + 0.9 * flow, 0.74, () => {
        p.path("M-14 3 Q-36 -23 0 -29 Q33 -25 12 4 V20 H-14Z", p.h(-20, 17, "#9b3b22", "#fac376", "#d87532"), ink, 2);
        p.box(-19, 15, 37, 8, "#ffaf55", 2, ink);
        p.line(-20, -8, 18, -8, "#0a9c9b", 6);
        p.path("M10 6Q37 10 14 -14", null, "#bd662c", 5);
      });
  }
  if (id === "pit" || id === "dome" || id === "drain") {
    actors.push({ kind: "sami", x: -78, y: 4, size: 0.59, move: id === "drain" ? "happy" : "swing" });
  }
};
