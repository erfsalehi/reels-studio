import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { MODEL_DEFAULTS, loadEnv, modelDefaults } from "../src/lib/env";
import { tempDir } from "./helpers";

test("loadEnv: quoted values, no override of set vars, empty values never shadow defaults", () => {
  const dir = tempDir();
  writeFileSync(
    join(dir, ".env"),
    ['# comment', 'OPENROUTER_API_KEY="sk-test"', "OPENROUTER_TTS_MODEL=", "OPENROUTER_TTS_VOICE=rachel", "OPENROUTER_IMAGE_MODEL=from-file", ""].join("\n"),
  );
  const env: NodeJS.ProcessEnv = { OPENROUTER_IMAGE_MODEL: "from-shell" };
  loadEnv(dir, env);
  assert.equal(env.OPENROUTER_API_KEY, "sk-test");
  assert.equal(env.OPENROUTER_TTS_MODEL, undefined);
  const d = modelDefaults(env);
  assert.equal(d.ttsModel, MODEL_DEFAULTS.OPENROUTER_TTS_MODEL);
  assert.equal(d.ttsVoice, "rachel");
  assert.equal(d.imageModel, "from-shell");
  assert.equal(d.musicModel, "google/lyria-3-clip-preview");
  assert.equal(d.imageResolution, "2K");
});
