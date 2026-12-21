import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill, openBrowser } from "@remotion/renderer";
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const [id, ...args] = process.argv.slice(2);
if (!/^\d{2,3}$/.test(id)) throw Error("Use preview.mjs 01");
const dir = fileURLToPath(new URL("../../reels/chetoori-" + id + "/", import.meta.url));
const cast = args.includes("--cast");
const rough=args.includes("--rough");
const out = rough ? join(dir,"../../out/chetoori/.halachi/boards",id) : cast ? join(dir, "../../out/chetoori/studio") : join(dir, "renders/review");
mkdirSync(out, { recursive: true });
const proof=rough?JSON.parse(readFileSync(join(out,"input.json"))):{};
const time = proof.timing??JSON.parse(readFileSync(join(dir, "timing.json")));
const defaults = time.beats.flatMap((b) => [0, 0.5, 1].map((u) => b.start_frame + Math.round((b.frames - 1) * u)));
const matte = args.includes("--matte");
const specific = args.filter((a) => /^\d+$/.test(a)).map(Number);
const frames = cast ? [0, 86, 140, 183, 250, 316] : specific.length ? specific : defaults;
const serveUrl = await bundle({
  entryPoint: rough?join(dir,"../../channels/chetoori/storyboard.tsx"):cast ? join(dir, "../../channels/chetoori/rehearsal.tsx") : join(dir, "three/index.tsx"),
});
const chromiumOptions = { gl: "angle" };
const browser = await openBrowser("chrome", { chromiumOptions });
const opt = { serveUrl, chromiumOptions, puppeteerInstance: browser, inputProps:{...proof,matte} };
try {
  const composition = (await getCompositions(serveUrl, opt)).find((c) => c.id === "Sequence");
  const jobs = frames.map((frame, i) => ({ frame, i }));
  await Promise.all(
    Array.from({ length: process.env.REEL_LOW_LOAD === "0" ? 3 : 1 }, async () => {
      while (jobs.length) {
        const { frame, i } = jobs.shift();
        await renderStill({
          ...opt,
          composition,
          frame,
          output: join(out, (cast ? "pose" : matte ? "mask" : "frame") + i + ".png"),
          scale: matte ? 0.25 : 0.5,
        });
      }
    }),
  );
  if (cast)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      join(out, "pose%d.png"),
      "-vf",
      "crop=540:612:0:174,tile=3x2:padding=4",
      "-frames:v",
      "1",
      "-q:v",
      "2",
      join(out, "cast.jpg"),
    ]);
  else if (!matte)
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-y",
      "-i",
      join(out, "frame%d.png"),
      "-vf",
      "select='lt(n,"+frames.length+")',scale=224:398,tile=6x" + Math.ceil(frames.length / 6) + ":padding=2",
      "-frames:v",
      "1",
      join(out, "sheet.png"),
    ]);
  console.log(out, frames);
} finally {
  await browser.close({ silent: true });
}
