import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";

const [episode, ...opts] = process.argv.slice(2);
if (!/^\d{2,3}$/.test(episode) || opts.some((k) => !["--voice", "--lyria", "--review", "--plan"].includes(k)))
  throw Error("Use build.mjs 01 [--voice] [--lyria] [--review | --plan]");
const root = fileURLToPath(new URL("../../", import.meta.url));
process.env.REEL_LOW_LOAD ??= "1";
const slug = "chetoori-" + episode;
const dir = join(process.env.REEL_REELS_DIR || join(root, "reels"), slug);
const command = (...args) => {
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const reel = (step, ...flags) => command("reel.mjs", step, slug, ...flags);
const channel = (name, ...flags) => command("channels/chetoori/" + name + ".mjs", episode, ...flags);
const spec = parse(readFileSync(join(dir, "reel.yaml"), "utf8"));
if (!spec.scene || !spec.beats?.length) throw Error("Set scene and beats in " + slug + "/reel.yaml");
reel("check", "--stage", "brief");
reel("check", "--stage", "beats");
if (opts.includes("--voice")) reel("vo", "--provider", "gemini", "--local-timing");
if (!existsSync(join(dir, "audio/vo.wav"))) throw Error("Run with --voice for the first take.");
reel("check", "--stage", "vo");
const lyria = opts.includes("--lyria") || (spec.music?.mode === "generated" && ["lyria-4", "google/lyria-4"].includes(spec.music.model));
if (lyria) {
  // Only an explicit full build may start a new paid request. Reviews and plans reuse a matching master.
  const cachedOnly = !opts.includes("--lyria") || opts.includes("--review") || opts.includes("--plan");
  reel("music", "--model", "lyria-4", ...(cachedOnly ? ["--cached-only"] : []));
}
channel("edit", ...(lyria ? ["--lyria"] : []));
channel("sound", ...(lyria ? ["--lyria"] : []));
if (spec.foley) reel("foley");
if (opts.includes("--plan")) process.exit(0);
if (opts.includes("--review")) channel("preview");
else {
  reel("three");
  reel("check");
  reel("render");
}
