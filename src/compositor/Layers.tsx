import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { HEIGHT, WIDTH, type CameraKey, type ImageStageLayer, type LabelStageLayer, type LayersShot } from "../schema";
import { getFont } from "./fonts";
import { reelFile } from "./reel-file";

/**
 * 2.5D cut-out shots: a background plate plus transparent PNG cut-outs on a 1080x1920 "stage",
 * filmed by a camera that pans/zooms between two keys. Cut-outs get cheap procedural acting
 * (walk bob, idle breathing, pops, leans) so a still character reads as alive.
 */

const W = WIDTH;
const H = HEIGHT;
const smooth = Easing.bezier(0.45, 0, 0.55, 1);

/** Decaying bounce: 0 at the hit, wobbles, settles. */
const bounce = (f: number, p: number, amount: number) =>
  f < p ? 0 : amount * Math.exp(-(f - p) / 6) * Math.sin((f - p) / 2.2 + Math.PI / 2) * (f - p < 1 ? 0.6 : 1);

const ImageLayer: React.FC<{ layer: ImageStageLayer; frames: number }> = ({ layer, frames }) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, (layer.moveFrames ?? frames) - 1);
  const k = interpolate(frame, [0, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: smooth });
  const x = layer.x + ((layer.to?.x ?? layer.x) - layer.x) * k;
  const y = layer.y + ((layer.to?.y ?? layer.y) - layer.y) * k;
  const h = layer.height + ((layer.to?.height ?? layer.height) - layer.height) * k;
  const s = h / layer.height; // grows when the character walks toward camera

  let lift = 0;
  let rot = 0;
  let sy = 1;
  const f = frame;
  if (layer.motion === "walk") {
    const step = layer.stepFrames ?? 15;
    const ph = Math.sin((Math.PI * f) / step);
    lift = -Math.abs(ph) * h * 0.012;
    rot = ph * 1.4;
    sy = 1 - 0.012 * (1 - Math.abs(ph));
  } else if (layer.motion === "idle") {
    rot = Math.sin((2 * Math.PI * f) / 45) * 1.1;
    sy = 1 + 0.012 * Math.sin((2 * Math.PI * f) / 40);
  } else if (layer.motion === "sway") {
    rot = Math.sin((2 * Math.PI * f) / 50) * 1.2;
    lift = Math.sin((2 * Math.PI * f) / 50) * h * 0.004;
  }
  let pop = 0;
  for (const p of layer.pops ?? []) pop += bounce(f, p, 0.06);
  if (layer.lean) {
    rot += interpolate(f, [layer.lean.at, layer.lean.at + 8], [0, layer.lean.deg], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.back(2)),
    });
  }
  const shadowW = (layer.shadow ?? 0) * s;

  return (
    <>
      {shadowW > 0 ? (
        <div
          style={{
            position: "absolute",
            left: x - shadowW / 2,
            top: y - shadowW * 0.08,
            width: shadowW,
            height: shadowW * 0.16,
            borderRadius: "50%",
            background: "rgba(45,30,70,0.42)",
            filter: "blur(10px)",
            scale: `${1 + lift / (h * 0.03)}`,
          }}
        />
      ) : null}
      <Img
        src={reelFile(layer.src)}
        style={{
          position: "absolute",
          height: h,
          left: x,
          top: y - h + lift,
          translate: "-50% 0",
          transformOrigin: "50% 100%",
          rotate: `${rot}deg`,
          scale: `${(layer.flip ? -1 : 1) * (1 + pop)} ${sy * (1 + pop)}`,
          filter: layer.brightness !== undefined ? `brightness(${layer.brightness})` : undefined,
        }}
      />
    </>
  );
};

/** The pill-with-pointer tag. Positioned by its pointer tip at (x, y); `scale` animates from the tip. */
export const Tag: React.FC<{ text: string; x: number; y: number; scale: number; color?: string; fontSize?: number }> = ({ text, x, y, scale, color, fontSize }) => {
  const font = getFont(undefined);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -100%",
        transformOrigin: "50% 100%",
        scale: `${scale}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          background: color ?? "#D8402F",
          color: "white",
          fontFamily: font.family,
          fontWeight: font.weight,
          fontSize: fontSize ?? 40,
          padding: "0.25em 0.55em",
          borderRadius: "0.35em",
          border: `${Math.max(5, (fontSize ?? 40) * 0.12)}px solid #1b1320`,
          whiteSpace: "nowrap",
          textTransform: "uppercase",
          boxShadow: "0 8px 0 rgba(0,0,0,0.25)",
        }}
      >
        {text}
      </div>
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: `${(fontSize ?? 40) * 0.45}px solid transparent`,
          borderRight: `${(fontSize ?? 40) * 0.45}px solid transparent`,
          borderTop: `${(fontSize ?? 40) * 0.65}px solid #1b1320`,
          marginTop: -2,
        }}
      />
    </div>
  );
};

const LabelLayer: React.FC<{ layer: LabelStageLayer }> = ({ layer }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - layer.at, fps, config: { damping: 11, stiffness: 240 } });
  if (frame < layer.at) return null;
  return <Tag text={layer.text} x={layer.x} y={layer.y} scale={enter} color={layer.color} fontSize={layer.fontSize} />;
};

const cam = (k: CameraKey | undefined): CameraKey => k ?? { x: W / 2, y: H / 2, scale: 1 };

export const LayersView: React.FC<{ shot: LayersShot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const a = cam(shot.camera?.from);
  const b = cam(shot.camera?.to ?? shot.camera?.from);
  const k = interpolate(frame, [0, Math.max(1, shot.frames - 1)], [0, 1], { extrapolateRight: "clamp", easing: smooth });
  const s = Math.max(1, a.scale + (b.scale - a.scale) * k);
  // keep the view inside the background plate (no black edges when zoomed)
  const clamp = (v: number, half: number, size: number) => Math.min(size - half, Math.max(half, v));
  const cx = clamp(a.x + (b.x - a.x) * k, W / (2 * s), W);
  const cy = clamp(a.y + (b.y - a.y) * k, H / (2 * s), H);
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "black" }}>
      <div
        style={{
          position: "absolute",
          width: W,
          height: H,
          transformOrigin: "0 0",
          translate: `${W / 2 - cx * s}px ${H / 2 - cy * s}px`,
          scale: `${s}`,
        }}
      >
        <Img src={reelFile(shot.bg)} style={{ position: "absolute", width: W, height: H, objectFit: "cover" }} />
        {shot.layers.map((l, i) =>
          l.kind === "label" ? <LabelLayer key={i} layer={l} /> : <ImageLayer key={i} layer={l} frames={shot.frames} />,
        )}
      </div>
    </AbsoluteFill>
  );
};
