import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill, openBrowser } from "@remotion/renderer";
import { readFileSync, mkdirSync, symlinkSync, mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { tsImport } from "tsx/esm/api";
const { resolveEdit } = await tsImport("../../src/lib/edit.ts", import.meta.url);
const dir = fileURLToPath(new URL(".", import.meta.url)),
  out = join(dir, "renders/review");
mkdirSync(out, { recursive: true });
const load = (n) => JSON.parse(readFileSync(join(dir, n + ".json"), "utf8"));
const inputProps = resolveEdit({ dir, edit: load("edit"), timing: load("timing") });
const frames = process.argv.slice(2).map(Number);

const browser = await openBrowser("chrome");
const pub = mkdtempSync(join(tmpdir(), "silo-dub-"));
symlinkSync(dir, join(pub, "reel"));
try {
  const serveUrl = await bundle({ entryPoint: resolve("src/compositor/index.ts"), publicDir: pub });
  const opt = { serveUrl, inputProps, puppeteerInstance: browser };
  const composition = (await getCompositions(serveUrl, opt)).find((c) => c.id === "Reel");
  await Promise.all(
    [0, 1, 2].map(async () => {
      while (frames.length) {
        const frame = frames.shift();
        await renderStill({ ...opt, composition, frame, output: join(out, frame + ".png"), scale: 0.5 });
      }
    }),
  );
} finally {
  await browser.close({ silent: true });
  unlinkSync(join(pub, "reel"));
  rmdirSync(pub);
}
