import { Config } from "@remotion/cli/config";

// Remotion's own output is the delivery video stream: H.264, yuv420p, limited range, BT.709 tagged and
// converted (Remotion 4 defaults to BT.601 otherwise). Frames are captured losslessly so this is the only lossy step.
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setCrf(16);
const quiet = process.env.REEL_LOW_LOAD === "1";
Config.setX264Preset(quiet ? "veryfast" : "slow");
Config.setConcurrency(quiet ? 1 : 4);
if (quiet) {
  Config.setDisallowParallelEncoding(true);
  Config.overrideFfmpegCommand(({ args }) => [...args.slice(0, -1), "-threads", "1", args.at(-1)!]);
}
