import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutShots, linearProgress, transitionFx, transitionLength } from "../src/compositor/transitions";
import { builtinSfxNames, resolveSfx } from "../src/compositor/sfx";
import { totalFrames } from "../src/schema";

test("transitionLength: cut, first shot and missing transitions are 0; clamped to the shot", () => {
  assert.equal(transitionLength(undefined, 30, false), 0);
  assert.equal(transitionLength({ type: "cut", frames: 8 }, 30, false), 0);
  assert.equal(transitionLength({ type: "fade", frames: 8 }, 30, true), 0);
  assert.equal(transitionLength({ type: "fade" }, 30, false), 8);
  assert.equal(transitionLength({ type: "whip", frames: 20 }, 12, false), 12);
});

test("layoutShots never changes the timeline length", () => {
  const shots = [
    { frames: 45 },
    { frames: 45, transition: { type: "fade" as const, frames: 10 } },
    { frames: 30, transition: { type: "whip" as const, frames: 6 } },
  ];
  const spans = layoutShots(shots);
  assert.deepEqual(spans.map((s) => s.from), [0, 45, 90]);
  assert.deepEqual(spans.map((s) => s.transitionFrames), [0, 10, 6]);
  const end = spans[spans.length - 1].from + spans[spans.length - 1].frames;
  assert.equal(end, totalFrames(shots));
});

test("linearProgress reaches 1 on the last transition frame", () => {
  assert.equal(linearProgress(0, 4), 0.25);
  assert.equal(linearProgress(3, 4), 1);
  assert.equal(linearProgress(10, 4), 1);
  assert.equal(linearProgress(0, 0), 1);
});

test("transitionFx: start and end states", () => {
  const W = 1080;
  const H = 1920;
  for (const type of ["fade", "slide-left", "slide-right", "slide-up", "slide-down", "zoom", "whip"] as const) {
    const end = transitionFx(type, 1, W, H).incoming;
    assert.equal(end.opacity, 1, type);
    assert.equal(end.tx, 0, type);
    assert.equal(end.ty, 0, type);
    assert.equal(end.scale, 1, type);
    assert.ok(end.blurX < 1e-9, type);
  }
  assert.equal(transitionFx("fade", 0, W, H).incoming.opacity, 0);
  assert.equal(transitionFx("slide-left", 0, W, H).incoming.tx, W);
  assert.equal(transitionFx("slide-right", 0, W, H).incoming.tx, -W);
  assert.equal(transitionFx("slide-up", 0, W, H).incoming.ty, H);
  assert.equal(transitionFx("slide-down", 0, W, H).incoming.ty, -H);
  const mid = transitionFx("whip", 0.5, W, H);
  assert.ok(mid.incoming.blurX > 30 && mid.outgoing.blurX > 30);
  assert.ok(mid.incoming.tx > 0 && mid.outgoing.tx < 0);
  assert.deepEqual(transitionFx("cut", 0.3, W, H).incoming, { opacity: 1, tx: 0, ty: 0, scale: 1, blurX: 0 });
});

test("resolveSfx: builtin names in kebab or camel case, files pass through, unknown names list valid ones", async () => {
  // @remotion/sfx is ESM-only; a dynamic import loads it from this CJS-compiled test.
  const table = { ...(await import("@remotion/sfx")) };
  assert.deepEqual(resolveSfx("audio/sfx/hit.wav", table), { kind: "file", path: "audio/sfx/hit.wav" });
  const a = resolveSfx("builtin:vine-boom", table);
  const b = resolveSfx("builtin:vineBoom", table);
  assert.equal(a.kind, "builtin");
  assert.deepEqual(a, b);
  assert.ok(builtinSfxNames(table).includes("whoosh"));
  assert.throws(() => resolveSfx("builtin:toString", table));
  assert.throws(() => resolveSfx("builtin:nope", table), /Valid builtin names: .*builtin:whoosh/);
});
