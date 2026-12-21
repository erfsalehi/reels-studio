import React from "react";
import { Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE, type BidOverlay, type Overlay, type TagOverlay } from "../schema";
import { getFont } from "./fonts";
import { Chip, Choices, ScoreBug, Steps } from "./Graphics";
import { Tag } from "./Layers";
import { TextOverlay } from "./TextOverlay";
import { Translation } from "./Translation";

/** Game-show style counter ("HIGHEST BID $1,000,000") that slams in and rolls up to its value. */
const BidCounter: React.FC<{ o: BidOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exitN = o.exitFrames ?? 0;
  const exit = exitN
    ? interpolate(frame, [o.frames - exitN, o.frames], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.in(Easing.back(1.6)),
      })
    : 1;
  const enter = spring({ frame, fps, config: { damping: 10, stiffness: 260 } }) * exit;
  const count = o.countFrames ?? 12;
  const v = Math.round(
    interpolate(frame, [3, 3 + count], [o.fromValue ?? 0, o.value], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }),
  );
  // a hit when the number lands
  const land = frame - (3 + count);
  const hit = land < 0 ? 0 : 0.12 * Math.exp(-land / 4) * Math.cos(land / 1.6);
  const shake = land >= 0 && land < 8 ? Math.sin(land * 2.7) * (8 - land) * 0.9 : 0;
  const font = getFont(undefined);

  return (
    <div
      style={{
        position: "absolute",
        left: o.x ?? SAFE.x0,
        top: o.y ?? SAFE.y0 + 10,
        transformOrigin: "0 0",
        scale: `${enter}`,
        opacity: exit,
        translate: `${shake}px 0`,
        fontFamily: font.family,
        fontWeight: font.weight,
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: "#1b1320",
          color: "#FFD23F",
          fontSize: 30,
          letterSpacing: 3,
          padding: "6px 16px 4px",
          borderRadius: "12px 12px 0 0",
        }}
      >
        {o.label ?? "HIGHEST BID"}
      </div>
      <div
        style={{
          background: "white",
          border: "7px solid #1b1320",
          borderRadius: "0 16px 16px 16px",
          padding: "4px 26px 2px",
          fontSize: 74,
          color: "#1b1320",
          lineHeight: 1.1,
          boxShadow: "0 10px 0 rgba(0,0,0,0.28)",
          scale: `${1 + hit}`,
          transformOrigin: "0 50%",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span style={{ color: "#2E9E4F" }}>$</span>
        {v.toLocaleString("en-US")}
      </div>
    </div>
  );
};

/** Pointer tag that springs up from its tip and, with exitFrames, shrinks back into it. */
const TagPop: React.FC<{ o: TagOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exitN = o.exitFrames ?? 0;
  const exit = exitN
    ? interpolate(frame, [o.frames - exitN, o.frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.back(1.6)) })
    : 1;
  const enter = spring({ frame, fps, config: { damping: 9, stiffness: 260 } });
  return <Tag text={o.text} x={o.x} y={o.y} scale={enter * exit} color={o.color} fontSize={o.fontSize ?? 64} />;
};

export const Overlays: React.FC<{ overlays: Overlay[] }> = ({ overlays }) => (
  <>
    {overlays.map((o, i) => (
      <Sequence key={i} from={o.from} durationInFrames={o.frames} name={`overlay ${i + 1} (${o.type})`} layout="none">
        {o.type === "translation" ? (
          <Translation o={o} />
        ) : o.type === "bid" ? (
          <BidCounter o={o} />
        ) : o.type === "tag" ? (
          <TagPop o={o} />
        ) : o.type === "scorebug" ? (
          <ScoreBug o={o} />
        ) : o.type === "chip" ? (
          <Chip o={o} />
        ) : o.type === "steps" ? (
          <Steps o={o} />
        ) : o.type === "choices" ? (
          <Choices o={o} />
        ) : (
          <TextOverlay o={o} />
        )}
      </Sequence>
    ))}
  </>
);
