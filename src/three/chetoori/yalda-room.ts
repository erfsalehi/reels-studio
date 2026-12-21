import type { Frame } from "./clock";
import { Pen, ink, gold } from "./pen";
import { mix, ramp, frac, rand, sat } from "./math";
import { wood, lamp, burst } from "./place";
import { fir } from "./landscape";
import { noghl, player, sam } from "./ensemble";
import { tiles } from "./town";

const { sin, PI } = Math;

// Use the same rind, stalk and highlights for the seedling, harvest and table.
export function melon(p: Pen, x: number, y: number, size: number, square: number, sap = 0) {
  if (size <= 0) return;
  p.group(x, y, 0, size, () => {
    const r = mix(35, 10, square),
      w = 35 + 4 * square;
    const outline = new Path2D();
    outline.roundRect(-w, 0, w * 2, 70, r);
    p.shade(outline, p.grad(-18, 70, 23, 1, "#d4e758", "#7bb92a", "#42a441", "#075239"), "#21362c", 2.5);
    p.c.save();
    p.c.clip(outline);
    for (let i = -4; i <= 4; i++) {
      const a = i * 11,
        b = a * (0.42 + 0.4 * square);
      p.path(
        `M${b} 73 Q${a} 60 ${a} 41 l-2 -4 3 -8 -2 -5 Q${a} 9 ${b} -3`,
        null,
        p.v(0, 70, "#003d32", "#088449", "#24722c"),
        5.4,
      );
      p.path(`M${a - 4} 41l1 7 -2 6 1 4`, null, "#f1ff9575", 1);
    }
    p.flecks(-38, 0, 76, 70, 113, 1.3);
    p.box(-41, 0, 82, 70, p.h(-40, 40, "#1137328c", "#beff7312", "#19964d00", "#0c46379e"));
    p.oval(-21, 54, 4, 9, "#f4ffe79e", undefined, 0, -0.55);
    p.oval(-14, 61, 2.4, 2.7, "#fbffe6af");
    p.c.restore();
    p.path("M1 69 Q4 85 15 79Q20 78 21 73", null, "#28432b", 5);
    p.path("M1 69 Q4 85 15 79Q20 78 21 73", null, "#84a137", 2.7);
    p.path("M3 73 Q-9 90 -26 79 Q-25 62 3 73Z", p.h(-26, 4, "#d2e549", "#458938"), "#1a4932", 1.3);
    p.path("M-21 77Q-9 78 3 73", null, "#f0f178", 1);
    if (sap > 0) {
      const h = 12 * sat((sap - 0.72) / 0.28) ** 2;
      p.group(21, 73 - h, 0, sap, () => {
        p.glow(0, -6, 15, "#fff592", 0.46);
        p.path(
          "M0 1C-1 -3 -9 -11 -1 -13C8 -13 3 -4 0 1Z",
          p.v(0, -13, "#fff2ba", "#ffd64a", "#de7630"),
          "#fffcdf",
          0.8,
        );
        p.oval(-1.6, -8, 1, 1.9, "#fff");
        p.star(2, -11, 3.8, "white");
      });
    }
  });
}

