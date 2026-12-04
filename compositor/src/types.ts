export type Word = { text: string; start: number; end: number };

type ShotBase = {
  /** Length of the shot in frames (30 fps). */
  frames: number;
  /** Slow push-in over the shot: 1 = none, 1.08 = 8% zoom. Default 1. */
  zoom?: number;
  /** Quick scale "punch" on the first frames for an impact cut. */
  punch?: boolean;
};

export type Shot =
  | (ShotBase & { type: "frames"; src: string; startNumber?: number; digits?: number })
  | (ShotBase & { type: "video"; src: string; trimStartFrames?: number })
  | (ShotBase & { type: "image"; src: string })
  | (ShotBase & { type: "color"; color: string; text?: string; textColor?: string })
  | LayersShot;

/** Camera framing on the 1080x1920 stage: the stage point (x, y) is centred, magnified by scale. */
export type CameraKey = { x: number; y: number; scale: number };

/**
 * A cut-out layer placed on the stage by its bottom-centre (x, y) at a given height in px.
 * `to` animates position/height over `moveFrames` (default: the whole shot).
 */
export type StageLayer =
  | {
      kind?: "image";
      src: string;
      x: number;
      y: number;
      height: number;
      to?: { x?: number; y?: number; height?: number };
      moveFrames?: number;
      /** walk = step bob + rock (stepFrames per step, default 15); idle = breathing; sway = gentle rock */
      motion?: "walk" | "idle" | "sway" | "none";
      stepFrames?: number;
      /** Width in px of a soft contact shadow under the feet (0/absent = none). */
      shadow?: number;
      /** Shot-local frames where the layer does a quick squash-and-stretch bounce. */
      pops?: number[];
      /** Rotate about the feet by deg starting at shot-local frame `at`. */
      lean?: { at: number; deg: number };
      flip?: boolean;
      /** CSS brightness multiplier, e.g. 0.85 to push a layer back so the subject carries the frame. */
      brightness?: number;
    }
  | { kind: "label"; text: string; x: number; y: number; at: number; color?: string; fontSize?: number };

export type LayersShot = ShotBase & {
  type: "layers";
  /** Background plate, covers the 1080x1920 stage. */
  bg: string;
  camera?: { from: CameraKey; to?: CameraKey };
  layers: StageLayer[];
};

export type BidOverlay = {
  type: "bid";
  /** Global frame the overlay appears, and how long it stays. */
  from: number;
  frames: number;
  label?: string;
  value: number;
  fromValue?: number;
  countFrames?: number;
  /** Frames at the end of `frames` used to pop the counter out (default 0 = cut). */
  exitFrames?: number;
  x?: number;
  y?: number;
};

export type Overlay = BidOverlay;

export type CaptionStyle = {
  style: "kinetic" | "subtitle" | "none";
  emphasisColor: string;
  wordsPerGroup: number;
  /** Vertical centre of the caption block in px (safe zone is 250–1420). */
  y: number;
  fontSize: number;
};

export type EditProps = {
  shots: Shot[];
  vo?: string;
  voVolume?: number;
  music?: string;
  musicVolume?: number;
  /** Duck music to this fraction of musicVolume while VO words are playing. */
  musicDuck?: number;
  captions?: Word[];
  caption?: Partial<CaptionStyle>;
  /** Words (lower-case, no punctuation) shown in the emphasis colour. */
  emphasis?: string[];
  /** HUD elements drawn above the shots and below the captions (global frame timing). */
  overlays?: Overlay[];
};

export const DEFAULT_CAPTION: CaptionStyle = {
  style: "kinetic",
  emphasisColor: "#FFD23F",
  wordsPerGroup: 3,
  y: 1240,
  fontSize: 92,
};
