import { PI, r, lerp } from "./kit";
import { poster } from "./poster";
import { grade } from "./titles";
import cues from "./cards.json";

export const duration = cues.total_frames / 30;
// The opening is a detail from the transfer. Rewind to an empty deck before showing the complete movement.
export function plan(t) {
  const intro = t < 2.86,
    modern = (t >= 2.86 && t < 11.78) || t >= 41.12;
  const x = intro ? lerp(-1.72, 1.52, r(t, -0.6, 3.37)) : -5.2 + 0.65 * r(t, 31.43, 33.16) + 9.75 * r(t, 34.88, 39.04);
  const z = intro ? 0 : -8.14 * (1 - r(t, 25.89, 29.24)) + 11.42 * r(t, 39.07, 41.52);
  const overhead = (t >= 15.8 && t < 21.95) || (t >= 32.87 && t < 39.17);
  const wheels = t >= 29.75 && t < 32.87;
  const u = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  let view;
  const shot = (eye, aim, fov) => {
    view = [eye, aim, fov, overhead ? [0, 0, 1] : [0, 1, 0]];
  };
  if (intro) {
    const f = u(0, 2.86);
    shot([0.68 - 0.95 * f, 1.01 + f * 1.03, 9.97 + f * 1.67], [x * 0.87, 1.91, 2.83], 52 - 6 * f);
  } else if (t < 4.2) {
    const f = u(2.86, 4.2);
    shot([0.4 - 1.6 * f, 3.57, 1.18 - 0.64 * f], [-7.8, 5.66, 0], 56 + 4 * f);
  } else if (t < 7.94) {
    const f = u(4.2, 7.94);
    shot([5.2 - 7.37 * f, 1.64 + 0.44 * f, -1.23 + 1.54 * f], [-10, 2.36, 0.41], 68);
  } else if (t < 9.72) {
    const f = u(7.94, 9.72);
    shot([5.52 - 4.1 * f, 0.43 + 0.21 * f, 1.51], [-2, 0.11, 1.07], 58);
  } else if (t < 14.29) {
    const f = u(9.72, 14.29);
    shot([5.99 - 5.8 * f, 1.52 + 1.17 * f, 2.14 - f], [-6.84, 2.82, -0.37], 65);
  } else if (t < 15.8) {
    const f = u(14.29, 15.8);
    shot([-1 + 2 * f, 1.68 + 0.54 * f, -4.88], [0.22, 2.47, 5.73], 62);
  } else if (t < 17.69) {
    const f = u(15.8, 17.69);
    shot([0.01, 29 - 2.5 * f, -3.3 + 2 * f], [0, 0, 0], 61);
  } else if (t < 21.95) {
    const f = r(t, 17.7, 20.8);
    shot([-3.61 + 3.46 * f, 26 + 7.82 * f, -9.6 + 4.24 * f], [-3.61 + 3.46 * f, 0, -9.6 + 4.24 * f], 62);
  } else if (t < 24.11) {
    const f = u(21.95, 24.11);
    shot([x + 9.32 - 1.85 * f, 4.93 - 1.21 * f, 4.61], [x, 0.38, 0.38], 68);
  } else if (t < 26.34) {
    const f = u(24.11, 26.34);
    shot([x + 2.55 + 0.67 * f, 1.08 + f * 1.77, 4.78], [x, 0.26, 1.23], 65);
  } else if (t < 29.75) {
    const f = u(26.34, 29.75);
    shot([x + 1.48 - 0.73 * f, 0.71 + 1.33 * f, 6.17 + 4.69 * f], [x, 1.5, z + 2.48], 56);
  } else if (wheels) {
    const f = u(29.75, 32.87);
    shot([x + 1.493 - 0.66 * f, -0.456 - 0.12 * f, 5.023], [x + 1.15, -0.366, 3.51], 62 - 7 * f);
  } else if (t < 35.53) {
    const f = u(32.87, 35.53);
    shot([x + 0.11, 14 + 4 * f, -1.5 + f], [x, 0, 0], 59);
  } else if (t < 39.17) {
    const f = u(35.53, 39.17);
    shot([-0.47 + 0.67 * f, 26.85 - 1.1 * f, -1.91 + 1.75 * f], [-0.47 + 0.67 * f, 0, 0], 62);
  } else if (t < 41.12) {
    const f = u(39.17, 41.12);
    shot([x - 5.54 + 4.48 * f, 2.31 + 1.88 * f, -4.91], [x, 2.15, 0.28 + 5.61 * f], 64);
  } else if (t < 43.57) {
    const f = u(41.12, 43.57);
    shot([x - 1.06 - 2.68 * f, 4.19 - 2.34 * f, -4.91], [x, 2.15, 5.89], 64);
  } else if (t < 45.68) {
    const f = u(43.57, 45.68);
    shot([0.36 - 3.57 * f, 2.3 - 0.85 * f, -1.88], [-7.82, 3.21, 0], 72);
  } else if (t < 47.06) {
    const f = u(45.68, 47.06);
    shot([2.11 - 2.8 * f, 1.84 - f, 1.13], [-0.4 - 2.8 * f, 0.035, 1.19], 53);
  } else {
    const f = u(47.06, 50.9);
    shot([2.6 - 0.86 * f, 3.15 - 0.65 * f, 2.95 - 4.99 * f], [2.6 + 0.63 * f, 3.44 - 0.35 * f, 5.29], 51 + 7 * f);
  }
  return { x, z, modern, wheels, overhead, view, sign: modern && (t < 4.2 || t >= 9.72) };
}
const amber = "#ffcf53",
  paper = "#fff2c4",
  dark = "#092a39",
  red = "#f94d29";
