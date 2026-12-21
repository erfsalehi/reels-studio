import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Timing } from "../src/schema";
import { storyboard } from "../src/three/chetoori/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { chelleProgress, seedPosition } from "../src/three/chetoori/chelle-calendar";
import { shotRock } from "../src/three/chetoori/chelle-fire";

const read = (file: string) => JSON.parse(readFileSync("reels/chetoori-39/" + file + ".json", "utf8"));
const timing = Timing.parse(read("timing"));
const plan = storyboard.parse(read("plan"));
const words: { text: string; start: number; end: number }[] = read("audio/captions");
function at(id: string, word: string, occurrence = 0) {
  const beat = timing.beats.find((b) => b.id === id)!;
  const cue = words.slice(...beat.words!).filter((w) => w.text === word)[occurrence];
  return shotTime(timing, plan, Math.round(cue.start * timing.fps));
}

test("the first question lands before four seconds and the last word has time to finish", () => {
  assert.ok(words[9].text.endsWith("؟") && words[9].end < 4);
  assert.ok(timing.total_s - words[words.length - 1].end > 0.4);
  assert.ok(timing.total_s >= 45 && timing.total_s <= 55);
});

test("the tray holds four rows of ten and the two counts reach forty at the spoken totals", () => {
  const positions = Array.from({ length: 40 }, (_, i) => seedPosition(i));
  assert.equal(new Set(positions.map((p) => p.y)).size, 4);
  for (let i = 0; i < 40; i += 10) {
    const row = positions.slice(i, i + 10);
    assert.ok(row.every((p, j) => p.y === row[0].y && (!j || row[j - 1].x > p.x)));
  }
  assert.equal(chelleProgress(at("big", "ده")), 30);
  assert.equal(chelleProgress(at("big", "چهل")), 40);
  assert.equal(chelleProgress(at("sadeh", "دهمِ")), 40);
  assert.equal(chelleProgress(at("little", "مونده!")), 20);
  assert.equal(chelleProgress(at("nights", "بیست", 1)), 20);
  assert.equal(chelleProgress(at("nights", "چهل")), 40);
  assert.equal(chelleProgress(at("finish", "نُه‌تاست!")), 39);
});

test("the stone reaches the rock on the impact word in the Shahnameh scene", () => {
  const hit = at("epic", "می‌خوره");
  assert.equal(shotRock(at("epic", "می‌کنه.")).k, 0);
  assert.ok(shotRock(shotTime(timing, plan, hit.frame - 1)).k < 1);
  const { x, y, k } = shotRock(hit);
  assert.equal(k, 1);
  assert.ok(Math.hypot(x - 84, y - 73) < 1e-6);
  assert.ok(Math.abs(hit.cam.x - x) < hit.cam.w / 2);
});
