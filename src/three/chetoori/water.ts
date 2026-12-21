import { Pen, gold, ink, blue, type Pt } from "./pen";
import { mix, ramp, frac, rand, type Frame } from "./clock";
import { masonry, tiles, cypress } from "./town";
import type { SetDraw } from "./stage";
const { sin, cos } = Math;
const tunnel = (x: number) => -14 - (x + 590) * 0.079;
const surface = (x: number) => 230 - 330 * ramp(x, -500, 490);
function winch(p: Pen, x: number, depth: number, amount: number, t: number, dirty: boolean) {
  const y = surface(x);
  p.group(x, y, 0, 1, () => {
    p.box(-35, -depth, 70, depth + 1, p.h(-35, 35, "#231a30", "#4f3240", "#1e172c"));
    for (let i = 0; i < depth / 13; i++) {
      const a = -i * 13;
      for (const side of [-1, 1]) {
        p.box(side * 30 - 5, a - 12, 11, 13, side < 0 ? "#ae6043" : "#7d3b39", 1, ink, 1);
        p.line(side * 30 - 4, a, side * 30 + 4, a, "#e4955f", 1);
      }
    }
    for (const s of [-1, 1]) {
      p.box(34 * s - 18, -4, 36, 13, "#b25434", 1, ink);
      p.box(31 * s - 3, 6, 7, 58, "#813631", 1, ink);
      p.line(32 * s, 12, 32 * s, 63, "#ffc25e", 1);
    }
    p.box(-43, 59, 86, 8, "#a85e38", 2, ink);
    p.line(-40, 66, 40, 66, gold, 2);
    p.group(0, 59, (amount * depth) / 12, 1, () => {
      p.oval(0, 0, 13, 13, "#9d5736", ink, 2);
      p.oval(0, 0, 9, 9, "#542736", gold);
      for (const r of [0, 1, 2]) p.line(9 * cos(r), 9 * sin(r), -9 * cos(r), -9 * sin(r), gold, 1.3);
    });
    const b = 32 - amount * (depth + 13);
    p.line(0, 53, 0, b + 6, "#ffcf80", 2);
    p.group(0, b, 0.08 * sin(t * 4), 1, () => {
      p.path("M-12 0L0 11L12 0", null, "#dbc07d", 2);
      p.oval(0, 0, 12, 4, dirty ? "#bb6835" : "#62f9ff", ink);
      p.path("M-13 0 L-10 -17 L10 -17 L13 0Z", p.h(-13, 13, "#73372e", "#ea9e50", "#8d4737"), ink);
      for (const a of [-4, -13]) p.line(-11, a, 11, a, "#3d2837", 2.5);
    });
  });
}
function droplet(p: Pen, x: number, y: number, r: number) {
  p.group(x, y, 0, r / 10, () => {
    p.glow(0, 0, 31, "#64fffe", 0.55);
    p.path("M0 19C-2 12 -18 1 -8 -9Q0 -17 8 -9C16 1 4 9 0 19Z", p.v(-12, 10, "#086fbc", "#15e1f4", "#96ffff"), "#e4ffef", 1.3);
    p.oval(-4, -2, 2, 4, "#fff");
  });
}
function hillside(p: Pen, f: Frame) {
  const d =
    "M-1450 -101 L-1450 230L-500 230" +
    Array.from({ length: 51 }, (_, i) => {
      const a = -500 + (990 * i) / 50;
      return " L" + a + " " + surface(a);
    }).join("") +
    "Z";
  p.path(d, p.v(244, -105, "#f1a053", "#b45a40", "#77404a", "#5b303f"));
  p.clip(d, () => {
    for (let i = 0; i < 10; i++)
      p.path(`M-1050 ${204 - i * 36} q550 ${-i * 4} 770 -40 t880 -280`, null, i % 2 ? "#55182a36" : "#f5b5693d", 4 + i);
    for (let i = 0; i < 880; i++) {
      const x = -940 + rand(i) * 1370,
        y = -100 + rand(i + 45) * 330;
      if (Math.abs(x - f.cam.x) > f.cam.w * 0.55) continue;
      const r = 0.8 + rand(i + 1) ** 4 * 6;
      p.oval(x, y, r, r * 0.62, i % 5 ? "#4d1e3854" : "#ffd89477", "#55293d21", 0.7, i);
    }
    p.path(d.slice(0, -1), null, "#ffcf74", 13);
  });
  // Blue aquifer between strata. This cross-section exaggerates the grade.
  const wet = "M-1080 1 Q-910 1 -725 -4 T-565 -3 Q-542 -45 -632 -58 Q-771 -67 -999 -42Z";
  p.path(wet, p.v(-58, 0, "#084375", "#058eae", "#23dcdf"), "#173c55", 3);
  p.clip(wet, () => {
    for (let i = 0; i < 97; i++) {
      let x = -981 + rand(i + 9) * 440;
      p.oval(x, -3 - rand(i) * 60, 2 + rand(i) * 6, 2.5, i % 2 ? "#153d6888" : "#97ffff68");
    }
    for (let j = 0; j < 20; j++) {
      const x = -900 + rand(j) * 380 + 6 * sin(3 * f.t + j);
      p.line(x, -7 - rand(j + 17) * 29, x + 12, -7 - rand(j + 17) * 29, "#aeffff8c", 1.4);
    }
  });
  p.line(-882, -2, -565, -2, "#a0ffff", 3);
  for (let i = 0; i < 25; i++) {
    const x = -950 + rand(i) * 1330,
      y = surface(x);
    if (x < -665 || (x > 42 && x < 370)) cypress(p, x, y, 56 + rand(i + 66) * 136);
  }
}
function village(p: Pen, f: Frame, full: number) {
  const { t, u, id } = f;
  p.group(547, -99, 0, 1, () => {
    p.box(-118, 0, 361, 178, p.v(0, 182, "#bd6541", "#ffce82"), 2, ink);
    p.box(-121, 169, 368, 12, "#ffd883", 2, ink);
    tiles(p, -118, 151, 358, 16);
    p.box(-42, 0, 91, 139, "#ab5133", 42, "#ffe3a2", 6);
    p.box(-42, 0, 91, 75, "#ab5133");
    p.box(-35, 3, 77, 125, "#563141", 36);
    p.box(-35, 5, 77, 82, "#563141");
    for (let i = 0; i < 6; i++) p.line(-28 + i * 12, 6, -28 + i * 12, 113 + 10 * sin(i * 0.63), "#854333", 8);
    cypress(p, 115, 0, 266);
    p.box(-119, 0, 351, 7, "#ffcc6d", 1, ink);
    if (id === "drop") {
      p.group(-21, 94, -0.58 - ramp(u, 0, 0.26) * 0.51, 0.7, () => {
        p.oval(-4, 26, 34, 32, p.h(-33, 23, "#af4926", "#ec833d", "#ffc066"), ink, 2);
        p.box(-15, -18, 28, 21, "#a94926", 3, ink, 2);
        p.box(-21, -22, 39, 9, "#eb7639", 3, ink, 2);
        p.line(-33, 14, 24, 14, "#006e74", 8);
        p.line(-33, 14, 24, 14, gold, 2);
      });
      if (u < 0.25) droplet(p, -31 + 19 * ramp(u, 0.04, 0.22), 78 - 61 * ramp(u, 0.04, 0.24), 7);
    }
    p.group(0, -17, 0, 1, () => {
      p.path("M-44 27 L-34 7H-1L9 27Z", p.v(5, 27, "#0a3859", "#0eb3a4"), ink, 1.6);
      p.line(-45, 27, 9, 27, gold, 3);
      p.line(-38, 16, 2, 16, "#7fefe9", 1.7);
      if (full) {
        p.oval(-17, 28, 25, 4, blue);
        p.glow(-19, 31, 34, blue, 0.56);
        p.star(-5, 29, 5 + 2 * sin(8 * t), "white");
      }
    });
  });
}
export const water: SetDraw = (p, f, actors) => {
  const { phase: b, t, u, id } = f,
    dn = ramp(b("well"), 0.06, 0.39),
    dig = b("dig"),
    add = b("shafts"),
    flow = b("stream");
  hillside(p, f);
  // Layered foothills rising over the spring.
  p.path("M-1260 230L-998 503L-948 465L-875 522L-671 230Z", p.v(230, 520, "#a34d3b", "#cb8754", "#ad6352"));
  p.path("M-875 522L-825 450L-859 471L-873 461L-899 478L-926 482Z", "#ffecbf");
  p.path("M-875 522L-671 230L-786 230L-828 303L-811 280L-843 399Z", "#efaa62");
  p.line(-1140, 230, -668, 230, "#ffcc7b", 5);
  const ax = -590;
  if (dn > 0) winch(p, ax, 235 * dn, ramp(b("well"), 0.23, 0.46) * (1 - ramp(b("well"), 0.54, 0.9)), t, false);
  const shaft = [-132, -356, 113, 282];
  shaft.forEach((x, i) => {
    const n = ramp(add, i * 0.066, i * 0.066 + 0.206);
    if (n === 0) return;
    winch(p, x, (surface(x) - tunnel(x) - 30) * n, (1 - ramp(add, 0.35, 0.57)) * n, t, true);
  });
  if (id === "slope") {
    const k = ramp(u, 0.02, 0.52);
    p.c.setLineDash([12, 10]);
    p.line(ax, -2, mix(ax, 525, k), -2, gold, 4);
    p.c.setLineDash([]);
    if (k > 0.91) {
      p.line(390, -5, 390, -86, gold, 6);
      p.poly(
        [
          [372, -63],
          [408, -63],
          [390, -90],
        ],
        gold,
      );
      p.line(ax, -6, 380, -87, "#48feec", 5);
      p.glow(390, -54, 44, gold, 0.45);
    }
  }
  if (dig > 0) {
    const x = dig < 1 ? mix(457, -159, ramp(dig, 0, 0.69)) : mix(-159, -590, ramp(add, 0.51, 1));
    const y = tunnel(x),
      Y = tunnel(473);
    p.poly(
      [
        [x, y],
        [x, y + 65],
        [462, Y + 65],
        [484, Y + 2],
      ],
      p.v(y + 56, Y - 6, "#241c32", "#28192d", "#643338"),
      "#62373b",
      3,
    );
    for (let j = 0; j < 12; j++) {
      const v = 423 - j * 86;
      if (v < x + 19) continue;
      const a = tunnel(v);
      p.box(v - 4, a, 8, 66, "#69343a", 1, "#301c2e");
      p.line(v + 2, a, v + 2, a + 61, "#ba6945", 1.2);
      p.line(v - 14, a + 61, v + 15, a + 60, "#b1603a", 4);
      if (j % 2 === 0) {
        p.glow(v, a + 40, 57, "#ff832a", 0.64);
        p.oval(v, a + 44, 2.5, 5, gold);
      }
    }
    if (id === "dig" || (id === "shafts" && u < 0.91)) {
      actors.push({ kind: "sami", x: x + 34, y: y + 1, size: 0.315, flip: true, move: "swing" });
      p.glow(x + 20, y + 28, 73, "#ff9b49", 0.54);
      for (let i = 0; i < 18; i++) {
        const k = frac(t * 3 + i * 0.33);
        p.oval(x + 21 * k, y + 19 + 19 * sin(k * 4) + rand(i) * 9, rand(i) * 3, 1, gold);
      }
    }
  }
  if (flow > 0) {
    const front = mix(-590, 519, ramp(flow, 0.12, 1));
    const y = tunnel(front);
    p.poly(
      [
        [-603, -17],
        [-602, 0],
        [front, y + 14],
        [front, y - 2],
      ],
      p.v(0, -95, "#3adbed", "#0595ce", "#18dada"),
    );
    p.line(-600, 1, front, y + 14, "#96ffff", 2);
    for (let i = 0; i < 50; i++) {
      const x = -590 + frac(rand(i) + t * 0.29) * 1080;
      if (x > front - 15) continue;
      p.line(x, tunnel(x) + 5, x + 15, tunnel(x) + 4, "#b4ffff", 1.6);
    }
    if (flow < 1 && front < 426) droplet(p, front, y + 21, 11);
  }
  village(p, f, flow === 1 ? 1 : 0);
  if (flow > 0.835) {
    const progress = ramp(flow, 0.835, 0.963);
    p.line(426, -90, 426 + progress * 90, -89, "#064473", 11);
    p.line(426, -87, 426 + progress * 90, -86, "#5ef9fa", 5);
    if (progress < 1) droplet(p, 426 + progress * 90, -76, 10);
    else
      for (let i = 0; i < 8; i++) {
        const k = frac(t * 1.6 + i * 0.31);
        p.oval(513 + 10 * k, -85 - 4 * k + 6 * sin(3.14 * k), 1.6, 1.3, "#aeffff");
      }
  }
  if (["well", "slope"].includes(id))
    actors.push({ kind: "sami", x: -514, y: 231, size: 0.6, flip: true, move: id === "well" && u < 0.4 ? "swing" : "point" });
  if (id === "drop" || id === "finish" || id === "stream") {
    actors.push({
      kind: "sami",
      x: id === "drop" ? 484 : 473,
      y: -92,
      size: 0.72,
      look: -1,
      move: id === "drop" ? "pour" : "happy",
    });
    actors.push({
      kind: "noghl",
      x: 574,
      y: -92,
      flip: true,
      look: id === "drop" ? 1 : -1,
      move: id === "finish" && u > 0.72 ? "happy" : "idle",
    });
  }
};
