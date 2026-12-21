import type { Frame } from "./clock";
import { mix, frac, rand, ramp } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { wood, beam, lamp, range } from "./place";
import { carpet, stainedGlass } from "./aftab-village";
import { steam } from "./sun-village";
import { tree } from "./landscape";
import { tiles, cypress } from "./town";
const { sin, cos } = Math;

// A summer valley, with cool distances behind the warm limestone bazaar.
export function sky(p: Pen, f: Frame) {
  const { t, cam } = f;
  const late = range(f.phase("rock"), 0.39, 0.53, 0.651, 0.873);
  p.box(-542, -962, 1084, 1924, p.v(-102, 975, "#fdb46b", "#ffdea0", "#8fdbdf", "#41a9cc", "#25638c"));
  p.fade(late * 0.71, () => p.box(-542, -962, 1084, 1924, p.v(10, 939, "#f28044", "#a04461", "#2c2857", "#0e1838")));
  const x = -310 - cam.x * 0.173,
    y = 551 - (cam.y - 215) * 0.14 - 316 * late;
  p.glow(x, y, 342, "#ffbe3a", 0.51);
  p.glow(x, y, 190, "#fff993", 0.62);
  p.oval(x, y, 70, 70, "#fffbd9");
  for (let j = 0; j < 14; j++) {
    const cx = frac(rand(j) + t * 0.0047 - cam.x * 0.00012) * 1630 - 815,
      cy = 280 + 520 * rand(j + 43);
    p.group(cx, cy, 0, 0.53 + rand(j + 15), () =>
      p.fade(0.57, () => {
        p.path(
          "M-164 0Q-104 15 -79 8Q-49 37 -23 23Q20 78 66 24Q114 23 119 11L180 0Z",
          p.v(0, 42, "#ffeab634", "#fffadd"),
        );
        p.line(-129, -5, -26, -5, "#fff7dd94", 2);
      }),
    );
  }
  for (let layer = 0; layer < 3; layer++) {
    const ridges: Pt[] = [];
    for (let j = -14; j <= 14; j++) {
      const a = j * 76 - (0.16 + layer * 0.072) * cam.x;
      const b = 231 + rand(j + layer * 61) * 206 - 93 * layer - 0.19 * cam.y;
      ridges.push([a, b]);
    }
    const shape: Pt[] = [...ridges, [1290, -1000], [-1290, -1000]];
    const col = ["#94a1b4", "#617589", "#285767"][layer];
    p.poly(shape, p.v(440, -115, col, col, "#f9b779"));
    for (let i = 1; i < ridges.length - 1; i++) {
      const [a, b] = ridges[i],
        l = ridges[i - 1][1],
        r = ridges[i + 1][1];
      p.poly(
        [
          [a - 76, l],
          [a, b],
          [a - 11, b - 64],
          [a - 45, b - 109],
          [a - 37, b - 86],
        ],
        b > l ? "#ffe6b35a" : "#1524472a",
      );
      if (b > l + 49 && b > r + 51 && layer === 0)
        p.poly(
          [
            [a - 43, mix(l, b, 0.434)],
            [a, b],
            [a + 35, mix(b, r, 0.46)],
            [a + 7, b - 22],
            [a - 5, b - 37],
            [a - 4, b - 21],
          ],
          "#fff2d6d9",
        );
    }
    p.fade(late * 0.54, () => p.poly(shape, "#27264f"));
  }
  for (let j = 0; j < 4; j++) {
    const xx = frac(t * 0.032 + 0.12) * 1510 - 773 + j * 37,
      yy = 456 - cam.y * 0.23 + sin(j) * 27;
    const flap = sin(t * 9 + j) * 9;
    p.path(`M${xx - 14} ${yy + flap}q6 4 14 ${-flap}q5 ${flap + 4} 13 ${flap}`, null, "#284354", 2.5);
  }
}

export function pot(p: Pen, x: number, y: number, k: number, t: number, red = true) {
  p.group(x, y, 0, k, () => {
    p.oval(0, 0, 14, 2, "#21173366");
    p.path("M-10 14L-7 0H7L10 14Z", p.h(-10, 10, "#97412d", "#fa8642", "#9d3927"), ink, 1.3);
    p.box(-12, 12, 24, 5, "#f49c4e", 2, ink, 1);
    p.line(-7, 6, 7, 6, gold, 1);
    for (let j = -2; j < 3; j++) {
      const X = j * 5 + sin(t * 2 + j) * 1.6,
        Y = 25 + 8 * cos(j * 2.7);
      p.line(0, 15, X, Y, "#1b613d", 1.3);
      p.oval(X - 2, Y - 3, 6, 3, j % 2 ? "#269151" : "#19563e", "#184436", 0.5, j * 0.59);
      if (red && j % 2 === 0) {
        p.star(X, Y, 6, "#d82629", 6);
        p.oval(X, Y, 1.5, 1.5, gold);
      }
    }
  });
}

