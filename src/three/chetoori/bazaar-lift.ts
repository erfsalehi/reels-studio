import type { Place } from "./place";
import { pin, drifting } from "./place";
import { sky, distance, storefront, courtyard } from "./lift-town";
import { shop, cargo, heap } from "./lift-market";
import { gantry, winch, slings } from "./lift-rig";
import { lift, hoist, returning } from "./lift-motion";
import { customers } from "./lift-goats";
import { source, tank, irrigation } from "./lift-water";
import { ramp } from "./math";

export const bazaarLift: Place = {
  sky,
  distance,
  draw(p, f) {
    const m = lift(f);
    courtyard(p, f);
    storefront(p, f);
    gantry(p, f);
    p.fade(ramp(f.phase("spring"), 0.284, 0.407), () => source(p, f));
    irrigation(p, f);
    winch(p, f);
    slings(p, f, false);
    shop(p, f);
    cargo(p, f);
    tank(p, f);
    slings(p, f, true);
    heap(p, f);
    customers(p, f);
    pin(p, f, "basket", hoist.left, m.left + 42);
    pin(p, f, "pair", hoist.right, m.right + 33);
    pin(p, f, "spring", 366, 612);
    pin(p, f, "tank", 50, m.right + 49);
    if (returning(f)) pin(p, f, "garden", hoist.left, m.left + 38);
    else pin(p, f, "garden", 194, 26);
  },
  atmosphere(p, f) {
    drifting(p, f, false, 0.185);
  },
};
