import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { beats, ease, hitstop } from "../src/three/motion";

describe("beats", () => {
  const o = { lead: 10, hold: 2, punch: 2, payload: 12, cool: 10 };
  const at = 20; // build-up from 8, hold 18-19, impact 20-21, payload to 32, aftermath to 42

  test("nothing before the build-up and nothing after the aftermath", () => {
    assert.deepEqual(beats(0, at, o), { anticipation: 0, telegraph: 0, hold: 0, impact: 0, payload: 0, aftermath: 0, energy: 0 });
    const end = beats(60, at, o);
    assert.equal(end.energy, 0);
    assert.equal(end.payload, 1);
    assert.equal(end.aftermath, 1);
  });

  test("anticipation, then the telegraph, both complete by the hold", () => {
    assert.ok(beats(12, at, o).anticipation > 0);
    assert.equal(beats(12, at, o).telegraph, 0);
    assert.equal(beats(18, at, o).anticipation, 1);
    assert.equal(beats(18, at, o).telegraph, 1);
  });

  test("hold and impact are on only for their own frames", () => {
    assert.deepEqual([17, 18, 19, 20].map((f) => beats(f, at, o).hold), [0, 1, 1, 0]);
    assert.deepEqual([19, 20, 21, 22].map((f) => beats(f, at, o).impact), [0, 1, 1, 0]);
  });

  test("energy builds, dips in the hold, peaks on impact and only falls after it", () => {
    const e = (f: number) => beats(f, at, o).energy;
    assert.ok(e(17) > e(12));
    assert.ok(e(18) < e(17), "the hold is a dip");
    assert.equal(e(20), 1);
    for (let f = 22; f < 45; f++) assert.ok(e(f + 1) <= e(f) + 1e-9, `energy rose at frame ${f + 1}`);
  });

  test("the payload snaps open: most of the way in the first third", () => {
    assert.ok(beats(at + 4, at, o).payload > 0.85);
  });
});

describe("hitstop", () => {
  test("freezes on contact for the given frames, then runs late by that much", () => {
    assert.deepEqual([8, 9, 10, 11, 12, 13, 14].map((f) => hitstop(f, 10, 3)), [8, 9, 10, 10, 10, 10, 11]);
  });
});

describe("ease.expoOut", () => {
  test("runs from 0 to exactly 1", () => {
    assert.equal(ease.expoOut(0), 0);
    assert.equal(ease.expoOut(1), 1);
    assert.ok(ease.expoOut(0.3) > 0.85);
  });
});
