import type { Frame } from "./clock";
import type { StageItem } from "./schema";
import { mix, ramp, tau } from "./math";
import type { Pen } from "./pen";
import { book, brassFan, clock, library } from "./press";
import { lamp, wheel, wood } from "./place";
import { balloon } from "./rail";
import { letter, rider } from "./chapar-rider";
import { horse, pace } from "./chapar-horse";

export function itemPose(a: StageItem, f: Frame) {
  const start = a.fromWord === undefined ? 0 : f.starts[a.fromWord];
  const end = a.untilWord === undefined ? f.beatFrames : f.starts[a.untilWord];
  if (start === undefined || end === undefined || end <= start) throw Error("Invalid prop range in " + f.id);
  if (f.local < start || f.local >= end) return null;
  const u = ramp(f.local, start, Math.max(start + 1, end - 1));
  const x = a.to ? mix(a.x, a.to[0], u) : a.x,
    y = a.to ? mix(a.y, a.to[1], u) : a.y;
  return { u, x, y };
}

export function drawItems(p: Pen, f: Frame) {
  for (const a of f.items ?? []) {
    const pose = itemPose(a, f);
    if (!pose) continue;
    const { x, y, u } = pose;
    const t = f.t;
    p.group(
      x,
      y,
      tau * a.turns * u,
      (a.flip ? -1 : 1) * a.size,
      () => {
        switch (a.kind) {
          case "table":
            for (const dx of [-60, 52]) wood(p, dx, 0, 8, 50);
            wood(p, -74, 49, 148, 10, true);
            break;
          case "book":
            book(p, 0, 0, 1, t, a.variant ? u * 0.48 : 0);
            break;
          case "lamp":
            lamp(p, 0, 0, 1, t);
            break;
          case "clock":
            clock(p, 0, 0, 35, 43200 + t * 12, true);
            break;
          case "shelf":
            library(p, -50, 0, 100, 152);
            break;
          case "wheel":
          case "paddle":
            wheel(p, 0, 0, 42, t * 2, a.kind === "paddle" ? "paddle" : "wood");
            break;
          case "letter":
            letter(p, 0, 0, 1, t);
            break;
          case "fan":
            brassFan(p, 0, 0, 28, t * 6);
            break;
          case "balloon":
            balloon(p, 0, 0, t);
            break;
          case "courier":
          case "horse": {
            const distance = Math.hypot(x - a.x, y - a.y) / a.size;
            const seconds = f.beatSecond(f.id, 1) - f.beatSecond(f.id, 0) || 1;
            const speed = a.to
              ? Math.min(1, (Math.hypot(a.to[0] - a.x, a.to[1] - a.y) / (a.size * seconds * pace)) * 6 * u * (1 - u))
              : 0;
            const m = { x: 0, y: 0, speed, distance, coat: a.variant };
            horse(p, t, m);
            if (a.kind === "courier") rider(p, t, m, { index: a.variant });
            break;
          }
        }
      },
      a.size,
    );
  }
}
