import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink } from "./pen";
import { lamp, range, shot } from "./place";

const { sin } = Math;
const curtain = "M-83 456Q43 463 120 458C212 454 218 400 225 332Q243 145 259 -127L117 -127Q157 180 140 387Q139 434 95 434H-83Z";

function lantern(p: Pen, f: Frame, k: number) {
  p.group(165, 128, 0, 1.15, () => {
    p.path("M-47 -50V25Q-46 60 0 74Q46 60 47 25V-50Z", p.v(-50, 74, "#102d44", "#142036", "#04334a"), ink, 4);
    p.glow(0, 0, 100, "#ff9420", 0.57 * k);
    p.glow(0, 0, 49, "#ffaf23", 0.68 * k);
    p.line(0, 69, 0, 19, "#512432", 2.5);
    lamp(p, 0, 3, 1.26, f.t, k);
  });
}

// Parallel streamlines share a smooth crest and accelerate under gravity.
export function cascade(p: Pen, f: Frame, n: number) {
  const t = f.t;
  const lit = f.id === "hook" ? ramp(f.u, 0.239, 0.324) : 1 - ramp(f.phase("cave"), 0.012, 0.21);
  const behind = f.id === "hook" || f.id === "cave";
  p.path(curtain, p.h(109, 259, "#063348", "#057c97", "#31cfda", "#a7fafa", "#45c5d5"), "#094961", 1.3);
  p.clip(curtain, () => {
    p.box(-93, 422, 243, 40, p.v(422, 466, "#084560", "#11999c", "#b2fff6"));
    for (let i = 0; i < 37; i++) {
      const a = rand(7 + i),
        x = 143 + 78 * a,
        off = sin(t * 3 + i) * 3.1;
      p.path(
        "M37 457C130 457 " + (x + off) + " 462 " + x + " 364Q" + (x + off) + " 151 " + (114 + 152 * a + off) + " -131",
        null,
        i % 4 ? "#efffff25" : "#04678c41",
        rand(103 + i) * 7 + 1,
      );
    }
    p.fade(n * 0.59, () => p.box(-90, -155, 397, 650, "#0a2657"));
    if (behind) {
      p.fade(0.82 * lit + 0.08, () => lantern(p, f, lit));
      p.glow(165, 128, 75, "#ff9825", 0.23 * lit);
    }
    for (let i = 0; i < 122; i++) {
      const a = rand(i + 750),
        k = frac(t * (0.72 + 0.146 * a) + rand(i + 383)),
        y = 453 - 679 * k * k;
      const x = 147 + 78 * a + (a - 0.4) * 62 * k * k - 70 * Math.exp(-k * 16) + 2.5 * sin(t * 4 + i);
      const len = (9 + 109 * rand(i + 9)) * Math.min(1, k * 3);
      p.path(
        "M" + x + " " + y + "q" + (1 + sin(t * 4 + i) * 4) + " " + -len * 0.48 + " " + (a - 0.42) * 6 + " " + -len,
        null,
        i % 4 ? "#dbffff88" : "#60feff99",
        0.45 + 2 * rand(i + 40),
      );
    }
    for (let i = 0; i < 27; i++) {
      const a = frac(t * 0.52 + rand(35 + i));
      p.line(-91 + a * 238, 443 + rand(i) * 15, -72 + a * 238, 444 + rand(i) * 14, "#d4fffbc0", 0.62 + rand(46 + i) * 1.6);
    }
  });
  if (behind) p.glow(165, 128, 180, "#ff9b22", 0.34 * lit);
  for (let i = 0; i < 76; i++) {
    const u = frac(rand(i) + t * (0.68 + rand(i + 99) * 0.58)),
      x = 219 + rand(i + 43) * 21 + u * 42;
    p.oval(x, 385 - u * u * 524, 0.45 + rand(i) * 1.4, 1 + u * 5, "#defbffaa");
  }
  for (let i = 0; i < 48; i++) {
    const v = frac(t * 0.87 + rand(49 + i)),
      x = 120 + 150 * rand(i + 39);
    p.fade(1 - v, () => p.oval(x, -115 + v * 45, 15 + v * 15, 10 + v * 27, "#bcf9ff69"));
  }
  for (let i = 0; i < 27; i++) {
    const x = 117 + i * 6;
    p.oval(x, -119 + 4 * sin(5 * t + i * 0.4), 13 + rand(i) * 6, 8 + rand(i + 17) * 14, "#dcffffdb");
  }
  for (let i = 0; i < 76; i++) {
    const u = frac(t * 1.08 + rand(i)),
      a = rand(44 + i) * 2 - 1;
    p.oval(202 + a * (63 + 88 * u), -119 + (149 * rand(15 + i) + 98) * u * (1 - u), 0.5 + rand(i), 1.4 + rand(i), "#e4fffdcf");
  }
}
export function fallingSpray(p: Pen, f: Frame) {
  const b = shot(f, "cave", 0.657, 0.769) * (1 - shot(f, "glass", 0.087, 0.242));
  if (!b) return;
  p.fade(b, () => {
    for (let j = 0; j < 82; j++) {
      const u = frac(rand(j) + f.t * (0.91 + rand(j + 18) * 0.62)),
        x = 150 - u * (135 + rand(j) * 198),
        y = 43 + rand(j + 76) * 121 + 43 * u - 115 * u * u;
      if (y < 13) continue;
      p.line(x, y, x - 5 - 8 * rand(j + 57), y + 2 - 8 * u, "#b7ffffc7", 0.72 + rand(j + 3));
    }
  });
}
export function pane(p: Pen, f: Frame) {
  const k = shot(f, "glass", 0.066, 0.259);
  if (!k) return;
  p.clip("M101 6h37v" + 180 * k + "h-37Z", () => {
    p.box(112, 6, 22, 179, p.h(112, 134, "#227784ba", "#a4f6fd81", "#3498b7b0"), 1, "#e7fffb", 2);
    for (const y of [8, 62, 122, 182]) p.box(106, y - 3, 32, 7, p.v(y - 3, y + 4, "#ac5b2b", "#ffd484"), 1, ink, 1.3);
    for (let i = 0; i < 15; i++) {
      const v = frac(f.t * 0.49 + rand(i + 3)),
        x = 116 + rand(i) * 16;
      p.oval(x, 177 - v * 161, 0.65 + rand(i) * 0.67, 1 + rand(81 + i) * 2, "#b6ffff");
    }
  });
  if (f.id === "glass") {
    const q = ramp(f.u, 0.333, 0.598),
      y = mix(164, 16, q);
    p.fade(range(f.u, 0.28, 0.34, 0.6, 0.635), () => {
      p.glow(133, y, 16, "#b4ffff", 0.6);
      p.group(134, y, 0, 0.62, () => {
        p.path("M0 13C-20 -17 20 -17 0 13Z", "#19cde9", "#f0ffff", 1.6);
        p.oval(-2, -1, 1.3, 1.9, "#f8ffed");
      });
    });
  }
}
export function spill(p: Pen, f: Frame) {
  const k = shot(f, "glass", 0.804, 0.957) * (1 - shot(f, "gutter", 0.6, 0.81));
  if (!k) return;
  const edge = -237 + 284 * k;
  const y = 9 + 11 * k;
  p.path(
    "M-261 8L-261 " + y + "Q-146 " + (y + 3 * sin(f.t * 4)) + " " + edge + " " + y + "l9 -12Z",
    p.v(8, 21, "#007caca1", "#89fcfcbd"),
  );
  p.line(-260, y, edge, y, "#c0ffff", 1.3);
  p.fade(range(f.phase("glass"), 0.87, 0.91, 0.996, 1), () => {
    for (let i = 0; i < 12; i++) {
      const v = frac(f.t * 2 + rand(i));
      p.oval(-20 + (i - 6) * 4 * v, y + 85 * v * (1 - v) * rand(11 + i), 1, 1.8, "#a1fdfb", ink, 0.35);
    }
  });
}
