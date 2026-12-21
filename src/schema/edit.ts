import { z } from "zod";
import { Word } from "./captions";

/**
 * The edit: what the compositor plays. Two shapes share these definitions:
 *  - EditFile  = reels/<slug>/edit.json as written on disk. `captions` may be a path, and a shot may
 *                give `beat` instead of `frames` (its length then comes from timing.json).
 *  - EditProps = what the Remotion composition receives after `reel render` has resolved both.
 * All paths are relative to the reel folder. All frame counts are at 30 fps.
 */

const frames = z.number().int().positive();

/**
 * How a shot arrives. The timeline never changes length: for `frames` frames after the cut the
 * previous shot holds its last frame underneath while this shot animates in.
 */
export const Transition = z.object({
  type: z.enum(["cut", "fade", "slide-left", "slide-right", "slide-up", "slide-down", "zoom", "whip"]),
  frames: z.number().int().min(1).max(30).default(8),
});
export type Transition = z.infer<typeof Transition>;

/** Camera framing on the 1080x1920 stage: the stage point (x, y) is centred, magnified by scale. */
export const CameraKey = z.object({ x: z.number(), y: z.number(), scale: z.number().positive() });
export type CameraKey = z.infer<typeof CameraKey>;

/** A cut-out placed on the stage by its bottom-centre (x, y) at a given height in px. */
const ImageLayer = z.object({
  kind: z.literal("image").optional(),
  src: z.string().min(1),
  x: z.number(),
  y: z.number(),
  height: z.number().positive(),
  /** Animate position/height over `moveFrames` (default: the whole shot). */
  to: z.object({ x: z.number().optional(), y: z.number().optional(), height: z.number().positive().optional() }).optional(),
  moveFrames: z.number().int().positive().optional(),
  /** walk = step bob + rock (stepFrames per step, default 15); idle = breathing; sway = gentle rock. */
  motion: z.enum(["walk", "idle", "sway", "none"]).optional(),
  stepFrames: z.number().int().positive().optional(),
  /** Width in px of a soft contact shadow under the feet (0/absent = none). */
  shadow: z.number().min(0).optional(),
  /** Shot-local frames where the layer does a quick squash-and-stretch bounce. */
  pops: z.array(z.number().int().min(0)).optional(),
  /** Rotate about the feet by deg starting at shot-local frame `at`. */
  lean: z.object({ at: z.number().int().min(0), deg: z.number() }).optional(),
  flip: z.boolean().optional(),
  /** CSS brightness multiplier, e.g. 0.85 to push a layer back so the subject carries the frame. */
  brightness: z.number().positive().optional(),
});

const LabelLayer = z.object({
  kind: z.literal("label"),
  text: z.string().min(1),
  x: z.number(),
  y: z.number(),
  at: z.number().int().min(0),
  color: z.string().optional(),
  fontSize: z.number().positive().optional(),
});

export const StageLayer = z.union([LabelLayer, ImageLayer]);
export type StageLayer = z.infer<typeof StageLayer>;
export type ImageStageLayer = z.infer<typeof ImageLayer>;
export type LabelStageLayer = z.infer<typeof LabelLayer>;

/** Fields every shot type shares. `frames` is optional on disk when `beat` is given. */
const shotBase = <F extends z.ZodType>(framesSchema: F) => ({
  frames: framesSchema,
  /** Beat id(s) from reel.yaml this shot covers; `reel render` fills `frames` from timing.json. */
  beat: z.union([z.string(), z.array(z.string()).min(1)]).optional(),
  /** Slow push-in over the shot: 1 = none, 1.08 = 8% zoom. */
  zoom: z.number().min(1).max(2).optional(),
  /** Quick scale "punch" on the first frames for an impact cut. */
  punch: z.boolean().optional(),
  transition: Transition.optional(),
});

