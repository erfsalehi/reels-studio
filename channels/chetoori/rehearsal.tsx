import { registerRoot } from "remotion";
import { series } from "../../src/three/chetoori/register";
import type { Board } from "../../src/three/chetoori/clock";
import type { Track } from "../../src/three/chetoori/blocking";

// Silent motion test independent of the episode's speech service.
const motions: Track[] = [
  [{ kind: "sami", x: 0, y: 0, move: "fan", hot: true }],
  [{ kind: "sami", x: -12, y: 0, move: "swing" }],
  [{ kind: "sami", x: -8, y: 0, move: "happy", look: 0.6 }],
  [{ kind: "noghl", x: 0, y: 0, look: 1 }],
  [{ kind: "noghl", x: -9, y: 0, move: "happy", to: [10, 0] }],
  [{ kind: "noghl", x: 4, y: 0, move: "sleep" }],
];
const plan: Board = {
  scene: "workshop",
  beats: motions.map((blocking, i) => {
    const lens = i < 3 ? [8, 92, 203] : [-9, 30, 107];
    return {
      id: "pose" + i,
      view: [
        [0, ...lens],
        [1, ...lens],
      ],
      words: [],
      blocking,
    };
  }),
};
registerRoot(
  series(
    {
      fps: 30,
      total_frames: 360,
      total_s: 12,
      vo_start_frame: 0,
      vo_end_s: 0,
      beats: plan.beats.map(({ id }, i) => ({
        id,
        start_frame: i * 60,
        frames: 60,
        start_s: i * 2,
        end_s: i * 2 + 2,
        words: null,
      })),
    },
    plan,
  ),
);
