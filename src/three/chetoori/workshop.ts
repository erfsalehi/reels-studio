import type { SetDraw } from "./stage";
import { cypress, tiles, masonry } from "./town";
import { gold, ink } from "./pen";
import { drawItems } from "./workshop-items";

// An open courtyard for new stories, title pickups and character rehearsals.
export const workshop: SetDraw = (p, f) => {
  cypress(p, -248, 0, 264);
  cypress(p, 231, 0, 224);
  masonry(p, -260, -34, 520, 34);
  tiles(p, -265, -17, 530, 16);
  p.line(-204, 0, -204, 232, ink, 6);
  p.line(198, 0, 198, 231, ink, 6);
  p.path("M-204 232 Q0 138 198 231", null, ink, 2);
  for (let i = 0; i < 15; i++) {
    const x = -185 + i * 26.4,
      y = 184 + x * x * 0.00114;
    p.group(x, y, 0.19 * Math.sin(f.t * 3 + i), 1, () => {
      p.poly(
        [
          [-10, 0],
          [11, 0],
          [1, -28],
        ],
        ["#d83428", gold, "#108b8d"][i % 3],
        ink,
        1.3,
      );
      p.star(0, -8, 4, "#ffeab1", 6);
    });
  }
  drawItems(p, f);
};