function distantHomes(p: Pen, f: Frame) {
  const t = f.t;
  p.group(f.cam.x * 0.19, f.cam.y * 0.47, 0, 1, () => {
    p.path(
      "M-1150 -790V85Q-780 223 -440 107T40 82Q333 179 1100 0V-790Z",
      p.v(-120, 145, "#193f50", "#498683", "#676e55"),
    );
    for (let i = -12; i <= 12; i++) {
      const x = 74 * i,
        y = 26 + 95 * rand(i + 9) + 52 * sin(i * 0.88);
      if (Math.abs(x - 0.81 * f.cam.x) > f.cam.w * 0.6 + 130) continue;
      p.box(x, y - 415, 76, 415, p.v(y - 270, y, "#55626d", "#8c655b", "#d89660"), 0, "#724d45", 1);
      for (let j = 0; j < 3; j++) {
        p.box(x + 8 + j * 21, y - 38, 14, 26, "#4f3c45", 4);
        p.box(x + 10 + j * 21, y - 27, 10, 12, j === 1 ? "#ffba58" : "#42747b", 2);
      }
      p.box(x - 4, y - 8, 84, 8, "#fdd18c", 1);
      p.box(x + 9, y, 9, 13, "#96503c");
      for (let j = 0; j < 3; j++) {
        p.box(x + 8 + j * 21, y - 103, 14, 29, "#44374a", 4);
        p.box(x + 10 + j * 21, y - 100, 10, 19, "#30515d");
      }
      p.box(x - 3, y - 68, 79, 6, "#efaa5e");
      for (let j = 0; j < 9; j++) p.line(x + j * 9, y - 62, x + j * 9, y - 47, "#703b2d", 2);
      p.line(x - 2, y - 47, x + 76, y - 47, "#6b342e", 3);
      if (i % 3 === 0) cypress(p, x + 2, y - 31, 92 + rand(i) * 56);
      if (i % 4 === 0) steam(p, t + i, x + 14, y + 11, 0.63);
    }
    for (let i = -6; i <= 6; i++) {
      const a = i * 92;
      p.group(a, -94 + 0.11 * a, 0, 1, () => {
        p.path(
          "M-46 -220V62H46V-220H36V-7Q36 26 0 42Q-36 26 -36 -7V-220Z",
          p.v(0, 60, "#673e3a", "#b47744"),
          "#63343b",
          2,
        );
        p.box(-47, 60, 95, 9, "#f6b872", 1);
      });
    }
    p.box(-1150, -730, 2300, 948, p.v(-166, 211, "#213752cd", "#37597770", "#6a7a8266", "#fff8d000"));
  });
}

function pane(p: Pen, x: number, y: number, k: number, seed: number) {
  p.group(x, y, 0, k, () => {
    p.box(-18, 1, 36, 53, "#3d2534", 1, "#613224", 2);
    p.box(-15, 4, 30, 46, p.v(3, 50, "#103b4c", seed % 2 ? "#13848a" : "#3f596b", "#f9ad55"), 1);
    for (const a of [-9, 0, 9]) {
      p.line(a, 4, a, 49, "#593134", 2);
      for (const b of [30, 42])
        p.poly(
          [
            [a, b + 5],
            [a - 4, b],
            [a, b - 5],
            [a + 4, b],
          ],
          a === 0 ? "#ba3c33" : gold,
          "#6b3029",
          0.8,
        );
    }
    p.line(-16, 23, 16, 23, "#6c2f22", 3);
    wood(p, -21, -1, 42, 6, true);
  });
}

