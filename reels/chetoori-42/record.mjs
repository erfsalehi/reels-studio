// Three short paid Gemini takes for the rewritten lines. The other beats keep episode 35's recording (see sync.mjs).
// Each take is made once: an existing file is never requested again.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../../src/lib/env.ts";
import { loadReelSpec } from "../../src/lib/spec.ts";
import { OpenRouter } from "../../src/lib/openrouter.ts";
import { synthesise } from "../../src/cli/commands/vo.ts";

loadEnv();
const dir = fileURLToPath(new URL(".", import.meta.url));
const spec = loadReelSpec(dir);
const vo = (id) => spec.beats.find((b) => b.id === id).vo;
const tone = {
  hook: "This is the opening line: start instantly, amazed by the delivery price. Then a teasing question, and the last two short phrases climb, each a little higher.",
  garden: "Brisk explanation, then a playful riddle, a tiny pause, and the answer lands as a delighted surprise.",
  finish: "This is the ending: pleased news about the free delivery, then a lower, conspiratorial reading of the small print, smiling through the last joke about the goats.",
};
for (const [id, how] of Object.entries(tone)) {
  const out = dir + "audio/take-" + id + ".wav";
  if (existsSync(out)) {
    console.log("kept", id);
    continue;
  }
  await synthesise(
    new OpenRouter({ apiKey: "", attempts: 1 }),
    { input: vo(id), model: spec.voice.model, voice: spec.voice.voice, instructions: spec.voice.instructions + " " + how },
    out,
    "",
    "gemini",
  );
  console.log("recorded", id);
}
