import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau } from "./math";
import { Pen, ink, gold, blue, steam } from "./pen";
import { shot, range, pin, wood, lamp, beam, belt, wheel, trail, pulse, burst, drifting, type Place } from "./place";
import { horizon, river, skyline } from "./landscape";
import { sam, noghl, player } from "./ensemble";
import { envelope, clock } from "./press";
import { tiles, masonry } from "./town";
const { sin, cos, sqrt, PI } = Math;
function dough(p: Pen, x: number, y: number, r: number, a = 0) {
  p.group(x, y, a, r / 10, () => {
    p.oval(0, 0, 10, 9, p.v(-9, 9, "#d88136", "#fff2b0", "#fffcd6"), "#732e27", 1.3);
    p.path("M-6 1Q-6 7 0 6", null, "white", 1.7);
  });
}
function loaf(p: Pen, x: number, y: number, w: number, a = 0) {
  p.group(x, y, a, w / 28, () => {
    p.oval(0, 0, 28, 12, p.v(-12, 10, "#ad4322", "#ed9d31", "#ffd881"), "#7e3828", 1.2);
    for (let j = -1; j < 2; j++) p.path(`M${j * 11 - 6} -6 q8 1 11 14`, null, "#bd5e20", 3);
    for (let i = 0; i < 24; i++)
      p.oval((rand(i) - 0.5) * 39, rand(89 + i) * 14 - 7, 1, 0.43, i % 2 ? "#fff1c6" : "#692721", undefined, 0, i);
  });
}
function sack(p: Pen, x: number, y: number, k: number) {
  p.group(x, y, 0, k, () => {
    p.path("M-15 0 Q-26 14 -6 33L-10 42L11 41L7 34Q25 12 16 1Z", p.h(-19, 18, "#835136", "#f7dfb4", "#e19752"), "#632e2a", 1.4);
    p.line(-7, 33, 8, 33, "#9d362c", 3);
    for (let j = -1; j < 2; j++) p.oval(j * 5, 18, 3, 7, "#a16a38", undefined, 1, j * -0.6);
  });
}
function tandoor(p: Pen, x: number, y: number, k: number, t: number) {
  p.group(x, y, 0, k, () => {
    p.box(-55, 0, 110, 24, "#77302a", 3, ink, 2);
    p.path("M-50 24Q-62 89 0 95Q62 89 50 24Z", p.h(-52, 50, "#6e2929", "#d3733c", "#ffc064", "#a7462b"), "#431e25", 2.5);
    for (let i = 0; i < 5; i++) {
      const a = 26 + i * 13,
        d = 52 - i * i * 0.68;
      p.line(-d, a, d, a, "#8738278f", 1);
    }
    p.path("M-32 19 V39C-32 78 32 78 32 39V19Z", "#211628", "#823a26", 6);
    for (let j = -3; j <= 3; j++)
      p.group(7 * j, 22, 0, 1, () => {
        p.path(`M-8 0Q-9 13 ${sin(8 * t + j) * 9} ${19 + 11 * cos(12 * t + j)}Q9 9 10 0Z`, j % 2 ? "#ff4718" : "#ffba29");
      });
    p.glow(0, 29, 60, "#ff5a14", 0.7 + 0.05 * sin(17 * t));
    p.glow(0, 32, 28, "#ffb32a", 0.78);
    wood(p, -57, 12, 114, 10, true);
    loaf(p, -15, 28, 21);
    loaf(p, 15, 28, 21);
  });
}
function cabin(p: Pen, f: Frame, angle: number) {
  const { t, id, u } = f;
  const front = 1 - ramp(f.phase("float"), 0.3, 0.52);
  const side = shot(f, "balance", 0.25, 0.4),
    sacks = shot(f, "balance", 0.42, 0.66);
  const oven = mix(119, 4, side);
  p.box(-174, 0, 348, 193, p.v(10, 203, "#914131", "#ce6939", "#8b4937"), 5, ink, 3);
  for (let i = 0; i < 14; i++) p.box(-169 + i * 24, 3, 23, 186, p.h(0, 300, "#ffbe752d", "#4a162732"), 0, "#713725", 1);
  for (let j = 0; j < 2; j++) {
    const x = j * 137 - 156;
    for (let i = 0; i < 2; i++) {
      wood(p, x, 110 + i * 34, 114, 6);
      for (let k = 0; k < 4; k++) loaf(p, x + 16 + k * 26, 122 + i * 34, 14);
    }
  }
  p.glow(0, 66, 182, "#ffc15a", 0.28);
  tandoor(p, oven, 6, 1.05, t);
  lamp(p, 61, 155, 0.69, t);
  for (let i = 0; i < 3; i++) {
    const k = ramp(sacks, i * 0.17, i * 0.17 + 0.63);
    if (k > 0.001) for (const d of [-1, 1]) sack(p, d * (99 + i * 24), 8, k * 0.94);
  }
  for (const x of [-129, -43, 37]) wood(p, x, 1, 8, 47);
  wood(p, -151, 41, 244, 10, true);
  for (let i = 0; i < 6; i++) {
    const roll = shot(f, "tilt", 0.53 + i * 0.036, 0.81 + i * 0.024) - shot(f, "balance", 0.33, 0.63);
    const from = -132 + 24 * i,
      x = mix(from, -9 + i * 16, roll);
    dough(p, x, 60 + 2 * sin(29 * roll) * sin(roll * PI), 8.8, -(x - from) / 9);
  }
  if (id === "tilt" || id === "balance") {
    const n = -angle;
    p.c.setLineDash([6, 6]);
    p.line(-172, 101 - 172 * n, 172, 101 + 172 * n, "#ffd564e3", 1.4);
    p.c.setLineDash([]);
    p.group(-6, 101, n, 1, () => {
      p.box(-32, -6, 64, 12, "#de9849", 4, ink);
      p.oval(197 * angle, 0, 5, 4, "#9affd1", ink, 1);
    });
  }
  p.fade(front, () => {
    masonry(p, -173, 0, 346, 180, 17);
    p.path("M-148 0L-148 85Q-113 151 -73 85V0Z", p.h(-148, -73, "#063c42", "#1e938a", "#0b5964"), "#471b20", 5);
    for (let i = 0; i < 5; i++) p.line(-140 + 15 * i, 4, -140 + 15 * i, 85, "#0f3e43", 2);
    for (const h of [13, 73]) p.box(-148, h, 74, 7, "#903638", 0, ink);
    p.oval(-84, 51, 5, 5, gold, ink);
    p.box(-43, 28, 187, 86, "#662a21", 2, ink, 4);
    for (let j = 0; j < 3; j++) {
      p.box(-36 + j * 60, 33, 53, 72, p.v(30, 105, "#ff9b35", "#ffe9a8"), 4);
      for (const i of [0, 1, 2]) loaf(p, -8 + j * 60, 49 + i * 17, 20);
    }
    wood(p, -51, 20, 201, 12, true);
    tiles(p, -157, 126, 314, 16);
    p.box(-72, 152, 144, 50, "#103946", 9, gold, 3);
    loaf(p, 0, 177, 44, -0.15);
  });
  for (const x of [-179, 170]) beam(p, x, 0, x, 193, 10, true);
  p.box(-201, 182, 397, 28, "#ab352a", 4, ink, 2);
  for (let i = 0; i < 16; i++) {
    const x = -202 + i * 25,
      c = i % 2 ? "#ffe99d" : "#df4530";
    p.path(`M${x} 208h25v-27q-11 -22 -25 0Z`, c, "#6e272b", 1);
  }
  wood(p, -210, 206, 420, 9, true);
  if (front > 0.2) loaf(p, 0, 207, 36);
  p.box(112, 214, 21, 41, "#a64931", 1, ink, 2);
  wood(p, 106, 251, 33, 7, true);
  steam(p, 122, 258, t * 0.6, 26, 29, "#fff6cac4");
  wood(p, -213, -15, 426, 21, true);
}
function rowboat(p: Pen, x: number, y: number, t: number, k: number) {
  p.group(x, y, 0.04 * sin(t * 3), k, () => {
    player(p, t, "post", 3, 12, 0.84, "hand");
    p.path("M-99 31H94 Q70 -11 42 -10 H-56 Q-79 -10 -99 31Z", p.v(-12, 31, "#491f2c", "#af4427", "#ef933b"), ink, 3);
    p.line(-91, 19, 82, 19, "#ffd58c", 3);
    wood(p, -101, 28, 199, 8);
    p.oval(-43, 14, 13, 13, "#fff0", ink, 7);
    beam(p, -62, 0, -12, 42, 5);
    envelope(p, 43, 102, 0.67, -0.14 + 0.06 * sin(t * 2));
  });
}
function waterLevel(f: Frame) {
  const b = f.phase;
  return (
    131 +
    4 * sin(f.t * 2) -
    162 * shot(f, "tide", 0.51, 0.77) +
    185 * shot(f, "tilt", 0.03, 0.34) -
    120 * shot(f, "posts", 0.55, 0.72) +
    97 * shot(f, "posts", 0.75, 0.95) -
    49 * shot(f, "bridge", 0.15, 0.42) +
    60 * shot(f, "bridge", 0.7, 0.96) -
    142 * shot(f, "finish", 0.05, 0.32) +
    171 * shot(f, "finish", 0.39, 0.59) -
    95 * shot(f, "finish", 0.74, 1)
  );
}
export const tideoven: Place = {
  sky: (p, f) => horizon(p, f, "coast"),
  distance: (p, f) => {
    p.group(f.cam.x * 0.46, 133, 0, 1, () => skyline(p, f, 0, 0.25));
    river(p, f, waterLevel(f), 0);
  },
  draw: (p, f) => {
    const { t, u, id } = f,
      W = waterLevel(f);
    const slide = shot(f, "float", 0.38, 0.73);
    const x = 201 * range(f.idx + u, 4.78, 5, 5.22, 5.45);
    const y = mix(195 * shot(f, "tide", 0.38, 0.59), W + 21, slide);
    const angle = -0.116 * range(f.idx + u, 3.47, 3.81, 4.25, 4.54);
    const jetty = 162;
    for (let i = 0; i < 4; i++) {
      const a = -445 - i * 69;
      beam(p, a, -584, a, jetty, 16);
    }
    wood(p, -791, 143, 368, 21, true);
    const posts = shot(f, "posts", 0.3, 0.54);
    if (posts > 0)
      for (const s of [-1, 1])
        for (const offset of [0, 15]) {
          const a = 219 * s + offset;
          p.box(a - 6, -365, 12, -21 + 365 + posts * 364, p.h(a - 7, a + 7, "#112941", "#86a495", "#11345b"), 1, ink);
          p.box(a - 10, -26 + posts * 364, 20, 10, "#eeb853", 2, ink);
          for (let j = 0; j < 7; j++) p.line(a - 6, j * 42, a + 4, j * 42, gold, 2);
        }
    p.group(x, y, angle, 1, () => {
      if (slide < 0.99) for (let s of [-1, 1]) beam(p, 153 * s, -473, 153 * s, 0, 19);
      if (slide > 0)
        p.group(
          0,
          -12,
          0,
          1,
          () => {
            p.path("M-208 0H212L172 -68H-172Z", "#643237", ink, 3);
            p.path("M-189 -9H192L164 -56H-160Z", p.v(-52, -12, "#112341", "#164b64"), gold, 2);
            for (let j = -3; j < 4; j++) p.line(j * 41, -9, j * 41, -55, "#a9674d", 6);
          },
          slide,
        );
      cabin(p, f, angle);
    });
    if (posts > 0.77)
      for (const s of [-1, 1]) {
        p.box(219 * s - 20, y - 12, 54, 23, p.v(y - 13, y + 12, "#995332", "#ffc35c", "#ffe890"), 3, ink, 2);
        p.oval(219 * s + 7, y, 5, 5, "#412035", gold, 1.2);
      }
    if (id === "tide") {
      const q = ramp(u, 0.72, 0.92);
      p.group(
        -197,
        -21,
        0,
        1,
        () => {
          beam(p, -9, 0, 4, 229);
          beam(p, -40, 0, -26, 229);
          for (let i = 0; i < 12; i++) wood(p, -42 + 1.15 * i, 12 + 18 * i, 38, 5, true);
        },
        q,
      );
    }
    if (f.idx <= 2) {
      const x1 = mix(-176, -307, ramp(f.phase("hook"), 0.25, 0.69)) + 8 * sin(1.7 * t);
      rowboat(p, x1, W, t, 0.84);
    }
    p.fade(f.idx <= 2 ? 0.58 : 0.33, () => river(p, f, W));
    // Wind-driven ripples pass under the little harbour duck.
    const duckX = 293 + 56 * sin(t * 0.73);
    p.group(
      duckX,
      W + 3,
      0.04 * cos(3 * t),
      cos(t * 0.73) < 0 ? 1 : -1,
      () => {
        p.oval(0, 0, 29, 2, "#bdf9e4a0");
        p.oval(1, 8, 17, 8, "#fbd451", ink, 1.3);
        p.oval(-12, 18, 8.5, 9, "#ffe273", ink, 1.4);
        p.oval(-15, 19, 1.6, 2, ink);
        p.oval(-21, 15, 4, 2, "#ff7b32", ink, 1);
        p.oval(5, 9, 10, 5, "#fba737", undefined, 0, 0.24);
      },
      1,
    );
    if (id === "hook") {
      for (let i = 0; i < 9; i++)
        p.oval(
          -87 + 8 * sin(i + 3 * t),
          54 + frac(t * 0.52 + rand(i)) * 75,
          1.6 + (i % 3),
          2 + (i % 3),
          "#a9ffff7c",
          "#ecf9ef",
          0.5,
        );
      const fx = -104 + 37 * sin(2 * t);
      p.group(fx, 69 + 4 * sin(3 * t), 0, 1, () => {
        p.poly(
          [
            [-7, 0],
            [-21, 9],
            [-21, -7],
          ],
          "#ff9843",
        );
        p.oval(2, 0, 15, 9, "#ffab3d", ink);
        p.oval(10, 2, 2, 2, ink);
      });
    }
    if (id === "float")
      for (let j of [-130, 0, 130])
        p.fade(ramp(u, 0.63, 0.95), () =>
          trail(
            p,
            [
              [j, -106],
              [j, -51],
            ],
            t,
            1,
            blue,
            3,
          ),
        );
    const b = shot(f, "bridge", 0.4, 0.75),
      H = y + 11 - jetty,
      L = sqrt(256 ** 2 - H ** 2),
      end = -439 + L;
    if (b > 0) {
      p.fade(b, () => {
        beam(p, -439, jetty, end, y + 11, 12, true);
        p.oval(-439, jetty, 13, 13, "#753523", ink);
        p.oval(-439, jetty, 6, 6, gold);
        wheel(p, end, y + 7, 11, L * 0.16, "iron");
        for (const q of [0, 0.5, 1]) beam(p, -439 + L * q, jetty + H * q, -439 + L * q, jetty + H * q + 34, 4);
        beam(p, -439, jetty + 34, end, y + 45, 3);
      });
    }
    if (f.idx >= 7) {
      const q = shot(f, "delivery", 0.1, 0.42),
        s = shot(f, "delivery", 0.61, 0.87);
      const u1 = mix(-432, -166, q),
        v = jetty + H * q + 6;
      player(p, t, "post", u1, v, 0.57, q < 1 ? "walk" : "hand");
      sam(p, t, -77, y + 7, 0.56, id === "finish" ? "surprise" : "pour", true, -0.27);
      envelope(p, mix(u1 + 28, -101, s), mix(v + 57, y + 59, s), 0.47, -0.15);
      const roll = shot(f, "delivery", 0.36, 0.55);
      loaf(p, mix(-71, u1 + 24, roll), v + 58 + 15 * sin(roll * PI), 17, 0.18);
      if (id === "finish") {
        noghl(p, t, 118, y + 9, 0.91, "happy", true);
        clock(p, 43, 223 + y, 34, 10 * 3600 + u * 3600);
        for (const y1 of [12, 171]) p.glow(-214, y1, 47, gold, 0.75);
      }
    }
    pin(p, f, "float", -288, W + 26, 53);
    pin(p, f, "tilt", 119 + x, y + 68, 45);
    pin(p, f, "balance", ovenCenter(f), y + 52, 46);
    if (posts > 0.45) pin(p, f, "posts", -215, y, 21);
    pin(p, f, "bridge", -439, jetty, 20);
    pin(p, f, "delivery", -156, y + 61);
  },
  atmosphere: (p, f) => drifting(p, f, false, 0.28),
};
function ovenCenter(f: Frame) {
  return mix(119, 4, shot(f, "balance", 0.25, 0.4));
}
