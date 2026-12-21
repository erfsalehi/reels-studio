import { PI, r, rand } from "./kit";
const straw = "#ffcd69",
  cream = "#ffefc9",
  brick = "#d54b2b",
  night = "#0a2132";
function line(c, x, y, u, v, col, w = 2) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function oval(c, x, y, a, b, color) {
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, 2 * PI);
  c.fillStyle = color;
  c.fill();
}
let scenery, grain;
function canvas() {
  const a = document.createElement("canvas");
  a.width = 1080;
  a.height = 1920;
  return a;
}
function backdrop() {
  const a = canvas(),
    c = a.getContext("2d");
  const grad = c.createLinearGradient(0, 1150, 0, 1810);
  grad.addColorStop(0, "#071e3000");
  grad.addColorStop(0.54, "#092335b0");
  grad.addColorStop(0.81, "#102e43");
  grad.addColorStop(1, "#18445a");
  c.fillStyle = grad;
  c.fillRect(0, 1150, 1080, 770);
  // A strip of hand-drawn gables in the margin of the poster.
  for (let i = 0; i < 18; i++) {
    const w = 60,
      x = i * w,
      h = 70 + Math.round(rand(i) * 67),
      y = 1789 - h;
    c.save();
    c.translate(x, y);
    c.fillStyle = ["#194456", "#0d2b3c", "#113646", "#0c2333"][i % 4];
    c.fillRect(0, 0, w, h + 6);
    c.beginPath();
    c.moveTo(0, 1);
    switch (i % 4) {
      case 0:
        c.lineTo(w / 2, -37);
        c.lineTo(w, 0);
        break;
      case 1:
        c.bezierCurveTo(32, -10, 5, -36, 27, -34);
        c.lineTo(27, -43);
        c.lineTo(34, -43);
        c.lineTo(34, -34);
        c.bezierCurveTo(55, -34, 27, -9, w, 0);
        break;
      case 2:
        c.lineTo(0, -12);
        c.lineTo(9, -12);
        c.lineTo(9, -23);
        c.lineTo(19, -23);
        c.lineTo(19, -34);
        c.lineTo(41, -34);
        c.lineTo(41, -23);
        c.lineTo(51, -23);
        c.lineTo(51, -12);
        c.lineTo(w, -12);
        c.lineTo(w, 0);
        break;
      case 3:
        c.lineTo(9, -8);
        c.lineTo(9, -34);
        c.lineTo(51, -34);
        c.lineTo(51, -8);
        c.lineTo(w, 0);
    }
    c.lineTo(w, 5);
    c.lineTo(0, 5);
    c.fill();
    c.strokeStyle = "#d58442";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#be7741";
    c.fillRect(27, -19, 7, 10);
    for (let f = 0; f < Math.floor(h / 26); f++)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = rand(i * 60 + f * 10 + j) > 0.74 ? "#f7ae4b" : "#397281";
        c.fillRect(8 + j * 18, 11 + 26 * f, 8, 13);
        c.fillStyle = "#082333";
        c.fillRect(8 + j * 18, 15 + 26 * f, 8, 2);
      }
    c.restore();
  }
  // Arched bridge and a few lampposts.
  const path = "M160 1800 Q540 1680 920 1800";
  c.strokeStyle = night;
  c.lineWidth = 29;
  c.stroke(new Path2D(path));
  c.strokeStyle = straw;
  c.lineWidth = 3;
  c.stroke(new Path2D("M160 1788Q540 1668 920 1788"));
  for (let i = -1; i <= 1; i++) {
    const x = 540 + i * 222,
      y = 1728 + i * i * 20;
    line(c, x, y, x, y - 70, night, 7);
    oval(c, x, y - 76, 10, 14, straw);
    line(c, x - 13, y - 88, x + 13, y - 88, night, 5);
  }
  c.fillStyle = "#0a2031";
  c.fillRect(0, 1794, 1080, 126);
  for (let i = 0; i < 265; i++) {
    const x = rand(7 * i) * 1090,
      y = 1796 + rand(7 * i + 2) * 105;
    line(c, x, y, x + 13 + rand(i) * 89, y, rand(i + 11) > 0.86 ? "#bc7a3a99" : "#32748777", 1.2 + rand(i) * 2);
  }
  return a;
}
function makePaper() {
  const a = canvas(),
    c = a.getContext("2d"),
    im = c.createImageData(1080, 1920);
  let seed = 197;
  function rng() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < im.data.length; i += 4) {
    const v = rng() > 0.51 ? 238 : 18;
    im.data[i] = v;
    im.data[i + 1] = v;
    im.data[i + 2] = v * 0.89;
    im.data[i + 3] = rng() * 23;
  }
  c.putImageData(im, 0, 0);
  for (let i = 0; i < 17000; i++) {
    const x = rng() * 1080,
      y = rng() * 1920,
      d = rng();
    line(c, x, y, x + rng() * 6, y + d * 3, d > 0.49 ? "#ffe9a838" : "#090b192a", rng() * 1.7);
  }
  return a;
}
function seal(c) {
  c.save();
  c.translate(88, 186);
  // Enamel wings flank the route number.
  c.fillStyle = night;
  c.fillRect(58, -33, 270, 67);
  c.strokeStyle = cream;
  c.lineWidth = 2;
  c.strokeRect(65, -27, 257, 55);
  c.fillStyle = cream;
  c.font = 'bold 31px "Arial Narrow", Arial';
  c.letterSpacing = "3px";
  c.fillText("OUD-WEST", 207, 1, 190);
  for (const [rad, col] of [
    [55, night],
    [50, cream],
    [46, brick],
  ])
    oval(c, 48, 0, rad, rad, col);
  c.fillStyle = cream;
  c.font = "bold 44px Georgia";
  c.letterSpacing = "0px";
  c.fillText("01", 47, 0);
  c.restore();
}
// The rider's progress across the canal follows the running time of the film.
function bike(c, t) {
  const x = 175 + t * 36.5,
    k = (x - 540) / 380,
    y = 1728 + 60 * k * k;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan((120 * k) / 380));
  c.lineCap = "round";
  for (const a of [-17, 17]) {
    oval(c, a, -11, 11.8, 11.8, night);
    c.beginPath();
    c.arc(a, -11, 10, 0, 2 * PI);
    c.strokeStyle = cream;
    c.lineWidth = 2.7;
    c.stroke();
  }
  const frame = new Path2D("M-17 -11L-6 -26L0 -11ZM0 -11L12 -28L17 -11M12 -28L-6 -26M12 -28L10 -34H17");
  c.lineWidth = 3.1;
  c.strokeStyle = straw;
  c.stroke(frame);
  const pedal = 4 * Math.sin(t * 7.9);
  line(c, -7, -28, 4, -21 + pedal, brick, 6);
  line(c, 4, -21 + pedal, 0, -12 + pedal, brick, 5);
  line(c, -7, -29, -3, -47, cream, 10);
  line(c, -2, -46, 6, -36, cream, 5);
  line(c, 6, -36, 13, -34, cream, 4);
  oval(c, 0, -57, 7, 7, straw);
  line(c, -6, -61, 6, -61, brick, 6);
  c.restore();
}
export function poster(c, t, idx, start, end, a, b, length = 20) {
  scenery ??= backdrop();
  grain ??= makePaper();
  c.drawImage(scenery, 0, 0);
  const dt = t - start,
    inT = start === 0 ? 1 : r(dt, 0, length > 20 ? 0.101 : 0.24),
    alpha = inT * (1 - r(t, end - (length > 20 ? 0.06 : 0.135), end));
  c.save();
  c.translate(530, 1370 + 28 * (1 - inT));
  c.rotate(-0.048);
  c.globalAlpha = alpha;
  c.font = "italic bold 75px Georgia";
  c.letterSpacing = "-1.6px";
  const offset = Math.min(392, c.measureText(a).width / 2 + 34);
  for (let j of [-1, 1]) {
    line(c, j * offset, -38, j * 416, -38, straw, 3);
    line(c, j * (offset + 13), -27, j * 392, -27, straw, 2);
    c.fillStyle = straw;
    c.beginPath();
    c.moveTo(j * offset, -47);
    c.lineTo(j * (offset - 10), -38);
    c.lineTo(j * offset, -29);
    c.lineTo(j * (offset + 10), -38);
    c.fill();
  }
  c.lineWidth = 8;
  c.strokeStyle = night;
  c.strokeText(a, 0, -36, 790);
  c.fillStyle = cream;
  c.fillText(a, 0, -36, 790);
  const big = length > 20 ? Math.min(163, Math.max(98, 1920 / b.length)) : idx === 1 ? 116 : 168;
  c.font = big + 'px Impact, "DIN Condensed", sans-serif';
  c.letterSpacing = "3px";
  const y = length > 20 ? 38 + big * 0.31 : idx === 1 ? 74 : 91;
  c.strokeStyle = night;
  c.lineWidth = 15;
  c.strokeText(b, 10, y + 13, 870);
  c.fillStyle = brick;
  for (let j = 12; j > 0; j -= 2) c.fillText(b, j * 0.75, y + j, 870);
  c.fillStyle = straw;
  c.fillText(b, 0, y, 870);
  c.restore();
  c.save();
  c.translate(540, 1594);
  c.font = 'bold 29px "Gill Sans", Arial';
  c.letterSpacing = "5px";
  c.fillStyle = cream;
  c.fillText("AMSTERDAM   DOUBLE TAKE", 0, 0, 631);
  for (let j of [-1, 1]) for (let i = 0; i < 3; i++) line(c, j * 328, -8 + 8 * i, j * (417 - i * 21), -8 + 8 * i, straw, 3);
  c.restore();
  bike(c, (t * 20) / length);
  seal(c);
  // Double rule with stepped corners.
  c.save();
  c.strokeStyle = "#ffedbb";
  c.lineWidth = 32;
  c.strokeRect(0, 0, 1080, 1920);
  c.lineWidth = 4;
  c.strokeStyle = night;
  c.strokeRect(18, 18, 1044, 1884);
  c.lineWidth = 3;
  c.strokeStyle = "#ffce7e";
  c.stroke(new Path2D("M34 75 H52 V52 H75 V34 H1005 V52 H1028 V75 H1046 V1845 H1028 V1868 H1005 V1886 H75 V1868 H52 V1845 H34Z"));
  c.restore();
  c.drawImage(grain, 0, 0);
}
