import React from "react";
import { Composition } from "remotion";
import { Reel } from "./Reel";
import { EditProps } from "./types";

const preview: EditProps = {
  shots: [
    { type: "color", color: "#E4572E", text: "Your hook here", frames: 45, punch: true },
    { type: "color", color: "#17BEBB", text: "Beat two", frames: 45, zoom: 1.08 },
  ],
  captions: [
    { text: "This", start: 0.1, end: 0.3 },
    { text: "is", start: 0.3, end: 0.45 },
    { text: "a", start: 0.45, end: 0.55 },
    { text: "preview", start: 0.55, end: 1.1 },
    { text: "of", start: 1.6, end: 1.75 },
    { text: "kinetic", start: 1.75, end: 2.2 },
    { text: "captions.", start: 2.2, end: 2.9 },
  ],
  emphasis: ["kinetic"],
};

export const Root: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={90}
    defaultProps={preview}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(1, props.shots.reduce((n, s) => n + s.frames, 0)),
    })}
  />
);
