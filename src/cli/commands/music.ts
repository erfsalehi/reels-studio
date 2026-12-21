import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { halachiScore } from "../../../channels/chetoori/score";
import { modelDefaults } from "../../lib/env";
import { ReelError, SpecError, UsageError } from "../../lib/errors";
import { duration, toWav48 } from "../../lib/ffmpeg";
import { geminiKey } from "../../lib/gemini";
import { fitMusicBed, isLyria4, LYRIA, LYRIA_USD, lyriaBody, lyriaMusic, masterPath, saveMaster } from "../../lib/lyria";
import { OpenRouter } from "../../lib/openrouter";
import { loadReelSpec, loadTiming } from "../../lib/spec";
import { existingReel, logAsset, num, parse, show, today } from "../util";

export const summary = "generate a music bed (Gemini --model lyria-4 or OpenRouter, --dry-run to preview)";
const usage =
  'reel music (<slug> | --prompt "..." -o <path>) [--model lyria-4 | --full] [--dry-run] [--cached-only | --force] [--seconds N] [--seed N]';

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(
    argv,
    {
      full: { type: "boolean" },
      seed: { type: "string" },
      prompt: { type: "string" },
      out: { type: "string", short: "o" },
      model: { type: "string" },
      seconds: { type: "string" },
      "dry-run": { type: "boolean" },
      force: { type: "boolean" },
      "cached-only": { type: "boolean" },
    },
    usage,
  );
  const raw = values.prompt !== undefined;
  if (raw ? positionals.length || !values.out : positionals.length !== 1 || values.out !== undefined)
    throw new UsageError(`usage: ${usage}`);
  if (values.full && values.model) throw new UsageError("Choose --model or --full.");
  if (values.force && values["cached-only"]) throw new UsageError("Choose --force or --cached-only.");
  const dir = raw ? undefined : existingReel(positionals[0]);
  const spec = dir ? loadReelSpec(dir) : undefined;
  const d = modelDefaults();
  const model = values.model ?? (values.full ? d.musicFullModel : (spec?.music.model ?? d.musicModel));
  let prompt = values.prompt ?? spec?.music.prompt;
  let out = dir ? join(dir, "audio", "music.wav") : resolve(values.out!);
  if (!out.toLowerCase().endsWith(".wav")) out = `${out.replace(/\.[^./\\]*$/, "")}.wav`;
  if (isLyria4(model)) {
    if (values.seed !== undefined) throw new UsageError("--seed is not supported for Lyria 4.");
    if (values.seconds !== undefined && !raw) throw new UsageError("Reel length follows timing.json. Use --seconds with --prompt only.");
    if (values["cached-only"] && raw) throw new UsageError("--cached-only needs a reel slug.");
    const timing = dir && existsSync(join(dir, "timing.json")) ? loadTiming(dir) : undefined;
    if (timing && spec && (timing.beats.length !== spec.beats.length || timing.beats.some((b, i) => b.id !== spec.beats[i].id)))
      throw new SpecError("Stale timing.json. Update narration timing before making music.");
    if (spec && /^chetoori-\d{2,3}$/.test(spec.slug) && !prompt) prompt = halachiScore(spec.scene, timing);
    if (!prompt?.trim()) throw new SpecError("Add music.prompt to reel.yaml or supply --prompt with an output path.");
    const seconds = timing ? timing.total_frames / timing.fps : (spec?.length.target_s ?? num(values.seconds, "--seconds") ?? 60);
    if (raw && seconds < 45) throw new UsageError("For standalone Lyria music choose --seconds from 45 to 300.");
    if (seconds > 300) throw new SpecError("The reel exceeds the five-minute limit of one Lyria track.");
    const body = lyriaBody(prompt, dir ? Math.min(300, seconds + 3) : seconds, spec?.music.bpm);
    if (dir) out = join(dir, "audio", "lyria-bed.wav");
    const master = dir ? masterPath(dir, body) : out;
    const cached = !!dir && existsSync(master) && !values.force;
    const source = cached ? "cached" : values["cached-only"] ? "cache miss" : "new take estimated $" + LYRIA_USD.toFixed(2);
    console.log(`[music] ${values["dry-run"] ? "preview only • " : ""}Gemini ${LYRIA} • ${source} • ${show(master)}`);
    if (values["dry-run"]) {
      console.log(JSON.stringify(body, null, 2));
      if (dir) console.log(`[music] ${timing ? "timed" : "planned"} bed ${seconds.toFixed(3)}s → ${show(out)}`);
      return 0;
    }
    if (!cached) {
      if (values["cached-only"])
        throw new ReelError(`No matching Lyria master. Generate it with node reel.mjs music ${positionals[0]} --model lyria-4`);
      if (existsSync(master) && !values.force)
        throw new ReelError("Output already exists. Choose a new path or use --force for another paid take.");
      const key = geminiKey();
      if (!key) throw new ReelError("Lyria 4 needs GEMINI_API_KEY with paid Gemini API access. Use --dry-run to preview.");
      // Reuse only the shared HTTP transport and cost ledger. Never retry a paid POST automatically.
      const api = client ?? new OpenRouter({ attempts: 1, apiKey: "" });
      const bytes = await lyriaMusic(body, key, api.request.bind(api));
      api.logCost("music", LYRIA, show(master), LYRIA_USD);
      await saveMaster(master, bytes);
      if (dir) logAsset(dir, [relative(dir, master), "Gemini API lyria-4", "generated", `master for audio/lyria-bed.wav, ${today()}`]);
    }
    if (dir) await fitMusicBed(master, out, seconds);
    console.log(`[music] ${show(out)}  (${(await duration(out)).toFixed(2)}s)`);
    return 0;
  }
  if (values.force || values["cached-only"] || values.seconds !== undefined)
    throw new UsageError("--force, --cached-only and --seconds require --model lyria-4.");
  if (!prompt?.trim()) throw new SpecError("reel.yaml has no music.prompt (mood, genre, tempo; never name artists or songs)");
  const seed = num(values.seed, "--seed");
  console.log(`[music] ${model}`);
  if (values["dry-run"]) {
    console.log(JSON.stringify({ model, prompt, seed }, null, 2));
    return 0;
  }
  const api = client ?? new OpenRouter();
  const res = await api.music({ prompt, model, seed });
  await toWav48(res.audioBytes, out, res.pcm);
  api.logCost("music", model, show(out), res.cost);
  if (dir) logAsset(dir, ["audio/music.wav", `OpenRouter music ${model}`, "generated", `music bed, ${today()}`]);
  console.log(`[music] ${show(out)}  (${(await duration(out)).toFixed(1)}s)${res.cost !== null ? `  ($${res.cost.toFixed(4)})` : ""}`);
  return 0;
}
