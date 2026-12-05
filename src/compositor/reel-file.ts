import { staticFile } from "remotion";

/** Everything for a reel is served from public/reel, a link to reels/<slug> made by `node reel.mjs render`. */
export const reelFile = (p: string) => staticFile(`reel/${p.replace(/^[/\\]+/, "").replace(/\\/g, "/")}`);