function home(p: Pen, f: Frame, x: number, y: number, w: number, h: number, seed: number) {
  if (
    x > f.cam.x + f.cam.w * 0.56 + 18 ||
    x + w < f.cam.x - f.cam.w * 0.56 - 20 ||
    y > f.cam.y + f.cam.w ||
    y + h < f.cam.y - f.cam.w
  )
    return;
  p.group(x, y, 0, 1, () => {
    const base = seed % 3 === 0 ? "#ede0b6" : seed % 3 === 1 ? "#e6a360" : "#ce6943";
    p.box(0, 0, w, h, p.grad(0, 0, w, h, "#713a36", base, base, "#98503d"), 2, ink, 1.5);
    p.flecks(0, 2, w, h - 6, 64, 2);
    for (let i = 0; i < 13; i++) {
      const bx = rand(i + seed) * w * 0.77,
        by = rand(i + 9) * h * 0.72;
      p.box(bx, by, 11 + rand(i) * 14, 6, i % 2 ? "#73223618" : "#f2bb6e42", 1);
    }
    const a = w * 0.51;
    p.box(a - 19, 0, 38, 69, "#472737", 2, "#ffca81", 2);
    for (let j = 0; j < 2; j++) {
      const dx = a - 16 + j * 16;
      p.box(dx, 0, 15, 66, j % 2 ? "#135266" : "#147979", 1);
      for (let i = 0; i < 3; i++) p.box(dx + 2, 7 + i * 19, 11, 15, "#1239575c", 1, "#82b989", 0.65);
      p.oval(dx + (j ? 2 : 13), 29, 2.1, 2.1, gold, ink, 0.5);
    }
    pane(p, w * 0.18, 16, 0.91, seed);
    pane(p, w * 0.82, 16, 0.91, seed + 1);
    for (const d of [5, w - 5]) {
      wood(p, d - 3, 1, 6, h);
      beam(p, d, h - 19, d + (d < w / 2 ? 15 : -15), h, 4);
    }
    p.box(-7, h - 8, w + 14, 11, "#422638", 1, ink, 1);
    p.box(-8, h, w + 16, 4, "#ffe3a3", 1);
    for (let i = 0; i < w / 15; i++) p.box(15 * i, h - 5, 6, 5, "#b66536", 1);
    wood(p, -7, -3, w + 14, 7, true);
    const v = seed % 2 ? w * 0.52 : w;
    p.box(-5, 0, v, 20, "#48233499");
    for (let j = 0; j < v / 9; j++) p.box(j * 9, 3, 3, 21, "#773932", 1, "#402030", 0.8);
    wood(p, -6, 20, v + 6, 4, true);
    if (seed % 2 === 0) carpet(p, w * 0.64, 7, 0.37);
    if (seed % 3 === 1) lamp(p, w * 0.37, h - 23, 0.43, f.t);
    pot(p, seed % 2 ? 18 : w - 22, 23, 0.64, f.t);
    if (seed % 4 === 2) pot(p, 40, 23, 0.52, f.t + 0.3);
  });
}

function hill(p: Pen, f: Frame) {
  const cliff =
    "M131 0L148 93 139 130 160 185 144 217 169 263 155 319 157 356 139 404 166 480 156 503 245 506 473 610 1120 725V0Z";
  p.path(cliff, p.h(130, 660, "#583445", "#ab6949", "#734736"), ink, 3);
  p.clip(cliff, () => {
    for (let i = 0; i < 41; i++) {
      const a = i * 18;
      p.line(108, a, 760, a - 31, "#46263866", 1.45);
      for (let j = 0; j < 15; j++) {
        const x = 121 + j * 39 + (i % 2 ? 16 : 0);
        p.box(
          x,
          a - 3 - 0.049 * (x - 121),
          37,
          16,
          ["#fdcca32e", "#763a3982", "#9c644861", "#512f3d54"][(i + 2 * j) % 4],
          2,
          "#3822335c",
          1,
        );
      }
    }
  });
  for (let i = 0; i < 5; i++) {
    const y = 108 + 99 * i;
    // Stairs meet the next roof landing. The shop and the upper spring have their own active deck.
    wood(p, 134, y - 10, 437, 10);
    beam(p, 140, y - 7, 178, y - 41, 7);
    p.box(141, y - 2, 430, 5, "#fdc686");
    if (i < 4)
      for (let j = 0; j < 12; j++) {
        const x = i % 2 === 0 ? 145 + 10 * j : 255 - 10 * j,
          h = y + 8.1 * j;
        p.box(x, h, 12, 9, "#bd7e52", 1, "#452432", 1);
        p.line(x - 1, h + 8, x + 11, h + 8, "#ffe3a0", 2.3);
      }
    if (i < 4) {
      const offset = i % 2 === 0 ? 0 : -16;
      home(p, f, 268 + offset, y, 137 - offset, 94, i);
      home(p, f, 414, y, 137, 94, i + 5);
      if (i % 2 === 0) cypress(p, 411, y + 3, 106);
      if (i === 2 || i === 0) carpet(p, 218 - i * 8, y - 18, 0.5);
      if (i % 2 === 0) lamp(p, 155, y - 27, 0.53, f.t, 0.5);
      if (i % 2 === 1) {
        p.box(166, y + 9, 56, 33, "#332636", 4, ink);
        p.path(`M166 ${y + 38}q25 37 56 0`, "#332636", ink, 1.4);
        for (let z = 0; z < 4; z++) p.box(171 + z * 13, y + 11, 8, 29, "#076977", 1, gold, 0.8);
        tiles(p, 162, y + 6, 64, 8);
      }
      if (i === 1 || i === 3) pot(p, 151, y + 6, 0.78, f.t);
    }
  }
  // Sam's top-floor house has a tall orosi and a shaded veranda.
  p.box(185, 507, 169, 157, p.h(185, 354, "#a15338", "#ffc773", "#c3603e"), 2, ink, 2);
  p.flecks(190, 511, 154, 149, 100, 2.4);
  stainedGlass(p, 255, 536, 0.73);
  pane(p, 317, 574, 0.96, 2);
  wood(p, 183, 509, 7, 158);
  wood(p, 337, 509, 8, 158);
  tiles(p, 183, 645, 163, 13);
  wood(p, 171, 658, 185, 10);
  p.line(170, 669, 357, 669, "#ffd890", 4);
  pot(p, 205, 520, 1.3, f.t);
  pot(p, 313, 527, 0.92, f.t);
  lamp(p, 212, 623, 0.61, f.t);
  tree(p, 466, 578, 204, f.t);
  tree(p, 585, 552, 310, f.t);
}

