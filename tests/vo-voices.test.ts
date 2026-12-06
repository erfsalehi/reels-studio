import { strict as assert } from "node:assert";
import { describe, test } from "node:test";
import { voiceRuns } from "../src/cli/commands/vo";
import { ReelSpec } from "../src/schema";

describe("per-beat voices", () => {
  const spec = ReelSpec.parse({
    version: 2,
    slug: "voices",
    beats: [
      { id: "intro", vo: "", hold_s: 0.5 },
      { id: "b1", vo: "Shot!", voice: "liam" },
      { id: "b2", vo: "Saved!", voice: "liam" },
      { id: "b3", vo: "Every week a new call." },
      { id: "b4", vo: "Penalty!", voice: "callum" },
      { id: "b5", vo: "No way!", voice: "harry" },
      { id: "b6", vo: "Your call." },
    ],
  });

  test("consecutive beats with one voice share a call; silent beats are skipped", () => {
    const runs = voiceRuns(spec, "brian");
    assert.deepEqual(
      runs.map((r) => [r.voice, r.beats.map((b) => b.id)]),
      [
        ["liam", ["b1", "b2"]],
        ["brian", ["b3"]],
        ["callum", ["b4"]],
        ["harry", ["b5"]],
        ["brian", ["b6"]],
      ],
    );
  });

  test("a change of direction starts a new run; a beat's instructions override voice.instructions", () => {
    const s = ReelSpec.parse({
      version: 2,
      slug: "directed",
      beats: [
        { id: "a", vo: "One.", voice: "Fenrir", instructions: "excited" },
        { id: "b", vo: "Two.", voice: "Fenrir", instructions: "excited" },
        { id: "c", vo: "Three.", voice: "Fenrir" },
      ],
    });
    assert.deepEqual(
      voiceRuns(s, "Charon", "calm").map((r) => [r.voice, r.instructions, r.beats.map((b) => b.id)]),
      [
        ["Fenrir", "excited", ["a", "b"]],
        ["Fenrir", "calm", ["c"]],
      ],
    );
  });

  test("a reel without beat voices is one run", () => {
    const plain = ReelSpec.parse({ version: 2, slug: "plain", beats: [{ id: "a", vo: "One." }, { id: "b", vo: "Two." }] });
    assert.equal(voiceRuns(plain, "brian").length, 1);
  });
});

describe("vowel-marked tts lines", () => {
  test("normalizeWord ignores harakat, so a marked line aligns with its plain vo", async () => {
    const { normalizeWord } = await import("../src/schema");
    assert.equal(normalizeWord("گُلِه!"), normalizeWord("گله!"));
    assert.equal(normalizeWord("ذَخیره‌یِ"), normalizeWord("ذخیره‌ی"));
  });

  test("ttsScriptOf sends tts where set; the beats gate rejects a tts with different words", async () => {
    const { ttsScriptOf, scriptOf } = await import("../src/schema");
    const { beatsGates } = await import("../src/lib/gates");
    const ok = ReelSpec.parse({ version: 2, slug: "fa", beats: [{ id: "a", vo: "داور! گله!", tts: "داوَر! گُلِه!" }, { id: "b", vo: "توپ تو بود!" }] });
    assert.equal(ttsScriptOf(ok), "داوَر! گُلِه! توپ تو بود!");
    assert.equal(scriptOf(ok), "داور! گله! توپ تو بود!");
    const gate = (spec: ReelSpec) => beatsGates({ spec: { ok: true, value: spec } } as never).find((g) => g.id === "beats.tts")?.status;
    assert.equal(gate(ok), "pass");
    const bad = ReelSpec.parse({ version: 2, slug: "fa", beats: [{ id: "a", vo: "داور! گله!", tts: "داوَر! گُلِه! بیا" }] });
    assert.equal(gate(bad), "fail");
  });
});
