import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { z } from "zod";
import { Captions, EditFile, ReelSpec, StylePack, Timing } from "../schema";
import { SpecError } from "./errors";
import { stylesDir } from "./paths";

/** "path.to.field: message; ..." from a zod error. */
export function formatIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 6)
    .map((i) => `${i.path.length ? i.path.join(".") : "(root)"}: ${i.message}`)
    .join("; ");
}

function readText(file: string): string {
  if (!existsSync(file)) throw new SpecError(`${file} not found`);
  return readFileSync(file, "utf-8");
}

function parseWith<S extends z.ZodType>(schema: S, data: unknown, file: string): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) throw new SpecError(`${file} is invalid: ${formatIssues(r.error)}`);
  return r.data;
}

export function readJson(file: string): unknown {
  try {
    return JSON.parse(readText(file));
  } catch (e) {
    if (e instanceof SpecError) throw e;
    throw new SpecError(`${file} is not valid JSON: ${(e as Error).message}`);
  }
}

export function readYamlFile(file: string): unknown {
  try {
    return parseYaml(readText(file));
  } catch (e) {
    if (e instanceof SpecError) throw e;
    throw new SpecError(`${file} is not valid YAML: ${(e as Error).message}`);
  }
}

export const reelYamlPath = (dir: string) => join(dir, "reel.yaml");

export function parseReelSpec(text: string, file = "reel.yaml"): ReelSpec {
  let data: unknown;
  try {
    data = parseYaml(text);
  } catch (e) {
    throw new SpecError(`${file} is not valid YAML: ${(e as Error).message}`);
  }
  return parseWith(ReelSpec, data, file);
}

export function loadReelSpec(dir: string): ReelSpec {
  const file = reelYamlPath(dir);
  return parseReelSpec(readText(file), file);
}

export const stylePackPath = (name: string, root = stylesDir()) => join(root, name, "style.yaml");

export function loadStylePack(name: string, root = stylesDir()): StylePack {
  const file = stylePackPath(name, root);
  if (!existsSync(file)) throw new SpecError(`style pack "${name}" not found (${file})`);
  return parseWith(StylePack, readYamlFile(file), file);
}

/** The style pack with the reel's own palette (when it sets one) taking precedence. */
export function resolvedStyle(spec: ReelSpec, root = stylesDir()): StylePack {
  const style = loadStylePack(spec.style, root);
  return spec.palette.length ? { ...style, palette: spec.palette } : style;
}

export function loadEditFile(dir: string): EditFile {
  const file = join(dir, "edit.json");
  return parseWith(EditFile, readJson(file), file);
}

export function loadCaptions(file: string): Captions {
  return parseWith(Captions, readJson(file), file);
}

export function loadTiming(dir: string): Timing {
  const file = join(dir, "timing.json");
  return parseWith(Timing, readJson(file), file);
}
