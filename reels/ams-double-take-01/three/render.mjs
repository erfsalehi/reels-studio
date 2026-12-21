import { bundle } from "@remotion/bundler";
import { openBrowser, selectComposition, renderStill, renderMedia } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
const base = fileURLToPath(new URL("../../../out/amsterdam-double-take/", import.meta.url));
const args = process.argv.slice(2);
const cinema = args.includes("--cinema");
if (cinema) args.splice(args.indexOf("--cinema"), 1);
const full = args.includes("--full");
if (full) args.splice(args.indexOf("--full"), 1);
const print = args.includes("--print");
if (print) args.splice(args.indexOf("--print"), 1);
const work = base + (cinema ? "cinema/" : full ? "episode/" : print ? "print-proofs/" : "proofs/");
mkdirSync(work, { recursive: true });
const chromiumOptions = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: fileURLToPath(new URL("./index.jsx", import.meta.url)) });
const browser = await openBrowser("chrome", { chromiumOptions });
const opt = { inputProps: { print: full || print, full, cinema }, serveUrl, chromiumOptions, puppeteerInstance: browser };
try {
  const composition = await selectComposition({ ...opt, id: cinema ? "Cinema" : full ? "Episode" : "Tram" });

  if (args[0] === "film") {
    let start = 0;
    await renderMedia({
      ...opt,
      composition,
      concurrency: 1,
      disallowParallelEncoding: true,
      codec: "h264",
      outputLocation: work + "visuals.mp4",
      colorSpace: "bt709",
      imageFormat: "jpeg",
      jpegQuality: 97,
      x264Preset: "veryfast",
      crf: cinema ? 17 : full ? 19 : 18,
      ffmpegOverride: ({ args }) => [...args.slice(0, -1), "-threads", "2", args.at(-1)],
      onProgress: ({ renderedFrames }) => {
        if (renderedFrames >= start + 60) {
          start = renderedFrames;
          console.log(start);
        }
      },
    });
  } else {
    const times = args.length
      ? args.map(Number)
      : cinema
        ? [
            0, 0.5, 1.66, 2.7, 3.55, 5.08, 9.12, 11.22, 12.66, 14.74, 16.74, 19.92, 21.5, 23.98, 25.82, 27.78, 29.24, 30.56, 31.69,
            33.68, 35.27, 36.73, 38.94, 40.44, 42.96, 44.88, 46.2, 48.25, 50.43,
          ]
        : full
          ? [
              0, 1.9, 3.55, 5.67, 7.63, 9.12, 10.9, 12.7, 15.2, 16.75, 18.64, 20.86, 22.94, 25.17, 27.38, 29.24, 31.29, 33.73, 36.64,
              38.94, 40.55, 42.43, 44.88, 46.2, 48.25, 50.43,
            ]
          : [0, 1.65, 3, 3.8, 5.1, 6.65, 7.8, 9.4, 10.6, 12.53, 14.9, 15.4, 17.1, 18.3, 19.96];
    for (let i = 0; i < times.length; i++) {
      await renderStill({
        ...opt,
        composition,
        frame: Math.round(times[i] * 30),
        output: work + "view" + i + ".png",
        scale: 0.5,
      });
      if (i === 0) console.log("First frame rendered");
    }
    const cols = Math.min(5, times.length);
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-threads",
      "1",
      "-filter_threads",
      "1",
      "-i",
      work + "view%d.png",
      "-vf",
      "select=lt(n\\," + times.length + "),scale=252:448,tile=" + cols + "x" + Math.ceil(times.length / cols) + ":padding=2",
      "-frames:v",
      "1",
      "-q:v",
      "2",
      work + "sheet.jpg",
    ]);
  }
} finally {
  await browser.close({ silent: true });
}
