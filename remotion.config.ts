import { Config } from "@remotion/cli/config";

// Remotion's own output is the delivery video stream: H.264, yuv420p, limited range, BT.709 tagged and
// converted (Remotion 4 defaults to BT.601 otherwise). Frames are captured losslessly so this is the only lossy step.
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setCrf(16);
Config.setX264Preset("slow");
Config.setConcurrency(4);
