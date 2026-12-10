/**
 * Frame-driven motion maths for three.js shots. Pure functions of the shot-local frame, so every frame
 * renders the same way in any order (Remotion renders frames in parallel and out of order).
 * Angles are in degrees in this module's API; the Humanoid converts.
 */

export type Ease = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  inout: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  /** Smooth, symmetric: camera moves that span a whole shot. */
  smooth: (t: number) => t * t * (3 - 2 * t),
  /** Overshoot then settle: pops and arrivals. */
  back: (t: number, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  /** Wind up first: pulls back by `back` of the move over its first quarter, then goes: a kick, a throw, a jump. */
  anticipate: (t: number, back = 0.14) => (t < 0.25 ? -back * Math.sin((t / 0.25) * Math.PI) : 1 - (1 - (t - 0.25) / 0.75) ** 3),
  /** Snaps open, then a long settle: a burst, a shockwave, anything released by a hit. */
  expoOut: (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
} satisfies Record<string, Ease | ((t: number, s?: number) => number)>;

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export type Vec3 = [number, number, number];
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** 0..1 progress of `frame` through [f0, f1], eased. */
export const progress = (frame: number, f0: number, f1: number, e: Ease = ease.smooth) =>
  f1 <= f0 ? (frame >= f1 ? 1 : 0) : e(clamp01((frame - f0) / (f1 - f0)));

/**
 * Keyframe track: [[frame, value], ...] sorted by frame. Holds the first/last value outside the range.
 * The ease of a segment is the one given on the key that starts it (default smooth), like reelkit.
 */
export type Key<V> = [number, V] | [number, V, Ease];
export function track(frame: number, keys: Key<number>[]): number {
  if (!keys.length) return 0;
  if (frame <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, v0, e] = keys[i];
    const [f1, v1] = keys[i + 1];
    if (frame <= f1) return lerp(v0, v1, progress(frame, f0, f1, e ?? ease.smooth));
  }
  return keys[keys.length - 1][1];
}
export function track3(frame: number, keys: Key<Vec3>[]): Vec3 {
  return [0, 1, 2].map((i) => track(frame, keys.map((k) => [k[0], k[1][i], k[2]] as Key<number>))) as Vec3;
}

/** Decaying wobble that starts at `at`: 0 before, `amount` peak, settles over ~`decay` frames. */
export const wobble = (frame: number, at: number, amount: number, decay = 6, speed = 0.45) =>
  frame < at ? 0 : amount * Math.exp(-(frame - at) / decay) * Math.sin((frame - at) * speed * Math.PI);

/**
 * Squash (k < 1) or stretch (k > 1) along Y that keeps the volume: the scale for a thing that is hitting
 * the ground or leaving it.
 */
export const squash = (k: number): Vec3 => [1 / Math.sqrt(k), k, 1 / Math.sqrt(k)];

/** The scale of something that lands at `at`: flattened by `amount`, then springing back through a small stretch. 1 before. */
export const landSquash = (frame: number, at: number, amount = 0.3, decay = 4.5): Vec3 =>
  frame < at ? [1, 1, 1] : squash(1 - amount * Math.exp(-(frame - at) / decay) * Math.cos((frame - at) * 0.85));

/** A decaying shake from frame `at`, `amp` metres at its start: add it to a camera position (or a prop) when something lands or hits. */
export const shake = (f: number, at: number, amp: number): Vec3 =>
  f < at ? [0, 0, 0] : [Math.sin((f - at) * 2.9) * amp * Math.exp(-(f - at) / 4), Math.cos((f - at) * 3.7) * amp * Math.exp(-(f - at) / 4), 0];

/**
 * The five beats of a big moment (a hit, a landing, a reveal), as curves of the frame. A hit that
 * only pops in reads as cheap; what sells it is the contrast between build-up, a breath of stillness and
 * the release. `at` is the frame of impact.
 *
 *   1 anticipation  energy gathers at the one who acts (wind-up, lean, a pull inward)   `lead` frames, first 60%
 *   2 telegraph     where it will land becomes readable (a line, a look, a shadow)      `lead` frames, last 40%
 *   3 hold, impact  `hold` frames of stillness, then `punch` frames at full strength    1-3 frames each
 *   4 payload       the thing itself, snapping open and easing off                      `payload` frames
 *   5 aftermath     settling: dust, drift, light fading; never a pop to zero        `cool` frames
 *
 * Each beat is 0..1 progress through its own window (0 before, 1 after), except `hold` and `impact`,
 * which are 1 only while they last. `energy` is one curve for everything that should move together
 * (bloom, shake, a glow, a reaction): it builds to about 0.55, dips in the hold, peaks at 1 on impact,
 * falls fast through the payload and slowly through the aftermath.
 *
 * The timing grammar is from threejs-game-skills' VFX guide (https://github.com/majidmanzarpour/threejs-game-skills,
 * MIT); the curves here are our own, written as pure functions of the frame.
 */