export function roomWall(p: Pen, t: number) {
  p.box(-700, -620, 1400, 1300, p.v(-115, 361, "#241634", "#783442", "#a1573d", "#361b32"));
  for (let x = -420; x <= 420; x += 34) p.line(x, 0, x, 400, "#39193139", 2);
  p.box(-162, 0, 324, 250, p.h(-165, 165, "#3d1a2e", "#a75536", "#391c32"), 4, "#e39957", 3);
  const win = "M-112 29V137Q-112 205 0 232Q112 205 112 137V29Z";
  p.path(win, p.v(25, 216, "#80b3cc", "#174178", "#071835"), "#461c2c", 11);
  p.clip(win, () => {
    p.oval(62, 173, 21, 21, "#fff8cd");
    p.glow(62, 173, 58, "#ffe7a7", 0.45);
    p.path("M-125 91L-80 156 -20 98 0 119 95 78 123 135V22H-125Z", "#29497b");
    p.path("M-125 91L-80 156 -39 116 -78 135 -85 122 -88 135Z", "#d2e4ff");
    for (let i = 0; i < 6; i++) fir(p, -104 + 42 * i, 31, 56 + rand(i) * 63, true, true);
    for (let i = 0; i < 90; i++)
      p.oval(-112 + rand(i) * 224, frac(rand(i + 42) - t * 0.14) * 236, 1.15, 1.15, "#f4ffffc7");
    for (let i = -2; i < 3; i++) p.line(i * 43, 24, i * 43, 232, "#471c29", 4);
    for (const y of [83, 144, 200]) p.line(-116, y, 116, y, "#6b3228", 4);
    for (let i = -5; i <= 5; i++) {
      p.line(i * 44, 194, i * 44 + 43, 237, "#471c29", 3);
      p.line(i * 44, 194, i * 44 - 43, 237, "#471c29", 3);
    }
  });
  p.path(win, null, "#fac374", 3);
  tiles(p, -163, 234, 327, 16);
  for (const x of [-139, 139]) {
    p.line(x, 232, x, 206, ink, 2);
    lamp(p, x, 195, 0.84, t);
    p.glow(x, 186, 68, "#fb8223", 0.39);
  }
  for (const x of [-222, 222]) {
    p.box(x - 38, 5, 76, 218, "#512331", 4, ink, 4);
    for (let i = 0; i < 5; i++) wood(p, x - 34 + i * 14, 7, 13, 210);
    p.oval(x - 19, 87, 6, 6, gold, ink);
    for (const y of [45, 160]) tiles(p, x - 35, y, 70, 9);
  }
  p.box(-540, -340, 1080, 345, p.v(-265, 0, "#211829", "#79403b"));
  for (let i = -12; i <= 12; i++) p.line(i * 35, 2, i * 69, -300, "#492339", 1.4);
  tiles(p, -338, -5, 676, 11);
  p.box(-260, -117, 520, 120, p.v(-117, 3, "#371630", "#872440", "#481731"), 3, ink);
  for (const y of [-104, -30]) tiles(p, -257, y, 514, 13);
  for (let j = -10; j <= 10; j++) {
    p.star(j * 23, -64, 10, j % 2 ? "#b44b39" : "#d08850", 8);
    p.star(j * 23, -64, 5, "#5a1830");
  }
}

export function korsi(p: Pen) {
  p.oval(0, -5, 117, 10, "#2613228f");
  p.path(
    "M-85 46Q-89 16 -106 -5Q-78 -17 -53 -10Q-36 -16 -18 -11Q11 -19 30 -9Q55 -15 66 -10Q84 -16 104 -6L86 46Z",
    p.v(-10, 43, "#781631", "#bf343a", "#67112a"),
    ink,
    2,
  );
  for (let j = -5; j <= 5; j++) {
    const x = j * 16;
    p.star(x, 18, 8, gold, 8);
    p.star(x, 18, 5, "#1b7873", 6);
    p.line(x - 6, 1, x + 6, 1, "#efae52", 1.8);
  }
  tiles(p, -86, 30, 172, 11);
  wood(p, -92, 41, 184, 10, true);
  p.box(-93, 48, 186, 4, "#ffdca2", 2, ink, 0.9);
}
function pom(p: Pen, x: number, y: number) {
  p.group(x, y, 0, 1, () => {
    p.oval(0, 0, 10, 10, p.grad(-5, 9, 3, -8, "#ffa347", "#e32530", "#771435"), ink, 1);
    p.path("M-4 9L-6 14 -1 11 0 15 3 11 6 13 4 8Z", "#f57f3d", "#87242a", 0.8);
    p.oval(-4, 5, 1.5, 2, "#fff9c8b3");
  });
}

