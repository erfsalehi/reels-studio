import type { Frame } from "./clock";
import { mix, ramp, frac } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { range, shot, pin, drifting } from "./place";
import { horse, pace, type Mount } from "./chapar-horse";
import { rider, scrollAnchor } from "./chapar-rider";
import { sky, scenery, road, dust, night } from "./chapar-land";
import { palace, post, trough, pennant } from "./chapar-set";
import { desk, relief } from "./chapar-story";
import { relayBoard, recipient } from "./chapar-relay";
import type { Place } from "./place";
const { sin, PI } = Math;
const mount = (x: number, coat: number, speed = 0, distance = 0, y = 0): Mount => ({ x, y, coat, speed, distance });
// Integral of smoothstep: velocity and ground distance stay continuous at a halt.
export function launch(t: number, a: number, b: number) {
  const elapsed = t - a,
    length = b - a;
  if (elapsed <= 0) return 0;
  if (elapsed >= length) return elapsed - length / 2;
  const k = elapsed / length;
  return length * k * k * k * (1 - 0.5 * k);
}
const revised = (f: Frame) => f.scene === "chaparRelay";
function ride(f: Frame, t = f.t) {
  const start = revised(f) ? f.beatSecond("ride", 0.595) : 10.92;
  const end = revised(f) ? f.beatSecond("ride", 0.799) : 12.41;
  return { meters: pace * (t - launch(t, start, end)), speed: 1 - ramp(t, start, end) };
}
function onward(t: number, f?: Frame) {
  const start = f && revised(f) ? f.beatSecond("pass", 0.928) : 31.43;
  const end = f && revised(f) ? f.beatSecond("chain", 0.071) : 32.36;
  return { meters: pace * launch(t, start, end), speed: ramp(t, start, end) };
}
function sunrise(f: Frame, t = f.t) {
  const origin = revised(f) ? f.beatSecond("night", 0) : 41.4;
  const start = revised(f) ? f.beatSecond("night", 0.96) : 49.29;
  const end = revised(f) ? f.beatSecond("susa", 0.4) : 51.25;
  return { meters: pace * (t - origin - launch(t, start, end)), speed: 1 - ramp(t, start, end) };
}
function travel(f: Frame) {
  if (f.idx <= 3) return ride(f).meters + (revised(f) ? 207 * ramp(f.phase("swap"), 0.264, 0.571) : 0);
  if (f.idx <= 5) {
    const d = onward(f.t, f).meters;
    return ride(f, f.beatSecond("ride", 1) + 2).meters + d + (revised(f) ? 69 * ramp(d, 0, 305) : 0);
  }
  return sunrise(f).meters;
}

function arrival(p: Pen, f: Frame) {
  const { t } = f;
  const { speed, meters } = ride(f);
  const remaining = ride(f, f.beatSecond("ride", 1) + 2).meters - meters;
  const drink = shot(f, "ride", 0.775, 0.908) * (1 - shot(f, "swap", 0.415, 0.682));
  const build = revised(f) ? 1 : shot(f, "swap", 0.073, 0.29);
  const swap = f.phase("swap");
  const shift = ramp(swap, 0.264, 0.571);
  const from = -207 * shift,
    to = 207 + from;
  const jump = ramp(swap, 0.615, 0.838);
  const wave = sin(jump * PI);
  const old = {
    ...mount(from, 0, speed, meters),
    drink,
    tired: range(f.phase("ride"), 0.53, 0.8, 1, 1.3) * (1 - build),
  };
  const fresh = mount(to, 1);
  if (f.id === "hook") {
    const gate = 181 - meters;
    if (gate > -600) post(p, t, gate, 32, 1.07);
  }
  if (remaining < 610) {
    post(p, t, 18 + (revised(f) ? remaining + from + 74 : 0), 24, 1.31, build);
    if (build < 1) p.fade(range(swap, 0.075, 0.15, 0.25, 0.32), () => dust(p, 74, 13, t, 1));
  }
  if (from > -220) {
    dust(p, from, 0, t, speed);
    horse(p, t, old);
    if (remaining < 600) trough(p, remaining + 95 + from, t, drink);
  }
  if (revised(f)) horse(p, t, { ...fresh, x: to + remaining });
  else if (swap > 0.23) p.fade(ramp(swap, 0.235, 0.39), () => horse(p, t, fresh));
  const sleepy = shot(f, "nap", 0.29, 0.49);
  const active = jump === 0 ? old : jump === 1 ? fresh : mount(mix(from, to, jump), 1);
  rider(p, t, active, { index: 0, lift: wave * 46, sleep: sleepy });
  if (f.id === "nap") {
    p.fade(sleepy, () => {
      for (let j = 0; j < 3; j++) {
        const v = frac(t * 0.52 + j / 3);
        p.fade(sin(PI * v), () => p.oval(42 + v * 18 + sin(7 * v) * 4, 136 + v * 54, 2 + v * 6, 2 + v * 6, "#d4f8ff70", "#f6fff7", 1));
      }
    });
    pin(p, f, "nap", 11, 178);
  }
  if (f.id === "swap") pin(p, f, "swap", to + 69, 141);
}
export function exchange(u: number, t: number, f?: Frame) {
  const built = ramp(u, 0.125, 0.386),
    release = ramp(u, 0.65, 0.737);
  const reach = range(u, 0.457, 0.622, 0.71, 0.792);
  const { speed, meters } = onward(t, f);
  const rear = -68 - (1 - built) * 31 - meters;
  const second = 69 - 69 * ramp(u, 0.735, 0.91);
  const first = { ...mount(rear, 0, 0, 0, 11), drink: 0.16 + 0.35 * range(u, 0.3, 0.5, 0.75, 0.9) };
  const next = mount(second, 1, speed, meters + second - 61);
  if (f && revised(f)) {
    // Let the camera follow the second horse. Its planted hooves must not slide backwards.
    next.x = 69 * (1 - ramp(meters, 0, 305));
    next.distance = meters;
    first.x += next.x - 69;
  }
  const start = scrollAnchor(first, t),
    end = scrollAnchor(next, t);
  const middle: Pt = [0, 146 + 3 * sin(PI * reach)];
  const handoff: Pt =
    release === 0
      ? [mix(start[0], middle[0], reach), mix(start[1], middle[1], reach)]
      : [mix(middle[0], end[0], release), mix(middle[1], end[1], release)];
  return { first, next, built, release, reach, handoff, meters };
}
function pass(p: Pen, f: Frame) {
  const t = f.t,
    a = f.phase("pass");
  const u = revised(f) ? (a < 0.84 ? (a * 0.65) / 0.84 : 0.65 + ((a - 0.84) * 0.35) / 0.16) : a;
  const { first, next, built, release, reach, handoff, meters } = exchange(u, t, f);
  if (meters < 800) post(p, t, -meters + (revised(f) ? next.x - 69 : 0), 24, 1.4);
  if (first.x > -560) {
    horse(p, t, first);
    const from: Pt = [mix(first.x + 22, 0, reach), mix(119, 146, reach)];
    rider(p, t, first, {
      index: 0,
      lift: revised(f) ? 0 : 14 * sin(PI * ramp(u, 0.732, 0.839)) - 34 * ramp(u, 0.804, 0.92),
      target: release > 0 ? [from[0], from[1] - 28 * ramp(u, 0.804, 0.92)] : handoff,
      show: release === 0,
    });
  }
  dust(p, next.x, 1, t, next.speed);
  horse(p, t, next);
  p.fade(ramp(built, 0.45, 0.64), () => {
    const to: Pt = [mix(next.x - 16, 0, reach), mix(120, 146, reach)];
    rider(p, t, next, { index: 1, turn: u < 0.687, target: release === 0 ? to : handoff, show: release > 0 });
  });
  if (u >= 0.6 && u <= 0.72) p.star(1, 151, 3 + 6 * sin((PI * (u - 0.6)) / 0.12), "#fffdb4");
  if (f.id === "pass") {
    p.fade(1 - ramp(u, 0, 0.108), () => p.box(-600, -600, 1200, 1200, "#ffdda0"));
    pin(p, f, "pass", 4, 161);
  }
  if (f.id === "chain") {
    if (revised(f)) relayBoard(p, f);
    else relief(p, f);
  }
}