export function distance(p: Pen, f: Frame) {
  distantHomes(p, f);
  hill(p, f);
  tree(p, -413, 5, 331, f.t);
  tree(p, -490, 0, 248, f.t, true);
}
export function courtyard(p: Pen, f: Frame) {
  p.box(-1200, -1300, 2400, 1316, p.v(-320, 19, "#512c39", "#9f5039", "#e19758", "#ffcf87"));
  for (let i = 0; i < 86; i++) {
    const x = rand(i + 4) * 1150 - 582,
      y = -2 - 320 * rand(i) ** 1.62;
    p.oval(x, y, rand(76 + i) * 13, 1.35, i % 2 ? "#81363452" : "#ffe79770");
  }
  for (let j = 0; j < 9; j++) {
    const y = 2 - j * 29;
    p.line(-910, y, 900, y, "#70332d5c", 1.7);
    for (let k = -13; k <= 13; k++) {
      const x = k * 60 + ((j * 31) % 60);
      p.line(x, y, x + 2, y - 29, "#72363461", 1.6);
    }
  }
  p.group(-228, -8, 0, 2.15, () => carpet(p, 0, 0, 1), 0.43);
  p.oval(-65, 8, 60, 6, "#71364169");
  p.oval(65, 8, 61, 6, "#69334061");
}

