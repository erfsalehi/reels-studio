import { measureText } from "@remotion/layout-utils";
import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFE, type ChipOverlay, type ChoicesOverlay, type ScoreBugOverlay, type StepsOverlay } from "../schema";
import { fitWords } from "./captions-layout";
import { getFont, useFontsReady, type FontSpec } from "./fonts";
import { badgePulse, fitScale, formatNumber, isLight, layoutChoices, placeBox, stackTops } from "./graphics-layout";

/*
 * Broadcast graphics in the comic look: flat colour, an ink outline and a hard offset shadow, no
 * gradients or blur. Each is drawn inside a Sequence, so frame 0 is the overlay's `from`. Everything
 * is a pure function of the frame. Layout maths lives in graphics-layout.ts (tested under Node).
 */

/** The graphics' own default face (the edit's caption font may be a Latin one). */
const FONT = "Vazirmatn";
const INK = "#0E0B10";
const PAPER = "#FBF8F2";
const SAFE_W = SAFE.x1 - SAFE.x0;
const BORDER = 6;
const SHADOW = 8;
const BADGE_COLORS = ["#FFD23F", "#2EC4F0", "#FF5FA2", "#57D06B", "#FF8A3C"];

const slab = (background: string, radius = 14): React.CSSProperties => ({
  background,
  border: `${BORDER}px solid ${INK}`,
  borderRadius: radius,
  boxShadow: `${SHADOW}px ${SHADOW}px 0 ${INK}`,
  boxSizing: "border-box",
});

/** 1 while the graphic is up, shrinking to 0 with a little wind-up over the last `exitFrames`. */
const useExit = (frames: number, exitFrames = 0): number => {
  const frame = useCurrentFrame();
  if (!exitFrames) return 1;
  return interpolate(frame, [frames - exitFrames, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.back(1.6)) });
};

/** A pop that starts `at` frames in: 0 before, overshoots 1 and settles. */
const usePop = (at = 0, config = { damping: 11, stiffness: 240 }): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame < at ? 0 : spring({ frame: frame - at, fps, config });
};

const widthOf = (text: string, font: FontSpec, fontSize: number, rtl: boolean): number =>
  measureText({ text, fontFamily: font.family, fontWeight: font.weight, fontSize, additionalStyles: { direction: rtl ? "rtl" : "ltr" }, validateFontIsLoaded: true }).width;

const textOn = (fill: string): string => (isLight(fill) ? INK : "#FFFFFF");

// ------------------------------------------------------------------ score bug

