export const sat = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (n: number) => {
  const x = sat(n);
  return x * x * (3 - 2 * x);
};
export const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));
export const frac = (x: number) => x - Math.floor(x);
export const rand = (i: number) => frac(Math.sin(i * 12.9898 + 78.233) * 43758.5453);
export const tau = Math.PI * 2;
