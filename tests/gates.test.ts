import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { EditFile, type Word } from "../src/schema";
import {
  LEGACY,
  assetRows,
  assetsGates,
  beatsGates,
  briefGates,
  editGates,
  gatesFailed,
  runGates,
  voGates,
  type GateResult,
  type ReelData,
} from "../src/lib/gates";
import { computeTiming } from "../src/lib/timing";
import { makeSpec, ok, probeOf, reelData, wordsFor } from "./helpers";

const status = (results: GateResult[], id: string) => results.find((r) => r.id === id)?.status;
const detail = (results: GateResult[], id: string) => results.find((r) => r.id === id)?.detail ?? "";

const SHORT = { length: { target_s: 5, min_s: 1, max_s: 45 } };
const beats = [
  { id: "b1", vo: "one two", emphasis: ["two"], cast: ["hero"] },
  { id: "b2", vo: "three four", hold_s: 0.55 },
];
const cast = [{ id: "hero", name: "Hero", description: "a hero" }];
const goodSpec = () => makeSpec(beats, { ...SHORT, cast });

/** A reel whose voice-over, captions and timing all agree. */
function voicedReel(over: Partial<ReelData> = {}): ReelData {
  const spec = goodSpec();
  const raw = wordsFor("one two three four");
  const { timing, captions } = computeTiming(spec, raw);
  return reelData({ spec: ok(spec), voWords: ok(raw), captions: ok(captions), timing: ok(timing), ...over });
}

describe("brief gates", () => {
  test("pass on a complete spec", () => {
    const r = briefGates(reelData({ spec: ok(goodSpec()) }));
    assert.deepEqual(r.map((x) => x.status), ["pass", "pass", "pass", "pass", "pass"]);
  });
  test("fail on empty hook/payoff, target outside range, missing style pack", () => {
    const spec = makeSpec(beats, { hook: "", payoff: " ", length: { target_s: 60, min_s: 15, max_s: 45 } });
    const r = briefGates(reelData({ spec: ok(spec), styleExists: false }));
    for (const id of ["brief.hook", "brief.payoff", "brief.length", "brief.style"]) assert.equal(status(r, id), "fail", id);
  });
  test("invalid reel.yaml fails; legacy reel skips", () => {
    assert.equal(status(briefGates(reelData({ spec: { ok: false, error: "slug: bad" } })), "brief.spec"), "fail");
    const legacy = briefGates(reelData());
    assert.equal(legacy[0].status, "skip");
    assert.equal(legacy[0].detail, LEGACY);
  });
});

describe("beats gates", () => {
  test("pass on a good spec", () => {
    const r = beatsGates(reelData({ spec: ok(goodSpec()) }));
    assert.ok(r.every((x) => x.status === "pass"), JSON.stringify(r));
  });
  test("no beats fails", () => {
    assert.equal(status(beatsGates(reelData({ spec: ok(makeSpec([])) })), "beats.present"), "fail");
  });
  test("duplicate ids, unknown cast, mid-reel silence, stray emphasis, bad on-screen beat", () => {
    const spec = makeSpec(
      [
        { id: "b1", vo: "one two", emphasis: ["three"], cast: ["ghost"] },
        { id: "b1", vo: "", hold_s: 1 },
        { id: "b3", vo: "three four" },
      ],
      { ...SHORT, on_screen_text: [{ text: "HI", beat: "nope" }] },
    );
    const r = beatsGates(reelData({ spec: ok(spec) }));
    for (const id of ["beats.unique-ids", "beats.cast", "beats.silent", "beats.emphasis", "beats.on-screen-text"]) assert.equal(status(r, id), "fail", id);
    assert.match(detail(r, "beats.cast"), /b1: ghost/);
    assert.match(detail(r, "beats.emphasis"), /"three"/);
  });
  test("VO budget fails with the numbers", () => {
    const vo = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
    const r = beatsGates(reelData({ spec: ok(makeSpec([{ id: "b1", vo }], { length: { target_s: 10, min_s: 1, max_s: 45 } })) }));
    assert.equal(status(r, "beats.budget"), "fail");
    assert.match(detail(r, "beats.budget"), /30 words \/ 2\.7 w\/s = 11\.11s; budget 8\.5s/);
  });
});