export type Beats = { anticipation: number; telegraph: number; hold: number; impact: number; payload: number; aftermath: number; energy: number };
export function beats(frame: number, at: number, o: { lead?: number; hold?: number; punch?: number; payload?: number; cool?: number } = {}): Beats {
  const { lead = 12, hold = 2, punch = 2, payload = 14, cool = 16 } = o;
  const start = at - hold - lead;
  const tele = start + lead * 0.6;
  const holdAt = at - hold;
  const anticipation = progress(frame, start, tele, ease.in);
  const telegraph = progress(frame, tele, holdAt, ease.out);
  const pay = progress(frame, at, at + payload, ease.expoOut);
  const after = progress(frame, at + payload, at + payload + cool, ease.smooth);
  let energy: number;
  if (frame < start) energy = 0;
  else if (frame < holdAt) energy = 0.55 * progress(frame, start, holdAt, ease.in);
  else if (frame < at) energy = 0.12;
  else if (frame < at + punch) energy = 1;
  else if (frame < at + payload) energy = lerp(0.85, 0.3, progress(frame, at + punch, at + payload, ease.out));
  else energy = 0.3 * (1 - after);
  return {
    anticipation,
    telegraph,
    hold: frame >= holdAt && frame < at ? 1 : 0,
    impact: frame >= at && frame < at + punch ? 1 : 0,
    payload: frame < at ? 0 : pay,
    aftermath: frame < at + payload ? 0 : after,
    energy,
  };
}

/**
 * Hit-stop: the frame to draw the action at, so that it freezes for `frames` on contact and then carries
 * on. Feed the result to whatever places the things in the shot; everything after `at` runs `frames`
 * late, so cut points measured from the action move with it.
 */
export const hitstop = (frame: number, at: number, frames = 3): number => (frame < at ? frame : frame < at + frames ? at : frame - frames);

/** Velocity (metres per frame) of a frame-pure position function, for Stretch (fx.tsx). */
export const velocityOf = (at: (frame: number) => Vec3, frame: number): Vec3 => {
  const a = at(frame - 0.5);
  const b = at(frame + 0.5);
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};

/** Where a frame-pure position function was over the last `n` steps of `step` frames, newest first, for MotionTrail (fx.tsx). */
export const trailOf = (at: (frame: number) => Vec3, frame: number, n = 5, step = 1): Vec3[] => Array.from({ length: n + 1 }, (_, i) => at(frame - i * step));

/** Deterministic PRNG (mulberry32) for scattering props: same seed, same layout, every frame. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Joint rotations of the Humanoid in degrees: [x, y, z]. x = pitch (forward/back swing). */
export type Rot = Vec3;
export type LimbPose = { root: Rot; mid: number };
export type Pose = {
  /** Hips height offset (m) on top of the rest height: bob, crouch. */
  hipsY: number;
  hips: Rot;
  spine: Rot;
  head: Rot;
  armL: LimbPose;
  armR: LimbPose;
  legL: LimbPose;
  legR: LimbPose;
};

export const REST: Pose = {
  hipsY: 0,
  hips: [0, 0, 0],
  spine: [0, 0, 0],
  head: [0, 0, 0],
  // arms hang slightly away from the body; mid = elbow bend (positive bends the forearm forward)
  armL: { root: [0, 0, 6], mid: 8 },
  armR: { root: [0, 0, -6], mid: 8 },
  // mid = knee bend (positive bends the shin back)
  legL: { root: [0, 0, 0], mid: 0 },
  legR: { root: [0, 0, 0], mid: 0 },
};

const addRot = (a: Rot, b: Rot): Rot => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Blend two poses (t = 0 → a, 1 → b). */
export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const limb = (x: LimbPose, y: LimbPose): LimbPose => ({ root: lerp3(x.root, y.root, t), mid: lerp(x.mid, y.mid, t) });
  return {
    hipsY: lerp(a.hipsY, b.hipsY, t),
    hips: lerp3(a.hips, b.hips, t),
    spine: lerp3(a.spine, b.spine, t),
    head: lerp3(a.head, b.head, t),
    armL: limb(a.armL, b.armL),
    armR: limb(a.armR, b.armR),
    legL: limb(a.legL, b.legL),
    legR: limb(a.legR, b.legR),
  };
}

