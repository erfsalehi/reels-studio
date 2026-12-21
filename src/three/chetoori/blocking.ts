import { mix, ramp } from "./math";
import type { Actor } from "./cast";

export type Direction = Actor & { to?: number[]; fromWord?: number; untilWord?: number };
export type Track = Direction[];
export function stageCast(track: Track, local: number, words: number[], duration: number): Actor[] {
  const cast: Actor[] = [];
  for (const a of track) {
    const start = a.fromWord === undefined ? 0 : words[a.fromWord];
    const end = a.untilWord === undefined ? duration : words[a.untilWord];
    if (start === undefined || end === undefined || start >= end) throw Error("Check word range for " + a.kind);
    if (local < start || local >= end) continue;
    if (cast.some((x) => x.kind === a.kind)) throw Error("Overlapping character actions for " + a.kind);
    const u = ramp(local, start, Math.max(start + 1, end - 1));
    cast.push(a.to ? { ...a, x: mix(a.x, a.to[0], u), y: mix(a.y, a.to[1], u) } : a);
  }
  return cast;
}
