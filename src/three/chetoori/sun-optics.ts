import { Vector2 } from "three";
import { mix, ramp } from "./math";
import type { Frame } from "./clock";
export const bench = new Vector2(36, 38),
  bakery = new Vector2(206, 180);
export const pivots = [new Vector2(315, 552), new Vector2(212, 536), new Vector2(418, 563)];
export const lightOrigin = (angle: number) =>
  pivots[0].clone().add(new Vector2(-Math.cos(angle), Math.sin(angle)).multiplyScalar(750));
export function mirrorNormal(sun: Vector2, mount: Vector2, aim: Vector2) {
  return sun.clone().sub(mount).normalize().add(aim.clone().sub(mount).normalize()).normalize();
}
export function reflected(sun: Vector2, mount: Vector2, normal: Vector2) {
  const incoming = mount.clone().sub(sun).normalize();
  return incoming.addScaledVector(normal, -2 * incoming.dot(normal));
}
const theta = 0.48;
const initial = mirrorNormal(lightOrigin(theta), pivots[0], bench);
const targetRay = bench.clone().sub(pivots[0]).normalize();
const strayRay = bakery.clone().sub(pivots[0]).normalize();
const change = strayRay.angle() - targetRay.angle();
export function rays(f: Frame) {
  const b = f.phase;
  const revised = f.scene === "aftab";
  const drift = revised ? ramp(b("escape"), 0.294, 0.695) : ramp(b("escape"), 0.2, 0.83);
  const changeOfAim = revised
    ? ramp(b("chase"), 0.246, 0.385) + ramp(b("track"), 0.147, 0.311)
    : ramp(b("chase"), 0.11, 0.22) + ramp(b("chase"), 0.7, 0.95);
  const afternoon = drift + (revised ? ramp(b("chase"), 0.564, 0.828) : ramp(b("chase"), 0.34, 0.49));
  const midday = revised ? ramp(b("track"), 0.404, 0.844) : ramp(b("track"), 0.03, 0.58);
  const angle = theta + change * afternoon - 0.37 * midday;
  const sun = lightOrigin(angle);
  return pivots.map((mount, i) => {
    const aim = bench.clone();
    if (i) aim.x += i === 1 ? -124 : 124;
    const exact = mirrorNormal(sun, mount, aim);
    const normal = i
      ? exact
      : initial.clone().rotateAround(new Vector2(), -change * 0.5 * changeOfAim + 0.185 * midday);
    const dir = reflected(sun, mount, normal);
    const travel = afternoon - changeOfAim;
    const end = i ? aim : mount.clone().addScaledVector(dir, (mount.y - mix(bench.y, bakery.y, travel)) / -dir.y);
    const strength = revised
      ? i
        ? ramp(b("square"), 0.63 + i * 0.044, 0.723 + i * 0.047)
        : ramp(b("mirror"), 0.617, 0.755)
      : i
        ? ramp(b("square"), 0.17 + i * 0.084, 0.31 + i * 0.092)
        : ramp(b("mirror"), 0.46, 0.63);
    return { mount, sun, normal, end, strength, dir };
  });
}
