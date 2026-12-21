import React, { useLayoutEffect, useRef } from "react";
import { Composition, registerRoot, getInputProps } from "remotion";
import { measureText } from "@remotion/layout-utils";
import { getFont, useFontsReady } from "../../src/compositor/fonts";
import { theatre } from "../../src/three/chetoori/stage";
import { Timing } from "../../src/schema/timing";
import { storyboard } from "../../src/three/chetoori/schema";
import { shotTime } from "../../src/three/chetoori/clock";
type Poster = {
  timing: unknown;
  plan: unknown;
  image: [string, number, number, number, number];
  title: string[];
  prompt: string;
};
const Cover: React.FC = () => {
  const { timing, plan, image, title, prompt } = getInputProps() as Poster;
  const ready = useFontsReady(["Vazirmatn"]);
  const font = getFont("Vazirmatn");
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const player = theatre(canvas.current!);
    const time = Timing.parse(timing),
      board = storyboard.parse(plan);
    const [id, position, x, y, w] = image;
    const beat = time.beats.find((b) => b.id === id)!;
    const frame = shotTime(time, board, beat.start_frame + Math.round((beat.frames - 1) * position));
    player.paint({ ...frame, cover: true, marker: undefined, cam: { x, y, w } }, false);
    return () => player.dispose();
  }, [timing, plan, image, ready]);
  const width = (txt: string, size: number) =>
    measureText({
      text: txt,
      fontFamily: font.family,
      fontSize: size,
      fontWeight: font.weight,
      validateFontIsLoaded: true,
      additionalStyles: { direction: "rtl" },
    }).width;
  const face = (txt: string, size: number) => Math.min(size, (size * 850) / width(txt, size));
  return (
    <div
      dir="rtl"
      style={{ position: "absolute", inset: 0, fontFamily: font.family, fontWeight: font.weight, background: "#0b1c2b" }}
    >
      <canvas ref={canvas} width={1080} height={1920} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg,#071929e8 0%, #091d30a3 21%, transparent 41%, transparent 60%, #06152877 76%, #051627fa 100%)",
        }}
      />
      {ready && (
        <div style={{ position: "absolute", inset: 0, textAlign: "center" }}>
          <div
            style={{ position: "absolute", top: 244, left: 0, width: "100%", color: "#ffdc7f", fontSize: 47, letterSpacing: 0 }}
          >
            <span style={{ color: "#64dac4" }}>✦ </span>حالا چی؟<span style={{ color: "#64dac4" }}> ✦</span>
          </div>
          {title.map((line, i) => (
            <div
              key={line}
              style={{
                position: "absolute",
                top: i === 0 ? 334 : 463,
                height: 160,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                fontSize: face(line, i === 0 ? 120 : 141),
                WebkitTextStroke: "14px #0e142b",
                paintOrder: "stroke fill",
                color: i === 1 ? "#ffcf57" : "#fff7dd",
                textShadow: "0 11px 0 #0d142c,0 15px 28px #080f24b3",
              }}
            >
              {line}
            </div>
          ))}
          <div style={{ position: "absolute", width: "100%", top: 1350, display: "flex", justifyContent: "center" }}>
            <div
              style={{
                padding: "12px 40px 15px",
                lineHeight: 1.55,
                fontSize: face(prompt, 58),
                background: "#0e2d3e",
                border: "3px solid #53cdbc",
                borderRadius: 32,
                color: "#fffbec",
                boxShadow: "0 12px 16px #04122675",
              }}
            >
              {prompt}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
registerRoot(() => <Composition id="Cover" component={Cover} durationInFrames={1} width={1080} height={1920} fps={30} />);
