import type { Place } from "./place";
import { local, range, drifting } from "./place";
import { calendar } from "./chelle-calendar";
import { family } from "./chelle-table";
import { celebration, epic } from "./chelle-fire";

export const chelle: Place = {
  sky(p) {
    p.box(-560, -990, 1120, 1980, "#261126");
  },
  distance() {},
  draw(p, f) {
    const { id, u } = f;
    if (id === "epic" || id === "feast") epic(p, f);
    else if (id === "sadeh") celebration(p, f);
    else if (!["big", "back", "nights"].includes(id)) family(p, f);
    if (["count", "big", "sadeh", "back", "little", "nights", "finish"].includes(id)) calendar(p, f);
    if (id === "little" || id === "epic") {
      p.fade(0.58 * (1 - Math.min(1, u * 16)), () => local(p, f, () => p.box(-560, -980, 1120, 1960, "#ffd571e6")));
    }
  },
  atmosphere(p, f) {
    if (f.id === "sadeh") drifting(p, f, true, 0.53 * range(f.u, 0.27, 0.39, 0.86, 0.988));
    else if (["hook", "table", "finish"].includes(f.id)) drifting(p, f, false, 0.15);
  },
};
