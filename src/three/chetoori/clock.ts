export * from "./math";
import { mix, ramp, sat } from "./math";
import { stageCast, type Track } from "./blocking";
import type { Timing } from "../../schema/timing";
import type { StageItem } from "./schema";
export type View = { x: number; y: number; w: number };
export type Board = {
  scene: string;
  beats: { id: string; view: number[][]; words: number[]; marker?: number[]; blocking?: Track; items?: StageItem[] }[];
};
export function lens(keys: number[][], u: number): View {
  let i = 1;
  while (i < keys.length - 1 && u > keys[i][0]) i++;
  const [a, x, y, w] = keys[i - 1],
    [b, X, Y, W] = keys[i];
  const v = ramp(u, a, b);
  // Interpolate zoom in log space so push-ins and pullbacks travel at the same perceptual speed.
  return { x: mix(x, X, v), y: mix(y, Y, v), w: Math.exp(mix(Math.log(w), Math.log(W), v)) };
}
export function shotTime(timing: Timing, plan: Board, frame: number) {
  const idx = timing.beats.findIndex((b) => b.start_frame + b.frames > frame);
  const b = timing.beats[idx],
    cue = plan.beats[idx];
  if (!b || b.id !== cue?.id) throw Error("Run the series edit command again to synchronise the storyboard.");
  const local = frame - b.start_frame;
  const u = sat(local / Math.max(1, b.frames - 1));
  const phase = (id: string) => {
    const n = plan.beats.findIndex((s) => s.id === id);
    if (n === -1) throw Error("Unknown beat " + id);
    return n === idx ? u : n < idx ? 1 : 0;
  };
  const word = (index: number, seconds = 0.4) => ramp(local, cue.words[index], cue.words[index] + seconds * timing.fps);
  const beatSecond = (id: string, fraction: number) => {
    const beat = timing.beats.find((row) => row.id === id);
    if (!beat) throw Error("Unknown beat " + id);
    return (beat.start_frame + (beat.frames - 1) * fraction) / timing.fps;
  };
  const cam = lens(cue.view, u);
  if (plan.scene === "water" && b.id === "stream") {
    // Lock the lens to the water front between the pull-out and the outlet.
    const follow = ramp(u, 0.05, 0.22) * (1 - ramp(u, 0.81, 1));
    cam.x = mix(cam.x, mix(-590, 519, ramp(u, 0.12, 1)) + 19, follow);
  }
  const cast = cue.blocking && stageCast(cue.blocking, local, cue.words, b.frames);
  return {
    idx,
    frame,
    u,
    local,
    marker: cue.marker,
    cast,
    t: frame / timing.fps,
    id: b.id,
    scene: plan.scene,
    cam,
    phase,
    word,
    beatSecond,
    items: cue.items,
    starts: cue.words,
    beatFrames: b.frames,
  };
}
export type Frame = ReturnType<typeof shotTime> & { cover?: boolean };
