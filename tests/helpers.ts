import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ReelSpec, type Word } from "../src/schema";
import type { FileProbe, ReelData } from "../src/lib/gates";

export const tempDir = (prefix = "reel-test-") => mkdtempSync(join(tmpdir(), prefix));

/** A valid spec with the given beats (other fields defaulted). */
export function makeSpec(beats: Record<string, unknown>[], extra: Record<string, unknown> = {}): ReelSpec {
  return ReelSpec.parse({ version: 2, slug: "test-reel", hook: "a hook", payoff: "a payoff", beats, ...extra });
}

/** TTS-style words for a script, `gap` seconds apart, each `len` seconds long, starting at `t0`. */
export function wordsFor(text: string, t0 = 0.1, len = 0.3, gap = 0.05): Word[] {
  let t = t0;
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const word = { text: w, start: round(t), end: round(t + len) };
      t += len + gap;
      return word;
    });
}

const round = (n: number) => Math.round(n * 1000) / 1000;

export function probeOf(files: string[] = [], pngs: Record<string, number[]> = {}): FileProbe {
  return { exists: (rel) => files.includes(rel), pngNumbers: (rel) => pngs[rel] ?? [] };
}

export function reelData(over: Partial<ReelData> = {}): ReelData {
  return {
    slug: "test-reel",
    spec: undefined,
    styleExists: true,
    captions: undefined,
    voWords: undefined,
    timing: undefined,
    edit: undefined,
    assetsMd: undefined,
    files: probeOf(),
    ...over,
  };
}

export const ok = <T>(value: T) => ({ ok: true as const, value });
