import { z } from "zod";

/** One spoken word with its start and end in seconds, on the reel's global timeline. */
export const Word = z.object({
  text: z.string().min(1),
  start: z.number().min(0),
  end: z.number().min(0),
});
export type Word = z.infer<typeof Word>;

export const Captions = z.array(Word);
export type Captions = z.infer<typeof Captions>;

/** Lower-case, letters/digits/apostrophes only: how words are compared across script, captions and emphasis. */
export const normalizeWord = (w: string): string => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
