import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, symlinkSync, rmSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { ROOT } from "../src/lib/paths";
import { shotTime } from "../src/three/chetoori/clock";
import { item, storyboard } from "../src/three/chetoori/schema";
import { itemPose } from "../src/three/chetoori/workshop-items";
import { computeTiming } from "../src/lib/timing";
import { makeSpec, wordsFor } from "./helpers";

test("word-bound props stay hidden before entry and after handoff", () => {
  const spec = makeSpec([{ id: "hook", vo: "one two three four" }]);
  const { timing } = computeTiming(spec, wordsFor(spec.beats[0].vo));
  const prop = item.parse({ kind: "letter", x: 0, y: 75, to: [160, 100], fromWord: 1, untilWord: 3 });
  const board = storyboard.parse({
    scene: "workshop",
    beats: [
      {
        id: "hook",
        view: [
          [0, 0, 50, 250],
          [1, 0, 50, 250],
        ],
        items: [prop],
        words: [0, 5, 11, 18],
      },
    ],
  });
  const pos = (n: number) => itemPose(prop, shotTime(timing, board, n));
  assert.equal(pos(4), null);
  assert.equal(pos(5)?.x, 0);
  assert.equal(pos(11)?.x, 80);
  assert.equal(pos(17)?.x, 160);
  assert.equal(pos(18), null);
});

test("production tools operate in a disposable local studio with stubbed rendering and no credentials", (t) => {
  const lab = mkdtempSync(join(tmpdir(), "halachi-pipeline-"));
  t.after(() => rmSync(lab, { recursive: true, force: true }));
  for (const file of [
    "src",
    "styles",
    "templates",
    "channels/chetoori",
    "scripts/foley",
    "package.json",
    "remotion.config.ts",
    "reel.mjs",
  ])
    cpSync(join(ROOT, file), join(lab, file), { recursive: true });
  symlinkSync(join(ROOT, "node_modules"), join(lab, "node_modules"), "junction");
  const script = readFileSync(join(ROOT, "tests/halachi-fixture.mjs"), "utf8");
  writeFileSync(join(lab, "exercise.mjs"), script);
  mkdirSync(join(lab, "reels"));
  const report = execFileSync(process.execPath, ["--import", "tsx", "exercise.mjs"], {
    cwd: lab,
    env: { PATH: process.env.PATH, HOME: lab, REEL_LOW_LOAD: "1" },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.match(report, /Fixture checks passed/);
});