describe("vo gates", () => {
  test("skip without captions", () => {
    assert.equal(voGates(reelData({ spec: ok(goodSpec()) }))[0].status, "skip");
  });
  test("pass when captions, timing and vo_words agree", () => {
    const r = voGates(voicedReel());
    assert.ok(r.every((x) => x.status === "pass"), JSON.stringify(r));
  });
  test("captions that differ from the script fail", () => {
    const caps: Word[] = wordsFor("one two three five");
    const r = voGates(voicedReel({ captions: ok(caps) }));
    assert.equal(status(r, "vo.captions-match"), "fail");
    assert.match(detail(r, "vo.captions-match"), /word 4/);
  });
  test("overlapping or too-short words fail", () => {
    const caps = [
      { text: "one", start: 0, end: 0.5 },
      { text: "two", start: 0.4, end: 0.6 },
      { text: "three", start: 0.7, end: 0.71 },
      { text: "four", start: 0.8, end: 1 },
    ];
    const r = voGates(voicedReel({ captions: ok(caps) }));
    assert.equal(status(r, "vo.word-timing"), "fail");
    assert.match(detail(r, "vo.word-timing"), /2 problem/);
  });
  test("missing or stale timing.json fails", () => {
    assert.equal(status(voGates(voicedReel({ timing: undefined })), "vo.timing"), "fail");
    const stale = voicedReel();
    if (stale.timing?.ok) stale.timing.value.total_frames += 1;
    assert.match(detail(voGates(stale), "vo.timing"), /stale/);
  });
  test("final length outside min/max fails", () => {
    const spec = makeSpec(beats, { length: { target_s: 20, min_s: 15, max_s: 45 }, cast });
    const r = voGates(voicedReel({ spec: ok(spec) }));
    assert.equal(status(r, "vo.length"), "fail");
  });
  test("cut interval lists offending beats with durations", () => {
    const spec = makeSpec([{ id: "long", vo: "one two three four", hold_s: 5 }], SHORT);
    const raw = wordsFor("one two three four");
    const { timing, captions } = computeTiming(spec, raw);
    let r = voGates(reelData({ spec: ok(spec), voWords: ok(raw), captions: ok(captions), timing: ok(timing) }));
    assert.equal(status(r, "vo.cut-interval"), "fail");
    assert.match(detail(r, "vo.cut-interval"), /long 6\.47s with 0 cut\(s\) = 6\.47s/);
    const withCuts = makeSpec([{ id: "long", vo: "one two three four", hold_s: 5, cuts: 1 }], SHORT);
    r = voGates(reelData({ spec: ok(withCuts), voWords: ok(raw), captions: ok(captions), timing: ok(computeTiming(withCuts, raw).timing) }));
    assert.equal(status(r, "vo.cut-interval"), "pass");
  });
  test("legacy reel runs only the caption-only checks", () => {
    const r = voGates(reelData({ captions: ok(wordsFor("a b c")) }));
    assert.equal(status(r, "vo.captions-match"), "skip");
    assert.equal(status(r, "vo.word-timing"), "pass");
    assert.equal(status(r, "vo.timing"), "skip");
  });
});

