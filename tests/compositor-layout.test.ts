import assert from "node:assert/strict";
import { test } from "node:test";
import { activeGroupIndex, clampBlockTop, clampCenter, emphasisSet, fitWords, groupWords, isEmphasised, wrapWords } from "../src/compositor/captions-layout";
import { SAFE } from "../src/schema";

const w = (text: string, start: number, end: number) => ({ text, start, end });

test("groupWords breaks on size, clause ends and pauses", () => {
  const words = [w("one", 0, 0.2), w("two", 0.2, 0.4), w("three", 0.4, 0.6), w("four.", 0.6, 0.8), w("five", 0.8, 1), w("six", 1.6, 1.8)];
  assert.deepEqual(
    groupWords(words, 3).map((g) => g.map((x) => x.text)),
    [["one", "two", "three"], ["four."], ["five"], ["six"]],
  );
  assert.deepEqual(groupWords([], 3), []);
});

test("activeGroupIndex holds a group until the next starts, at most 0.6 s after its last word", () => {
  const groups = groupWords([w("a", 0, 0.5), w("b.", 0.5, 1), w("c", 3, 3.5)], 3);
  assert.equal(activeGroupIndex(groups, -0.1), -1);
  assert.equal(activeGroupIndex(groups, 0.2), 0);
  assert.equal(activeGroupIndex(groups, 1.5), 0);
  assert.equal(activeGroupIndex(groups, 1.7), -1);
  assert.equal(activeGroupIndex(groups, 3.1), 1);
});

test("emphasis is compared with normalizeWord on both sides", () => {
  const set = emphasisSet(["killer.", "Pantry,", "SUN"]);
  assert.ok(isEmphasised(set, "killer."));
  assert.ok(isEmphasised(set, "Killer"));
  assert.ok(isEmphasised(set, "pantry"));
  assert.ok(isEmphasised(set, "sun!"));
  assert.ok(!isEmphasised(set, "kill"));
});

test("wrapWords is greedy", () => {
  assert.deepEqual(wrapWords([40, 40, 40], 10, 100), [[0, 1], [2]]);
  assert.deepEqual(wrapWords([200], 10, 100), [[0]]);
});

test("fitWords keeps the requested size when it fits", () => {
  const r = fitWords({ widthsAtRef: [200, 200], refSize: 100, gapEm: 0.3, maxWidth: 900, maxLines: 2, maxFontSize: 100 });
  assert.equal(r.fontSize, 100);
  assert.equal(r.lines.length, 1);
});

test("fitWords shrinks a long group into maxLines", () => {
  const widths = [420, 380, 510, 300, 460];
  const r = fitWords({ widthsAtRef: widths, refSize: 92, gapEm: 0.32, maxWidth: 890, maxLines: 2, maxFontSize: 92 });
  assert.ok(r.fontSize < 92);
  assert.ok(r.lines.length <= 2);
  const k = r.fontSize / 92;
  for (const line of r.lines) {
    const lw = line.reduce((s, i) => s + widths[i] * k, 0) + (line.length - 1) * 0.32 * r.fontSize;
    assert.ok(lw <= 890 + 1e-6, `line width ${lw}`);
  }
  // Close to the largest size that fits: a quarter-point larger does not fit.
  const bigger = fitWords({ widthsAtRef: widths, refSize: 92, gapEm: 0.32, maxWidth: 890, maxLines: 2, maxFontSize: r.fontSize + 1 });
  assert.ok(bigger.fontSize <= r.fontSize + 0.5);
});

test("fitWords shrinks a single word wider than the box", () => {
  const r = fitWords({ widthsAtRef: [1800], refSize: 100, gapEm: 0.3, maxWidth: 900, maxLines: 2, maxFontSize: 100 });
  assert.ok(r.fontSize <= 50 && r.fontSize > 49);
});

test("clampBlockTop keeps a block inside the safe zone", () => {
  // two lines of 92 px at y 1350 would run past 1420 if centred
  const h = 2 * 92 * 1.1;
  const top = clampBlockTop(1350, h, SAFE.y0, SAFE.y1, 12);
  assert.ok(top + h <= SAFE.y1 - 12 + 1e-9);
  assert.equal(clampBlockTop(800, 100, SAFE.y0, SAFE.y1), 750);
  assert.equal(clampBlockTop(200, 100, SAFE.y0, SAFE.y1), SAFE.y0);
  // taller than the zone: pinned to the top
  assert.equal(clampBlockTop(800, 5000, SAFE.y0, SAFE.y1), SAFE.y0);
});

test("clampCenter", () => {
  assert.equal(clampCenter(100, 400, SAFE.x0, SAFE.x1), SAFE.x0 + 200);
  assert.equal(clampCenter(540, 400, SAFE.x0, SAFE.x1), 540);
  assert.equal(clampCenter(100, 2000, SAFE.x0, SAFE.x1), 540);
});
