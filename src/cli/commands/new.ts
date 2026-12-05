import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { UsageError } from "../../lib/errors";
import { reelDir, templatesDir } from "../../lib/paths";
import { parseReelSpec } from "../../lib/spec";
import { needPositional, parse, show, validSlug } from "../util";

export const summary = "create reels/<slug>/ with reel.yaml from the template";
const usage = "reel new <slug> [--title T] [--style cartoon]";

export const REEL_DIRS = ["frames", "assets", "blender", "renders", "audio", "out"];
export const ASSETS_HEADER = "| Asset | Source | Licence | Notes |\n|---|---|---|---|\n";

/** The template with slug, title and style filled in; throws if the result is not a valid ReelSpec. */
export function reelYamlFromTemplate(template: string, slug: string, title: string, style?: string): string {
  let text = template
    .replace(/^slug:.*$/m, `slug: ${slug}`)
    .replace(/^title:.*$/m, `title: ${JSON.stringify(title)}`);
  if (style) text = text.replace(/^style:.*$/m, `style: ${style}`);
  parseReelSpec(text, "templates/reel.yaml");
  return text;
}

export function createReel(slug: string, title = "", style?: string): string {
  validSlug(slug);
  if (style !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(style)) throw new UsageError(`invalid style name "${style}"`);
  const dir = reelDir(slug);
  if (existsSync(dir)) throw new UsageError(`${dir} already exists`);
  const yaml = reelYamlFromTemplate(readFileSync(join(templatesDir(), "reel.yaml"), "utf-8"), slug, title, style);
  for (const d of REEL_DIRS) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, "reel.yaml"), yaml, "utf-8");
  writeFileSync(join(dir, "assets.md"), ASSETS_HEADER, "utf-8");
  return dir;
}

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(argv, { title: { type: "string" }, style: { type: "string" } }, usage);
  needPositional(positionals, 1, usage);
  const dir = createReel(positionals[0], values.title ?? "", values.style);
  console.log(show(dir));
  console.log(`next: edit ${show(join(dir, "reel.yaml"))}, then \`reel check ${positionals[0]}\``);
  return 0;
}
