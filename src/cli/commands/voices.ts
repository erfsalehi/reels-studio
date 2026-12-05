import { modelDefaults } from "../../lib/env";
import { OpenRouter } from "../../lib/openrouter";
import { parse } from "../util";

export const summary = "list the voice ids of a TTS model";
const usage = "reel voices [--model M]";

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values } = parse(argv, { model: { type: "string" } }, usage);
  const model = values.model ?? modelDefaults().ttsModel;
  const voices = await (client ?? new OpenRouter()).voices(model);
  console.log(voices.length ? voices.join("\n") : "(model documents no voice list)");
  return 0;
}
