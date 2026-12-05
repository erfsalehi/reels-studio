import { measureText } from "@remotion/layout-utils";
import React, { useMemo } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE, type CaptionStyle, type Word } from "../schema";
import { activeGroupIndex, clampBlockTop, emphasisSet, fitWords, groupWords, isEmphasised } from "./captions-layout";
import { getFont, useFontsReady } from "./fonts";

export { groupWords } from "./captions-layout";

const GAP_EM = 0.32;
/** Room kept clear inside the safe zone for the stroke and the active word's lift. */
const EDGE_PAD = 12;

export const Captions: React.FC<{ words: Word[]; style: CaptionStyle; emphasis: string[] }> = ({ words, style, emphasis }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fontsReady = useFontsReady([style.font]);
  const font = getFont(style.font);
  const kinetic = style.style === "kinetic";
  const groups = useMemo(() => groupWords(words, style.style === "subtitle" ? 7 : style.wordsPerGroup), [words, style.style, style.wordsPerGroup]);
  const emph = useMemo(() => emphasisSet(emphasis), [emphasis]);

  if (style.style === "none" || !words.length || !fontsReady) return null;
  const t = frame / fps;
  const idx = activeGroupIndex(groups, t);
  if (idx < 0) return null;
  const group = groups[idx];

  const requested = kinetic ? style.fontSize : style.fontSize * 0.6;
  const baseStroke = kinetic ? 10 : 6;
  const upper = kinetic && font.script === "latin";
  const widths = group.map(
    (w) =>
      measureText({
        text: w.text,
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: requested,
        textTransform: upper ? "uppercase" : "none",
        validateFontIsLoaded: true,
      }).width,
  );
  const maxWidth = SAFE.x1 - SAFE.x0 - baseStroke;
  const fit = fitWords({ widthsAtRef: widths, refSize: requested, gapEm: GAP_EM, maxWidth, maxLines: style.maxLines, maxFontSize: requested });
  const size = fit.fontSize;
  const stroke = baseStroke * (size / requested);
  const lineH = font.lineHeight * size;
  const height = fit.lines.length * lineH;
  const top = clampBlockTop(style.y, height, SAFE.y0, SAFE.y1, EDGE_PAD);

  const enter = spring({ frame: frame - Math.round(group[0].start * fps), fps, config: { damping: 14, stiffness: 220 } });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: SAFE.x0,
          width: SAFE.x1 - SAFE.x0,
          top,
          height,
          // Scale about the block centre; no fade: the first chunk must be readable on frame 0 (hook).
          transform: `scale(${kinetic ? 0.85 + 0.15 * enter : 1})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontFamily: font.family,
          fontWeight: font.weight,
          fontSize: size,
          lineHeight: `${lineH}px`,
          textAlign: "center",
          direction: font.script === "arabic" ? "rtl" : "ltr",
          textTransform: upper ? "uppercase" : "none",
          color: "white",
          WebkitTextStroke: `${stroke}px black`,
          paintOrder: "stroke fill",
          textShadow: "0 8px 24px rgba(0,0,0,0.45)",
          whiteSpace: "nowrap",
        }}
      >
        {fit.lines.map((line, li) => (
          <div key={li} style={{ display: "flex", gap: `0 ${GAP_EM}em`, justifyContent: "center", height: lineH }}>
            {line.map((wi) => {
              const w = group[wi];
              const active = kinetic && t >= w.start && t < (group[wi + 1]?.start ?? w.end + 0.6);
              const highlighted = isEmphasised(emph, w.text) || active;
              return (
                <span
                  key={wi}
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
        ))}
      </div>
    </AbsoluteFill>
  );
};
