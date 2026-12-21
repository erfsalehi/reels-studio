import type { Frame } from "./clock";
import { mix, ramp, frac, rand } from "./math";
import { Pen, ink, gold, type Pt } from "./pen";
import { wood, beam, wheel, shot, range } from "./place";
import { sam, noghl } from "./ensemble";
import { lift, hoist, stones, recipient, returning } from "./lift-motion";
import { rock } from "./lift-market";
import { server, tray } from "./lift-rinds";
import { rosette } from "./chapar-horse";
const { sin, cos, PI } = Math;

function cord(p: Pen, shape: Path2D, offset: number) {
  const c = p.c;
  c.save();
  c.lineCap = "round";
  p.shade(shape, null, "#311929", 5.7);
  p.shade(shape, null, "#e4974b", 3.9);
  p.shade(shape, null, "#ffdf87", 2.4);
  c.lineCap = "butt";
  c.setLineDash([2.4, 4.6]);
  c.lineDashOffset = offset;
  p.shade(shape, null, "#874022", 1.82);
  c.restore();
}
export function gantry(p: Pen, f: Frame) {
  const b = f.phase;
  const l = lift(f);
  const { wheelY: cy, radius: r } = hoist;
  const intro = ramp(b("hook"), 0.46, 0.565);
  const extension = shot(f, "tank", 0.298, 0.642);
  if (extension > 0) {
    // A landing behind the two lift tracks.
    const tip = 119 - 216 * extension;
    beam(p, 144, 412, tip + 13, 503, 9, true);
    wood(p, tip, 501, 151 - tip, 13, true);
    for (let i = 0; i < 15; i++) {
      const a = 135 - 15 * i;
      if (a > tip) p.oval(a, 507, 2, 2, ink);
    }
  }
  p.box(118, 500, 329, 15, "#774233", 2, ink);
  wood(p, 115, 506, 320, 9, true);
  if (!intro) return;
  p.fade(intro, () => {
    p.box(155, 516, 14, 191, p.h(155, 169, "#743326", "#d88742", "#7f342a"), 1, ink, 1.8);
    beam(p, 161, 651, 95, 705, 10, true);
    wood(p, -94, 701, 271, 15, true);
    for (const a of [-38, 38]) {
      wood(p, a - 5, 661, 10, 40);
      wheel(p, a, cy, 26, l.angle, "wood");
      rosette(p, a, cy, 6.4);
    }
    for (const a of [-75, 76, 161]) rosette(p, a, 708, 5);
    const rope = new Path2D();
    rope.moveTo(-65, l.left + hoist.knot);
    rope.lineTo(-65, cy);
    rope.arc(-38, cy, r, PI, PI / 2, true);
    rope.lineTo(38, cy + r);
    rope.arc(38, cy, r, PI / 2, 0, true);
    rope.lineTo(65, mix(570, l.right + hoist.knot, l.attached));
    cord(p, rope, -l.left);
    if (l.attached < 1)
      p.fade(1 - l.attached, () => {
        const bend = new Path2D();
        bend.arc(96, 570, 31, PI, PI * 1.73);
        cord(p, bend, -l.left);
      });
  });
}