function delivery(p: Pen, f: Frame) {
  const t = f.t,
    u = f.phase("night"),
    s = f.phase("susa");
  const { meters, speed } = sunrise(f);
  const remaining = sunrise(f, f.beatSecond("susa", 1)).meters - meters;
  const dusk = night(f);
  const at1 = revised(f) ? 0.382 : 0.45,
    at2 = revised(f) ? 0.54 : 0.602;
  const index = (u < at1 ? 1 : u < at2 ? 2 : 3) + Number(revised(f));
  const m = mount(0, index === 3 && !revised(f) ? 0 : index, speed, meters);
  // The couriers change at the station with the knot at the same screen position.
  const cut = revised(f) ? 0.575 : 0.439;
  if (remaining < 920) palace(p, t, remaining, 17, 1.09);
  if (f.id === "night") {
    for (const at of [at1, at2]) {
      const x = pace * (at - u) * (revised(f) ? f.beatSecond("night", 1) - f.beatSecond("night", 0) : 7.93);
      if (Math.abs(x) < 750) post(p, t, x, 19, 1.12);
    }
  }
  if (s < cut) {
    dust(p, m.x, 2, t, speed * (1 - dusk * 0.58));
    horse(p, t, m);
    rider(p, t, m, { index });
  }
  if (f.id === "night") {
    const lit = range(u, 0.286, 0.37, 0.69, 0.8);
    p.fade(lit, () => p.glow(26, 136, 50, "#ffba3d", 0.36));
    for (const at of [at1, at2]) {
      const k = ramp(u, at - 0.039, at + 0.039);
      p.fade(sin(PI * k) ** 2, () =>
        p.group(100 - 201 * k, 0, 0, 1, () => {
          p.box(-34, -400, 68, 932, p.h(-34, 34, "#52313c", "#ae7248", "#eeb35a", "#512331"), 0, ink, 3);
          for (const y of [41, 171, 219]) p.box(-37, y, 74, 14, gold, 2, ink);
        }),
      );
    }
  } else {
    if (s >= cut) {
      if (revised(f)) {
        recipient(p, f);
        if (f.id === "finish") relayBoard(p, f);
      } else desk(p, f);
    }
  }
}
export const chapar: Place = {
  sky,
  distance(p, f) {
    scenery(p, f, travel(f));
  },
  draw(p, f) {
    const { t } = f;
    const d = travel(f);
    road(p, f, d);
    if ((f.id === "hook" || f.id === "ride") && f.t < 10.5) {
      for (let i = 0; i < 2; i++) {
        const x = 440 + i * 590 - (d % 1180);
        if (x > -510 && x < 510) pennant(p, t, x, 48, 0.67);
      }
    }
    if (f.idx <= 3) arrival(p, f);
    else if (f.idx <= 5) pass(p, f);
    else delivery(p, f);
  },
  atmosphere(p, f) {
    if (f.id === "night") drifting(p, f, true, range(f.u, 0, 0.15, 0.71, 0.96) * 0.67);
  },
};
