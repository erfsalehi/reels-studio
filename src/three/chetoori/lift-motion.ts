import type { Frame } from "./clock";
import { mix, ramp } from "./math";
import { range } from "./place";
import type { Pt } from "./pen";

export const hoist = { low: 18, high: 514, left: -65, right: 65, radius: 27, wheelY: 662, knot: 94 };
const travel = hoist.high - hoist.low;
const { sin, PI } = Math;

/** Episode 42 uses the same lift, but shows what pulls the empty tank back up. Its garden beat is timed differently. */
export const returning = (f: Frame) => f.scene === "bazaarReturn";
/** Clock for the water in the garden beat. */
export const watering = (f: Frame) => (returning(f) ? Math.min(1, 1.3 * f.phase("garden")) : f.phase("garden"));

// Follow a single cable coordinate, including on seeks. Positive progress
// pulls the delivery side up and lets out the same length on the other side.
export function lift(f: Frame) {
  const b = f.phase,
    first = b("basket"),
    pair = b("pair"),
    stone = b("rock"),
    water = b("tank"),
    run = b("garden"),
    wet = watering(f);
  const haul = 0.17 * ramp(first, 0.524, 0.604) + 0.16 * ramp(first, 0.623, 0.693) + 0.15 * ramp(first, 0.726, 0.817);
  const progress =
    1 -
    ramp(first, 0.074, 0.318) +
    haul -
    0.48 * ramp(pair, 0, 0.146) +
    0.39 * range(pair, 0.292, 0.534, 0.633, 0.876) +
    range(stone, 0.264, 0.455, 0.65, 0.85) +
    ramp(water, 0.628, 0.896) -
    (returning(f) ? ramp(run, 0.735, 0.967) : ramp(run, 0.461, 0.688));
  const left = hoist.low + travel * progress,
    right = hoist.high - travel * progress;
  const angle = (-travel * progress) / hoist.radius;
  const attached = ramp(pair, 0.154, 0.228);
  const installed = ramp(water, 0.135, 0.327);
  const fill = ramp(water, 0.406, 0.603) * (1 - ramp(wet, 0.099, 0.352));
  const tap = range(water, 0.367, 0.408, 0.567, 0.615);
  const drain = range(wet, 0.064, 0.1, 0.325, 0.368);
  return { left, right, angle, progress, attached, installed, fill, tap, drain };
}

// World-space contact points travel with the fruit. The vendor lets go
// only after the load rests in the woven basket.
export function loading(f: Frame) {
  const b = f.phase,
    u = b("basket");
  const { left } = lift(f);
  const pickup = ramp(u, 0.226, 0.322),
    move = ramp(u, 0.308, 0.461);
  const reach = pickup * (1 - ramp(u, 0.464, 0.525));
  const x = mix(-149, hoist.left, move),
    y = mix(80, left + 27, move) + 39 * sin(PI * move);
  const vendorX = -206 + 15 * pickup + 76 * move - 91 * ramp(u, 0.542, 0.72);
  const hands: [Pt, Pt] = [
    [mix(vendorX + 26, x - 5, reach), mix(79, y - 12, reach)],
    [mix(vendorX + 13, x - 19, reach), mix(70, y - 4, reach)],
  ];
  return { x, y, move, reach, vendorX, hands };
}

export const stones = Array.from({ length: 6 }, (_, j) => ({
  x: [-29, -9, 11, 30, -15, 8][j],
  y: j < 4 ? 28 : 43,
  at: 0.047 + j * 0.029,
}));
export function throwRock(u: number, index: number) {
  const rock = stones[index],
    v = ramp(u, rock.at, rock.at + 0.071);
  return { x: mix(121, hoist.right + rock.x, v), y: mix(581, hoist.high + rock.y, v) + 41 * sin(v * PI), v };
}

// Three new melons roll in from the counter once the empty
// carrier is back at the landing. No overlap with the original load.
export function nextOrder(u: number, index: number) {
  const v = ramp(u, 0.68 + index * 0.074, 0.768 + index * 0.074);
  const x = mix(-173, hoist.left + [21, -21, 0][index], v);
  const y = mix(78, hoist.low + (index === 2 ? 55 : 25), v) + sin(v * PI) * (index === 2 ? 20 : 6);
  return { x, y, v };
}
export function recipient(f: Frame) {
  const u = f.phase("tank"),
    run = f.phase("garden");
  const walk = ramp(u, 0.665, 0.905);
  const take = ramp(u, 0.88, 0.961);
  const liftOut = ramp(u, 0.927, 0.998);
  const carryAway = returning(f) ? 0 : ramp(run, 0.04, 0.39);
  const x = 191 - 207 * walk + 212 * carryAway;
  const y = 516;
  const fx = -65 + 26 * liftOut + 212 * carryAway;
  const fy = lift(f).left + 27 + 42 * liftOut;
  return { walk, take, liftOut, carryAway, x, y, fx, fy };
}
