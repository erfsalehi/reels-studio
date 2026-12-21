import { mkdirSync, writeFileSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, join } from "node:path";
import { parse } from "yaml";

const root = fileURLToPath(new URL("../../", import.meta.url));
const [episode, subject] = process.argv.slice(2);
if (!/^\d{2,3}$/.test(episode)) throw Error("Use node channels/chetoori/new.mjs 04 or supply a new subject");
const slug = "chetoori-" + episode;
const library = join(root, "channels/chetoori/episodes");
const saved = !subject && readdirSync(library).find((folder) => folder.startsWith(episode + "-"));
if (!subject && !saved) throw Error("No saved script for " + episode + ". Supply a new subject.");
const template = saved ? join(library, saved, "reel.yaml") : join(root, "channels/chetoori/reel.yaml");
const title = saved ? parse(readFileSync(template, "utf8")).title : "چطوری ساختنش؟ · " + subject;
const make = spawnSync(process.execPath, ["reel.mjs", "new", slug, "--template", template, "--title", title], {
  cwd: root,
  stdio: "inherit",
});
if (make.status !== 0) process.exit(1);
const dir = resolve(root, "reels", slug);
mkdirSync(join(dir, "three"));
writeFileSync(
  join(dir, "three/index.tsx"),
  `import {registerRoot} from "remotion";
import {series} from "../../../src/three/chetoori/register";
import timing from "../timing.json";
import plan from "../plan.json";

registerRoot(series(timing, plan));
`,
);