/** Add `delta`'s rotations to `base` (layering: walk + a head turn, idle + a gesture). */
export function layerPose(base: Pose, delta: Partial<Pose>): Pose {
  const limb = (b: LimbPose, d?: LimbPose): LimbPose => (d ? { root: addRot(b.root, d.root), mid: b.mid + d.mid } : b);
  return {
    hipsY: base.hipsY + (delta.hipsY ?? 0),
    hips: delta.hips ? addRot(base.hips, delta.hips) : base.hips,
    spine: delta.spine ? addRot(base.spine, delta.spine) : base.spine,
    head: delta.head ? addRot(base.head, delta.head) : base.head,
    armL: limb(base.armL, delta.armL),
    armR: limb(base.armR, delta.armR),
    legL: limb(base.legL, delta.legL),
    legR: limb(base.legR, delta.legR),
  };
}

/**
 * Cartoon walk cycle. `stepFrames` = frames per step (a full cycle is two steps). `stride` scales
 * the swing (1 = normal). Conventions (character faces +Z): a negative x pitch swings a limb
 * forward; knees bend the shin back, elbows bend the forearm forward.
 * Contact (legs at full extension) is at |sin| = 1, where the body is lowest; passing (legs
 * together) is at sin = 0, where it is highest. That rise and fall is what reads as weight.
 */
export function walkPose(frame: number, stepFrames = 15, stride = 1): Pose {
  const ph = (frame / stepFrames) * Math.PI; // one step = PI
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const swing = 26 * stride;
  // a knee bends while its leg swings forward and most at passing; the left leg swings forward when c > 0
  const kneeL = Math.max(0, c) * 50 * stride + 5;
  const kneeR = Math.max(0, -c) * 50 * stride + 5;
  return {
    hipsY: -0.045 * stride * Math.abs(s) + 0.012,
    hips: [0, 6 * s * stride, 2.5 * c],
    spine: [5 * stride, -9 * s * stride, -2 * c],
    head: [-3, 4 * s * stride, 1.5 * c],
    armL: { root: [swing * 1.05 * s, 0, 8], mid: 14 + 10 * Math.max(0, s) },
    armR: { root: [-swing * 1.05 * s, 0, -8], mid: 14 + 10 * Math.max(0, -s) },
    legL: { root: [-swing * s, 0, 0], mid: kneeL },
    legR: { root: [swing * s, 0, 0], mid: kneeR },
  };
}

/**
 * Cartoon run (sprint): a walk with a longer stride, a forward lean, high knees and pumping bent arms.
 * `stepFrames` ~7-9 at 30 fps reads as a sprint.
 */
export function runPose(frame: number, stepFrames = 8, stride = 1.5): Pose {
  const w = walkPose(frame, stepFrames, stride);
  const s = Math.sin((frame / stepFrames) * Math.PI);
  return {
    ...w,
    hipsY: w.hipsY - 0.05,
    spine: [w.spine[0] + 14, w.spine[1], w.spine[2]],
    head: [w.head[0] - 10, w.head[1] * 0.5, w.head[2]],
    armL: { root: [42 * s, 0, 12], mid: 75 },
    armR: { root: [-42 * s, 0, -12], mid: 75 },
  };
}

/** Standing idle: breathing, a slow weight shift and a little head drift. Never fully still. */
export function idlePose(frame: number, period = 60): Pose {
  const b = Math.sin((2 * Math.PI * frame) / period);
  const w = Math.sin((2 * Math.PI * frame) / (period * 1.9));
  return layerPose(REST, {
    hipsY: 0.006 * b,
    hips: [0, 0, 1.5 * w],
    spine: [1.5 * b, 0, -1.2 * w],
    head: [1 * b, 2 * w, 0.8 * w],
    armL: { root: [1.5 * b, 0, 1 * b], mid: 2 * b },
    armR: { root: [1.5 * b, 0, -1 * b], mid: 2 * b },
    legL: { root: [0, 0, -1.5 * w], mid: 0 },
    legR: { root: [0, 0, -1.5 * w], mid: 0 },
  });
}
