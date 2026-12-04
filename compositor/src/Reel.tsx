import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Captions } from "./Captions";
import { LayersView } from "./Layers";
import { Overlays } from "./Overlays";
import { DEFAULT_CAPTION, EditProps, Shot, Word } from "./types";

/** Everything for a reel is served from public/reel (a junction to reels/<slug>, set up by scripts/render_reel.py). */
const reelFile = (p: string) => staticFile(`reel/${p.replace(/^\/+/, "")}`);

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
    case "video":
      content = <OffthreadVideo src={reelFile(shot.src)} startFrom={shot.trimStartFrames ?? 0} muted style={fill} />;
      break;
    case "image":
      content = <Img src={reelFile(shot.src)} style={fill} />;
      break;
    case "color":
      content = (
        <AbsoluteFill style={{ backgroundColor: shot.color, justifyContent: "center", alignItems: "center", padding: 90 }}>
          {shot.text ? (
            <div
              style={{
                color: shot.textColor ?? "white",
                fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
                fontWeight: 900,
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
    case "layers":
      content = <LayersView shot={shot} />;
      break;
  }
  return (
    <AbsoluteFill style={{ transform: `scale(${push * punch})`, backgroundColor: "black" }}>{content}</AbsoluteFill>
  );
};

/** Music volume per frame: ducked while any VO word is being spoken (with 0.25 s release). */
function useMusicVolume(words: Word[], base: number, duck: number) {
  const { fps } = useVideoConfig();
  return (f: number) => {
    const t = f / fps;
    const speaking = words.some((w) => t >= w.start - 0.1 && t <= w.end + 0.25);
    return speaking ? base * duck : base;
  };
}

export const Reel: React.FC<EditProps> = (props) => {
  const words = props.captions ?? [];
  const style = { ...DEFAULT_CAPTION, ...props.caption };
  const musicVolume = useMusicVolume(words, props.musicVolume ?? 0.25, props.musicDuck ?? 0.45);

  let from = 0;
  const sequences = props.shots.map((shot, i) => {
    const seq = (
      <Sequence key={i} from={from} durationInFrames={shot.frames} name={`shot ${i + 1} (${shot.type})`}>
        <ShotView shot={shot} />
      </Sequence>
    );
    from += shot.frames;
    return seq;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {sequences}
      <Overlays overlays={props.overlays ?? []} />
      <Captions words={words} style={style} emphasis={props.emphasis ?? []} />
      {props.vo ? <Audio src={reelFile(props.vo)} volume={props.voVolume ?? 1} /> : null}
      {props.music ? <Audio src={reelFile(props.music)} volume={musicVolume} /> : null}
    </AbsoluteFill>
  );
};
