import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import {
  Captions,
  EditFile,
  ReelSpec,
  RULES,
  Timing,
  normalizeWord,
  type ShotOnDisk,
  type Word,
} from "../schema";
import { parse as parseYaml } from "yaml";
import type { z } from "zod";
import { generatedSfx, shotFrames } from "./edit";
import { formatIssues, stylePackPath } from "./spec";
import { checkSilentBeats, computeTiming, scriptWords } from "./timing";

export const STAGES = ["brief", "beats", "vo", "edit", "assets"] as const;
export type Stage = (typeof STAGES)[number];
export type GateStatus = "pass" | "fail" | "warn" | "skip";

export interface GateResult {
  id: string;
  stage: Stage;
  status: GateStatus;
  detail: string;
}

/** A file that may be absent, unreadable, or loaded. */
export type Loaded<T> = { ok: true; value: T } | { ok: false; error: string } | undefined;

/** File lookups the gates need, relative to the reel folder. Injected so gates stay pure. */
export interface FileProbe {
  exists(rel: string): boolean;
  /** Numbers of the PNGs in a folder whose names are all digits (0001.png -> 1). */
  pngNumbers(rel: string): number[];
}

export interface ReelData {
  slug: string;
  /** undefined = no reel.yaml (legacy reel). */
  spec: Loaded<ReelSpec>;
  styleExists: boolean;
  captions: Loaded<Word[]>;
  voWords: Loaded<Word[]>;
  timing: Loaded<Timing>;
  edit: Loaded<EditFile>;
  assetsMd?: string;
  files: FileProbe;
}

export const LEGACY = "legacy reel (no reel.yaml)";
/** Smallest readable font size on a phone, in px on the 1080x1920 frame. */
export const MIN_FONT_PX = 56;
/** Compositor default for label layers (src/compositor/Layers.tsx). */
export const LABEL_DEFAULT_FONT = 40;

const g = (stage: Stage, id: string, status: GateStatus, detail = ""): GateResult => ({ id: `${stage}.${id}`, stage, status, detail });
const pass = (stage: Stage, id: string, detail = "ok") => g(stage, id, "pass", detail);
const fail = (stage: Stage, id: string, detail: string) => g(stage, id, "fail", detail);
const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

// ---------- loading (the only impure part) ----------

