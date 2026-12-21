import { poster } from "./poster";
import { PI, lerp, rand, r } from "./kit";
const paper = "#fff6df",
  sun = "#ffce48",
  ink = "#062a32";
let grain;
export function grade(c, t) {
  if (!grain) {
    const n = document.createElement("canvas");
    n.width = n.height = 316;
    const d = n.getContext("2d"),
      im = d.createImageData(316, 316);
    for (let i = 0; i < im.data.length; i += 4) {
      im.data[i] = im.data[i + 1] = im.data[i + 2] = rand(i) * 255;
      im.data[i + 3] = 7;
    }
    d.putImageData(im, 0, 0);
    grain = n;
  }
  const wash = (g, colors) => {
    for (const [v, col] of colors) g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 1080, 1920);
  };
  wash(c.createLinearGradient(0, 0, 0, 1920), [
    [0, "#2b1f1b58"],
    [0.32, "#ffb23b00"],
    [0.59, "#11193600"],
    [0.78, "#051b2ac7"],
    [1, "#021822eb"],
  ]);
  wash(c.createRadialGradient(530, 870, 190, 530, 870, 1230), [
    [0, "#001d2400"],
    [0.6, "#05263612"],
    [1, "#0013259c"],
  ]);
  c.save();
  c.globalCompositeOperation = "screen";
  if (t < 5.4 || t > 14.94) {
    const sx = 922 + 91 * Math.sin(t * 0.84);
    wash(c.createRadialGradient(sx, 70, 20, sx, 70, 749), [
      [0, "#ffe9b068"],
      [0.36, "#ffb45124"],
      [1, "#ffa81b00"],
    ]);
    for (let i = 0; i < 5; i++) {
      let x = sx - i * 104,
        y = 0;
      let g = c.createLinearGradient(x, 0, x - 423, 934);
      g.addColorStop(0, "#ffe5ac17");
      g.addColorStop(1, "#ffde8700");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 36, 0);
      c.lineTo(x - 543, 1270);
      c.lineTo(x - 779, 1270);
      c.fill();
    }
  }
  c.restore();
  c.save();
  c.globalCompositeOperation = "overlay";
  c.translate(-Math.floor(rand(t) * 155), -Math.floor(rand(t + 1) * 143));
  c.fillStyle = c.createPattern(grain, "repeat");
  c.fillRect(0, 0, 1270, 2190);
  c.restore();
}
const cues = [
  [0, "How did this", "TRAM TURN?"],
  [3.12, "De Hallen", "TRAM DEPOT • 1905"],
  [5.4, "No bend", "IN THE RAILS."],
  [7.7, "But the platform", "HAD WHEELS."],
  [10.1, "It carried the tram", "SIDEWAYS."],
  [14.95, "The tracks", "LINED UP."],
  [17.3, "The tram never", "TURNED."],
];
function pill(c, x, y, w, h, rad, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, rad);
  c.fillStyle = fill;
  c.fill();
}
function dot(c, x, y, rad, col) {
  c.beginPath();
  c.arc(x, y, rad, 0, 2 * PI);
  c.fillStyle = col;
  c.fill();
}
function line(c, a, b, col, w) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
export function overlay(c, t, v, print = false) {
  grade(c, t);
  const idx = cues.findLastIndex(([s]) => s <= t);
  const [start, a, b] = cues[idx],
    dt = t - start,
    end = cues[idx + 1]?.[0] ?? 20;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  if (idx === 2 || idx === 4) {
    const mark = (x, z) => v.point(x, 0.105, z);
    c.save();
    c.globalAlpha = 0.88 * r(dt, 0, 0.29);
    if (idx === 2) {
      const L = r(dt, 0.03, 0.97);
      c.save();
      c.lineWidth = 10;
      c.strokeStyle = "#ff623c";
      c.setLineDash([21, 14]);
      c.beginPath();
      for (let i = 0; i < 50; i++) {
        const a = (i / 49) * PI * 0.5 * L,
          p = mark(v.x + 4.35 * (1 - Math.cos(a)), 0.75 + 4.35 * Math.sin(a));
        if (i) c.lineTo(...p);
        else c.moveTo(...p);
      }
      c.stroke();
      c.restore();
      const [ex, ey] = mark(v.x + 4.35, 5.1),
        len = 34 * r(dt, 0.96, 1.15);
      if (len > 0) {
        dot(c, ex, ey, 1.53 * len, "#ff542b");
        line(c, [ex - 0.65 * len, ey - 0.65 * len], [ex + 0.65 * len, ey + 0.65 * len], paper, 11);
        line(c, [ex - 0.65 * len, ey + 0.65 * len], [ex + 0.65 * len, ey - 0.65 * len], paper, 11);
      }
      for (let d of [-1, 1]) {
        let p = mark(v.x + d * 0.718, 5.24),
          q = mark(v.x + d * 0.718, 9.3);
        line(c, p, q, ink, 16);
        line(c, p, q, sun, 8);
      }
      const p = mark(v.x - 1.6, 3.54),
        q = mark(v.x + 1.6, 3.54);
      for (let j = 0; j < 3; j++) {
        let x = lerp(p[0], q[0], 0.5),
          y = p[1] - 13 - j * 34 - ((dt * 84) % 34);
        line(c, [x - 23, y + 21], [x, y], sun, 10);
        line(c, [x + 23, y + 21], [x, y], sun, 10);
      }
    } else {
      const goal = mark(5.2, 0),
        now = mark(v.x + 1.69, 0);
      if (now[0] > goal[0] + 38) {
        c.setLineDash([25, 15]);
        c.lineDashOffset = dt * 80;
        line(c, goal, now, sun, 8);
        c.setLineDash([]);
        const h = Math.min(now[0] - goal[0], 58);
        line(c, [goal[0] + h, goal[1] - h * 0.58], goal, sun, 12);
        line(c, [goal[0] + h, goal[1] + h * 0.58], goal, sun, 12);
      }
      for (let d of [-1, 1]) {
        let p = mark(5.2 + d * 0.718, 5.08),
          q = mark(5.2 + d * 0.718, 9.43);
        line(c, p, q, ink, 14);
        line(c, p, q, t < 14.31 ? sun : "#9fffe0", 7);
      }
      if (t > 14.25) {
        let p = mark(5.2, 5.07),
          k = r(t, 14.25, 14.94);
        c.globalAlpha = 1 - k;
        c.lineWidth = 7;
        c.strokeStyle = "#9fffe0";
        c.beginPath();
        c.arc(...p, 57 + k * 121, 0, PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }
  if (print) return poster(c, t, idx, start, end, a, b);
  // Enamel location strip and the two punches of a bike bell.
  c.save();
  c.translate(75, 181);
  pill(c, 0, 0, 358, 67, 9, "#061f28ea");
  pill(c, 0, 0, 75, 67, 9, "#ff572a");
  c.font = "900 33px Arial";
  c.fillStyle = paper;
  c.fillText("01", 37, 36);
  c.font = 'bold 30px "Arial Narrow",Arial';
  c.letterSpacing = "2px";
  c.fillText("OUD-WEST", 218, 36, 244);
  c.restore();
  const enter = start === 0 ? 1 : r(dt, 0, 0.23),
    exit = 1 - r(t, end - 0.15, end);
  c.save();
  c.translate(520, 1373 + 45 * (1 - enter) - 12 * (1 - exit));
  c.globalAlpha = enter * exit;
  c.shadowColor = "#03172290";
  c.shadowBlur = 14;
  c.shadowOffsetY = 6;
  c.font = 'bold 71px "Helvetica Neue",Arial';
  c.letterSpacing = "-1.6px";
  c.fillStyle = paper;
  c.fillText(a, 0, -36, 902);
  c.fillStyle = sun;
  c.font = (idx === 1 ? "103" : "157") + 'px Impact, "DIN Condensed", sans-serif';
  c.letterSpacing = "1px";
  c.fillText(b, 0, idx === 1 ? 73 : 91, 897);
  c.restore();
  c.save();
  c.translate(520, 1626);
  c.fillStyle = paper;
  c.font = "bold 25px Arial";
  c.letterSpacing = "4px";
  c.fillText("AMSTERDAM  /  DOUBLE TAKE", 0, 0);
  line(c, [-310, 40], [310, 40], "#fffae143", 3);
  line(c, [-310, 40], [-310 + (t / 20) * 620, 40], sun, 4);
  dot(c, -310 + (t / 20) * 620, 40, 7, sun);
  c.restore();
}
