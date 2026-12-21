import { z } from "zod";

export const item = z
  .object({
    kind: z.enum(["book", "lamp", "clock", "letter", "fan", "wheel", "paddle", "shelf", "balloon", "horse", "courier", "table"]),
    x: z.number(),
    y: z.number(),
    size: z.number().positive().default(1),
    to: z.tuple([z.number(), z.number()]).optional(),
    fromWord: z.number().int().nonnegative().optional(),
    untilWord: z.number().int().positive().optional(),
    flip: z.boolean().optional(),
    turns: z.number().default(0),
    variant: z.number().int().min(0).max(4).default(0),
  })
  .strict();
export type StageItem = z.output<typeof item>;

export const action = z
  .object({
    kind: z.enum(["sami", "noghl"]),
    x: z.number(),
    y: z.number(),
    to: z.tuple([z.number(), z.number()]).optional(),
    size: z.number().positive().optional(),
    move: z.enum(["idle", "fan", "walk", "surprise", "swing", "pour", "point", "happy", "sleep"]).optional(),
    flip: z.boolean().optional(),
    hot: z.boolean().optional(),
    look: z.number().min(-1).max(1).optional(),
    fromWord: z.number().int().nonnegative().optional(),
    untilWord: z.number().int().positive().optional(),
  })
  .strict();

export const storyboard = z.object({
  scene: z.string().min(1),
  beats: z
    .array(
      z.object({
        id: z.string(),
        view: z.array(z.array(z.number()).length(4)).min(2),
        words: z.array(z.number().int()),
        marker: z.tuple([z.number(), z.number()]).optional(),
        blocking: z.array(action).optional(),
        items: z.array(item).optional(),
      }),
    )
    .min(1),
});
