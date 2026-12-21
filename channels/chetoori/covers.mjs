import { bundle } from "@remotion/bundler";
import { selectComposition, renderStill, openBrowser } from "@remotion/renderer";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { singlePost } from "./single-post.mjs";
import { films } from "./film-list.mjs";
const dir = fileURLToPath(new URL("../../", import.meta.url));
const single = process.argv.length === 3 && singlePost(process.argv[2]);
const selection = single ? [single] : films;
const dest = join(dir, single ? "out/chetoori/instagram" : "out/chetoori/9-reels/extras");
mkdirSync(dest, { recursive: true });
const serveUrl = await bundle({ entryPoint: join(dir, "channels/chetoori/covers.tsx") });
const chromiumOptions = { gl: "angle" };
const browser = await openBrowser("chrome", { chromiumOptions });
const opt = { serveUrl, chromiumOptions, puppeteerInstance: browser };
try {
  const ids = process.argv.slice(2);
  for (const film of selection.filter((s) => !ids.length || ids.includes(s.id))) {
    const data = (f) => JSON.parse(readFileSync(join(dir, "reels", "chetoori-" + film.id, f + ".json"), "utf8"));
    const inputProps = { ...film, title: film.coverTitle ?? film.title, timing: data("timing"), plan: data("plan") };
    const composition = await selectComposition({ ...opt, id: "Cover", inputProps });
    await renderStill({
      ...opt,
      composition,
      inputProps,
      output: join(dest, film.id + ".jpg"),
      imageFormat: "jpeg",
      jpegQuality: 96,
      frame: 0,
    });
    console.log("Cover", film.id);
  }
} finally {
  await browser.close({ silent: true });
}
if (!process.argv[2]) {
  const g = films.map((_, i) => "[" + i + ":v]scale=240:426:flags=lanczos[p" + i + "]");
  g.push(
    films.map((_, i) => "[p" + i + "]").join("") +
      "xstack=inputs=9:layout=" +
      films.map((_, i) => (i % 3) * 244 + "_" + Math.floor(i / 3) * 430).join("|") +
      ":fill=0x0a1828",
  );
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    ...films.flatMap((f) => ["-i", join(dest, f.id + ".jpg")]),
    "-filter_complex",
    g.join(";"),
    "-frames:v",
    "1",
    "-q:v",
    "2",
    join(dest, "all.jpg"),
  ]);
}
