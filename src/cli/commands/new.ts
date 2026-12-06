import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { UsageError } from "../../lib/errors";
import { ROOT, reelDir, templatesDir } from "../../lib/paths";
import { parseReelSpec } from "../../lib/spec";
import { needPositional, parse, show, validSlug } from "../util";

export const summary = "create reels/<slug>/ with reel.yaml from the template";
const usage = "reel new <slug> [--title T] [--style cartoon] [--template channels/<channel>/reel.yaml]";

export const REEL_DIRS = ["frames", "assets", "blender", "renders", "audio", "out"];
export const ASSETS_HEADER = "| Asset | Source | Licence | Notes |\n|---|---|---|---|\n";

/** The template with slug, title and style filled in; throws if the result is not a valid ReelSpec. */
export function reelYamlFromTemplate(template: string, slug: string, title: string, style?: string, source = "templates/reel.yaml"): string {
  let text = template
    .replace(/^slug:.*$/m, `slug: ${slug}`)
    .replace(/^title:.*$/m, `title: ${JSON.stringify(title)}`);
  if (style) text = text.replace(/^style:.*$/m, `style: ${style}`);
  parseReelSpec(text, source);
  return text;
}

/** A template path as given on the command line: absolute, relative to the working folder, or to the repo root. */
export function templatePath(given?: string): string {
  if (!given) return join(templatesDir(), "reel.yaml");
  if (isAbsolute(given)) return given;
  const here = resolve(given);
  if (existsSync(here)) return here;
  return join(ROOT, given);
}

/**
 * Create reels/<slug>/ from a template: templates/reel.yaml by default, or a channel's own
 * (e.g. channels/davar-toei/reel.yaml) carrying that channel's voices, music and captions.
 */
export function createReel(slug: string, title = "", style?: string, template?: string): string {
  validSlug(slug);
  if (style !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(style)) throw new UsageError(`invalid style name "${style}"`);
  const dir = reelDir(slug);
  if (existsSync(dir)) throw new UsageError(`${dir} already exists`);
  const from = templatePath(template);
  if (!existsSync(from)) throw new UsageError(`template not found: ${template}`);
  const yaml = reelYamlFromTemplate(readFileSync(from, "utf-8"), slug, title, style, show(from));
  for (const d of REEL_DIRS) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, "reel.yaml"), yaml, "utf-8");
  writeFileSync(join(dir, "assets.md"), ASSETS_HEADER, "utf-8");
  return dir;
}

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(argv, { title: { type: "string" }, style: { type: "string" }, template: { type: "string" } }, usage);
  needPositional(positionals, 1, usage);
  const dir = createReel(positionals[0], values.title ?? "", values.style, values.template);
  console.log(show(dir));
  console.log(`next: edit ${show(join(dir, "reel.yaml"))}, then \`reel check ${positionals[0]}\``);
  return 0;
}