function loadWith<T>(file: string, parse: (raw: unknown) => T, yaml = false): Loaded<T> {
  if (!existsSync(file)) return undefined;
  try {
    const text = readFileSync(file, "utf-8");
    return { ok: true, value: parse(yaml ? parseYaml(text) : JSON.parse(text)) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

function zodParse<T>(schema: z.ZodType<T>) {
  return (raw: unknown): T => {
    const r = schema.safeParse(raw);
    if (!r.success) throw new Error(formatIssues(r.error));
    return r.data;
  };
}

export function fsProbe(dir: string): FileProbe {
  return {
    exists: (rel) => existsSync(join(dir, rel)),
    pngNumbers: (rel) => {
      const folder = join(dir, rel);
      if (!existsSync(folder) || !statSync(folder).isDirectory()) return [];
      return readdirSync(folder)
        .map((f) => /^(\d+)\.png$/i.exec(f))
        .filter((m): m is RegExpExecArray => m !== null)
        .map((m) => Number(m[1]));
    },
  };
}

export function loadReelData(dir: string, stylesRoot?: string): ReelData {
  const spec = loadWith(join(dir, "reel.yaml"), zodParse(ReelSpec), true);
  const styleExists = spec?.ok ? existsSync(stylesRoot ? stylePackPath(spec.value.style, stylesRoot) : stylePackPath(spec.value.style)) : false;
  const assets = join(dir, "assets.md");
  return {
    slug: basename(dir),
    spec,
    styleExists,
    captions: loadWith(join(dir, "audio", "captions.json"), zodParse(Captions)),
    voWords: loadWith(join(dir, "audio", "vo_words.json"), zodParse(Captions)),
    timing: loadWith(join(dir, "timing.json"), zodParse(Timing)),
    edit: loadWith(join(dir, "edit.json"), zodParse(EditFile)),
    assetsMd: existsSync(assets) ? readFileSync(assets, "utf-8") : undefined,
    files: fsProbe(dir),
  };
}

// ---------- brief ----------

export function briefGates(d: ReelData): GateResult[] {
  if (d.spec === undefined) return [g("brief", "spec", "skip", LEGACY)];
  if (!d.spec.ok) return [fail("brief", "spec", `reel.yaml is invalid: ${d.spec.error}`)];
  const s = d.spec.value;
  const { target_s, min_s, max_s } = s.length;
  return [
    pass("brief", "spec", "reel.yaml validates"),
    s.hook.trim() ? pass("brief", "hook") : fail("brief", "hook", "hook is empty: say what the viewer SEES in the first second"),
    s.payoff.trim() ? pass("brief", "payoff") : fail("brief", "payoff", "payoff is empty: the one thing they remember"),
    target_s >= min_s && target_s <= max_s
      ? pass("brief", "length", `target ${target_s}s within ${min_s}-${max_s}s`)
      : fail("brief", "length", `target ${target_s}s is outside ${min_s}-${max_s}s`),
    d.styleExists ? pass("brief", "style", `styles/${s.style}`) : fail("brief", "style", `style pack "${s.style}" not found (styles/${s.style}/style.yaml)`),
  ];
}

// ---------- beats ----------

export function beatsGates(d: ReelData): GateResult[] {
  if (d.spec === undefined) return [g("beats", "beats", "skip", LEGACY)];
  if (!d.spec.ok) return [g("beats", "beats", "skip", "reel.yaml is invalid")];
  const s = d.spec.value;
  if (!s.beats.length) return [fail("beats", "present", "reel.yaml has no beats")];
  const out: GateResult[] = [pass("beats", "present", `${s.beats.length} beats`)];

  const seen = new Set<string>();
  const dupes = s.beats.map((b) => b.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  out.push(dupes.length ? fail("beats", "unique-ids", `duplicate beat ids: ${[...new Set(dupes)].join(", ")}`) : pass("beats", "unique-ids"));

  const castIds = new Set(s.cast.map((c) => c.id));
  const unknownCast = s.beats.flatMap((b) => b.cast.filter((c) => !castIds.has(c)).map((c) => `${b.id}: ${c}`));
  out.push(unknownCast.length ? fail("beats", "cast", `cast ids not in cast: ${unknownCast.join(", ")}`) : pass("beats", "cast"));

  const silent = checkSilentBeats(s);
  out.push(silent.length ? fail("beats", "silent", silent.join("; ")) : pass("beats", "silent"));

  const badEmphasis = s.beats.flatMap((b) => {
    const words = new Set(b.vo.split(/\s+/).map(normalizeWord).filter(Boolean));
    return b.emphasis.filter((e) => !words.has(normalizeWord(e))).map((e) => `${b.id}: "${e}"`);
  });
  out.push(badEmphasis.length ? fail("beats", "emphasis", `emphasis words not in their beat's vo: ${badEmphasis.join(", ")}`) : pass("beats", "emphasis"));

  const norm = (t: string) => t.split(/\s+/).map(normalizeWord).filter(Boolean).join(" ");
  const badTts = s.beats.filter((b) => b.tts !== undefined && norm(b.tts) !== norm(b.vo)).map((b) => b.id);
  out.push(
    badTts.length
      ? fail("beats", "tts", `tts must be vo with marks only (same words): ${badTts.join(", ")}`)
      : pass("beats", "tts", s.beats.some((b) => b.tts) ? "vowel-marked lines match vo" : "ok"),
  );

  const words = scriptWords(s).length;
  const needed = words / RULES.wordsPerSecond;
  const budget = s.length.target_s - RULES.voBudgetMarginS;
  const budgetDetail = `${words} words / ${RULES.wordsPerSecond} w/s = ${fmt(needed)}s; budget ${fmt(budget)}s (target ${s.length.target_s}s - ${RULES.voBudgetMarginS}s)`;
  out.push(needed <= budget ? pass("beats", "budget", budgetDetail) : fail("beats", "budget", `script too long: ${budgetDetail}`));

  const ids = new Set(s.beats.map((b) => b.id));
  const badText = s.on_screen_text.filter((t) => !ids.has(t.beat)).map((t) => `"${t.text}" -> ${t.beat}`);
  out.push(badText.length ? fail("beats", "on-screen-text", `on_screen_text names unknown beats: ${badText.join(", ")}`) : pass("beats", "on-screen-text"));
  return out;
}

// ---------- vo ----------

export function voGates(d: ReelData): GateResult[] {
  if (d.captions === undefined) return [g("vo", "captions", "skip", "no audio/captions.json yet (run `reel vo`)")];
  if (!d.captions.ok) return [fail("vo", "captions", `audio/captions.json is invalid: ${d.captions.error}`)];
  const caps = d.captions.value;
  const spec = d.spec?.ok ? d.spec.value : undefined;
  const legacy = d.spec === undefined;
  const out: GateResult[] = [];

  if (spec) {
    const script = scriptWords(spec).map((w) => w.norm);
    const said = caps.map((w) => normalizeWord(w.text)).filter(Boolean);
    const at = script.findIndex((w, i) => w !== said[i]);
    if (at < 0 && said.length === script.length) out.push(pass("vo", "captions-match", `${said.length} words match the script`));
    else {
      const i = at < 0 ? script.length : at;
      out.push(fail("vo", "captions-match", `captions differ from the script at word ${i + 1}: script "${script[i] ?? "(end)"}", captions "${said[i] ?? "(end)"}"`));
    }
  } else out.push(g("vo", "captions-match", "skip", legacy ? LEGACY : "reel.yaml is invalid"));

  const order: string[] = [];
  caps.forEach((w, i) => {
    if (w.end - w.start < RULES.minWordS - 1e-9) order.push(`"${w.text}" #${i + 1} lasts ${fmt(w.end - w.start)}s`);
    if (i > 0 && w.start < caps[i - 1].end - 1e-6) order.push(`"${w.text}" #${i + 1} starts before "${caps[i - 1].text}" ends`);
  });
  out.push(
    order.length
      ? fail("vo", "word-timing", `${order.length} problem(s) (min word ${RULES.minWordS}s): ${order.slice(0, 5).join("; ")}`)
      : pass("vo", "word-timing", `${caps.length} words in order`),
  );

  if (!spec) {
    out.push(g("vo", "timing", "skip", legacy ? LEGACY : "reel.yaml is invalid"));
    return out;
  }

  const timing = d.timing?.ok ? d.timing.value : undefined;
  if (d.timing === undefined) out.push(fail("vo", "timing", "timing.json is missing: run `reel timing`"));
  else if (!d.timing.ok) out.push(fail("vo", "timing", `timing.json is invalid: ${d.timing.error}`));
  else if (d.voWords?.ok) {
    try {
      const fresh = computeTiming(spec, d.voWords.value).timing;
      out.push(
        JSON.stringify(fresh) === JSON.stringify(d.timing.value)
          ? pass("vo", "timing", "timing.json matches audio/vo_words.json")
          : fail("vo", "timing", "timing.json is stale (reel.yaml or the voice-over changed): run `reel timing`"),
      );
    } catch (e) {
      out.push(fail("vo", "timing", (e as Error).message));
    }
  } else out.push(pass("vo", "timing", "timing.json validates (no audio/vo_words.json to compare)"));

  const { min_s, max_s } = spec.length;
  const total = timing?.total_s ?? (caps.length ? caps[caps.length - 1].end + RULES.defaultTailS : 0);
  out.push(
    total >= min_s && total <= max_s
      ? pass("vo", "length", `${fmt(total)}s within ${min_s}-${max_s}s`)
      : fail("vo", "length", `${fmt(total)}s is outside ${min_s}-${max_s}s`),
  );

  if (timing) {
    const slow = timing.beats.flatMap((b) => {
      const beat = spec.beats.find((x) => x.id === b.id);
      const cuts = beat?.cuts ?? 0;
      const seconds = b.frames / timing.fps;
      const stretch = seconds / (cuts + 1);
      return stretch > RULES.maxCutIntervalS ? [`${b.id} ${fmt(seconds)}s with ${cuts} cut(s) = ${fmt(stretch)}s`] : [];
    });
    out.push(
      slow.length
        ? fail("vo", "cut-interval", `stretches over ${RULES.maxCutIntervalS}s without a cut (add cuts or split the beat): ${slow.join("; ")}`)
        : pass("vo", "cut-interval", `every stretch <= ${RULES.maxCutIntervalS}s`),
    );
  }
  return out;
}

// ---------- edit ----------

const isBuiltin = (src: string) => src.startsWith("builtin:");

/** Every file the edit references, with what needs it. */
export function editMedia(edit: EditFile): { path: string; what: string }[] {
  const out: { path: string; what: string }[] = [];
  if (edit.vo) out.push({ path: edit.vo, what: "vo" });
  if (edit.music) out.push({ path: edit.music, what: "music" });
  if (typeof edit.captions === "string") out.push({ path: edit.captions, what: "captions" });
  for (const s of edit.sfx ?? []) if (!isBuiltin(s.src)) out.push({ path: s.src, what: "sfx" });
  edit.shots.forEach((shot, i) => {
    const what = `shot ${i + 1}`;
    if (shot.type === "image" || shot.type === "video") out.push({ path: shot.src, what });
    if (shot.type === "layers") {
      out.push({ path: shot.bg, what: `${what} bg` });
      for (const l of shot.layers) if (l.kind !== "label") out.push({ path: l.src, what: `${what} layer` });
    }
  });
  return out;
}

export function editGates(d: ReelData): GateResult[] {
  if (d.edit === undefined) return [g("edit", "edit", "skip", "no edit.json yet")];
  if (!d.edit.ok) return [fail("edit", "valid", `edit.json is invalid: ${d.edit.error}`)];
  const edit = d.edit.value;
  const timing = d.timing?.ok ? d.timing.value : undefined;
  const out: GateResult[] = [pass("edit", "valid", "edit.json validates")];

  const beatIds = (s: ShotOnDisk) => (s.beat === undefined ? [] : Array.isArray(s.beat) ? s.beat : [s.beat]);
  const linked = edit.shots.flatMap(beatIds);
  if (!linked.length) out.push(pass("edit", "beats", "no beat-linked shots"));
  else if (!timing) out.push(fail("edit", "beats", "shots name beats but timing.json is missing or invalid: run `reel timing`"));
  else {
    const missing = linked.filter((id) => !timing.beats.some((b) => b.id === id));
    out.push(missing.length ? fail("edit", "beats", `shots name beats not in timing.json: ${missing.join(", ")}`) : pass("edit", "beats"));
  }

  let frames: (number | undefined)[] = edit.shots.map(() => undefined);
  try {
    frames = edit.shots.map((s) => shotFrames(s, timing));
    const total = frames.reduce((n: number, f) => n + (f ?? 0), 0);
    if (!timing) out.push(pass("edit", "frames", `${total} frames (no timing.json to compare)`));
    else
      out.push(
        total === timing.total_frames
          ? pass("edit", "frames", `${total} frames = timing.json`)
          : fail("edit", "frames", `shots add up to ${total} frames but timing.json has ${timing.total_frames}`),
      );
  } catch (e) {
    out.push(fail("edit", "frames", (e as Error).message));
  }

  if (edit.emphasis?.length) {
    const caps = typeof edit.captions === "string" ? (d.captions?.ok && edit.captions === "audio/captions.json" ? d.captions.value : undefined) : edit.captions;
    if (!caps) out.push(g("edit", "emphasis", "skip", "no captions to compare with"));
    else {
      const said = new Set(caps.map((w) => normalizeWord(w.text)));
      const missing = edit.emphasis.filter((e) => !said.has(normalizeWord(e)));
      out.push(missing.length ? g("edit", "emphasis", "warn", `emphasis words never spoken: ${missing.join(", ")}`) : pass("edit", "emphasis"));
    }
  }

  // a sound may exist only as its generated version, and an optional one may not exist at all
  const optionalSfx = new Set((edit.sfx ?? []).filter((s) => s.optional).map((s) => s.src));
  const missing = editMedia(edit)
    .filter((m) => !d.files.exists(m.path) && !(m.what === "sfx" && (optionalSfx.has(m.path) || d.files.exists(generatedSfx(m.path)))))
    .map((m) => `${m.what}: ${m.path}`);
  edit.shots.forEach((shot, i) => {
    if (shot.type !== "frames") return;
    const have = new Set(d.files.pngNumbers(shot.src));
    const first = shot.startNumber ?? 1;
    const need = frames[i] ?? 1;
    let gap = -1;
    for (let n = first; n < first + need; n++) {
      if (!have.has(n)) {
        gap = n;
        break;
      }
    }
    if (gap >= 0 && have.size === 0) missing.push(`shot ${i + 1}: ${shot.src} has no numbered PNGs (needs ${need})`);
    else if (gap >= 0) {
      const digits = shot.digits ?? 4;
      missing.push(`shot ${i + 1}: ${shot.src} needs ${need} frames from ${String(first).padStart(digits, "0")}.png, first missing ${String(gap).padStart(digits, "0")}.png`);
    }
  });
  out.push(missing.length ? fail("edit", "media", `missing: ${missing.slice(0, 8).join("; ")}${missing.length > 8 ? ` (+${missing.length - 8} more)` : ""}`) : pass("edit", "media", "all referenced files exist"));

  const small: string[] = [];
  for (const o of edit.overlays ?? []) {
    if (o.type === "text" && o.fontSize !== undefined && o.fontSize < MIN_FONT_PX) small.push(`text "${o.text}" ${fmt(o.fontSize)}px`);
    if (o.type === "tag" && o.fontSize !== undefined && o.fontSize < MIN_FONT_PX) small.push(`tag "${o.text}" ${fmt(o.fontSize)}px`);
  }
  edit.shots.forEach((shot, i) => {
    if (shot.type !== "layers") return;
    const scale = Math.max(1, Math.min(shot.camera?.from.scale ?? 1, shot.camera?.to?.scale ?? shot.camera?.from.scale ?? 1));
    for (const l of shot.layers) {
      if (l.kind !== "label") continue;
      const px = (l.fontSize ?? LABEL_DEFAULT_FONT) * scale;
      if (px < MIN_FONT_PX) small.push(`shot ${i + 1} label "${l.text}" ${fmt(px)}px on screen`);
    }
  });
  out.push(small.length ? g("edit", "text-size", "warn", `under ${MIN_FONT_PX}px on a 1080x1920 frame: ${small.join("; ")}`) : pass("edit", "text-size"));
  return out;
}

// ---------- assets ----------

/** Rows of a markdown table after the header and separator. */
export function assetRows(md: string): number {
  const rows = md.split(/\r?\n/).filter((l) => l.trim().startsWith("|"));
  return rows.filter((l, i) => i > 0 && !/^\|[\s|:-]+\|?$/.test(l.trim())).length;
}

export function assetsGates(d: ReelData): GateResult[] {
  const generated = d.edit?.ok ? editMedia(d.edit.value).filter((m) => m.what !== "captions").length + d.edit.value.shots.filter((s) => s.type === "frames").length : 0;
  if (d.assetsMd === undefined) {
    return [generated ? g("assets", "log", "warn", "assets.md is missing but the edit uses media") : g("assets", "log", "skip", "no assets.md")];
  }
  const rows = assetRows(d.assetsMd);
  if (rows) return [pass("assets", "log", `${rows} row(s) in assets.md`)];
  return [generated ? g("assets", "log", "warn", "assets.md has no rows but the edit references media: log source and licence") : pass("assets", "log", "nothing to log yet")];
}

// ---------- all ----------

const BY_STAGE: Record<Stage, (d: ReelData) => GateResult[]> = {
  brief: briefGates,
  beats: beatsGates,
  vo: voGates,
  edit: editGates,
  assets: assetsGates,
};

export function runGates(d: ReelData, stages: readonly Stage[] = STAGES): GateResult[] {
  return stages.flatMap((s) => BY_STAGE[s](d));
}

export const gatesFailed = (results: GateResult[]) => results.some((r) => r.status === "fail");

export function formatGate(r: GateResult): string {
  return `${r.status.toUpperCase().padEnd(4)}  ${r.id.padEnd(22)} ${r.detail}`;
}
