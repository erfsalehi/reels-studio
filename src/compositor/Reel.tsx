import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Freeze,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DEFAULT_CAPTION, HEIGHT, SAFE, WIDTH, type EditProps, type Shot, type Sfx } from "../schema";
import { Captions } from "./Captions";
import { duckEnvelope, musicVolumeAt, speakingIntervals, tailFade } from "./ducking";
import { getFont } from "./fonts";
import { LayersView } from "./Layers";
import { Overlays } from "./Overlays";
import { reelFile } from "./reel-file";
import * as builtinSfx from "@remotion/sfx";
import { resolveSfx } from "./sfx";
import { layoutShots, linearProgress, transitionFx, type LayerFx, type TransitionType } from "./transitions";

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [0, shot.frames], [1, shot.zoom ?? 1], { extrapolateRight: "clamp" });
  const punch = shot.punch
    ? interpolate(frame, [0, 6], [1.12, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) })
    : 1;
  const fill: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };

  let content: React.ReactNode;
  switch (shot.type) {
    case "frames": {
      const n = (shot.startNumber ?? 1) + frame;
      content = <Img src={reelFile(`${shot.src}/${String(n).padStart(shot.digits ?? 4, "0")}.png`)} style={fill} />;
      break;
    }
    case "video": {
      const g = shot.grade;
      const filter = g ? `brightness(${g.brightness}) saturate(${g.saturation}) contrast(${g.contrast})` : undefined;
      content = <OffthreadVideo src={reelFile(shot.src)} trimBefore={shot.trimStartFrames ?? 0} muted style={{...fill, filter}} />;
      break;
    }
    case "image":
      content = <Img src={reelFile(shot.src)} style={fill} />;
      break;
    case "color": {
      const font = getFont(undefined);
      content = (
        <AbsoluteFill style={{ backgroundColor: shot.color, justifyContent: "center", alignItems: "center", padding: SAFE.x0 }}>
          {shot.text ? (
            <div
              style={{
                color: shot.textColor ?? "white",
                fontFamily: font.family,
                fontWeight: font.weight,
                fontSize: 120,
                lineHeight: 1.05,
                textAlign: "center",
                marginTop: -200,
              }}
            >
              {shot.text}
            </div>
          ) : null}
        </AbsoluteFill>
      );
      break;
    }
    case "layers":
      content = <LayersView shot={shot} />;
      break;
  }
  return (
    <AbsoluteFill style={{ transform: `scale(${push * punch})`, backgroundColor: "black" }}>{content}</AbsoluteFill>
  );
};

/** Applies a transition effect to its children. `id` keeps SVG filter ids unique per layer. */
const FxLayer: React.FC<{ fx: LayerFx; id: string; children: React.ReactNode }> = ({ fx, id, children }) => {
  const blur = fx.blurX > 0.5;
  return (
    <AbsoluteFill
      style={{
        opacity: fx.opacity,
        transform: `translate(${fx.tx}px, ${fx.ty}px) scale(${fx.scale})`,
        filter: blur ? `url(#${id})` : undefined,
      }}
    >
      {blur ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={id} x="-20%" y="0" width="140%" height="100%">
            {/* Horizontal-only blur: a directional smear for the whip pan. */}
            <feGaussianBlur stdDeviation={`${fx.blurX} 0`} />
          </filter>
        </svg>
      ) : null}
      {children}
    </AbsoluteFill>
  );
};

/** The incoming shot during its transition. Frame 0 here is the cut. */
const Incoming: React.FC<{ type: TransitionType; frames: number; index: number; children: React.ReactNode }> = ({ type, frames, index, children }) => {
  const frame = useCurrentFrame();
  if (frame >= frames) return <>{children}</>;
  const fx = transitionFx(type, linearProgress(frame, frames), WIDTH, HEIGHT).incoming;
  return (
    <FxLayer fx={fx} id={`tr-in-${index}`}>
      {children}
    </FxLayer>
  );
};

/** The outgoing shot, held on its last frame underneath the incoming one. Frame 0 here is the cut. */
const Outgoing: React.FC<{ type: TransitionType; frames: number; index: number; shot: Shot }> = ({ type, frames, index, shot }) => {
  const frame = useCurrentFrame();
  const fx = transitionFx(type, linearProgress(frame, frames), WIDTH, HEIGHT).outgoing;
  return (
    <FxLayer fx={fx} id={`tr-out-${index}`}>
      <Freeze frame={shot.frames - 1}>
        <ShotView shot={shot} />
      </Freeze>
    </FxLayer>
  );
};

const SfxTrack: React.FC<{ sfx: Sfx[] }> = ({ sfx }) => (
  <>
    {sfx.map((s, i) => {
      const r = resolveSfx(s.src, builtinSfx);
      return (
        <Sequence key={i} from={s.at} name={`sfx ${i + 1}`} layout="none">
          <Audio src={r.kind === "builtin" ? r.url : reelFile(r.path)} volume={s.volume ?? 1} />
        </Sequence>
      );
    })}
  </>
);

export const Reel: React.FC<EditProps> = (props) => {
  const { fps, durationInFrames } = useVideoConfig();
  const words = useMemo(() => props.captions ?? [], [props.captions]);
  const style = { ...DEFAULT_CAPTION, ...props.caption };
  const duck = useMemo(() => duckEnvelope(speakingIntervals(words), { fps, attackFrames: 4, releaseFrames: 10 }), [words, fps]);
  const musicBase = props.musicVolume ?? 0.25;
  const musicDuck = props.musicDuck ?? 0.45;
  const spans = useMemo(() => layoutShots(props.shots), [props.shots]);

  const sequences = props.shots.map((shot, i) => {
    const span = spans[i];
    const n = span.transitionFrames;
    const type = shot.transition?.type ?? "cut";
    return (
      <React.Fragment key={i}>
        {n > 0 ? (
          <Sequence from={span.from} durationInFrames={n} name={`shot ${i} hold (${type})`}>
            <Outgoing type={type} frames={n} index={i} shot={props.shots[i - 1]} />
          </Sequence>
        ) : null}
        <Sequence from={span.from} durationInFrames={shot.frames} name={`shot ${i + 1} (${shot.type})`}>
          {n > 0 ? (
            <Incoming type={type} frames={n} index={i}>
              <ShotView shot={shot} />
            </Incoming>
          ) : (
            <ShotView shot={shot} />
          )}
        </Sequence>
      </React.Fragment>
    );
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {sequences}
      <Overlays overlays={props.overlays ?? []} />
      <Captions words={words} style={style} emphasis={props.emphasis ?? []} />
      {props.vo ? (
        <Sequence from={props.voStartFrame ?? 0} name="voice-over" layout="none">
          <Audio src={reelFile(props.vo)} volume={props.voVolume ?? 1} />
        </Sequence>
      ) : null}
      {props.music ? <Audio src={reelFile(props.music)} volume={(f) => musicVolumeAt(duck(f), musicBase, musicDuck) * tailFade(f, durationInFrames)} /> : null}
      <SfxTrack sfx={props.sfx ?? []} />
    </AbsoluteFill>
  );
};
