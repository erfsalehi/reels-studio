import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Composition, getInputProps, registerRoot, useCurrentFrame } from "remotion";
import { Timing } from "../../src/schema/timing";
import { Overlay } from "../../src/schema/edit";
import { Overlays } from "../../src/compositor/Overlays";
import { useFontsReady } from "../../src/compositor/fonts";
import { theatre } from "../../src/three/chetoori/stage";
import { shotTime } from "../../src/three/chetoori/clock";
import { storyboard } from "../../src/three/chetoori/schema";

const proof = getInputProps();
const time = Timing.parse(proof.timing),
  plan = storyboard.parse(proof.plan);
const overlays = Overlay.array().parse(proof.overlays);
function Board() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ReturnType<typeof theatre> | null>(null);
  const frame = useCurrentFrame();
  const ready = useFontsReady(["Vazirmatn"]);
  useLayoutEffect(() => {
    const stage = theatre(canvas.current!);
    player.current = stage;
    return () => stage.dispose();
  }, []);
  useLayoutEffect(() => {
    if (ready) player.current!.paint(shotTime(time, plan, frame), false);
  }, [ready, frame]);
  return (
    <AbsoluteFill>
      <canvas ref={canvas} width={1080} height={1920} />
      <Overlays overlays={overlays} />
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition id="Sequence" component={Board} durationInFrames={time.total_frames} fps={time.fps} width={1080} height={1920} />
));
