import { measureText } from "@remotion/layout-utils";
import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE, type TextOverlay as TextOverlayProps } from "../schema";
import { clampBlockTop, clampCenter, fitWords } from "./captions-layout";
import { getFont, useFontsReady } from "./fonts";

const SAFE_W = SAFE.x1 - SAFE.x0;
const DEFAULT_SIZE = 120;
const MAX_LINES = 3;
/** Same outline treatment as the kinetic captions (10 px stroke at 92 px): reads on any background. */
const STROKE_EM = 0.11;

/** On-screen text placed over the shots. Rendered inside a Sequence, so frame 0 is the overlay's `from`. */
export const TextOverlay: React.FC<{ o: TextOverlayProps }> = ({ o }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ready = useFontsReady([o.font]);
  const font = getFont(o.font);
  if (!ready) return null;

  const rtl = o.direction === "rtl";
  const upper = !!o.uppercase && font.script === "latin";
  const requested = o.fontSize ?? DEFAULT_SIZE;
  const boxW = Math.min(o.width ?? SAFE_W, SAFE_W);
  const strokeAt = (s: number) => Math.max(2, s * STROKE_EM);
  const measure = (text: string) =>
    measureText({
      text,
      fontFamily: font.family,
      fontWeight: font.weight,
      fontSize: requested,
      textTransform: upper ? "uppercase" : "none",
      additionalStyles: { direction: rtl ? "rtl" : "ltr" },
      validateFontIsLoaded: true,
    }).width;

  // Explicit line breaks are kept; each paragraph wraps by words.
  const paragraphs = o.text.split(/\n/).map((p) => p.split(/\s+/).filter(Boolean));
  const words = paragraphs.flat();
  const spaceEm = measure(" ") / requested;
  const widths = words.map(measure);
  const maxWidth = boxW - strokeAt(requested);
  let size = requested;
  // Fit each paragraph separately, then take the smallest size so all lines share one size.
  const maxLinesPer = Math.max(1, Math.floor(MAX_LINES / Math.max(1, paragraphs.length)));
  let offset = 0;
  const paraLines: string[][] = [];
  for (const p of paragraphs) {
    const fit = fitWords({ widthsAtRef: widths.slice(offset, offset + p.length), refSize: requested, gapEm: spaceEm, maxWidth, maxLines: maxLinesPer, maxFontSize: requested });
    size = Math.min(size, fit.fontSize);
    offset += p.length;
  }
  offset = 0;
  for (const p of paragraphs) {
    const fit = fitWords({ widthsAtRef: widths.slice(offset, offset + p.length), refSize: requested, gapEm: spaceEm, maxWidth, maxLines: 99, maxFontSize: size });
    for (const line of fit.lines) paraLines.push(line.map((i) => p[i]));
    offset += p.length;
  }

  const lineH = font.lineHeight * size;
  const height = paraLines.length * lineH;
  const stroke = strokeAt(size);
  const cx = clampCenter(o.x ?? (SAFE.x0 + SAFE.x1) / 2, boxW, SAFE.x0, SAFE.x1);
  const top = clampBlockTop(o.y ?? (SAFE.y0 + SAFE.y1) / 2, height, SAFE.y0, SAFE.y1, stroke);

  const animate = o.animate ?? "slam";
  let scale = 1;
  let opacity = 1;
  if (animate === "slam") {
    // Drops in from 2.4x, overshoots below 1 and settles: a stamp hitting the screen.
    const s = spring({ frame, fps, config: { damping: 9, stiffness: 320, mass: 0.6 } });
    scale = 2.4 - 1.4 * s;
    opacity = interpolate(frame, [0, 2], [0, 1], { extrapolateRight: "clamp" });
  } else if (animate === "pop") {
    scale = spring({ frame, fps, config: { damping: 11, stiffness: 240 } });
  } else if (animate === "fade") {
    const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    const fadeOut = interpolate(frame, [o.frames - 8, o.frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    opacity = Math.min(fadeIn, fadeOut);
  }

  const align = o.align ?? "center";
  return (
    <div
      style={{
        position: "absolute",
        left: cx - boxW / 2,
        width: boxW,
        top,
        height,
        transform: `scale(${scale})`,
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : (align === "left") !== rtl ? "flex-start" : "flex-end",
        direction: rtl ? "rtl" : "ltr",
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: size,
        lineHeight: `${lineH}px`,
        textAlign: align,
        textTransform: upper ? "uppercase" : "none",
        color: o.color ?? "white",
        WebkitTextStroke: `${stroke}px ${o.strokeColor ?? "black"}`,
        paintOrder: "stroke fill",
        textShadow: "0 8px 24px rgba(0,0,0,0.45)",
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      {paraLines.map((line, i) => (
        <div key={i} style={{ height: lineH }}>
          {line.join(" ")}
        </div>
      ))}
    </div>
  );
};
