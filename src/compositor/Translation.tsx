import React from "react";
import { useCurrentFrame } from "remotion";
import { measureText } from "@remotion/layout-utils";
import type { TranslationOverlay } from "../schema";
import { getFont, useFontsReady } from "./fonts";

export const Translation: React.FC<{ o: TranslationOverlay }> = ({ o }) => {
  const frame = useCurrentFrame();
  const family = o.font ?? "Vazirmatn";
  const ready = useFontsReady([family]);
  const font = getFont(family);
  if (!ready) return null;
  const { x, y, width, height, words, detail, direction = "rtl", accent = "#FFD475" } = o;
  const measure = (text: string, fontSize: number) =>
    measureText({
      text,
      fontSize,
      fontFamily: font.family,
      fontWeight: font.weight,
      additionalStyles: { direction },
      validateFontIsLoaded: true,
    }).width;
  const fit = (strings: string[], base: number, space: number) => {
    const total = strings.reduce((n, s) => n + measure(s, base), 0) + base * 0.26 * (strings.length - 1);
    return base * Math.min(1, space / total);
  };
  const mainSize = fit(
    words.map((w) => w.text),
    o.fontSize,
    width - (detail ? 60 : 116),
  );
  const smallSize = detail ? fit([detail], Math.min(39, height * 0.26), width - 42) : 0;
  let active = 0;
  while (active < words.length - 1 && words[active + 1].at <= frame) active++;
  const enter = (start: number) => Math.min(1, Math.max(0, (frame - start) / 6));
  const lift = 7 * Math.sin(Math.PI * enter(words[active].at));
  return (
    <div
      dir={direction}
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: detail ? 22 : 34,
        background: detail ? "linear-gradient(120deg,#103F49,#102638 76%)" : "linear-gradient(160deg,#142c39,#0a1725)",
        border: detail ? "3px solid #68d7c8" : "2px solid #c8dede62",
        boxShadow: "0 6px 16px #020e1a60, inset 0 2px 0 #ffffff12",
        boxSizing: "border-box",
        fontWeight: font.weight,
        fontFamily: font.family,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        whiteSpace: "nowrap",
        lineHeight: 1.26,
      }}
    >
      {detail ? (
        <div style={{ position: "absolute", top: -5, width: width * 0.4, height: 8, background: accent, borderRadius: 6 }} />
      ) : (
        [-1, 1].map((side) => (
          <div
            key={side}
            style={{
              position: "absolute",
              left: side === 1 ? width - 35 : 20,
              top: height / 2 - 8,
              width: 11,
              height: 11,
              transform: "rotate(45deg)",
              borderRadius: 2,
              background: "#72d8c8",
            }}
          />
        ))
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: mainSize,
          gap: mainSize * 0.26,
          transform: detail ? "translateY(" + 4 * (1 - enter(0)) + "px)" : undefined,
        }}
      >
        {words.map((w, i) => (
          <span
            key={i}
            style={{
              color: i === active ? accent : "#FFF8E9",
              display: "inline-block",
              textShadow: "0 3px 4px #01081755",
              transform: detail || i !== active ? "none" : "translateY(" + -lift + "px)",
            }}
          >
            {w.text}
          </span>
        ))}
      </div>
      {detail ? <div style={{ fontSize: smallSize, color: "#FCF9EF", lineHeight: 1.22 }}>{detail}</div> : null}
    </div>
  );
};
