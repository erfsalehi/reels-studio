import React from "react";
import { Composition } from "remotion";
import { FPS, HEIGHT, WIDTH } from "../schema/constants";
import type { Timing } from "../schema/timing";

/**
 * Registers a reel's three.js shots as Remotion compositions, one per beat, named like reelkit's
 * scenes: shot_NN is the NN-th beat of timing.json and lasts exactly that beat's frames. Inside a
 * shot, useCurrentFrame() is the shot-local frame (0-based).
 *
 *   // reels/<slug>/three/index.tsx
 *   import timing from "../timing.json";
 *   registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Walk, shot_02: Offer }} />);
 */
export const ShotCompositions: React.FC<{ timing: Timing; shots: Record<string, React.FC> }> = ({ timing, shots }) => (
  <>
    {Object.entries(shots).map(([id, Comp]) => {
      const m = /^shot_(\d+)$/.exec(id);
      const beat = m ? timing.beats[Number(m[1]) - 1] : timing.beats.find((b) => b.id === id);
      if (!beat) throw new Error(`three shot "${id}": no matching beat in timing.json (use shot_NN or a beat id)`);
      return <Composition key={id} id={compositionId(id)} component={Comp} durationInFrames={beat.frames} fps={FPS} width={WIDTH} height={HEIGHT} />;
    })}
  </>
);

/** Remotion ids allow only letters, digits and dashes: shot_01 renders as composition "shot-01". */
export const compositionId = (shot: string): string => shot.replace(/_/g, "-");

/** Shot-local frame of a global time in seconds (e.g. a word's start from captions.json). */
export const localFrame = (timing: Timing, shot: string, seconds: number): number => {
  const m = /^shot_(\d+)$/.exec(shot);
  const beat = m ? timing.beats[Number(m[1]) - 1] : timing.beats.find((b) => b.id === shot);
  if (!beat) throw new Error(`no beat for ${shot}`);
  return Math.round(seconds * FPS) - beat.start_frame;
};
