import React, { useLayoutEffect, useRef } from "react";
import { Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { create, seconds } from "./scene";
import { overlay } from "./titles";
import { plan, facts } from "./episode";
import cues from "./cards.json";
import { cinemaScene, caption } from "./cinema";
let sim = null;
const Film = ({ print, full, cinema }) => {
  const el = useRef(null),
    frame = useCurrentFrame(),
    { width, height, fps } = useVideoConfig();
  useLayoutEffect(() => {
    sim ??= cinema ? cinemaScene(width, height) : create(width, height, print);
    const t = frame / fps,
      v = sim.frame(t, full ? plan(t) : null),
      c = el.current.getContext("2d");
    c.save();
    c.drawImage(v.image, 0, 0);
    c.scale(width / 1080, width / 1080);
    if (cinema) caption(c, t, v);
    else if (full) facts(c, t, v);
    else overlay(c, t, v, print);
    c.restore();
  }, [frame]);
  return <canvas ref={el} width={width} height={height} />;
};
registerRoot(() => (
  <>
    <Composition id="Cinema" durationInFrames={cues.total_frames} width={1080} height={1920} fps={30} component={Film} />
    <Composition id="Episode" durationInFrames={cues.total_frames} width={1080} height={1920} fps={30} component={Film} />
    <Composition id="Tram" durationInFrames={seconds * 30} width={1080} height={1920} fps={30} component={Film} />
  </>
));