describe("edit gates", () => {
  const edit = (e: unknown) => ok(EditFile.parse(e));
  test("skip without edit.json, fail on invalid", () => {
    assert.equal(editGates(reelData())[0].status, "skip");
    assert.equal(status(editGates(reelData({ edit: { ok: false, error: "bad" } })), "edit.valid"), "fail");
  });
  test("beat-linked shots resolve against timing and must add up to total_frames", () => {
    const d = voicedReel({
      edit: edit({ shots: [{ type: "color", color: "#000", beat: ["b1", "b2"] }], vo: "audio/vo.wav", captions: "audio/captions.json", emphasis: ["two"] }),
      files: probeOf(["audio/vo.wav", "audio/captions.json"]),
    });
    const r = editGates(d);
    assert.ok(r.every((x) => x.status === "pass"), JSON.stringify(r));

    const short = voicedReel({ edit: edit({ shots: [{ type: "color", color: "#000", frames: 10 }] }) });
    assert.match(detail(editGates(short), "edit.frames"), /10 frames but timing.json has 60/);
  });
  test("unknown beats and missing timing fail", () => {
    const d = voicedReel({ edit: edit({ shots: [{ type: "color", color: "#000", beat: "zzz" }] }) });
    assert.equal(status(editGates(d), "edit.beats"), "fail");
    const noTiming = reelData({ edit: edit({ shots: [{ type: "color", color: "#000", beat: "b1" }] }) });
    assert.equal(status(editGates(noTiming), "edit.beats"), "fail");
    assert.equal(status(editGates(noTiming), "edit.frames"), "fail");
  });
  test("missing media and short frame folders fail; builtin sfx is fine", () => {
    const d = reelData({
      edit: edit({
        shots: [
          { type: "frames", src: "renders/a", frames: 3 },
          { type: "frames", src: "renders/b", frames: 2, startNumber: 0 },
          { type: "image", src: "frames/still.png", frames: 5 },
          { type: "layers", bg: "frames/bg.png", frames: 5, layers: [{ src: "assets/c.png", x: 0, y: 0, height: 10 }] },
        ],
        vo: "audio/vo.wav",
        sfx: [{ src: "builtin:whoosh", at: 0 }, { src: "audio/hit.wav", at: 3 }],
      }),
      files: probeOf(["frames/bg.png", "audio/vo.wav"], { "renders/a": [1, 2], "renders/b": [0, 1] }),
    });
    const r = editGates(d);
    assert.equal(status(r, "edit.media"), "fail");
    const msg = detail(r, "edit.media");
    assert.match(msg, /sfx: audio\/hit\.wav/);
    assert.match(msg, /frames\/still\.png/);
    assert.match(msg, /assets\/c\.png/);
    assert.match(msg, /renders\/a needs 3 frames from 0001\.png, first missing 0003\.png/);
    assert.doesNotMatch(msg, /renders\/b|builtin|bg\.png|vo\.wav/);
  });
  test("small text warns using label size x camera scale", () => {
    const d = reelData({
      edit: edit({
        shots: [
          {
            type: "layers",
            bg: "bg.png",
            frames: 5,
            camera: { from: { x: 540, y: 960, scale: 1.2 }, to: { x: 540, y: 960, scale: 2 } },
            layers: [
              { kind: "label", text: "tiny", x: 0, y: 0, at: 0, fontSize: 40 },
              { kind: "label", text: "fine", x: 0, y: 0, at: 0, fontSize: 50 },
            ],
          },
        ],
        overlays: [{ type: "text", text: "small", from: 0, frames: 5, fontSize: 30 }],
      }),
      files: probeOf(["bg.png"]),
    });
    const r = editGates(d);
    assert.equal(status(r, "edit.text-size"), "warn");
    assert.match(detail(r, "edit.text-size"), /label "tiny" 48px/);
    assert.match(detail(r, "edit.text-size"), /text "small" 30px/);
    assert.doesNotMatch(detail(r, "edit.text-size"), /fine/);
    assert.equal(gatesFailed(r), false);
  });
  test("a sound may exist only as its generated version, and an optional one may be absent", () => {
    const edit = (sfx: unknown[]) => ok(EditFile.parse({ shots: [{ type: "color", color: "#000000", frames: 30 }], sfx }));
    const sfx = [
      { src: "audio/sfx/hit.wav", at: 0 },
      { src: "audio/sfx/crowd.wav", at: 0, optional: true },
    ];
    // hit.wav only in eleven/, crowd.wav nowhere: nothing is missing
    assert.equal(status(editGates(reelData({ edit: edit(sfx), files: probeOf(["audio/sfx/eleven/hit.wav"]) })), "edit.media"), "pass");
    // a sound that is neither optional nor present in any version still fails
    const r = editGates(reelData({ edit: edit(sfx), files: probeOf([]) }));
    assert.equal(status(r, "edit.media"), "fail");
    assert.match(detail(r, "edit.media"), /sfx: audio\/sfx\/hit\.wav/);
    assert.doesNotMatch(detail(r, "edit.media"), /crowd/);
  });
  test("emphasis words never spoken warn", () => {
    const d = reelData({ edit: edit({ shots: [{ type: "color", color: "#000", frames: 5 }], captions: wordsFor("hello world"), emphasis: ["World!", "moon"] }) });
    const r = editGates(d);
    assert.equal(status(r, "edit.emphasis"), "warn");
    assert.match(detail(r, "edit.emphasis"), /moon/);
    assert.doesNotMatch(detail(r, "edit.emphasis"), /World/);
  });
});

describe("assets gates", () => {
  const edit = ok(EditFile.parse({ shots: [{ type: "image", src: "frames/a.png", frames: 5 }] }));
  test("warn when the log is empty but media is used", () => {
    const md = "| Asset | Source | Licence | Notes |\n|---|---|---|---|\n";
    assert.equal(assetRows(md), 0);
    assert.equal(assetsGates(reelData({ edit, assetsMd: md }))[0].status, "warn");
    assert.equal(assetsGates(reelData({ edit, assetsMd: `${md}| a.png | gen | gen | x |\n` }))[0].status, "pass");
    assert.equal(assetsGates(reelData({ assetsMd: md }))[0].status, "pass");
  });
});

test("runGates filters by stage", () => {
  const r = runGates(reelData({ spec: ok(goodSpec()) }), ["brief"]);
  assert.ok(r.every((x) => x.stage === "brief"));
});