function path(c, p, color = amber, w = 8) {
  c.beginPath();
  for (let [x, y] of p) c.lineTo(x, y);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.lineWidth = w + 5;
  c.strokeStyle = "#082034ac";
  c.stroke();
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
}
function arrow(c, a, b, color) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const end = (d) => [b[0] - Math.cos(angle + d) * 35, b[1] - Math.sin(angle + d) * 35];
  path(c, [a, b], color, 9);
  path(c, [end(0.57), b, end(-0.57)], color, 9);
}
function tag(c, x, y, txt, size = 36, bg = dark, col = paper) {
  c.font = "bold " + size + 'px "Arial Narrow", Arial';
  c.letterSpacing = "2px";
  const w = c.measureText(txt).width + 44,
    h = size * 1.67;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, 7);
  c.fillStyle = bg;
  c.fill();
  c.strokeStyle = col;
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = col;
  c.fillText(txt, x, y + 1);
}
function ring(c, x, y, size, color = amber) {
  c.beginPath();
  c.arc(x, y, size, 0, PI * 2);
  c.strokeStyle = dark;
  c.lineWidth = 12;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 7;
  c.stroke();
}
export function facts(c, t, v) {
  const { x, z, point } = v;
  const i = cues.cards.findLastIndex(([s]) => s <= t);
  const [s, a, b] = cues.cards[i],
    end = cues.cards[i + 1]?.[0] ?? duration;
  grade(c, v.overhead || v.wheels ? 6 : 1.75 + t * 0.79);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.save();
  if (t >= 4.2 && t < 7.94) {
    c.globalAlpha = r(t, 4.2, 4.42) * r(t, 7.94, 7.68);
    path(
      c,
      [
        [224, 340],
        [856, 340],
      ],
      paper,
      5,
    );
    for (const [x, name] of [
      [224, "TOLLENSSTRAAT"],
      [856, "TEN KATEMARKT"],
    ]) {
      ring(c, x, 340, 11);
      tag(c, x, 412, name, 32);
    }
    const u = r(t, 4.77, 7.55);
    path(
      c,
      [
        [224, 340],
        [224 + 632 * u, 340],
      ],
      amber,
      7,
    );
    c.beginPath();
    c.arc(224 + 632 * u, 340, 14, 0, PI * 2);
    c.fillStyle = red;
    c.fill();
    c.strokeStyle = paper;
    c.lineWidth = 4;
    c.stroke();
  }

  if (t >= 15.8 && t < 17.69) {
    const p = point(0, 0, 0),
      q = point(0, 0, 9),
      u = point(6.7, 0, 0);
    arrow(c, p, u, amber);
    arrow(c, p, q, paper);
    path(
      c,
      [
        [p[0] - 60, p[1]],
        [p[0] - 60, p[1] - 60],
        [p[0], p[1] - 60],
      ],
      red,
      7,
    );
    tag(c, p[0] - 124, p[1] - 113, "90°", 42);
  }
  if (t >= 17.69 && t < 21.95) {
    const at = point(x, 4.18, z),
      goal = point(5.2, 0.15, 8.35);
    if (t > 18.06) {
      ring(c, ...at, 99, amber);
      tag(c, at[0], at[1] - 146, "TRAM", 32);
    }
    if (t >= 19.62) {
      const w = r(t, 19.62, 20.51);
      c.setLineDash([12, 18]);
      path(c, [at, [at[0] + (goal[0] - at[0]) * w, at[1] + (goal[1] - at[1]) * w]], paper, 5);
      c.setLineDash([]);
      if (t > 20.48) {
        ring(c, ...goal, 63, amber);
        tag(c, (at[0] + goal[0]) / 2, (at[1] + goal[1]) / 2, "?", 56, red);
        tag(c, goal[0] + 156, goal[1] + 6, "BAY", 34);
      }
    }
  }
  if (t >= 22.4 && t < 26.18) {
    const p = point(x, 0, 1.6),
      k = r(t, 22.4, 22.74);
    c.globalAlpha = k * r(t, 26.18, 25.81);
    path(c, [p, [p[0] + 48, p[1] - 158], [730, p[1] - 158]]);
    tag(c, 710, p[1] - 158, "ROLWAGEN", 37);
    ring(c, ...p, 18);
  }
  if (t >= 32.87 && t < 35.53) {
    const p = point(x, 4.1, 0),
      k = r(t, 32.87, 33.67);
    arrow(c, p, [p[0], p[1] - 253], paper);
    arrow(c, p, [p[0] - 247 * k, p[1]], amber);
    path(
      c,
      [
        [p[0] - 66, p[1]],
        [p[0] - 66, p[1] - 66],
        [p[0], p[1] - 66],
      ],
      red,
      7,
    );
    tag(c, p[0] + 127, p[1] - 252, "TRAM", 35);
    tag(c, p[0] - 199, p[1] + 86, "PLATFORM", 34);
  }
  if (t >= 35.53 && t < 39.17) {
    const target = point(5.2, 0, 0),
      from = point(x + 1.87, 0, 0);
    if (from[0] - target[0] > 56) arrow(c, from, target, amber);
    for (let d of [-1, 1]) path(c, [point(5.2 + d * 0.718, 0, 5.08), point(5.2 + d * 0.718, 0, 9.98)], t > 38.89 ? "#8ff5dc" : amber, 6);
    if (t >= 38.65) ring(c, ...point(5.2, 0, 5.08), 51 + 44 * r(t, 38.65, 39.17), "#92ffd5");
  }

  if (t >= 45.68 && t < 47.06) {
    const start = 2.11 - ((t - 45.68) * 2.8) / 1.38;
    const a = point(start - 1.55, 0, 1.19),
      b = point(start - 6.83, 0, 1.19);
    c.save();
    c.beginPath();
    c.rect(30, 310, 1020, 970);
    c.clip();
    c.lineDashOffset = -t * 175;
    c.setLineDash([32, 19]);
    path(c, [a, b], amber, 8);
    c.restore();
  }
  if (t >= 47.06) {
    const p = point(2.6, 3.443, 5.225),
      q = point(2.6, 3.87, 5.225);
    c.globalAlpha = r(t, 47.09, 47.46) * r(t, 50.58, 50.05);
    ring(c, ...p, Math.abs(p[1] - q[1]) * 1.39);
  }
  c.restore();
  for (let flip of [11.78, 41.12]) {
    const a = Math.max(0, 1 - Math.abs(t - flip) / 0.235);
    c.fillStyle = "rgba(255,230,161," + 0.87 * a * a + ")";
    c.fillRect(0, 0, 1080, 1920);
  }
  poster(c, t, i, s, end, a, b.toUpperCase(), duration);
}