const shotUnion = <F extends z.ZodType>(framesSchema: F) =>
  z.discriminatedUnion("type", [
    /** PNG sequence from Blender: <src>/0001.png, 0002.png, ... */
    z.object({
      type: z.literal("frames"),
      src: z.string().min(1),
      startNumber: z.number().int().min(0).optional(),
      digits: z.number().int().min(1).max(8).optional(),
      ...shotBase(framesSchema),
    }),
    /** Video clip (always muted; audio comes from vo/music/sfx). */
    z.object({
      type: z.literal("video"),
      src: z.string().min(1),
      trimStartFrames: z.number().int().min(0).optional(),
      grade: z.object({
        brightness: z.number().positive().default(1),
        saturation: z.number().nonnegative().default(1),
        contrast: z.number().positive().default(1),
      }).optional(),
      ...shotBase(framesSchema),
    }),
    z.object({ type: z.literal("image"), src: z.string().min(1), ...shotBase(framesSchema) }),
    /** Title/CTA card. */
    z.object({
      type: z.literal("color"),
      color: z.string().min(1),
      text: z.string().optional(),
      textColor: z.string().optional(),
      ...shotBase(framesSchema),
    }),
    /** 2.5D cut-out shot: background plate + layers, filmed by a camera that moves between two keys. */
    z.object({
      type: z.literal("layers"),
      bg: z.string().min(1),
      camera: z.object({ from: CameraKey, to: CameraKey.optional() }).optional(),
      layers: z.array(StageLayer),
      ...shotBase(framesSchema),
    }),
  ]);

export const Shot = shotUnion(frames);
export type Shot = z.infer<typeof Shot>;
export type LayersShot = Extract<Shot, { type: "layers" }>;

/** Shot as written in edit.json: `frames` may be left out when `beat` is set. */
export const ShotOnDisk = shotUnion(frames.optional());
export type ShotOnDisk = z.infer<typeof ShotOnDisk>;