export function carry(u: number, t: number) {
  const step = ramp(u, 0.23, 0.515),
    lower = ramp(u, 0.488, 0.596),
    release = ramp(u, 0.596, 0.71);
  const x = mix(-128, -8, step),
    y = 52 + 25 * (1 - lower) + 2 * sin(t * 9) * sin(step * PI);
  const ox = x - 58 - 42 * release;
  const hands: [[number, number], [number, number]] = [
    [mix(x - 19, ox + 21, release), mix(y + 3, 52, release)],
    [mix(x - 35, ox - 10, release), mix(y + 15, 51, release)],
  ];
  return { x, y, ox, step, release, hands };
}
export function flashback(u: number) {
  const flight = sat((u - 0.857) / 0.056),
    after = sat((u - 0.913) / 0.087);
  const x = -8 + 100 * sat((u - 0.776) / 0.081) ** 1.25 + 67 * flight + 48 * after;
  const y = 52 - 64 * flight ** 2 + 44 * after * (1 - after);
  return { x, y, rotation: -(x + 8) / 31 };
}

export function room(p: Pen, f: Frame) {
  const { t, u } = f,
    first = f.id === "hook",
    lastYear = !first && u >= 0.776;
  roomWall(p, t);
  const { x, y, ox, step, release, hands } = carry(u, t);
  const walking = (step > 0 && step < 1) || (release > 0 && release < 1);
  if (first) player(p, t, "gramps", ox, 0, 0.87, walking ? "walk" : "idle", false, -0.38, hands);
  else player(p, t, "gramps", -116, 0, 0.83, lastYear ? "worry" : "smile", false, -0.43);
  sam(p, t, lastYear ? -59 : 115, lastYear ? 11 : 1, 0.71, first || lastYear ? "surprise" : "happy", !lastYear, -0.37);
  korsi(p);
  const dish = first ? 62 : -65;
  p.oval(dish, 54, 25, 4, "#f6d595", ink, 1.3);
  pom(p, dish, 72);
  pom(p, dish - 11, 64);
  pom(p, dish + 10, 64);
  if (first) {
    p.fade(ramp(step, 0.48, 1), () => p.oval(x, 53, 35, 3.5, "#33203377"));
    melon(p, x, y, 0.91, 1, ramp(u, 0.758, 0.972));
    // The scarf leaves the striped rind and fresh stalk visible.
    p.group(x, y, 0, 1, () => {
      p.path(
        "M-37 47 Q0 25 37 47L41 6Q36 -1 0 0Q-34 -2 -41 7Z",
        p.h(-42, 42, "#67192e", "#e83037", "#8f1436"),
        ink,
        1.8,
      );
      p.path("M-37 42Q0 21 37 42M-37 38Q0 17 37 38M-37 10Q-6 -1 37 10", null, gold, 1.45);
      for (let j = -2; j < 3; j++) {
        p.star(j * 14, 15 + j * j * 1.6, 6, gold, 8);
        p.star(j * 14, 15 + j * j * 1.6, 3, "#236b64");
      }
      p.fade(1 - ramp(release, 0, 0.23), () => {
        p.oval(-34, 15, 6, 6.6, "#efab73", ink, 1);
        p.oval(-32, 18, 5, 2.6, "#ffd68a", ink, 0.7, 0.42);
      });
    });
  } else if (lastYear) {
    const ball = flashback(u);
    p.oval(ball.x, ball.x < 93 ? 53 : -11, 29, 3, "#31142265");
    p.group(ball.x, ball.y + 31, ball.rotation, 0.89, () => melon(p, 0, -35, 1, 0));
    p.fade(ramp(u, 0.907, 0.917) * (1 - ramp(u, 0.941, 0.99)), () =>
      burst(p, 159, -10, ramp(u, 0.91, 0.996), 28, gold),
    );
    p.box(-450, -400, 900, 900, "#fcb2571e");
  } else {
    melon(p, -8, 52, 0.91, 1);
    noghl(p, t, 58, 52, 0.61, "idle", true, 0.15);
  }
  if (!first) p.fade(1 - ramp(Math.abs(u - 0.776), 0, 0.017), () => p.box(-450, -400, 900, 900, "#fff4c2b9"));
}
