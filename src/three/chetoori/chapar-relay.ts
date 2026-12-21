import type { Frame } from "./clock";
import { mix, ramp, rand } from "./math";
import { Pen, gold, ink, type Pt } from "./pen";
import { local, wood, pulse } from "./place";
import { sam } from "./ensemble";
import { letter, rider } from "./chapar-rider";
import { horse, rosette } from "./chapar-horse";
import { palace, post } from "./chapar-set";
import { script } from "./lift-town";

const { sin, PI } = Math;
const uniforms = ["#b81e31", "#007778", "#83396e", "#205b91", "#9c5012"];
// The geography is schematic. The five stages illustrate handoffs rather than a count of historical posts.
const full: Pt[] = [
  [-408, 298],
  [-244, 119],
  [-44, 173],
  [61, -58],
  [257, -14],
  [411, -205],
];

function tag(p: Pen, txt: string, x: number, y: number, width: number, fill = "#0b394a") {
  p.box(x - width / 2, y - 31, width, 62, fill, 13, "#ffe4a0", 3);
  script(p, txt, x, y, 40, width - 16, "#fff4c9");
}

function marker(p: Pen, index: number, x: number, y: number, t: number, k: number, d = 0, moving = false) {
  const mount = { x: 0, y: 0, distance: d / k, coat: index, speed: moving ? 1 : 0 };
  p.group(x, y, 0, k, () => {
    horse(p, t, mount);
    rider(p, t, mount, { index, show: false });
  });
}

// In the close-up only the second rider covers the central stretch. The first
// waits on the left. The third departs only after the letter has reached him.
export function stagePositions(u: number) {
  const progress = ramp(u, 0.304, 0.615),
    departure = ramp(u, 0.831, 1);
  const x = mix(-188, 65, progress),
    z = mix(242, 379, departure);
  const take = ramp(u, 0.65, 0.787);
  return { x, z, progress, departure, take, knot: mix(x + 18, z + 18, take) };
}

