import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_CAPTION,
  EditProps,
  FPS,
  normalizeWord,
  type CaptionStyle,
  type EditFile,
  type Overlay,
  type ReelSpec,
  type Sfx,
  type Shot,
  type ShotOnDisk,
  type StylePack,
  type TextOverlay,
  type Timing,
  type Word,
} from "../schema";
import { SpecError } from "./errors";
import { formatIssues, loadCaptions } from "./spec";

export interface ResolveInput {
  edit: EditFile;
  /** Reel folder; caption paths are resolved against it. */
  dir: string;
  spec?: ReelSpec;
  style?: StylePack;
  timing?: Timing;
  /** Injectable for tests. */
  readCaptions?: (file: string) => Word[];
  /** Whether a reel-relative file exists. Injectable for tests. */
  exists?: (path: string) => boolean;
}

/** Folder beside a sound that holds its generated version, written by `reel sfx`. */
export const GENERATED_SFX_DIR = "eleven";
/** `audio/sfx/hit.wav` -> `audio/sfx/eleven/hit.wav`. */
export function generatedSfx(src: string): string {
  const p = src.split("\\").join("/");
  const i = p.lastIndexOf("/");
  return i < 0 ? `${GENERATED_SFX_DIR}/${p}` : `${p.slice(0, i)}/${GENERATED_SFX_DIR}/${p.slice(i + 1)}`;
}

export interface SfxChoice {
  sfx: Sfx[];
  /** How many play their generated version, how many the file the edit names. */
  generated: number;
  current: number;
  /** Optional sounds left out because neither version exists. */
  skipped: string[];
}

/**
 * Which file each sound plays. A generated version (made by `reel sfx` when ELEVENLABS_API_KEY is set)
 * wins over the file the edit names; without one the edit's own file plays, so a reel sounds the way it
 * did before; an `optional` sound with neither is left out.
 */
export function pickSfx(sfx: readonly Sfx[], exists: (path: string) => boolean): SfxChoice {
  const out: SfxChoice = { sfx: [], generated: 0, current: 0, skipped: [] };
  for (const s of sfx) {
    if (!s.src.startsWith("builtin:")) {
      const gen = generatedSfx(s.src);
      if (exists(gen)) {
        out.sfx.push({ ...s, src: gen });
        out.generated++;
        continue;
      }
      if (s.optional && !exists(s.src)) {
        out.skipped.push(s.src);
        continue;
      }
    }
    out.sfx.push(s);
    out.current++;
  }
  return out;
}

const beatIds = (shot: ShotOnDisk): string[] => (shot.beat === undefined ? [] : Array.isArray(shot.beat) ? shot.beat : [shot.beat]);

/** Frames of a shot: the summed beat frames from timing.json when it lists beats, else its own `frames`. */
export function shotFrames(shot: ShotOnDisk, timing?: Timing): number {
  const ids = beatIds(shot);
  if (!ids.length) {
    if (shot.frames === undefined) throw new SpecError("a shot needs `frames` or `beat`");
    return shot.frames;
  }
  if (!timing) throw new SpecError(`a shot covers beat(s) ${ids.join(", ")} but timing.json is missing: run \`reel vo\` or \`reel timing\``);
  return ids.reduce((n, id) => {
    const b = timing.beats.find((x) => x.id === id);
    if (!b) throw new SpecError(`shot covers beat "${id}", which is not in timing.json`);
    return n + b.frames;
  }, 0);
}

/** DEFAULT_CAPTION < style pack caption < reel.yaml captions < edit caption. */
export function mergeCaption(style?: StylePack, spec?: ReelSpec, edit?: Partial<CaptionStyle>): CaptionStyle {
  const fromSpec: Partial<CaptionStyle> = {};
  if (spec) {
    const c = spec.captions;
    fromSpec.style = c.style;
    if (c.emphasis_color !== undefined) fromSpec.emphasisColor = c.emphasis_color;
    if (c.y !== undefined) fromSpec.y = c.y;
    if (c.font_size !== undefined) fromSpec.fontSize = c.font_size;
  }
  return { ...DEFAULT_CAPTION, ...(style?.caption ?? {}), ...fromSpec, ...(edit ?? {}) };
}

/** reel.yaml on_screen_text -> compositor text overlays, timed from the beat they belong to. */
export function onScreenTextOverlays(spec: ReelSpec, timing: Timing, font?: string): TextOverlay[] {
  return spec.on_screen_text.map((t) => {
    const beat = timing.beats.find((b) => b.id === t.beat);
    if (!beat) throw new SpecError(`on_screen_text "${t.text}" names beat "${t.beat}", which is not in timing.json`);
    const from = beat.start_frame + Math.round((t.at_s ?? 0) * FPS);
    const frames = t.for_s !== undefined ? Math.round(t.for_s * FPS) : beat.start_frame + beat.frames - from;
    if (frames < 1) throw new SpecError(`on_screen_text "${t.text}" starts after its beat "${t.beat}" ends`);
    const overlay: TextOverlay = { type: "text", text: t.text, from, frames };
    if (t.animate) overlay.animate = t.animate;
    if (font) overlay.font = font; // on-screen text uses the look's type, same as the captions
    return overlay;
  });
}

/** edit.json (+ reel.yaml, style pack, timing.json) -> the props the Remotion composition gets. */
export function resolveEdit({ edit, dir, spec, style, timing, readCaptions = loadCaptions, exists = (p) => existsSync(join(dir, p)) }: ResolveInput): EditProps {
  const shots = edit.shots.map((shot) => ({ ...shot, frames: shotFrames(shot, timing) }) as Shot);
  const captions = typeof edit.captions === "string" ? readCaptions(join(dir, edit.captions)) : edit.captions;

  const emphasis: string[] = [];
  const seen = new Set<string>();
  for (const w of [...(edit.emphasis ?? []), ...(spec?.beats.flatMap((b) => b.emphasis) ?? [])]) {
    const n = normalizeWord(w);
    if (n && !seen.has(n)) {
      seen.add(n);
      emphasis.push(w);
    }
  }

  const caption = mergeCaption(style, spec, edit.caption);
  const overlays: Overlay[] = [...(edit.overlays ?? [])];
  if (spec?.on_screen_text.length) {
    if (!timing) throw new SpecError("reel.yaml has on_screen_text but timing.json is missing: run `reel vo` or `reel timing`");
    overlays.push(...onScreenTextOverlays(spec, timing, caption.font));
  }

  const props: Record<string, unknown> = { ...edit, shots, caption };
  if (edit.sfx) props.sfx = pickSfx(edit.sfx, exists).sfx;
  if (captions !== undefined) props.captions = captions;
  if (emphasis.length) props.emphasis = emphasis;
  if (overlays.length) props.overlays = overlays;
  if (edit.voStartFrame === undefined && timing) props.voStartFrame = timing.vo_start_frame;

  const r = EditProps.safeParse(props);
  if (!r.success) throw new SpecError(`resolved edit is invalid: ${formatIssues(r.error)}`);
  return r.data;
}
