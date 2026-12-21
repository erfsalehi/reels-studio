import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Timing } from "../src/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { storyboard } from "../src/three/chetoori/schema";
import { carry, flashback } from "../src/three/chetoori/yalda-room";
import { bedSide, hotSide } from "../src/three/chetoori/yalda-thermal";
import { tip } from "../src/three/chetoori/yalda-garden";
import { excavation } from "../src/three/chetoori/yalda";

const read = (file: string) => JSON.parse(readFileSync("reels/chetoori-27/" + file + ".json", "utf8"));
const time = Timing.parse(read("timing")),
  plan = storyboard.parse(read("plan"));

test("the carrying grips hold the parcel together and release it only on the table", () => {
  for (let i = 0; i < time.beats[0].frames; i++) {
    const f = shotTime(time, plan, i);
    const { x, y, hands, release } = carry(f.u, f.t);
    assert.ok(y >= 52);
    if (release > 0) {
      assert.equal(y, 52);
      assert.equal(x, -8);
    } else {
      assert.ok(Math.abs(hands[1][0] - x + 35) < 1e-8);
      assert.ok(Math.abs(hands[0][1] - y - 3) < 1e-8);
    }
  }
});
test("the greenhouse floor descends to full depth and the two water circuits stay separate", () => {
  let last = Infinity;
  for (let i = 0; i <= 200; i++) {
    const { floor } = excavation(i / 200);
    assert.ok(floor <= last);
    last = floor;
  }
  assert.equal(last, -86);
  assert.deepEqual(bedSide[0], bedSide.at(-1));
  assert.ok(Math.max(...bedSide.map((p) => p[0])) + 14 < Math.min(...hotSide.map((p) => p[0])));
});
test("the brush reaches both blossoms and is lifted in transit", () => {
  assert.equal(tip(0.52).x, -116);
  assert.equal(tip(0.74).x, -35);
  assert.ok(tip(0.67).y > tip(0.52).y + 18);
  assert.equal(tip(0.92).reach, 0);
});
test("the camera follows the fruit on both sides of the match cut and during the roll", () => {
  const b = time.beats.at(-1)!;
  let previous = -Infinity;
  for (let i = 0; i < b.frames; i++) {
    const { cam, u } = shotTime(time, plan, b.start_frame + i);
    if (u < 0.51) continue;
    const { x, y } = u < 0.595 ? { x: -35, y: -83 } : u < 0.776 ? { x: -8, y: 52 } : flashback(u);
    assert.ok(Math.abs(cam.x - x) + 37 < cam.w * 0.5);
    assert.ok((cam.y - y) / cam.w < 0.274, "subtitle intersects fruit at " + i);
    assert.ok((y + 70 - cam.y) / cam.w < 0.47, "upper label intersects fruit at " + i);
    if (u >= 0.776) {
      assert.ok(x >= previous);
      assert.ok(x >= 92 || y === 52);
      assert.ok(y >= -12);
      previous = x;
    }
  }
});