function closeup(p: Pen, f: Frame) {
  const { u, t } = f;
  const { x, z, progress, departure, take, knot } = stagePositions(u);
  tag(p, "ایستگاه اول", -262, 399, 266);
  tag(p, "ایستگاه بعدی", 220, 399, 292);
  for (const a of [-269, 173]) {
    post(p, t, a, 112, 0.51);
    p.line(a - 15, -22, a + 15, -22, gold, 5);
  }
  p.box(-530, 0, 1060, 36, "#bd7f3b", 10, ink, 3);
  p.line(-525, 19, 524, 19, "#ffd781", 25);
  p.line(-525, 19, -188, 19, uniforms[0], 12);
  p.line(-188, 19, x, 19, uniforms[1], 12);
  p.line(65, 19, mix(65, 242, take), 19, uniforms[1], 12);
  p.line(242, 19, z, 19, uniforms[2], 12);
  marker(p, 0, -353, 40, t, 0.71);
  marker(p, 1, x, 40, t, 0.72, x + 188, progress > 0 && progress < 1);
  marker(p, 2, z, 40, t, 0.72, z - 242, departure > 0 && departure < 1);
  for (const [i, pos] of [-353, x, z].entries()) {
    const txt = ["اول", "دوم", "سوم"][i];
    tag(p, txt, pos, -60, 118, uniforms[i]);
  }
  const ky = 238 + 52 * sin(PI * take);
  p.glow(knot, ky, 105, "#f54822", 0.62);
  p.line(knot, ky - 22, knot, 187, "#724128", 3);
  letter(p, knot, ky, 1.94, t, 0.08 * sin(t * 5));
  pulse(p, 260, 237, ramp(u, 0.755, 0.88), 81);
}
export function routePosition(u: number) {
  const progress = 5 * ramp(u, 0.505, 0.892);
  const i = Math.min(4, Math.floor(progress)),
    v = progress - i;
  const [a, b] = full[i],
    [c, d] = full[i + 1];
  return { progress, x: mix(a, c, v), y: mix(b, d, v) + 29 * sin(v * PI) };
}
function overview(p: Pen, f: Frame) {
  const { u, t } = f;
  const { progress, x, y } = routePosition(u);
  const grow = ramp(u, 0.138, 0.416);
  for (let i = 0; i < 5; i++) {
    const [a, b] = full[i],
      [c, d] = full[i + 1],
      q = Math.min(1, Math.max(0, 5 * grow - i));
    const X = mix(a, c, q),
      Y = mix(b, d, q);
    p.line(a, b, c, d, "#ac692f", 13);
    p.line(a, b, c, d, "#ffdf89", 7);
    p.line(a, b, X, Y, uniforms[i], 13);
    for (let n = 1; n < 9; n++) p.oval(mix(a, c, n / 9), mix(b, d, n / 9), 2.6, 2.6, "#fff1c8");
    const cx = (a + c) * 0.5,
      cy = (b + d) * 0.5;
    if (q > 0)
      p.fade(q, () => {
        p.oval(cx, cy + 13, 61, 9, "#40152244");
        marker(p, i, cx, cy + 12, t, 0.52);
      });
  }
  full.forEach(([a, b], i) => {
    p.oval(a, b, 13, 13, "#fff6b8", ink, 3);
    if (i === 0 || i === 5) palace(p, t, a, b + 7, 0.235);
    else post(p, t, a, b + 9, 0.175);
    if (i > 0) pulse(p, a, b, ramp(progress, i - 0.23, i + 0.22), 52);
  });
  tag(p, "سارد", -391, 449, 155);
  tag(p, "شوش", 400, -260, 151);
  if (u > 0.42) {
    const landing = ramp(u, 0.9, 0.995);
    const k = 1.64 + 5.9 * landing;
    const px = mix(x, 0, landing),
      py = mix(y + 19, 0, landing);
    p.fade(ramp(u, 0.42, 0.5), () => {
      p.glow(px, py, 90 + 300 * landing, "#fff59b", 0.95);
      letter(p, px, py, k, t, -0.07 + 0.15 * landing);
    });
  }
}
export function relayBoard(p: Pen, f: Frame) {
  const final = f.id === "finish",
    reveal = final ? ramp(f.u, 0.015, 0.136) : ramp(f.u, 0.113, 0.253);
  if (!reveal) return;
  local(p, f, () => {
    const r = 1030 * reveal;
    p.fade(reveal, () => p.box(-560, -990, 1120, 1980, p.v(-980, 980, "#2c1731", "#90442c", "#311930")));
    p.clip("M-550 " + -r + " h1100 v" + 2 * r + " h-1100 Z", () => {
      p.box(-550, -970, 1100, 1940, p.h(-535, 535, "#c27737", "#f3bd72", "#ffebb2", "#f9ce83", "#c47635"));
      p.flecks(-525, -938, 1050, 1876, 830, 3.8);
      for (const s of [-1, 1]) {
        p.line(s * 517, -961, s * 517, 961, "#8d4829", 7);
        p.line(s * 505, -961, s * 505, 961, "#b97238", 2);
        for (let i = -2; i < 3; i++) rosette(p, 178 * i, s * 768, 36);
        for (let j = 0; j < 21; j++) {
          const x = rand(17 + j + 10 * s) * 890 - 445,
            y = (344 + 154 * rand(j)) * s;
          p.path("M" + x + " " + y + "l-47 -55h90Z", "#9f5a2a3d", "#96512a50", 2);
          p.path("M" + x + " " + y + "l-16 -19l15 5l13 -6Z", "#fff2c177");
        }
      }
      for (let j = 0; j < 7; j++) {
        const dx = 74 * j - 220;
        p.line(dx, -472, dx + 40, -472, "#99502c5e", 3);
      }
      if (final) overview(p, f);
      else closeup(p, f);
    });
    for (const y of [-r, r]) wood(p, -556, y - 20, 1112, 40, true);
  });
}

// Keep the red tie intact and make the exchange at Susa visible in one close shot.
export function recipient(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("susa"),
    down = ramp(u, 0.58, 0.925),
    leave = ramp(u, 0.85, 0.985);
  const x = 24 * (1 - down),
    y = 128 - 51 * down;
  p.oval(0, 2, 156, 15, "#4d232d5c");
  sam(p, t, -64, 5, 0.95, "idle", false, -0.3, 0, [
    [31, 81],
    [46, 83],
  ]);
  for (const a of [-94, 83]) wood(p, a, 0, 15, 54, true);
  wood(p, -109, 39, 227, 22);
  wood(p, -115, 58, 238, 8, true);
  for (let j = 0; j < 12; j++) rosette(p, -97 + j * 18, 49, 6.6);
  p.oval(0, 66, 34 * down, 4, "#40193263");
  if (leave < 1)
    p.group(x + 18 + 136 * leave, y - 4 + 77 * leave, 0.28, 1, () => {
      p.path("M12 -5L228 9V65L14 10Z", p.v(-7, 24, "#122741", "#1e678f"), ink, 2);
      p.box(11, -7, 11, 19, gold, 2, ink, 1.3);
      p.path("M14 -4Q-4 -11 -7 -3Q-9 3 -6 3H0Q-3 10 2 10L13 7Z", "#fea965", ink, 1.6);
    });
  letter(p, x, y, 0.84, t, 0.078 * (1 - down));
  if (leave < 1) p.oval(x + 21 + 136 * leave, y - 2 + 77 * leave, 5, 4, "#ffc989", ink, 0.9);
}
