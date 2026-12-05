import { z } from "zod";
import { CaptionStyle } from "./edit";

/**
 * styles/<name>/style.yaml: one look, defined once and reused by every reel that names it.
 * The CLI reads `caption` and `prompts`; blender/reelkit reads `blender`; the critic reads `critic`.
 */
export const StylePack = z.object({
  name: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  description: z.string().default(""),
  /** Which production routes suit this look, best first. */
  routes: z.array(z.enum(["blender", "three", "layers", "code", "image", "video"])).default(["blender"]),
  palette: z.array(z.string()).default([]),
  /** Render look for blender/reelkit/render.py. Keys are documented in blender/reelkit/render.py. */
  blender: z
    .object({
      /** Named preset in reelkit: toon | studio | cinematic. */
      look: z.string().default("toon"),
      view_transform: z.string().optional(),
      view_look: z.string().optional(),
      exposure: z.number().optional(),
      samples_final: z.number().int().positive().optional(),
      samples_review: z.number().int().positive().optional(),
      motion_blur: z.boolean().optional(),
      shutter: z.number().positive().optional(),
      /** Post effects through Blender's compositor, 0 = off. */
      bloom: z.number().min(0).optional(),
      vignette: z.number().min(0).optional(),
      raytracing: z.boolean().optional(),
      /** Toon shading controls, used when look is "toon". */
      toon: z
        .object({
          bands: z.number().int().min(1).optional(),
          outline: z.number().min(0).optional(),
          rim: z.number().min(0).optional(),
        })
        .optional(),
    })
    .default({ look: "toon" }),
  /** Caption and type theme, merged under a reel's own `caption` block. */
  caption: CaptionStyle.partial().default({}),
  /** Building blocks for image prompts. The CLI assembles: style, then only the cast in the shot, then the scene. */
  prompts: z
    .object({
      /** Describes the look. Prepended to every image prompt. */
      style: z.string().default(""),
      /** Always appended, e.g. "No text, letters or logos." */
      suffix: z.string().default(""),
    })
    .default({ style: "", suffix: "" }),
  /** What PASS means for this look: extra lines handed to the reel-critic agent. */
  critic: z.array(z.string()).default([]),
  /** Where assets for this look come from, best first (free text; read by the director). */
  assets: z.array(z.string()).default([]),
  /** Preferred camera moves and easing for this look (free text; read by the director). */
  motion: z.array(z.string()).default([]),
});
export type StylePack = z.infer<typeof StylePack>;
