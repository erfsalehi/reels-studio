import type { Frame } from "./clock";
import { ramp, frac, rand, tau, sat } from "./math";
import { gold, ink, type Pen } from "./pen";
import { local, pin, type Place } from "./place";
import { rosette } from "./chapar-horse";
import { script } from "./lift-town";
import { sky, village, garden, portico } from "./fenjan-world";
import { desk, basin, pebbles, clockState } from "./fenjan-clock";
import { keeper } from "./fenjan-cast";
const { sin, cos, PI } = Math;
const ivory = "#fff2cb",
  aqua = "#70fff1";
const fa = (n: number) => String(n).replace(/\d/g, (c) => "۰۱۲۳۴۵۶۷۸۹"[+c]);
const at = (f: Frame, n: number) => f.starts[n] / Math.max(1, f.beatFrames - 1);
const fields = (f: Frame) => ["hook", "turn", "heat", "cycle", "finish"].includes(f.id) || (f.id === "second" && f.u >= 0.543);
export function supply(f: Frame) {
  if (f.id === "turn") return { gate: 0, left: ramp(f.u, at(f, 7), at(f, 13)), right: 0 };
  if (f.id === "second") return { gate: ramp(f.u, 0.547, 0.677), left: 1 - ramp(f.u, 0.644, 0.914), right: ramp(f.u, 0.634, 0.93) };
  return { gate: 0, left: 1, right: 0 };
}
export function timeOfDay(f: Frame) {
  if (f.id !== "finish") return 0;
  return ramp(f.u, at(f, 9), at(f, 12)) * (1 - ramp(f.u, at(f, 14), at(f, 17)));
}
export function dayCount(f: Frame) {
  return 7 * sat((f.u - at(f, 3)) / (at(f, 7) - at(f, 3)));
}
function sun(p: Pen, x: number, y: number, d: number, t: number) {
  p.glow(x, y, d * 2.7, "#ffbd38", 0.55);
  p.group(x, y, t * 0.32, 1, () => p.star(0, 0, d * 1.41, "#ffa820", 12));
  p.oval(x, y, d, d, p.v(y - d, y + d, "#ff941f", "#ffdb53", "#fff4a8"), "#fff3b5", 2.5);
}
function moon(p: Pen, x: number, y: number, d: number) {
  p.glow(x, y, d * 2.5, "#5bdbee", 0.47);
  p.group(x, y, 0.23, d / 34, () => {
    p.path("M8 33A34 34 0 1 1 -28 -20 A30 30 0 0 0 8 33", "#fff8d2", gold, 1.3);
    p.star(-13, 15, 7, ivory);
  });
}
function plate(p: Pen, x: number, y: number, w: number, h: number) {
  p.box(x - w / 2 - 4, y - h / 2 - 9, w + 8, h + 9, "#29152eb7", 26);
  p.box(x - w / 2, y - h / 2, w, h, p.v(y - h / 2, y + h / 2, "#082842", "#16556a"), 26, gold, 5);
  p.box(x - w / 2 + 10, y - h / 2 + 10, w - 20, h - 20, "#0000", 19, "#41b8bc", 2);
}
function bowl(p: Pen, x: number, y: number, size: number, angle = 0) {
  p.group(x, y, angle, size, () => {
    p.oval(0, -39, 45, 11, "#602329", ink, 3);
    p.path(
      "M-97 29Q-88 -50 0 -41Q88 -50 97 29Z",
      p.h(-95, 94, "#773427", "#ec7738", "#ffdb88", "#c55122", "#ffae58", "#793224"),
      ink,
      4,
    );
    p.path("M-83 -4Q0 -29 83 -4", null, "#ffde87", 4);
    p.oval(0, 30, 98, 19, "#99401e", gold, 6);
    p.oval(0, 30, 90, 13, p.v(18, 44, "#00bbc7", "#acfff3"));
    p.oval(-27, 35, 34, 3, "#efffff");
    p.star(41, 32, 8, ivory);
    for (let i = -2; i <= 2; i++) p.star(i * 23, 2 + Math.abs(i) * 2.8, 7.5, "#ffebad", 6);
    p.oval(0, -40, 6, 3, "#3c2235");
  });
}
function opening(p: Pen, f: Frame) {
  const k = ramp(f.u, 0.4, 0.96),
    scale = f.cover ? 1.32 : 1.55 - 0.76 * k;
  for (const d of [-1, 1]) {
    const tilt = 0.49 * sin(PI * ramp(f.u, 0, 0.53));
    const x = d * (118 * scale),
      y = 144 + 131 * k + 14 * sin(6 * f.t + d);
    p.glow(x, y, 189, "#ffde65", 0.45);
    bowl(p, x, y, scale, tilt * d);
    const lip = x - d * scale * (96 * cos(tilt) + 30 * sin(tilt));
    for (let i = 0; i < 5; i++) {
      const h = sat((f.u - 0.035 * i) / 0.42);
      p.fade(sin(PI * h), () => p.oval(lip + d * i * 4, y + 12 - 410 * h * h, 9, 16, "#30e8ef", ivory, 2));
    }
  }
}
function clockBadge(p: Pen, f: Frame) {
  const k = ramp(f.u, at(f, 14), at(f, 17));
  p.fade(k, () => {
    p.group(0, 270, 0, 0.5 + 0.5 * k, () => {
      p.oval(0, 0, 124, 124, "#14314b", gold, 8);
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        p.line(86 * sin(a), 86 * cos(a), 105 * sin(a), 105 * cos(a), ivory, 5);
      }
      bowl(p,0,0,.775);
      const a = (f.u - at(f, 14)) * 15;
      p.oval(95*sin(a),95*cos(a),12,12,aqua);
    });
  });
}
function sample(p: Pen, f: Frame) {
  const s = ramp(f.u, at(f, 14), at(f, 16)),
    sum = ramp(f.u, at(f, 17), at(f, 20));
  plate(p, 0, 86, 867, 596);
  for (let d of [-1, 1]) for (let q of [-1, 1]) rosette(p, d * 383, 86 + q * 245, 27);
  p.fade(1-ramp(f.u,at(f,9),at(f,11)),()=>script(p,"یک فنجان چند دقیقه‌ست؟",0,-72,55,700,gold));
  for (let j = 0; j < 2; j++) {
    let x = (1 - 2 * j) * 195 * s;
    p.fade(j ? s : 1, () => {
      const k = j ? s : ramp(f.u, at(f, 9), at(f, 13));
      const a = PI * 0.5 - k * tau;
      p.oval(x, 166, 135, 135, "#042337", "#5dd2c8", 5);
      for (let i = 0; i < 12; i++) {
        const b = PI * 0.5 - (i * tau) / 12;
        p.oval(x + 116 * cos(b), 166 + 116 * sin(b), 7, 7, i < k * 12 ? gold : "#375773");
      }
      bowl(p, x, 164, 1 + 0.055 * sin(f.t * 4));
      p.oval(x + 116 * cos(a), 166 + 116 * sin(a), 12, 12, ivory);
      p.glow(x + 116 * cos(a), 166 + 116 * sin(a), 32, "#ffbc4d", 0.81);
      p.fade(ramp(k, 0.48, 1), () => script(p, "۱۲ دقیقه", x, -27, 62, 282, ivory));
    });
  }
  p.fade(s, () => script(p, "+", 0, 161, 73, 68, gold));
  p.fade(sum, () => script(p, "۲۴ دقیقه آبیاری", 0, -130, 66, 585, aqua));
}
function rotation(p: Pen, f: Frame) {
  const days = f.id === "finish",
    k = timeOfDay(f);
  const night = days ? k : ramp(f.u, at(f, 10), at(f, 12));
  const a = PI * night;
  const order = days ? dayCount(f) : 0;
  const step = days ? ramp(f.u, at(f, 14), at(f, 17)) : 0;
  const q = days ? ramp(f.u, at(f, 9), at(f, 12)) + step : night;
  p.fade(days ? 1 - ramp(f.u, at(f, 19), at(f, 22)) : 1, () => {
    plate(p, 0, 134, 889, 564);
    for (let i = 0; i <= 36; i++) {
      const z = (PI * i) / 36;
      p.oval(300 * cos(z), 94 + 210 * sin(z), 6, 6, z <= a + 0.01 ? gold : "#578497");
    }
    sun(p, 300, 94, 58, f.t);
    moon(p, -300, 94, 64);
    p.oval(300 * cos(a), 94 + 210 * sin(a), 97, 97, "#0000", aqua, 6);
    const orbit = ramp(f.u, 0.02, 0.72);
    if (!days) {
      for (let i = 0; i < 7; i++) {
        const x = 252 - i * 84;
        p.oval(x, -64, 25, 25, "#03293a", gold, 2);
        p.fade(ramp(orbit, i * 0.11, i * 0.11 + 0.18), () => p.star(x, -64, 17, ivory, 8));
      }
      script(p, night > 0.54 ? "۱۲ ساعت بیشتر" : "یک دور کامل", 0, 119, 51, 356, ivory);
    } else {
      script(p, q < 0.05 ? "ظهر" : q >= 1.95 ? "ظهر" : q >= 0.95 && q <= 1.05 ? "نیمه‌شب" : "۱۲ ساعت", 0, 115, 64, 351, ivory);
      for (let j = 0; j < 7; j++) {
        const x = 282 - j * 94,
          v = sat(order - j),
          a = v * tau;
        p.oval(x, -39, 36, 36, v > 0.97 ? "#158677" : "#092037", v > 0.97 ? gold : "#6f94a4", 3);
        script(p, fa(j + 1), x, -39, 43, 50, ivory);
        if (v > 0 && v < 1) p.oval(x + 35 * sin(a), -39 + 35 * cos(a), 8, 8, gold);
      }
      script(p, q > 1.08 ? "دور بعدی" : q >= .95 ? "۷ روز و نیم" : "هفت شبانه‌روز", 0, -103, 34, 371, aqua);
    }
    if (days && q > 0) p.glow(300 * cos(a), 94 + 210 * sin(a), 104, "#97fff5", 0.24);
  });
}
export const abgardesh: Place = {
  sky(p, f) {
    sky(p, { ...f, id: "finish" });
    p.fade(timeOfDay(f), () => sky(p, { ...f, id: "night" }));
  },
  distance(p, f) {
    const day = { ...f, id: "finish" };
    if (fields(f)) {
      village(p, day, f.id !== "heat" && timeOfDay(f) < .5);
      p.fade(timeOfDay(f), () => village(p, { ...f, id: "night" }));
    } else portico(p, day);
  },
  draw(p, f) {
    if (fields(f)) {
      garden(p, f, supply(f));
      const night = timeOfDay(f);
      if (night > 0) local(p, f, () => p.fade(night * 0.48, () => p.box(-560, -990, 1120, 1980, "#0c1846")));
      local(p, f, () => {
        if (f.id === "hook") opening(p, f);
        if (f.id === "turn") clockBadge(p, f);
        if (f.id === "heat") {
          sun(p, 202, 314, 78, f.t);
          for (let j = 0; j < 22; j++) {
            const v = frac(f.t * 0.59 + rand(j + 40));
            const x = 115 * sin(8 * j) + 26 * sin(4 * f.t + j);
            p.fade(ramp(f.u, 0.54, 0.83) * sin(PI * v), () => p.oval(x, 11 + v * 299, 6, 13, "#fffada"));
          }
        }
        if (f.id === "cycle" || f.id === "finish") rotation(p, f);
      });
      return;
    }
    if (f.id === "local") {
      local(p, f, () => sample(p, f));
      return;
    }
    const c = clockState(f);
    keeper(p, f, c);
    desk(p);
    basin(p, f, c);
    pebbles(p, f);
    if (!f.cover) {
      pin(p, f, "sink", c.x, c.y + 2, 5);
      pin(p, f, "count", -54, 42, 10);
    }
  },
};