/** Home slab, score box, away slab in one bar, with an optional clock tab hanging under the score. */
export const ScoreBug: React.FC<{ o: ScoreBugOverlay }> = ({ o }) => {
  const ready = useFontsReady([o.font ?? FONT]);
  const exit = useExit(o.frames, o.exitFrames);
  const drop = usePop(0, { damping: 12, stiffness: 200 });
  const frame = useCurrentFrame();
  if (!ready) return null;
  const font = getFont(o.font ?? FONT);
  const rtl = (o.direction ?? "rtl") === "rtl";
  const size = o.fontSize ?? 46;
  const scoreSize = size * 1.3;
  const pad = size * 0.5;
  const h = Math.round(size * 1.9);
  const teams = [
    { ...o.home, color: o.home.color ?? "#D62828" },
    { ...o.away, color: o.away.color ?? "#1E5BD8" },
  ];
  const score = `${formatNumber(o.home.score, rtl)}  –  ${formatNumber(o.away.score, rtl)}`;
  const nameW = teams.map((t) => widthOf(t.name, font, size, rtl) + 2 * pad + 2 * BORDER);
  const scoreW = widthOf(score, font, scoreSize, rtl) + 2 * pad + 2 * BORDER;
  // slabs overlap by one border so the bar reads as one piece
  const natural = nameW[0] + nameW[1] + scoreW - 2 * BORDER + SHADOW;
  const k = fitScale(natural, SAFE_W);
  const left = placeBox(o.x ?? (SAFE.x0 + SAFE.x1) / 2, natural * k, "center", SAFE.x0, SAFE.x1);
  const top = o.y ?? SAFE.y0 + 10;
  const cell: React.CSSProperties = { height: h, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", lineHeight: 1 };
  // the clock tab slides out from under the bar a moment after it lands
  const tab = interpolate(frame, [8, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        transformOrigin: "0 0",
        transform: `translateY(${(1 - drop) * -(top + h + 40)}px) scale(${k * exit})`,
        opacity: exit,
        direction: rtl ? "rtl" : "ltr",
        fontFamily: font.family,
        fontWeight: font.weight,
        pointerEvents: "none",
      }}
    >
      {o.clock ? (
        <div
          style={{
            position: "absolute",
            left: nameW[rtl ? 1 : 0] - BORDER + scoreW / 2,
            top: h - BORDER,
            transform: `translate(-50%, ${(tab - 1) * size}px)`,
            ...slab(INK, 10),
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            color: "#FFD23F",
            fontSize: size * 0.72,
            padding: `${size * 0.1}px ${size * 0.42}px ${size * 0.06}px`,
            whiteSpace: "nowrap",
            lineHeight: 1.25,
            direction: "ltr",
          }}
        >
          {o.clock}
        </div>
      ) : null}
      <div style={{ display: "flex", position: "relative" }}>
        <div style={{ ...cell, ...slab(teams[0].color), width: nameW[0], color: textOn(teams[0].color), fontSize: size, borderStartEndRadius: 0, borderEndEndRadius: 0 }}>{teams[0].name}</div>
        <div style={{ ...cell, ...slab(PAPER, 0), width: scoreW, color: INK, fontSize: scoreSize, marginInline: -BORDER, fontVariantNumeric: "tabular-nums", direction: "ltr" }}>
          {rtl ? `${formatNumber(o.away.score, rtl)}  –  ${formatNumber(o.home.score, rtl)}` : score}
        </div>
        <div style={{ ...cell, ...slab(teams[1].color), width: nameW[1], color: textOn(teams[1].color), fontSize: size, borderStartStartRadius: 0, borderEndStartRadius: 0 }}>{teams[1].name}</div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ chip

/** A badge ("بازپخش", "VAR", "LIVE"): an ink pill, tilted a touch, with an optional pulsing record dot. */
export const Chip: React.FC<{ o: ChipOverlay }> = ({ o }) => {
  const ready = useFontsReady([o.font ?? FONT]);
  const exit = useExit(o.frames, o.exitFrames);
  const pop = usePop(0, { damping: 14, stiffness: 260 });
  const frame = useCurrentFrame();
  if (!ready) return null;
  const font = getFont(o.font ?? FONT);
  const rtl = (o.direction ?? "rtl") === "rtl";
  const size = o.fontSize ?? 48;
  const fill = o.color ?? INK;
  const dot = o.dot ? size * 0.42 : 0;
  const gap = o.dot ? size * 0.3 : 0;
  const padX = size * 0.5;
  const h = Math.round(size * 1.7);
  const natural = widthOf(o.text, font, size, rtl) + dot + gap + 2 * padX + 2 * BORDER + SHADOW;
  const k = fitScale(natural, SAFE_W);
  const anchor = o.anchor ?? "center";
  const left = placeBox(o.x ?? (SAFE.x0 + SAFE.x1) / 2, natural * k, anchor, SAFE.x0, SAFE.x1);
  const cy = o.y ?? SAFE.y0 + 60;
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin((frame / 30) * Math.PI * 1.6));
  return (
    <div
      style={{
        position: "absolute",
        left,
        top: cy - (h * k) / 2,
        transformOrigin: `${anchor === "left" ? 0 : anchor === "right" ? 100 : 50}% 50%`,
        transform: `scale(${k * pop * exit}) rotate(-3deg)`,
        opacity: exit,
        ...slab(fill, h / 2),
        // a light fill keeps its ink outline; an ink fill gets a paper one so it lifts off a dark shot
        borderColor: isLight(fill) ? INK : PAPER,
        height: h,
        padding: `0 ${padX}px`,
        display: "flex",
        alignItems: "center",
        gap,
        direction: rtl ? "rtl" : "ltr",
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: size,
        lineHeight: 1,
        color: o.textColor ?? textOn(fill),
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      {o.dot ? <div style={{ width: dot, height: dot, borderRadius: "50%", background: o.dot, opacity: pulse, flex: "none" }} /> : null}
      <span>{o.text}</span>
    </div>
  );
};

// ------------------------------------------------------------------ steps

const StepRow: React.FC<{ n: string; text: string; at: number; color: string; top: number; size: number; font: FontSpec; rtl: boolean; center: boolean }> = ({ n, text, at, color, top, size, font, rtl, center }) => {
  // a small overshoot only: a row is wide, and a big bounce would carry it out of the safe zone
  const pop = usePop(at, { damping: 17, stiffness: 260 });
  if (pop <= 0) return null;
  const badge = Math.round(size * 1.5);
  const gap = size * 0.28;
  const padX = size * 0.45;
  const natural = badge + gap + widthOf(text, font, size, rtl) + 2 * padX + 2 * BORDER + SHADOW;
  const k = fitScale(natural, SAFE_W);
  const w = natural * k;
  const left = center ? (SAFE.x0 + SAFE.x1) / 2 - w / 2 : rtl ? SAFE.x1 - w : SAFE.x0;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        height: badge,
        transformOrigin: `${center ? 50 : rtl ? 100 : 0}% 50%`,
        transform: `scale(${k * pop})`,
        display: "flex",
        alignItems: "center",
        gap,
        direction: rtl ? "rtl" : "ltr",
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: size,
        lineHeight: 1,
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      <div style={{ ...slab(color, badge / 2), width: badge, height: badge, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", color: textOn(color), fontSize: size * 1.05, transform: `rotate(${(1 - pop) * -40}deg)` }}>{n}</div>
      <div style={{ ...slab(PAPER), height: Math.round(badge * 0.88), padding: `0 ${padX}px`, display: "flex", alignItems: "center", color: INK }}>{text}</div>
    </div>
  );
};

/** A numbered list: each row pops in at its own frame and stays. */
export const Steps: React.FC<{ o: StepsOverlay }> = ({ o }) => {
  const ready = useFontsReady([o.font ?? FONT]);
  const exit = useExit(o.frames, o.exitFrames);
  if (!ready) return null;
  const font = getFont(o.font ?? FONT);
  const rtl = (o.direction ?? "rtl") === "rtl";
  const size = o.fontSize ?? 54;
  const row = Math.round(size * 1.5);
  const tops = stackTops(o.items.map(() => row), Math.round(size * 0.4), o.y ?? 400);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: exit, transform: `scale(${0.9 + 0.1 * exit})`, pointerEvents: "none" }}>
      {o.items.map((it, i) => (
        <StepRow key={i} n={formatNumber(i + 1, rtl)} text={it.text} at={it.at} color={it.color ?? "#FFD23F"} top={tops[i]} size={size} font={font} rtl={rtl} center={o.align === "center"} />
      ))}
    </div>
  );
};

// ------------------------------------------------------------------ choices

const ChoiceCard: React.FC<{
  letter: string;
  lines: string[];
  at: number;
  color: string;
  top: number;
  height: number;
  size: number;
  lineH: number;
  badge: number;
  font: FontSpec;
  keyFont: FontSpec;
  rtl: boolean;
  pulse: number;
}> = ({ letter, lines, at, color, top, height, size, lineH, badge, font, keyFont, rtl, pulse }) => {
  const slide = usePop(at, { damping: 13, stiffness: 190 });
  if (slide <= 0) return null;
  // cards come in from the reading side
  const from = (rtl ? 1 : -1) * (1 - slide) * 700;
  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.x0,
        width: SAFE_W - SHADOW,
        top,
        height,
        transform: `translateX(${from}px)`,
        ...slab(PAPER, 20),
        display: "flex",
        alignItems: "center",
        gap: size * 0.4,
        padding: `0 ${size * 0.35}px`,
        direction: rtl ? "rtl" : "ltr",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          ...slab(color, 16),
          boxShadow: `5px 5px 0 ${INK}`,
          width: badge,
          height: badge,
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${1 + pulse}) rotate(${rtl ? 4 : -4}deg)`,
          fontFamily: keyFont.family,
          fontWeight: keyFont.weight,
          fontSize: badge * 0.66,
          lineHeight: 1,
          color: textOn(color),
        }}
      >
        {letter}
      </div>
      <div style={{ flex: 1, fontFamily: font.family, fontWeight: font.weight, fontSize: size, lineHeight: `${lineH}px`, color: INK, textAlign: rtl ? "right" : "left", whiteSpace: "nowrap" }}>
        {lines.map((l, i) => (
          <div key={i} style={{ height: lineH }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Vote card: a question, then answer cards that slide in one by one; the letter badges then pulse in turn as the call to comment. */
export const Choices: React.FC<{ o: ChoicesOverlay }> = ({ o }) => {
  const ready = useFontsReady([o.font ?? FONT, o.keyFont ?? "Bangers"]);
  const exit = useExit(o.frames, o.exitFrames);
  const qPop = usePop(0, { damping: 15, stiffness: 260 });
  const frame = useCurrentFrame();
  if (!ready) return null;
  const font = getFont(o.font ?? FONT);
  const keyFont = getFont(o.keyFont ?? "Bangers");
  const rtl = (o.direction ?? "rtl") === "rtl";
  const top = o.top ?? 290;
  const bottom = o.bottom ?? 1160;
  const ref = o.fontSize ?? 58;
  const badge = 96;
  const measure = (t: string, s: number) => widthOf(t, font, s, rtl);

  // question: up to two lines of stroked text
  const qRef = Math.round(ref * 1.15);
  const qWords = (o.question ?? "").split(/\s+/).filter(Boolean);
  const qFit = qWords.length
    ? fitWords({ widthsAtRef: qWords.map((w) => measure(w, qRef)), refSize: qRef, gapEm: measure(" ", qRef) / qRef, maxWidth: SAFE_W - 24, maxLines: 2, maxFontSize: qRef })
    : null;
  const qLineH = qFit ? font.lineHeight * qFit.fontSize : 0;
  const qHeight = qFit ? qFit.lines.length * qLineH + 22 : 0;

  const words = o.options.map((op) => op.text.split(/\s+/).filter(Boolean));
  const textWidth = SAFE_W - SHADOW - 2 * BORDER - badge - ref * (0.4 + 0.7);
  const lay = layoutChoices({
    widthsAtRef: words.map((ws) => ws.map((w) => measure(w, ref))),
    refSize: ref,
    gapEm: measure(" ", ref) / ref,
    textWidth,
    lineHeightEm: font.lineHeight,
    padEm: 0.22,
    minCardHeight: badge + 28,
    cardGap: 22,
    top: top + qHeight,
    bottom,
  });
  const landed = Math.max(...o.options.map((op) => op.at)) + 16;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: exit, transform: `scale(${0.92 + 0.08 * exit})`, pointerEvents: "none" }}>
      {qFit ? (
        <div
          style={{
            position: "absolute",
            left: SAFE.x0,
            width: SAFE_W,
            top,
            transform: `scale(${qPop})`,
            direction: rtl ? "rtl" : "ltr",
            textAlign: "center",
            fontFamily: font.family,
            fontWeight: font.weight,
            fontSize: qFit.fontSize,
            lineHeight: `${qLineH}px`,
            color: "#FFFFFF",
            WebkitTextStroke: `${Math.max(2, qFit.fontSize * 0.11)}px ${INK}`,
            paintOrder: "stroke fill",
            whiteSpace: "nowrap",
          }}
        >
          {qFit.lines.map((line, i) => (
            <div key={i} style={{ height: qLineH }}>
              {line.map((k) => qWords[k]).join(" ")}
            </div>
          ))}
        </div>
      ) : null}
      {o.options.map((op, i) => (
        <ChoiceCard
          key={i}
          letter={op.key}
          lines={lay.lines[i].map((line) => line.map((k) => words[i][k]).join(" "))}
          at={op.at}
          color={op.color ?? BADGE_COLORS[i % BADGE_COLORS.length]}
          top={lay.tops[i]}
          height={lay.heights[i]}
          size={lay.fontSize}
          lineH={font.lineHeight * lay.fontSize}
          badge={badge}
          font={font}
          keyFont={keyFont}
          rtl={rtl}
          pulse={badgePulse(frame, landed, i, o.options.length)}
        />
      ))}
    </div>
  );
};
