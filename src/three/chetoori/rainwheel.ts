import { rand, tau } from "./math";
type Pea = { x: number; y: number; vx: number; vy: number };
export const pins = Array.from({ length: 42 }, (_, j) => {
  const layer = j < 8 ? 0 : j < 22 ? 1 : 2;
  const angle = (tau * (j - (layer === 0 ? 0 : layer === 1 ? 8 : 22))) / [8, 14, 20][layer] + 0.35 * layer;
  return { angle, r: 28 + 22 * layer };
});
const step = 1 / 120;
const shells = new Map<number, Pea[][]>();
const seed = () =>
  Array.from({ length: 42 }, (_, i) => ({
    x: ((i % 7) - 3) * 9 + rand(i),
    y: 6 + 9 * Math.floor(i / 7),
    vx: 8 * rand(i),
    vy: 0,
  }));
// Fixed steps and cached snapshots allow Chrome workers to request frames out of order.
export function drumParticles(time: number, rate: number) {
  if (!shells.has(rate)) shells.set(rate, [seed()]);
  const history = shells.get(rate)!;
  const k = Math.max(0, Math.round(time / step));
  while (history.length <= k) {
    const prev = history.at(-1)!;
    const theta = history.length * step * rate;
    const nails = pins.map(({ angle, r }) => [r * Math.cos(angle + theta), r * Math.sin(angle + theta)]);
    const next = prev.map((o) => {
      const v = { ...o };
      v.vy -= 435 * step;
      v.x += v.vx * step;
      v.y += v.vy * step;
      const bounce = (nx: number, ny: number, d: number, tx: number, ty: number) => {
        v.x += nx * d;
        v.y += ny * d;
        const impulse = Math.min(0, (v.vx - tx) * nx + (v.vy - ty) * ny) * 1.48;
        v.vx -= impulse * nx;
        v.vy -= impulse * ny;
        v.vx += 0.108 * (tx - v.vx);
        v.vy += 0.108 * (ty - v.vy);
      };
      for (const [x, y] of nails) {
        const dx = v.x - x,
          dy = v.y - y,
          d2 = dx * dx + dy * dy;
        if (d2 >= 46) continue;
        const d = Math.sqrt(d2) || 1;
        bounce(dx / d, dy / d, 6.8 - d, -y * rate, x * rate);
      }
      const r = Math.hypot(v.x, v.y);
      if (r > 81.5) bounce(-v.x / r, -v.y / r, r - 81.5, -v.y * rate, v.x * rate);
      return v;
    });
    for (let j = 0; j < next.length; j++)
      for (let l = 0; l < j; l++) {
        const a = next[j],
          b = next[l],
          dx = a.x - b.x,
          dy = a.y - b.y;
        if (dx * dx + dy * dy >= 42) continue;
        const d = Math.hypot(dx, dy) || 1,
          nx = dx / d,
          ny = dy / d,
          q = (6.5 - d) * 0.5;
        a.x += nx * q;
        a.y += ny * q;
        b.x -= nx * q;
        b.y -= ny * q;
        const hit = 0.72 * Math.min(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
        a.vx -= nx * hit;
        a.vy -= ny * hit;
        b.vx += nx * hit;
        b.vy += ny * hit;
      }
    history.push(next);
  }
  return history[k];
}
