import React, { useLayoutEffect, useRef } from "react";
import { Composition, getInputProps, useCurrentFrame } from "remotion";
import { Timing } from "../../schema/timing";
import { ShotCompositions } from "../shots";
import { shotTime } from "./clock";
import { storyboard } from "./schema";
import { useFontsReady } from "../../compositor/fonts";
import { theatre } from "./stage";
export function series(rawTiming: unknown, rawPlan: unknown) {
  const plan = storyboard.parse(rawPlan);
  const time = Timing.parse(rawTiming);
  const frameAt = (offset: number) =>
    function Cutaway() {
      const canvas = useRef<HTMLCanvasElement>(null),
        render = useRef<ReturnType<typeof theatre> | null>(null);
      const frame = offset + useCurrentFrame();
      const ready = useFontsReady(["bazaarLift", "bazaarReturn", "chaparRelay", "chelle", "abgardesh"].includes(plan.scene) ? ["Vazirmatn"] : []);
      useLayoutEffect(() => {
        const player = theatre(canvas.current!);
        render.current = player;
        return () => player.dispose();
      }, []);
      useLayoutEffect(() => {
        if (!ready) return;
        render.current!.paint(shotTime(time, plan, frame), getInputProps().matte === true);
      }, [frame, ready]);
      return <canvas width={1080} height={1920} ref={canvas} />;
    };
  const shots = Object.fromEntries(time.beats.map((b, i) => ["shot_" + String(i + 1).padStart(2, "0"), frameAt(b.start_frame)]));
  const All = frameAt(0);
  return () => (
    <>
      <ShotCompositions timing={time} shots={shots} />
      <Composition id="Sequence" component={All} durationInFrames={time.total_frames} fps={30} width={1080} height={1920} />
    </>
  );
}