// Letters on real placards are rendered in world space with the same
// Persian typeface as the subtitles. The flip undoes the y-up canvas.
export function script(p: Pen, txt: string, x: number, y: number, sz: number, w: number, col: string) {
  p.group(
    x,
    y,
    0,
    1,
    () => {
      p.c.direction = "rtl";
      p.c.textAlign = "center";
      p.c.textBaseline = "middle";
      p.c.font = "900 " + sz + 'px "Vazirmatn", Tahoma, sans-serif';
      p.c.fillStyle = col;
      p.c.fillText(txt, 0, 0, w);
    },
    -1,
  );
}
function vine(p: Pen, x: number, y: number, d: number, t: number) {
  p.group(
    x,
    y,
    0,
    d,
    () => {
      p.path("M0 0Q-11 -31 8 -59T-5 -149", null, "#5b402c", 3.5);
      for (let j = 0; j < 16; j++) {
        const u = j / 16,
          xx = 7 * sin(j * 0.7),
          a = sin(t * 1.6 + j * 0.4) * 0.11;
        p.group(xx, -143 * u, a + (j % 2 ? -1.28 : -0.24), 0.81 + rand(j) * 0.41, () => {
          p.path(
            "M0 0Q5 10 14 9L12 6 22 5 17 1 23 -4Q12 -14 0 0Z",
            p.h(0, 21, "#174538", j % 3 ? "#55852e" : "#a6b93a"),
            "#263427",
            1,
          );
          p.line(0, 0, 16, 1, "#e2cb598c", 0.8);
        });
      }
      for (const a of [23, 73]) {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 5 - i; j++) {
            const X = 4 + j * 4 + 2 * i,
              Y = -a - i * 4;
            p.oval(X, Y, 3.3, 3.3, "#693455", "#2b2538", 0.65);
            p.oval(X - 1, Y + 1, 1, 1, "#d18b99");
          }
      }
    },
    1,
  );
}
export function storefront(p: Pen, f: Frame) {
  const arch = "M-355 17V151Q-355 214 -241 267Q-126 214 -126 151V17Z";
  p.box(-381, 10, 265, 261, p.h(-381, -115, "#a34f32", "#f0b057", "#a84e30"), 1, ink, 3);
  p.flecks(-370, 38, 235, 230, 174, 3);
  p.path(arch, p.v(10, 260, "#bd662f", "#6e2c29", "#22172b"), "#4e2631", 14);
  p.path(arch, null, "#078688", 10);
  p.path(arch, null, gold, 2);
  p.clip(arch, () => {
    for (let j = 0; j < 11; j++) {
      const x = -362 + j * 24;
      p.line(x, 220, x, 15, "#361c2796", 2);
      p.line(x + 3, 167, x + 3, 17, "#ed955223", 2);
    }
    for (let j = 0; j < 2; j++) {
      const y = 85 + 41 * j;
      wood(p, -368, y, 77, 6);
      for (let i = 0; i < 3; i++) {
        const x = -344 + i * 20;
        p.box(x - 8, y + 7, 16, 24, p.h(x - 8, x + 9, "#bd4121", "#ffae47", "#973522"), 4, ink, 1.3);
        p.box(x - 6, y + 29, 12, 4, gold, 1, ink, 1);
        p.star(x, y + 21, 5, gold, 6);
      }
    }
    // A brass two-pan balance suspended beside the vendor.
    p.line(-283, 201, -283, 148, gold, 2);
    p.group(-283, 147, 0.057 * sin(f.t * 2), 1, () => {
      p.line(-26, 0, 26, 0, "#71352b", 5);
      p.line(-26, 1, 26, 1, "#efb651", 2.5);
      for (const a of [-23, 23]) {
        p.line(a, 0, a - 13, -28, gold, 0.9);
        p.line(a, 0, a + 13, -28, gold, 0.9);
        p.path(`M${a - 15} -29q16 -18 30 0Z`, p.v(-38, -26, "#b55923", "#ffe17f"), ink, 1);
      }
      p.oval(0, 0, 5, 5, "#f89d35", ink, 1);
    });
    p.glow(-235, 106, 108, "#f57b16", 0.28);
  });
  for (const x of [-354, -125]) {
    wood(p, x - 7, 14, 14, 165);
    p.box(x - 10, 149, 20, 10, "#974632", 1, ink);
    for (let j = 0; j < 3; j++) p.box(x - 10, 21 + j * 6, 20, 4, "#ecad4e", 1, ink, 0.8);
  }
  for (let i = 0; i < 13; i++) p.star(-336 + i * 16, 173 + 64 * sin((Math.PI * i) / 12), 4.3, gold, 8);
  tiles(p, -376, 263, 259, 16);
  wood(p, -392, 278, 289, 11, true);
  for (let i = 0; i < 9; i++) {
    const x = -368 + 26 * i;
    p.path(`M${x} 208l5 -22q8 -11 22 1l-1 20Z`, i % 2 ? "#0e8a84" : "#0b565e", ink, 1.4);
    p.star(x + 14, 196, 6.3, "#ffd46f", 8);
    p.line(x + 15, 182, x + 15, 176, gold, 1.9);
  }
  wood(p, -374, 205, 272, 9, true);
  if (!f.cover) {
    p.box(-301, 207, 129, 38, "#58252b", 9, ink, 3);
    p.box(-298, 210, 123, 32, "#0c4852", 7, gold, 1.4);
    script(p, "میوه‌سرای عمو جان", -236, 226, 14.4, 111, "#fff3b7");
    // Open the decorative shutters after the question clears the sign.
    const reveal = ramp(f.phase("hook"), 0.374, 0.447);
    if (reveal < 1)
      p.clip("M-300 208H-173V244H-300Z", () => {
        for (const d of [-1, 1]) {
          const x = -236.5 + (32 + 65 * reveal) * d;
          p.box(x - 32, 208, 64, 36, "#0b5b63");
          p.box(x - 29, 211, 58, 30, "#123449", 3, "#f7bd63", 1);
          p.star(x, 226, 13, "#efab52", 8);
          p.star(x, 226, 8, "#a93526", 6);
          for (const z of [-1, 1]) p.star(x + z * 20, 226, 4, "#9cddab", 6);
        }
      });
  }
  for (const a of [-327, -153]) {
    p.line(a, 186, a, 163, "#e49942", 1.3);
    lamp(p, a, 157, 0.69, f.t);
  }
  vine(p, -370, 276, 1, f.t);
  vine(p, -119, 276, -1, f.t + 0.7);
  pot(p, -327, 286, 0.88, f.t);
  pot(p, -172, 286, 1.16, f.t + 0.3);
}