/** Game-show style counter that slams in and rolls up to its value. Timing is in global frames. */
const BidOverlay = z.object({
  type: z.literal("bid"),
  from: z.number().int().min(0),
  frames,
  label: z.string().optional(),
  value: z.number(),
  fromValue: z.number().optional(),
  countFrames: z.number().int().positive().optional(),
  /** Frames at the end of `frames` used to pop the counter out (default 0 = cut). */
  exitFrames: z.number().int().min(0).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

/** On-screen text placed over the shots (title slams, proverbs, end cards). Timing is in global frames. */
const TextOverlay = z.object({
  type: z.literal("text"),
  text: z.string().min(1),
  from: z.number().int().min(0),
  frames,
  /** Centre of the text block in px. Defaults to the middle of the safe zone. */
  x: z.number().optional(),
  y: z.number().optional(),
  /** Maximum width of the block in px (default: the safe-zone width). Text shrinks to fit. */
  width: z.number().positive().optional(),
  fontSize: z.number().positive().optional(),
  /** A font the compositor has loaded (see src/compositor/fonts.ts). */
  font: z.string().optional(),
  color: z.string().optional(),
  strokeColor: z.string().optional(),
  align: z.enum(["left", "center", "right"]).optional(),
  direction: z.enum(["ltr", "rtl"]).optional(),
  uppercase: z.boolean().optional(),
  animate: z.enum(["slam", "pop", "fade", "none"]).optional(),
});

/**
 * A pointer tag ("YOUR MAILBOX") that pops in over a point of interest, e.g. a prop in a rendered
 * 3D shot. (x, y) is where the pointer's tip lands, in px. Timing is in global frames.
 */
const TagOverlay = z.object({
  type: z.literal("tag"),
  text: z.string().min(1),
  from: z.number().int().min(0),
  frames,
  x: z.number(),
  y: z.number(),
  /** Pill colour (default the cartoon red #D8402F); text is white with an ink border. */
  color: z.string().optional(),
  fontSize: z.number().positive().optional(),
  /** Frames at the end of `frames` used to pop the tag out (default 0 = cut). */
  exitFrames: z.number().int().min(0).optional(),
});

/*
 * Broadcast graphics (scorebug, chip, steps, choices): a sports package drawn in the comic look,
 * flat colour, ink outlines and hard offset shadows. They share these fields. Timing is in global
 * frames; frames inside an overlay (`at`) are counted from its `from`.
 */
const graphicBase = {
  from: z.number().int().min(0),
  frames,
  /** A font the compositor has loaded (default Vazirmatn; a Latin label such as "VAR" suits Bangers). */
  font: z.string().optional(),
  /** Reading direction (default rtl). Sets which side things start from and whether numbers use Persian digits. */
  direction: z.enum(["ltr", "rtl"]).optional(),
  /** Frames at the end of `frames` used to pop the graphic out (default 0 = cut). */
  exitFrames: z.number().int().min(0).optional(),
};
const localFrame = z.number().int().min(0);

const ScoreTeam = z.object({
  name: z.string().min(1),
  /** Team slab colour (default red for home, blue for away). */
  color: z.string().optional(),
  /** A number is written in Persian digits when the direction is rtl. */
  score: z.union([z.number().int().min(0), z.string().min(1)]),
});

/** Match score bug: home and away team slabs, the score, and an optional clock tab. */
const ScoreBugOverlay = z.object({
  type: z.literal("scorebug"),
  ...graphicBase,
  home: ScoreTeam,
  away: ScoreTeam,
  /** Match clock as shown, e.g. "۹۰+۲" or "88'". */
  clock: z.string().optional(),
  /** Centre x and top y in px (default: centred at the top of the safe zone). */
  x: z.number().optional(),
  y: z.number().optional(),
  /** Team-name size in px (default 46); the whole bug shrinks if it would leave the safe width. */
  fontSize: z.number().positive().optional(),
});

/** A badge ("بازپخش", "VAR", "LIVE") with an optional pulsing record dot. */
const ChipOverlay = z.object({
  type: z.literal("chip"),
  ...graphicBase,
  text: z.string().min(1),
  /** Where the chip sits: x is its centre (or its left/right edge with `anchor`), y its vertical centre. */
  x: z.number().optional(),
  y: z.number().optional(),
  anchor: z.enum(["left", "center", "right"]).optional(),
  /** Fill (default ink #0E0B10) and text colour (default white, or ink on a light fill). */
  color: z.string().optional(),
  textColor: z.string().optional(),
  /** Colour of a pulsing record dot before the text (none when absent). */
  dot: z.string().optional(),
  fontSize: z.number().positive().optional(),
});

/** A numbered list whose items pop in one after another and stay ("۱ · شوت", "۲ · …"). */
const StepsOverlay = z.object({
  type: z.literal("steps"),
  ...graphicBase,
  items: z
    .array(
      z.object({
        text: z.string().min(1),
        /** Frame (from the overlay's `from`) the item pops in. */
        at: localFrame.default(0),
        /** Number badge colour (default yellow #FFD23F). */
        color: z.string().optional(),
      }),
    )
    .min(1),
  /** Top of the first row in px (default 400). Rows start on the reading side of the safe zone. */
  y: z.number().optional(),
  align: z.enum(["start", "center"]).optional(),
  fontSize: z.number().positive().optional(),
});

/** Vote card: a question and answer cards (letter badge + wrapping text) that enter one by one. */
const ChoicesOverlay = z.object({
  type: z.literal("choices"),
  ...graphicBase,
  question: z.string().optional(),
  options: z
    .array(
      z.object({
        /** The letter on the badge: "A", "B", "C". */
        key: z.string().min(1).max(3),
        text: z.string().min(1),
        at: localFrame.default(0),
        /** Badge colour (default: yellow, cyan, pink, green in turn). */
        color: z.string().optional(),
      }),
    )
    .min(1)
    .max(5),
  /** Top of the question and bottom of the last card in px (defaults 290 and 1160, clear of the caption band). */
  top: z.number().optional(),
  bottom: z.number().optional(),
  /** Option text size in px (default 58); shrinks, never below 56 unless nothing else fits, to fit the block. */
  fontSize: z.number().positive().optional(),
  /** Font for the letter badges (default Bangers). */
  keyFont: z.string().optional(),
});

/** An opaque replacement for type baked into supplied footage. Only the glyphs animate. */
const TranslationOverlay = z.object({
  type: z.literal("translation"),
  ...graphicBase,
  x: z.number(), y: z.number(),
  width: z.number().positive(), height: z.number().positive(),
  words: z.array(z.object({ text: z.string().min(1), at: localFrame })).min(1),
  detail: z.string().min(1).optional(),
  accent: z.string().optional(),
  fontSize: z.number().positive(),
});
export type TranslationOverlay = z.infer<typeof TranslationOverlay>;
export const Overlay = z.discriminatedUnion("type", [BidOverlay, TextOverlay, TagOverlay, ScoreBugOverlay, ChipOverlay, StepsOverlay, ChoicesOverlay, TranslationOverlay]);
export type Overlay = z.infer<typeof Overlay>;
export type BidOverlay = z.infer<typeof BidOverlay>;
export type TextOverlay = z.infer<typeof TextOverlay>;
export type TagOverlay = z.infer<typeof TagOverlay>;
export type ScoreBugOverlay = z.infer<typeof ScoreBugOverlay>;
export type ChipOverlay = z.infer<typeof ChipOverlay>;
export type StepsOverlay = z.infer<typeof StepsOverlay>;
export type ChoicesOverlay = z.infer<typeof ChoicesOverlay>;

/** A sound effect. `src` is a file in the reel folder, or `builtin:<name>` for one from @remotion/sfx. */
export const Sfx = z.object({
  src: z.string().min(1),
  /** Global frame the sound starts on. */
  at: z.number().int().min(0),
  volume: z.number().min(0).max(2).optional(),
  /** Left out of the render when its file is not there: a sound only the generated set (`reel sfx`) has. */
  optional: z.boolean().optional(),
});
export type Sfx = z.infer<typeof Sfx>;

export const CaptionStyle = z.object({
  style: z.enum(["kinetic", "subtitle", "none"]),
  emphasisColor: z.string(),
  wordsPerGroup: z.number().int().min(1).max(8),
  /**
   * Vertical centre of the caption block in px. The block is always kept inside the safe zone:
   * it shrinks to fit `maxLines` and is pushed up if its bottom edge would cross SAFE.y1.
   */
  y: z.number(),
  fontSize: z.number().positive(),
  /** A font the compositor has loaded (see src/compositor/fonts.ts). */
  font: z.string(),
  maxLines: z.number().int().min(1).max(3),
});
export type CaptionStyle = z.infer<typeof CaptionStyle>;

export const DEFAULT_CAPTION: CaptionStyle = {
  style: "kinetic",
  emphasisColor: "#FFD23F",
  wordsPerGroup: 3,
  y: 1240,
  fontSize: 92,
  font: "Montserrat",
  maxLines: 2,
};

const audioAndText = {
  vo: z.string().optional(),
  voVolume: z.number().min(0).max(2).optional(),
  /** Global frame the voice-over file starts on (a silent intro beat pushes it later). Default 0. */
  voStartFrame: z.number().int().min(0).optional(),
  music: z.string().optional(),
  musicVolume: z.number().min(0).max(2).optional(),
  /** Duck music to this fraction of musicVolume while VO words are playing. */
  musicDuck: z.number().min(0).max(1).optional(),
  sfx: z.array(Sfx).optional(),
  caption: CaptionStyle.partial().optional(),
  /** Words always shown in the emphasis colour. Compared with normalizeWord, so case and punctuation don't matter. */
  emphasis: z.array(z.string()).optional(),
  /** Elements drawn above the shots and below the captions. */
  overlays: z.array(Overlay).optional(),
};

/** What the Remotion composition receives. Caption words are on the global timeline. */
export const EditProps = z.object({
  shots: z.array(Shot).min(1),
  captions: z.array(Word).optional(),
  ...audioAndText,
});
export type EditProps = z.infer<typeof EditProps>;

/** reels/<slug>/edit.json. */
export const EditFile = z
  .object({
    shots: z.array(ShotOnDisk).min(1),
    /** Path to a captions JSON file (usually "audio/captions.json"), or the words inline. */
    captions: z.union([z.string().min(1), z.array(Word)]).optional(),
    ...audioAndText,
  })
  .superRefine((edit, ctx) => {
    edit.shots.forEach((shot, i) => {
      if (shot.frames === undefined && shot.beat === undefined) {
        ctx.addIssue({ code: "custom", path: ["shots", i], message: "a shot needs `frames` or `beat`" });
      }
    });
  });
export type EditFile = z.infer<typeof EditFile>;

export const totalFrames = (shots: ReadonlyArray<{ frames: number }>): number => shots.reduce((n, s) => n + s.frames, 0);
