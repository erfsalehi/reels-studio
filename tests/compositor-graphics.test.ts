import assert from "node:assert/strict";
import { test } from "node:test";
import { badgePulse, fitScale, formatNumber, isLight, layoutChoices, placeBox, stackTops, toPersianDigits } from "../src/compositor/graphics-layout";
import { EditProps } from "../src/schema";

test("numbers are written in Persian digits only when the direction is rtl", () => {
  assert.equal(toPersianDigits("90+2"), "۹۰+۲");
  assert.equal(formatNumber(3, true), "۳");
  assert.equal(formatNumber(3, false), "3");
  assert.equal(formatNumber("۲", true), "۲");
});

test("fitScale shrinks a graphic that is wider than its room and never enlarges one", () => {
  assert.equal(fitScale(400, 900), 1);
  assert.equal(fitScale(1800, 900), 0.5);
  assert.equal(fitScale(0, 900), 1);
});

test("placeBox anchors a box and keeps it inside the zone", () => {
  assert.equal(placeBox(500, 200, "center", 90, 990), 400);
  assert.equal(placeBox(990, 200, "right", 90, 990), 790);
  assert.equal(placeBox(90, 200, "left", 90, 990), 90);
  assert.equal(placeBox(950, 200, "center", 90, 990), 790); // pushed back in
  assert.equal(placeBox(0, 200, "left", 90, 990), 90);
  assert.equal(placeBox(500, 1000, "left", 90, 990), 40); // wider than the zone: centred
});

test("stackTops stacks rows with a gap", () => {
  assert.deepEqual(stackTops([100, 60, 80], 20, 400), [400, 520, 600]);
  assert.deepEqual(stackTops([], 20, 400), []);
});

test("isLight tells a fill that needs dark text from one that needs white", () => {
  assert.equal(isLight("#FFD23F"), true);
  assert.equal(isLight("#FBF8F2"), true);
  assert.equal(isLight("#0E0B10"), false);
  assert.equal(isLight("#1E5BD8"), false);
  assert.equal(isLight("#fff"), true);
  assert.equal(isLight("not a colour"), false);
});

const base = { refSize: 58, gapEm: 0.25, textWidth: 600, lineHeightEm: 1.35, padEm: 0.22, minCardHeight: 124, cardGap: 22 };

test("layoutChoices keeps the requested size when every card fits in two lines", () => {
  const r = layoutChoices({ ...base, widthsAtRef: [[150, 160], [200, 180, 150, 120]], top: 400, bottom: 1160 });
  assert.equal(r.fits, true);
  assert.equal(r.fontSize, 58);
  assert.deepEqual(r.lines.map((l) => l.length), [1, 2]);
  assert.equal(r.tops[0], 400);
  assert.equal(r.tops[1], 400 + r.heights[0] + 22);
  assert.ok(r.heights[0] >= 124);
});

test("layoutChoices shrinks to fit the space, and says so when nothing fits", () => {
  const long = Array.from({ length: 9 }, () => 170);
  const tight = layoutChoices({ ...base, widthsAtRef: [long, long, long], top: 400, bottom: 900 });
  assert.equal(tight.fits, true);
  assert.ok(tight.fontSize < 56, `shrunk below the readability floor to ${tight.fontSize}`);
  const never = layoutChoices({ ...base, widthsAtRef: [long, long, long, long, long], top: 400, bottom: 700 });
  assert.equal(never.fits, false);
  assert.equal(never.fontSize, 36);
});

test("badgePulse swells one badge at a time, then rests", () => {
  assert.equal(badgePulse(5, 10, 0, 3), 0); // before the cards have landed
  assert.ok(badgePulse(15, 10, 0, 3) > 0.1);
  assert.equal(badgePulse(15, 10, 1, 3), 0);
  assert.ok(badgePulse(25, 10, 1, 3) > 0.1);
  assert.equal(badgePulse(45, 10, 0, 3), 0); // the rest
  assert.ok(badgePulse(65, 10, 0, 3) > 0.1); // next round
});

test("the edit schema accepts the broadcast graphics and rejects malformed ones", () => {
  const shots = [{ type: "color", color: "#123456", frames: 90 }];
  const ok = EditProps.safeParse({
    shots,
    captions: [],
    overlays: [
      { type: "scorebug", from: 0, frames: 60, home: { name: "قرمز", score: 2 }, away: { name: "آبی", score: "۱" }, clock: "۹۰+۲" },
      { type: "chip", from: 0, frames: 60, text: "بازپخش", dot: "#FF3B3B", anchor: "right" },
      { type: "steps", from: 0, frames: 60, items: [{ text: "شوت" }, { text: "تکل", at: 10 }] },
      { type: "choices", from: 0, frames: 60, question: "گل؟", options: [{ key: "A", text: "آره" }, { key: "B", text: "نه", at: 8 }] },
    ],
  });
  assert.equal(ok.success, true, JSON.stringify(ok.error?.issues));
  const steps = ok.data!.overlays!.find((o) => o.type === "steps");
  assert.equal(steps?.type === "steps" && steps.items[0].at, 0); // `at` defaults to the overlay's first frame
  for (const bad of [
    { type: "scorebug", from: 0, frames: 60, home: { name: "قرمز", score: 2 } },
    { type: "steps", from: 0, frames: 60, items: [] },
    { type: "choices", from: 0, frames: 60, options: [{ key: "ABCD", text: "x" }] },
    { type: "chip", from: 0, frames: 60 },
  ])
    assert.equal(EditProps.safeParse({ shots, captions: [], overlays: [bad] }).success, false, JSON.stringify(bad));
});
