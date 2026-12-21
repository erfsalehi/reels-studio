import type { Frame } from "./clock";
import { mix, ramp, frac, rand, tau, sat } from "./math";
import { Pen, gold, ink } from "./pen";
import { local, pulse } from "./place";
import { rosette } from "./chapar-horse";
import { script } from "./lift-town";
import { aril } from "./chelle-table";
const { sin, cos, PI } = Math;
const fa = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
export function phaseAt(f: Frame, index: number) {
  return f.starts[index] / Math.max(1, f.beatFrames - 1);
}
export function chelleProgress(f: Frame) {
  const { id, u } = f;
  if (id === "count") return ramp(u, phaseAt(f, 10), 0.96);
  if (id === "big") return 1 + 29 * sat(u / phaseAt(f, 3)) + 10 * sat((u - phaseAt(f, 3)) / (phaseAt(f, 7) - phaseAt(f, 3)));
  if (id === "little") return 20 * sat((u - phaseAt(f, 4)) / (phaseAt(f, 11) - phaseAt(f, 4)));
  if (id === "nights") return 20 + 20 * sat((u - phaseAt(f, 10)) / (phaseAt(f, 14) - phaseAt(f, 10)));
  if (id === "finish") return 40 - ramp(u, 0.005, 0.14);
  return 40;
}
export function seedPosition(index: number) {
  return { x: 351 - 78 * (index % 10), y: 221 - 109 * Math.floor(index / 10) };
}
function tileSun(p: Pen, x: number, y: number, n: boolean, t: number) {
  p.group(x, y, 0, 1, () => {
    p.glow(0, 0, 72, n ? "#75deff" : "#ffc325", 0.44);
    if (n) {
      p.path("M3 32A33 33 0 1 1 -31 -9A29 29 0 0 0 3 32", "#fff9d6", gold, 1.3);
      p.star(-20, 20, 7 + 2 * sin(4 * t), "white");
    } else {
      p.star(0, 0, 43, "#ef8524", 12);
      p.oval(0, 0, 29, 29, "#ffc54a", "#fff3b6", 4);
    }
  });
}
function heading(p: Pen, f: Frame, amount: number, small: boolean) {
  const showNight = (f.id === "nights" && f.u >= phaseAt(f, 10)) || f.id === "finish";
  const two = amount > 30;
  const txt = small
    ? amount === 40
      ? "۲۰ روز  +  ۲۰ شب"
      : showNight
        ? "شب‌های بهمن"
        : "روزهای بهمن"
    : two
      ? "۱۰ روزِ بهمن"
      : "۳۰ روزِ دی";
  const a =
    f.id === "back"
      ? f.u < phaseAt(f, 13)
        ? "چلّهٔ بزرگ"
        : "ماه بهمن"
      : f.id === "finish"
        ? "یکی کمه!"
        : f.id === "sadeh"
          ? "دهم بهمن"
          : f.id === "big" && amount >= 40
            ? "چلّهٔ بزرگ"
            : f.id === "count"
              ? "اوّل دی"
              : txt;
  const number =
    f.id === "back" && f.u >= phaseAt(f, 13) ? 30 : small && amount < 40 && showNight && f.id !== "finish" ? amount - 20 : amount;
  p.box(-305, 336, 610, 121, p.v(336, 457, "#061d3a", "#164453"), 38, "#ffdf89", 4);
  tileSun(p, -228, 396, showNight, f.t);
  if (small && amount === 40) {
    script(p, "۲۰ روز", 125, 397, 59, 170, "#ffde81");
    script(p, "+", 2, 397, 50, 48, gold);
    script(p, "۲۰ شب", -98, 397, 57, 156, "#bdfbff");
  } else {
    script(p, a, -23, 398, 52, 280, "#fff8df");
    p.line(130, 357, 130, 436, gold, 2);
    script(p, fa(number), 211, 393, 79, 119, gold);
  }
}
function tray(p: Pen, f: Frame, progress: number, small: boolean) {
  const t = f.t;
  p.box(-550, -970, 1100, 1940, p.v(-962, 960, "#2c0f27", "#801f39", "#451533"));
  for (let i = -5; i <= 5; i++)
    for (let j = -9; j <= 9; j++) {
      const x = i * 112 + 56 * (Math.abs(j) % 2),
        y = j * 111;
      p.star(x, y, 54, "#ee874228", 8);
      p.star(x, y, 36, "#15193055", 8);
      p.star(x, y, 15, "#efad652b", 6);
    }
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) rosette(p, j * 114, s * 777, 34);
    p.line(-525, s * 835, 525, s * 835, "#ffa950", 4);
    p.line(-525, s * 845, 525, s * 845, "#e78047", 1.3);
  }
  p.box(-478, -247, 956, 627, "#140e2385", 108);
  p.box(-461, -224, 922, 620, p.grad(-460, 290, 430, -220, "#844025", "#fdb654", "#ffed9b", "#9a381d", "#febd57"), 90, ink, 8);
  p.box(-444, -208, 888, 588, p.v(-208, 372, "#0c344a", "#196a70", "#0d4857"), 78, "#761e1f", 4);
  p.box(-426, -191, 852, 555, "#072e40", 67, gold, 3);
  for (let i = -5; i < 6; i++) p.star(i * 69, -198, 9, gold, 6);
  const back = f.id === "back";
  const month = back ? ramp(f.u, phaseAt(f, 11), phaseAt(f, 17)) : 0;
  for (let j = 0; j < 4; j++) {
    if (back && j === 0 && month === 1) continue;
    const y = seedPosition(j * 10).y;
    const night = small && j >= 2;
    p.box(
      -404,
      y - 45,
      808,
      91,
      p.v(y - 45, y + 45, ...(night ? ["#182142", "#243567"] : j === 3 && !small ? ["#68213b", "#853444"] : ["#064450", "#178085"])),
      28,
      "#bc813a",
      2,
    );
    for (let i = 0; i < 10; i++) {
      const n = j * 10 + i,
        { x } = seedPosition(n);
      p.oval(x, y, 29, 31, "#02182d9e", "#edce7270", 2.5);
      if (night) p.path("M" + (x + 3) + " " + (y + 14) + "a15 15 0 1 1 -16 -18a13 13 0 0 0 16 18", "#ccdfff91");
      else p.star(x, y, 17, "#ffde7f64", 8);
      const k = back && j < 3 ? 1 - month : f.id === "finish" && n === 39 && progress < 40 ? 0 : sat(progress - n);
      if (k <= 0) continue;
      const yy = back ? y : y + Math.min(104 * (1 - k), 0.98 * (305 - y) * (1 - k)) + sin(k * PI) * 11;
      p.oval(x, y - 21, 23, 9, "#040e23aa");
      aril(p, x, yy, 25.5 * (back ? k : Math.min(1, k * 4)), (rand(n + 70) - 0.5) * 0.8 + (1 - k) * 1.6);
      if (back && j === 3) p.oval(x, y, 33, 35, "#fff0", "rgba(255,215,89," + ramp(f.u, 0.53, 0.73) + ")", 4);
      if (f.id === "big" && f.starts.length === 27 && progress >= 40) {
        const k = sat((f.u - phaseAt(f, 10)) / (phaseAt(f, 17) - phaseAt(f, 10)) - n / 40);
        if (k > 0 && k < 0.3) p.oval(x, y, 33, 35, "#fff0", "rgba(255,215,89," + sin((PI * k) / 0.3) + ")", 5);
        if (n === 0 && f.u > phaseAt(f, 17)) p.oval(x, y, 34, 36, "#fff0", gold, 4 + 2 * sin(t * 7));
      }
      if (back && n === 39 && f.u < phaseAt(f, 11)) {
        const h = ramp(f.u, phaseAt(f, 4), phaseAt(f, 7));
        p.glow(x, y, 65, "#ffbd33", 0.61 * h);
        p.oval(x, y, 33, 35, "#fff0", "rgba(255,215,89," + h + ")", 5);
      }
      if (f.id === "nights" && j < 2) {
        const delay = n / 20;
        const q = sat((f.u - 0.41 - 0.15 * delay) / 0.09);
        p.oval(x, y, 31, 34, "#fff0", "rgba(255,215,89," + sin(PI * q) + ")", 6);
      }
      if (k < 1 && !back) p.glow(x, yy, 56, "#ffdd8a", 0.57);
      if (progress >= n + 1 && progress < n + 2.6) pulse(p, x, y, sat((progress - n - 1) / 1.6), 35);
    }
  }
  for (const s of [-1, 1]) for (let i = -1; i <= 2; i++) rosette(p, 435 * s, 110 * i + 8, 15.2);
  heading(p, f, Math.floor(progress + 0.00001), small);
  if (back && month > 0) p.fade(month, () => script(p, "۱۰ روز گذشته   •   ۲۰ روز مونده", 0, 273, 48, 730, "#ffdf89"));
  if (f.id === "finish") {
    const { x, y } = seedPosition(39);
    const k = 1 - (progress - 39);
    const X = mix(x, 360, k),
      Y = y + 373 * sin(PI * k) + 102 * k;
    p.glow(x, y, 58, "#ffea97", k * 0.92);
    p.oval(x, y, 35, 35, "#fff0", gold, 3);
    if (k > 0) aril(p, X, Y, 24, k * 5);
  }
}
export function calendar(p: Pen, f: Frame) {
  const { id, u } = f;
  const small = id === "little" || id === "nights" || id === "finish";
  const start = id === "count" ? ramp(u, 0.37, 0.617) : id === "little" ? ramp(u, 0.21, 0.33) : 1;
  const end = id === "finish" ? ramp(u, 0.128, 0.221) : id === "sadeh" ? ramp(u, 0.225, 0.365) : 0;
  if (start <= 0 || end === 1) return;
  local(p, f, () => {
    const zoom = id === "sadeh" ? ramp(u, 0.015, 0.33) : 0;
    const shift = seedPosition(39);
    const zoomDay = id === "nights" ? 0.094 * sin(PI * u) ** 2 : id === "big" ? 0.051 * sin(PI * u) ** 2 : 0;
    p.fade(ramp(start, 0, 0.68) * (1 - end), () => {
      p.group(
        -shift.x * zoom * 3,
        -shift.y * zoom * 3 + (1 - start) * -270 - 150 * zoomDay,
        0,
        0.65 + 0.35 * start + zoom * 3 + zoomDay,
        () => tray(p, f, chelleProgress(f), small),
      );
    });
  });
}
