import React from "react";
import { Composition } from "remotion";
import { EditProps, FPS, HEIGHT, totalFrames, WIDTH } from "../schema";
import { Reel } from "./Reel";
import * as builtinSfx from "@remotion/sfx";
import { resolveSfx } from "./sfx";

const preview: EditProps = {
  shots: [
    { type: "color", color: "#E4572E", text: "Your hook here", frames: 45, punch: true },
    { type: "color", color: "#17BEBB", text: "Beat two", frames: 45, zoom: 1.08, transition: { type: "whip", frames: 8 } },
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
    schema={EditProps}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={totalFrames(preview.shots)}
    defaultProps={preview}
    calculateMetadata={({ props }) => {
      // Remotion 4 only warns on a schema mismatch; parse here so bad props fail the render.
      const parsed = EditProps.safeParse(props);
      if (!parsed.success) {
        const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
        throw new Error(`Invalid edit props:\n${issues}`);
      }
      for (const s of parsed.data.sfx ?? []) resolveSfx(s.src, builtinSfx);
      return { durationInFrames: Math.max(1, totalFrames(parsed.data.shots)), props: parsed.data };
    }}
  />
);
