import {registerRoot} from "remotion";
import {series} from "../../../src/three/chetoori/register";
import timing from "../timing.json";
import plan from "../plan.json";

registerRoot(series(timing, plan));
