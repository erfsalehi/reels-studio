import cues from "./cards.json";
import { PI, r, lerp } from "./kit";
const milk = "#fff8e4",
  gold = "#ffd651",
  mint = "#55ffd5",
  night = "#06192f",
  cyan = "#79ecff";
function stroke(c, pts, color, w = 7) {
  c.beginPath();
  for (let [x, y] of pts) c.lineTo(x, y);
  c.strokeStyle = "#04142ea8";
  c.lineWidth = w + 5;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function ring(c, x, y, rad, col) {
  c.beginPath();
  c.arc(x, y, rad, 0, PI * 2);
  c.strokeStyle = night;
  c.lineWidth = 11;
  c.stroke();
  c.lineWidth = 6;
  c.strokeStyle = col;
  c.stroke();
}
function label(c, x, y, s, col = milk, size = 37) {
  c.font = "800 " + size + 'px "Helvetica Neue",Arial';
  c.letterSpacing = ".2px";
  const w = c.measureText(s).width + 44,
    h = size * 1.52;
  x = Math.max(43 + w / 2, Math.min(x, 1037 - w / 2));
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4);
  c.fillStyle = "#06192ff5";
  c.fill();
  c.strokeStyle = col;
  c.lineWidth = 2.5;
  c.stroke();
  c.fillStyle = col;
  c.fillText(s, x, y + 1);
}
function arrow(c, [x, y], [a, b], col, weight = 10) {
  const ang = Math.atan2(b - y, a - x);
  const end = (d) => [a - 32 * Math.cos(ang + d), b - 32 * Math.sin(ang + d)];
  stroke(
    c,
    [
      [x, y],
      [a, b],
    ],
    col,
    weight,
  );
  stroke(c, [end(0.65), [a, b], end(-0.65)], col, weight);
}
function pointer(c, p, x, y, name, col = milk) {
  stroke(c, [p, [x, y]], col, 4);
  c.beginPath();
  c.arc(...p, 9, 0, PI * 2);
  c.fillStyle = col;
  c.fill();
  label(c, x, y, name, col);
}
function direction(c, x, y, sx, sy, t, col) {
  const norm = Math.hypot(sx, sy);
  if (norm < 57) return;
  const phase = (t * 2) % 1;
  for (let j = 0; j < 3; j++) {
    let f = (j + phase) / 3;
    c.save();
    c.translate(x + sx * f, y + sy * f);
    c.rotate(Math.atan2(sy, sx));
    c.globalAlpha = Math.min(1, 6 * f, 6 - 6 * f);
    stroke(
      c,
      [
        [-18, -20],
        [0, 0],
        [-18, 20],
      ],
      col,
      10,
    );
    c.restore();
  }
}
function modelNotes(c, t, { x, z, k, point: p }) {
  const left = -4.28,
    right = 4.28;
  if (t < 17.7) {
    const o = p(0, 0.1, 0),
      b = p(0, 0, -6.7);
    arrow(c, o, p(5.3, 0.1, 0), gold);
    arrow(c, o, b, milk);
    stroke(
      c,
      [
        [o[0] + 61, o[1]],
        [o[0] + 61, o[1] - 61],
        [o[0], o[1] - 61],
      ],
      mint,
      6,
    );
    label(c, o[0] + 143, o[1] - 117, "90°", mint, 50);
  } else if (t < 20.57) {
    const a = p(left, 3.8, z),
      b = p(right, 0, 9.6);
    pointer(c, a, 550, 368, "Hall A", cyan);
    if (t > 18.48) pointer(c, b, 541, 1193, "Hall B", gold);
    if (t > 19.12) label(c, 535, 776, "?", milk, 64);
  } else if (t < 26.28) {
    const spot = p(left + 1.53, 0.1, 1.3);
    pointer(c, spot, Math.min(791, spot[0] + 177), spot[1] + 154, "Platform", gold);
    if (t > 23)
      for (const d of [-1, 1]) {
        const a = p(left + d * 0.718, 0.093, 4.92),
          b = p(left + d * 0.718, 0.093, -4.92);
        stroke(c, [a, b], gold, 5);
      }
  } else if (t < 29.8) {
    label(c, 570, 211, t < 29 ? "1    Roll on" : "Stopped", t < 29 ? cyan : gold, 44);
    const a = p(x, 0, z + 4.48),
      b = p(x, 0, 5);
    if (t < 28.94) direction(c, a[0], a[1], b[0] - a[0], b[1] - a[1], t, cyan);
    if (t > 28.91) {
      const d = p(x, 0, 4.95);
      stroke(
        c,
        [
          [d[0] - 88, d[1]],
          [d[0] + 88, d[1]],
        ],
        gold,
        9,
      );
    }
  } else if (t < 35.51) {
    c.globalAlpha = r(t, 30.11, 30.77) * r(t, 35.42, 34.72);
    const cart = p(x + 1.15, -0.409, 3.75),
      tram = p(x + 0.89, k * 3.27 + 0.48, 1.56);
    if (t < 33.0) {
      ring(c, ...cart, 49, gold);
      pointer(c, [cart[0] + 44, cart[1] + 13], 756, 1214, "Platform wheels", gold);
    } else {
      ring(c, ...tram, 43, cyan);
      ring(c, ...cart, 45, gold);
      pointer(c, [tram[0] + 39, tram[1] - 6], 789, tram[1] - 67, "Tram", cyan);
      pointer(c, [cart[0] + 43, cart[1] + 3], 727, cart[1] + 22, "Platform", gold);
      const o = /** @type {[number,number]} */ ([144, 975]);
      arrow(c, o, [144, 810], cyan, 9);
      arrow(c, o, [309, 975], gold, 9);
      stroke(
        c,
        [
          [189, 975],
          [189, 930],
          [144, 930],
        ],
        milk,
        4,
      );
    }
  } else if (t < 39.22) {
    label(c, 570, 211, t < 38.67 ? "2    Slide across" : "Aligned", t < 38.67 ? gold : mint, 44);
    const a = p(x + 1.88, 0.028, 0),
      b = p(right, 0, 0);
    if (b[0] > a[0] + 55) direction(c, ...a, b[0] - a[0], b[1] - a[1], t, gold);
    for (let d of [-1, 1]) {
      const a = p(right + d * 0.718, 0.115, 5.09),
        b = p(right + d * 0.718, 0.115, 12);
      stroke(c, [a, b], t >= 38.65 ? mint : milk, 6);
    }
    if (t >= 38.58) ring(c, ...p(right, 0, 5.08), 69 + 24 * r(t, 38.58, 39.19), mint);
  } else {
    label(c, 565, 211, "3    Roll off", cyan, 44);
    const a = p(right, 0.09, z + 4.48),
      b = p(right, 0.09, 15.2);
    direction(c, ...a, b[0] - a[0], b[1] - a[1], t, cyan);
  }
}
export function caption(c, t, v) {
  const i = cues.cards.findLastIndex(([s]) => s <= t),
    [s, a, b] = /** @type {[number,string,string]} */ (cues.cards[i]);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineCap = "round";
  if (v.diagram) {
    const shade = c.createRadialGradient(544, 736, 188, 532, 809, 1090);
    shade.addColorStop(0, "#1c5e7600");
    shade.addColorStop(1, "#000d26c9");
    c.fillStyle = shade;
    c.fillRect(0, 0, 1080, 1920);
  } else {
    const flare = c.createRadialGradient(900, 90, 20, 900, 90, 615);
    flare.addColorStop(0, "#ffe59662");
    flare.addColorStop(0.52, "#ffb15214");
    flare.addColorStop(1, "#ffcc7f00");
    c.save();
    c.globalCompositeOperation = "screen";
    c.fillStyle = flare;
    c.fillRect(0, 0, 1080, 850);
    c.restore();
  }
  const g = c.createLinearGradient(0, 1150, 0, 1920);
  g.addColorStop(0, "#06112300");
  g.addColorStop(0.52, "#031427ca");
  g.addColorStop(1, "#031427fa");
  c.fillStyle = g;
  c.fillRect(0, 1110, 1080, 810);
  c.save();
  if (v.diagram) modelNotes(c, t, v);
  if (t >= 4.21 && t < 7.88) {
    c.globalAlpha = r(t, 4.21, 4.48) * r(t, 7.88, 7.56);
    stroke(
      c,
      [
        [219, 307],
        [850, 307],
      ],
      milk,
      4,
    );
    const f = r(t, 4.69, 7.43);
    stroke(
      c,
      [
        [219, 307],
        [219 + 631 * f, 307],
      ],
      gold,
      7,
    );
    c.beginPath();
    c.arc(219 + 631 * f, 307, 14, 0, 2 * PI);
    c.fillStyle = gold;
    c.fill();
    label(c, 219, 237, "Tollensstraat");
    label(c, 850, 237, "Ten Katemarkt");
  }
  if (t >= 45.7 && t < 47.06) {
    c.beginPath();
    c.rect(51, 316, 978, 912);
    c.clip();
    const x = 2.11 - (2.8 * (t - 45.68)) / 1.38;
    const a = v.point(x - 1.6, 0.01, 1.19),
      b = v.point(x - 8, 0.01, 1.19);
    c.setLineDash([36, 19]);
    c.lineDashOffset = -118 * t;
    stroke(c, [a, b], gold, 6);
  }
  if (t >= 47.06) {
    const a = v.point(2.6, 3.443, 5.225),
      b = v.point(2.6, 3.87, 5.225);
    c.globalAlpha = r(t, 47.06, 47.37) * r(t, 50.75, 50.24);
    ring(c, ...a, Math.abs(a[1] - b[1]) * 1.34, gold);
  }
  c.restore();
  const reveal = i === 0 ? 1 : r(t, s, s + 0.095);
  c.save();
  c.translate(521, 1414 + 16 * (1 - reveal));
  c.font = 'bold 71px "Helvetica Neue",Arial';
  c.letterSpacing = "-1.3px";
  c.shadowColor = "#030f22bc";
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.fillStyle = "#fff";
  c.strokeStyle = "#041322b0";
  c.lineWidth = 7;
  c.strokeText(a, 0, -45, 888);
  c.fillText(a, 0, -45, 888);
  c.font = "900 " + Math.min(113, Math.max(78, 1680 / b.length)) + 'px "Arial Black","Helvetica Neue",Arial';
  c.fillStyle = gold;
  c.strokeText(b, 0, 54, 886);
  c.fillText(b, 0, 54, 886);
  c.restore();
  c.font = 'bold 27px "Helvetica Neue",Arial';
  c.letterSpacing = "4px";
  c.fillStyle = "#fffeebdf";
  c.fillText("AMSTERDAM   /   DOUBLE TAKE", 521, 1619, 738);
  c.fillStyle = "#ffffff38";
  c.fillRect(193, 1661, 656, 4);
  c.fillStyle = gold;
  c.fillRect(193, 1661, (656 * t) / (cues.total_frames / 30), 4);
}
