import { z } from "zod";
import type { ReelSpec, StylePack } from "../schema";
import { SpecError } from "./errors";

/** One entry of frames/jobs.json. Paths are relative to the reel folder. */
export const ImageJob = z.object({
  out: z.string().min(1),
  /** What happens in the shot. Combined with the style pack and the listed cast. */
  scene: z.string().optional(),
  /** Used verbatim instead of assembling one (legacy job files). */
  prompt: z.string().optional(),
  /** Cast ids in frame. [] = nobody; absent = say nothing about characters. */
  cast: z.array(z.string()).optional(),
  refs: z.array(z.string()).optional(),
  model: z.string().optional(),
  resolution: z.string().optional(),
  aspect: z.string().optional(),
});
export type ImageJob = z.infer<typeof ImageJob>;

export const ImageJobs = z.union([z.array(ImageJob), z.object({ jobs: z.array(ImageJob) }).transform((o) => o.jobs)]);

export interface BuiltPrompt {
  prompt: string;
  /** Job refs, then the ref of each listed cast member (reel-relative). */
  refs: string[];
}

/**
 * The image prompt for a job: style pack look, then ONLY the cast listed for this shot with an
 * explicit head count, then the scene, then the style suffix. Characters not listed are never
 * described, which is what stops them being pasted into shots they are not in.
 */
export function buildImagePrompt(
  job: ImageJob,
  spec?: Pick<ReelSpec, "cast">,
  style?: Pick<StylePack, "prompts">,
): BuiltPrompt {
  const refs = [...(job.refs ?? [])];
  const members = (job.cast ?? []).map((id) => {
    const m = spec?.cast.find((c) => c.id === id);
    if (!m) throw new SpecError(`job ${job.out}: cast id "${id}" is not in reel.yaml cast`);
    return m;
  });
  for (const m of members) if (m.ref && !refs.includes(m.ref)) refs.push(m.ref);
  if (job.prompt) return { prompt: job.prompt, refs };

  if (!job.scene) throw new SpecError(`job ${job.out}: give "scene" (or a verbatim "prompt")`);
  const lines: string[] = [];
  if (style?.prompts.style) lines.push(style.prompts.style.trim());
  if (job.cast) {
    const label = (m: (typeof members)[number]) => m.name || m.id;
    for (const m of members) lines.push(`${label(m)}: ${m.description}`.trim());
    lines.push(
      members.length
        ? `Exactly ${members.length} character${members.length === 1 ? "" : "s"} in frame: ${members.map(label).join(", ")}.`
        : "No characters in frame.",
    );
  }
  lines.push(job.scene.trim());
  if (style?.prompts.suffix) lines.push(style.prompts.suffix.trim());
  return { prompt: lines.join("\n"), refs };
}
