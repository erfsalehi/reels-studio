import assert from "node:assert/strict";
import { test } from "node:test";
import { StylePack } from "../src/schema";
import { buildImagePrompt } from "../src/lib/prompts";
import { makeSpec } from "./helpers";

const spec = makeSpec([], {
  cast: [
    { id: "maya", name: "Maya", description: "curly hair, yellow raincoat", ref: "frames/maya_ref.png" },
    { id: "collector", name: "The Collector", description: "tall man in a green suit" },
  ],
});
const style = StylePack.parse({ name: "cartoon", prompts: { style: "Flat cel-shaded cartoon.", suffix: "No text." } });

test("only the listed cast is described, with an explicit head count and their refs", () => {
  const { prompt, refs } = buildImagePrompt({ out: "frames/a.png", scene: "Maya waves at the mailbox.", cast: ["maya"], refs: ["frames/bg.png"] }, spec, style);
  assert.equal(
    prompt,
    ["Flat cel-shaded cartoon.", "Maya: curly hair, yellow raincoat", "Exactly 1 character in frame: Maya.", "Maya waves at the mailbox.", "No text."].join("\n"),
  );
  assert.doesNotMatch(prompt, /Collector|green suit/);
  assert.deepEqual(refs, ["frames/bg.png", "frames/maya_ref.png"]);
});

test("two cast members are counted and named", () => {
  const { prompt } = buildImagePrompt({ out: "a.png", scene: "x", cast: ["maya", "collector"] }, spec, style);
  assert.match(prompt, /Exactly 2 characters in frame: Maya, The Collector\./);
});

test("an empty cast says no characters; an absent cast says nothing", () => {
  assert.match(buildImagePrompt({ out: "a.png", scene: "An empty street.", cast: [] }, spec, style).prompt, /No characters in frame\./);
  const none = buildImagePrompt({ out: "a.png", scene: "An empty street." }, spec, style).prompt;
  assert.doesNotMatch(none, /character/i);
});

test("a legacy job prompt is used verbatim", () => {
  const { prompt, refs } = buildImagePrompt({ out: "a.png", prompt: "Exactly this.", refs: ["r.png"] }, spec, style);
  assert.equal(prompt, "Exactly this.");
  assert.deepEqual(refs, ["r.png"]);
});

test("unknown cast ids and missing scene are errors", () => {
  assert.throws(() => buildImagePrompt({ out: "a.png", scene: "x", cast: ["ghost"] }, spec, style), /ghost/);
  assert.throws(() => buildImagePrompt({ out: "a.png" }, spec, style), /scene/);
});
