// One paid Gemini take: the "nights" line leads into the new last line, so the tone carries over.
// Only the last line is used (see sync.mjs). Refuses to run again while the take exists.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadReelSpec } from "../../src/lib/spec.ts";
import { OpenRouter } from "../../src/lib/openrouter.ts";
import { loadEnv } from "../../src/lib/env.ts";
import { synthesise } from "../../src/cli/commands/vo.ts";

loadEnv();
const dir = fileURLToPath(new URL(".", import.meta.url));
const out = dir + "audio/finish-take.wav";
if (existsSync(out)) throw Error("The take exists: " + out);
const spec = loadReelSpec(dir);
const input = ["nights", "finish"].map((id) => spec.beats.find((b) => b.id === id).vo).join(" ");
await synthesise(
  new OpenRouter({ apiKey: "", attempts: 1 }),
  {
    input,
    model: spec.voice.model,
    voice: spec.voice.voice,
    instructions:
      "Read only the Persian script in natural colloquial Iranian Persian (Tehran). Warm, nimble storyteller finishing a clever Yalda puzzle for one friend. Brisk, connected rhythm. Pleased with the count of forty, then a short beat of surprise on the missing seed, then a playful, smiling question to Sam. No extra words.",
  },
  out,
  "",
  "gemini",
);
console.log(out);
