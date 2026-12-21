import { copyFileSync, constants, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";

const base = fileURLToPath(new URL("../../", import.meta.url));
const dest = join(base, "out/chetoori"),
  kit = join(dest, "studio");
mkdirSync(kit, { recursive: true });
const panels = [];
let script = "# چطوری ساختنش؟\n\n";
for (const name of readdirSync(join(base, "reels"))
  .filter((d) => /^chetoori-\d{2,3}$/.test(d))
  .sort()) {
  const reel = join(base, "reels", name),
    src = join(reel, "out", name + ".mp4");
  if (!existsSync(src)) continue;
  const n = name.split("-")[1],
    yaml = parse(readFileSync(join(reel, "reel.yaml"), "utf8"));
  const title = yaml.title
    .split("·")
    .at(-1)
    .trim()
    .replace(/[/:\\]/g, "-");
  copyFileSync(src, join(dest, n + " - " + title + ".mp4"), constants.COPYFILE_FICLONE);
  script += "## " + n + " · " + title + "\n\n";
  for (const b of yaml.beats) script += b.vo + "\n\n" + "*" + b.on_screen + "*\n\n";
  if (existsSync(join(reel, "out", "cover.jpg"))) copyFileSync(join(reel, "out", "cover.jpg"), join(kit, n + ".jpg"));
  const t = JSON.parse(readFileSync(join(reel, "timing.json")));
  for (const [idx, u] of [
    [0, 0],
    [Math.floor(t.beats.length / 2), 0.4],
    [t.beats.length - 1, 0.37],
    [t.beats.length - 1, 0.985],
  ]) {
    const shot = t.beats[idx];
    const frame = join(
      reel,
      "renders/shot_" + String(idx + 1).padStart(2, "0"),
      String(1 + Math.round(u * (shot.frames - 1))).padStart(4, "0") + ".png",
    );
    if (existsSync(frame)) panels.push(frame);
  }
}
writeFileSync(join(kit, "scripts.md"), script);
if (panels.length) {
  const filters = panels.map((_, i) => "[" + i + ":v]scale=320:568:flags=lanczos[p" + i + "]");
  const grid = panels.map((_, i) => (i % 4) * 324 + "_" + Math.floor(i / 4) * 572).join("|");
  filters.push(
    panels.map((_, i) => "[p" + i + "]").join("") + "xstack=inputs=" + panels.length + ":layout=" + grid + ":fill=0x102338",
  );
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    ...panels.flatMap((p) => ["-i", p]),
    "-filter_complex",
    filters.join(";"),
    "-frames:v",
    "1",
    "-q:v",
    "2",
    join(kit, "sets.jpg"),
  ]);
}
console.log(dest);
