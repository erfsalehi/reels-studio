import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root: two levels above this file (src/lib). */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

// Overridable so tests can work in a temp folder instead of the real reels/ and styles/.
let reelsRoot = process.env.REEL_REELS_DIR ? resolve(process.env.REEL_REELS_DIR) : join(ROOT, "reels");
let stylesRoot = process.env.REEL_STYLES_DIR ? resolve(process.env.REEL_STYLES_DIR) : join(ROOT, "styles");

export const reelsDir = (): string => reelsRoot;
export const setReelsDir = (dir: string): void => {
  reelsRoot = resolve(dir);
};
export const reelDir = (slug: string): string => join(reelsRoot, slug);

export const stylesDir = (): string => stylesRoot;
export const setStylesDir = (dir: string): void => {
  stylesRoot = resolve(dir);
};

export const logsDir = (): string => join(ROOT, "logs");
export const templatesDir = (): string => join(ROOT, "templates");
export const blenderLibDir = (): string => join(ROOT, "blender");
/** Remotion's public folder; `reel render` links public/reel to the reel being rendered. */
export const publicDir = (): string => join(ROOT, "public");
