import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CaptionStyle, Word } from "./types";

const clean = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

/** Split words into on-screen groups: break on group size, sentence/clause ends (. ! ? ,), or pauses > 0.35 s. */
export function groupWords(words: Word[], size: number): Word[][] {
  const groups: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const sentenceEnd = /[.!?,]$/.test(w.text);
    const pause = next ? next.start - w.end > 0.35 : true;
    if (cur.length >= size || sentenceEnd || pause) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

export const Captions: React.FC<{ words: Word[]; style: CaptionStyle; emphasis: string[] }> = ({
  words,
  style,
  emphasis,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (style.style === "none" || !words.length) return null;

  const groups = groupWords(words, style.style === "subtitle" ? 7 : style.wordsPerGroup);
  // A group stays up until the next one starts (no flicker in short gaps), max 0.6 s after its last word.
  const idx = groups.findIndex((g, i) => {
    const end = Math.min(groups[i + 1]?.[0].start ?? Infinity, g[g.length - 1].end + 0.6);
    return t >= g[0].start && t < end;
  });
  if (idx < 0) return null;
  const group = groups[idx];
  const enter = spring({ frame: frame - Math.round(group[0].start * fps), fps, config: { damping: 14, stiffness: 220 } });
  const emph = new Set(emphasis.map(clean));
  const kinetic = style.style === "kinetic";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: style.y,
          transform: `translateY(-50%) scale(${kinetic ? 0.85 + 0.15 * enter : 1})`,
          // no fade: the first chunk must be readable on frame 0 (hook), so it pops in by scale only
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 0.32em",
          fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
          fontWeight: 900,
          fontSize: kinetic ? style.fontSize : style.fontSize * 0.6,
          lineHeight: 1.1,
          textAlign: "center",
          textTransform: kinetic ? "uppercase" : "none",
          color: "white",
          WebkitTextStroke: kinetic ? "10px black" : "6px black",
          paintOrder: "stroke fill",
          textShadow: "0 8px 24px rgba(0,0,0,0.45)",
        }}
      >
        {group.map((w, i) => {
          const active = kinetic && t >= w.start && t < (group[i + 1]?.start ?? w.end + 0.6);
          const highlighted = emph.has(clean(w.text)) || active;
          return (
            <span
              key={i}
              style={{
                color: highlighted ? style.emphasisColor : "white",
                display: "inline-block",
                // Lift rather than scale: scaling a word visually eats the gap to its neighbours.
                transform: active ? "translateY(-6px)" : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