export function winch(p: Pen, f: Frame) {
  const b = f.phase,
    l = lift(f);
  const work = range(b("basket"), 0.007, 0.056, 0.862, 0.993);
  const tired = range(b("basket"), 0.74, 0.84, 0.997, 1.13) * (1 - ramp(b("pair"), 0, 0.101));
  const well = shot(f, "spring", 0.31, 0.555);
  const intro = ramp(b("hook"), 0.46, 0.565);
  const remove = shot(f, "pair", 0.105, 0.161);
  const handover = range(b("pair"), 0.097, 0.16, 0.28, 0.332);
  const stonesUp = range(b("rock"), 0, 0.053, 0.213, 0.306);
  const valve = range(b("tank"), 0.295, 0.381, 0.593, 0.665);
  const focus = work + handover + stonesUp + valve;
  const { walk, take, carryAway, x, fx, fy } = recipient(f);
  const plate = server(f),
    serving = returning(f) && plate.on;
  const ax = serving ? plate.samX : x - 47 * (1 - well) - 49 * valve;
  const ay = 516;
  const k = 0.705;
  const phase = l.angle * 0.747;
  const crank: Pt = [105 + 11 * cos(phase), 578 + 11 * sin(phase)];
  const wrist: Pt = [
    mix(mix(crank[0], 117, handover + stonesUp), 108, valve),
    mix(mix(crank[1], 583 + 5 * sin(f.t * 21), handover + stonesUp), 601, valve),
  ];
  if (intro > 0 && remove < 1)
    p.fade(intro * (1 - remove), () => {
      beam(p, 96, 510, 146, 474, 7, true);
      wood(p, 80, 503, 56, 12, true);
      beam(p, 96, 512, 96, 564, 11, true);
      wheel(p, 96, 570, 29, phase, "iron");
      p.oval(96, 570, 18, 18, "#703731", gold, 1.5);
      for (let j = 0; j < 4; j++) p.oval(96, 570, 9 + j * 2.3, 9 + j * 2.3, "#0000", "#ffce7e", 0.94);
      beam(p, 96, 570, ...crank, 5, true);
      p.oval(...crank, 5.5, 5.5, gold, ink, 1.2);
    });
  const gesture =
    f.id === "hook" ? "point" : tired > 0.44 ? "surprise" : f.id === "spring" ? "point" : f.idx > 4 ? "happy" : "idle";
  const fwd = Math.min(1, focus);
  const localX = (ax - wrist[0]) / k,
    localY = (wrist[1] - ay) / k;
  const hands: [[number, number], [number, number]] = [
    [mix(4, Math.min(33, localX - 12), fwd), mix(56, Math.min(93, localY - 7), fwd)],
    [mix(30, localX, fwd), mix(72, localY, fwd)],
  ];
  const walking = (walk > 0 && walk < 1) || (carryAway > 0 && carryAway < 1);
  if (serving) {
    // One hand under the near rim, one on the far side, turning with the tray.
    const grip = (d: number): [number, number] => [
      (ax - plate.x - d * cos(plate.tilt)) / k,
      (plate.y - 4 + d * sin(plate.tilt) - ay) / k,
    ];
    hands[0] = grip(8);
    hands[1] = grip(33);
  } else if (take > 0) {
    const gripX = (ax - fx - 13) / k,
      gripY = (fy - ay) / k;
    hands[0] = [mix(10, Math.min(33, gripX), take), mix(56, Math.max(66, gripY - 7), take)];
    hands[1] = [mix(23, gripX + 3, take), mix(67, Math.max(61, gripY - 12), take)];
  }
  sam(
    p,
    f.t,
    ax,
    ay,
    k,
    walking ? "walk" : gesture,
    true,
    tired > 0.34 ? -0.66 : -0.33,
    walking ? 0.85 : 0.58,
    focus > 0 || take > 0 ? hands : undefined,
  );
  if (serving) tray(p, f);
  if (work > 0.9) p.oval(crank[0], crank[1], 4, 4, "#f8b96d", ink, 0.9);
  p.fade(tired, () => {
    for (let j = 0; j < 3; j++) {
      const v = frac(f.t * 1.85 + rand(j));
      p.fade(sin(PI * v), () => p.oval(ax + 20 + v * 7, ay + 98 - 23 * v, 2.1, 3.8, "#9dfbff", "#21415c", 0.8, -0.52));
    }
  });
  if (stonesUp > 0) {
    const carry = stones.findIndex((s) => s.at > b("rock"));
    if (carry >= 0 && stones[carry].at - b("rock") < 0.021)
      p.fade(stonesUp, () => rock(p, wrist[0], wrist[1] + 4, 0.76, carry));
  }
  noghl(p, f.t, 249, 516, 0.9, f.id === "rock" ? "surprise" : f.id === "garden" ? "happy" : "idle", true, 0.28);
}

// The two slings always meet the vertical part of the rope at its endpoint.
export function cradle(p: Pen, x: number, y: number, alpha: number, front: boolean, metal = false) {
  p.fade(alpha, () =>
    p.group(x, y, 0, 1, () => {
      if (!front) {
        p.path("M-43 5L-50 35Q0 41 50 35L43 5Z", "#713721", ink, 2);
        p.oval(0, 34, 50, 5, "#472333", ink, 1);
        for (const side of [-1, 1]) {
          const c = new Path2D();
          c.moveTo(side * 46, 33);
          c.lineTo(0, hoist.knot);
          cord(p, c, 0);
        }
        p.oval(0, hoist.knot, 6.1, 6.1, "#613522", ink, 1.2);
        p.oval(0, hoist.knot, 4.2, 4.2, "#293341", "#ffcf6a", 1.45);
        for (let j = 0; j < 3; j++) p.line(-4, 87 - j * 2.8, 4, 87 - j * 2.8, "#ce8e54", 2.1);
        return;
      }
      const h = metal ? 11 : 21;
      p.path(
        `M-43 0L-49 ${h}Q-1 ${h - 5} 49 ${h}L43 0Z`,
        p.h(-47, 47, "#7f3b25", "#ffc965", "#cc7434", "#823622"),
        ink,
        1.55,
      );
      for (let i = 0; i < 13; i++) {
        const xx = -42 + 7 * i;
        p.line(xx, 2, xx * 1.069, h - 2, "#662a2699", 1.3);
      }
      for (let i = 0; i < (metal ? 1 : 3); i++) {
        const a = 4 + i * 4;
        p.path(`M-43 ${a} Q0 ${a - 4} 44 ${a}`, null, i % 2 ? "#784122" : "#ffc369", 1.77);
      }
      p.path(`M-48 ${h} Q0 ${h - 5} 48 ${h}`, null, ink, 6);
      p.path(`M-48 ${h} Q0 ${h - 5} 48 ${h}`, null, "#efab52", 3.9);
      if (!metal) rosette(p, 0, 10, 7.3);
      for (const d of [-1, 1]) {
        p.oval(d * 46, 32, 3.5, 3.5, gold, ink, 1.2);
        p.line(d * 42, 1, d * 46, 30, "#965328", 3);
        p.line(d * 42, 1, d * 46, 30, "#ffdf8a", 1.2);
      }
    }),
  );
}
export function slings(p: Pen, f: Frame, front: boolean) {
  const m = lift(f);
  cradle(p, hoist.left, m.left, shot(f, "hook", 0.46, 0.565), front);
  cradle(p, hoist.right, m.right, m.attached, front, m.installed > 0.33);
}
