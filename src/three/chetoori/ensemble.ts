import { Pen, ink, gold } from "./pen";
import { paintActor, type Actor } from "./cast";
import { frac, rand } from "./math";
const { sin, cos, abs } = Math;
export function sam(
  p: Pen,
  t: number,
  x: number,
  y: number,
  size: number,
  move: Actor["move"] = "idle",
  flip = false,
  look = 0,
  wind = 0,
  hands?: Actor["hands"],
) {
  p.oval(x, y, 32 * size, 4 * size, "#180d265c");
  p.group(
    x,
    y,
    0,
    flip ? -size : size,
    () => paintActor(p, t, { kind: "sami", x, y, move, look, wind, flip, hands }),
    size,
  );
}
export function noghl(
  p: Pen,
  t: number,
  x: number,
  y: number,
  size = 1,
  move: Actor["move"] = "idle",
  flip = false,
  look = 0,
) {
  p.oval(x, y, 22 * size, 3.8 * size, "#180d2664");
  p.group(x, y, 0, flip ? -size : size, () => paintActor(p, t, { kind: "noghl", x, y, move, look, flip }), size);
}
const costumes = {
  post: ["#24436c", "#547f9a", "#3e2630", "#e58854"],
  fruiter: ["#99332a", "#df7740", "#46242a", "#f2aa66"],
  gramps: ["#633d31", "#b37547", "#f6e5cb", "#df9262"],
  grandma: ["#602d4c", "#9f4559", "#f6dec0", "#ea9e69"],
  groom: ["#20314b", "#374d62", "#311e35", "#f2ac75"],
  bride: ["#d0b699", "#fff6d8", "#69343a", "#f9b37e"],
  boss: ["#512d46", "#883f60", "#381f26", "#d97b49"],
  maid: ["#18504f", "#297570", "#3d2131", "#faaf73"],
};
type Role = keyof typeof costumes;
type Gesture = "smile" | "walk" | "hand" | "wave" | "clap" | "read" | "worry" | "idle" | "tea";
// A jointed side-view cast. Toe lift happens only on the recovery half of a step.
export function player(
  p: Pen,
  t: number,
  role: Role,
  x: number,
  y: number,
  size: number,
  act: Gesture = "idle",
  flip = false,
  look = 0,
  // Far and near grip points in world coordinates, for actors holding a prop.
  grips?: [[number, number], [number, number]],
  winter = false,
) {
  const [coat, light, hair, skin] = costumes[role];
  const phase = t * 9 + role.length,
    walk = act === "walk",
    lady = ["grandma", "maid", "bride"].includes(role),
    round = role === "boss",
    old = role === "grandma" || role === "gramps";
  const shoulder = 112 + (walk ? 3 * abs(sin(phase)) : sin(t * 3) * 1.3);
  const smile = act === "smile" || act === "clap";
  p.oval(x, y, 32 * size, 4 * size, "#180d2666");
  p.group(
    x,
    y,
    0,
    flip ? -size : size,
    () => {
      const segment = (x: number, y: number, X: number, Y: number, w: number, c: string, h: string) => {
        p.line(x, y, X, Y, ink, w + 3);
        p.line(x, y, X, Y, c, w);
        p.line(x, y + 2, X, Y + 2, h, w * 0.55);
      };
      for (const side of [1, -1]) {
        const fx = side * (11 + (walk ? 25 * sin(phase) : 0)),
          fy = 8 + (walk ? 17 * Math.max(0, side * cos(phase)) : 0);
        const k = side * 9 + (walk ? 19 * side * sin(phase + 0.6) : 3),
          kn = walk && side * cos(phase) > 0 ? 45 : 37;
        segment(side * 8, shoulder - 54, k, kn, 18, "#203043", "#405062");
        segment(k, kn, fx, fy, 14, "#192839", "#384251");
        p.path(`M${fx - 8} ${fy + 2}q7 3 19 -1l6 -5q0 -4 -26 -3Z`, "#482431", ink, 2);
        p.line(fx - 8, fy - 6, fx + 14, fy - 6, "#d18b53", 1.3);
      }
      p.group(0, shoulder, walk ? -0.064 : 0.016 * sin(t * 3), 1, () => {
        const arm = (side: number) => {
          if (grips) {
            const [gx, gy] = grips[side === 1 ? 0 : 1];
            // Transform the grip back into shoulder space before bending the elbow.
            const theta = walk ? -0.064 : 0.016 * sin(t * 3);
            const dx = (gx - x) / (flip ? -size : size);
            const dy = (gy - y) / size - shoulder;
            const tx = cos(theta) * dx + sin(theta) * dy;
            const ty = cos(theta) * dy - sin(theta) * dx;
            const sx = side * 12;
            const d = Math.max(0.1, Math.hypot(tx - sx, ty));
            const bend = Math.sqrt(Math.max(0, 27 ** 2 - d ** 2 / 4));
            const phone = role === "fruiter" && side < 0 && ty > 0;
            const ex = (sx + tx) / 2 + ((phone ? -1 : 1) * bend * ty) / d;
            const ey = ty / 2 - ((phone ? -1 : 1) * bend * (tx - sx)) / d;
            segment(sx, 0, ex, ey, 15, coat, light);
            segment(ex, ey, tx, ty, 12, coat, light);
            p.oval(tx, ty, 7.3, 7.6, skin, ink, 1.4);
            return;
          }
          const clap = act === "clap",
            wave = act === "wave" && side < 0;
          const a = walk
            ? -1.49 + side * 0.65 * sin(phase)
            : clap
              ? -0.53 + side * 0.08
              : wave
                ? 0.4
                : act === "hand" || act === "tea"
                  ? -0.48
                  : act === "read"
                    ? -0.78
                    : -1.6;
          const b = walk
            ? a + 0.44
            : clap
              ? 1.12 + side * 0.38 * (1 + sin(11 * t)) * 0.5
              : wave
                ? 1.46 + 0.47 * sin(8 * t)
                : act === "hand"
                  ? 0.2
                  : act === "tea"
                    ? 0.73
                    : act === "read"
                      ? 1.11
                      : -1.18;
          const sx = side * (clap ? 5 : 14),
            X = sx + cos(a) * 27,
            Y = sin(a) * 27 - 2,
            xx = X + cos(b) * 26,
            yy = Y + sin(b) * 26;
          segment(sx, 0, X, Y, 15, coat, light);
          segment(X, Y, xx, yy, 12, coat, light);
          p.oval(xx, yy, 6.8, 7.8, skin, ink, 1.3);
          if (act === "tea" && side < 0) {
            p.path(`M${xx - 3} ${yy + 3}l2 14h13l-2 -15Z`, "#df8345", "#ffebb1", 1.5);
            p.oval(xx + 4, yy, 15, 2, "#f9d998", ink, 1);
          }
        };
        arm(1);
        const r = round ? 36 : lady ? 31 : 23;
        p.path(
          `M-18 6Q-25 0 ${-r} ${lady ? -91 : -58} Q0 ${lady ? -97 : -65} ${r} ${lady ? -92 : -58}Q${r + 1} 4 14 8Z`,
          p.h(-21, 24, coat, light, coat),
          ink,
          2,
        );
        p.path("M-8 9 L6 -26 L15 8Z", "#ffe2a6", ink, 1);
        for (let i = 0; i < 3; i++) p.oval(7, -32 - i * 10, 1.9, 1.9, gold);
        if (lady) {
          p.line(-27, -84, 26, -84, gold, 2);
          for (let i = -2; i < 3; i++) p.star(i * 9, -78, 2.4, gold);
        }
        if (role === "fruiter") {
          p.path(
            "M-17 8L-26 -45L-4 -46L-1 -15L8 -34L13 -12L16 -47L24 -44L18 8Z",
            p.h(-22, 22, "#0a3846", "#107071", "#163747"),
            ink,
            1.3,
          );
          p.path("M-19 4L-8 -16L-12 -39M18 5L13 -8", null, gold, 2);
          for (let j = 0; j < 4; j++) p.star(-18, -12 - j * 8, 3.8, gold, 6);
          p.box(-25, -53, 51, 11, "#77302d", 3, ink);
          for (let i = -3; i < 4; i++) p.star(i * 6.6, -47, 2.7, "#ffbe5a", 4);
        }
        if (winter) {
          const wool = lady ? "#c7353f" : "#088580";
          p.path("M-16 13Q-7 -1 20 9L24 -4Q7 -12 -22 1Z", wool, ink, 1.7);
          p.path("M-17 1Q-18 -14 -29 -33L-15 -39Q-8 -28 -5 0Z", wool, ink, 1.3);
          for (let i = 0; i < 4; i++) p.star(-12 - i * 2, -8 - i * 8, 3.3, gold, 4);
          p.line(-19, 4, 20, 1, "#e5af55", 1.9);
          for (const d of [-1, 1]) p.line(d * 19, -15, d * 22, -46, "#ffe4a3", 2);
        }
        if (role === "post") {
          p.line(15, 4, -21, -48, "#633232", 6);
          p.box(-35, -62, 28, 26, "#b35b2d", 4, ink);
          p.box(-32, -52, 22, 10, "#ed9846", 2, ink);
        }
        p.group(0, 30, look * 0.22 + 0.04 * sin(t * 3.1), 1, () => {
          p.oval(-3, 4, 26, 28, hair, ink);
          if (lady)
            p.path(
              "M-23 13Q-26 46 12 30Q28 24 24 2L19 -15L28 -38Q-17 -48 -30 -27Z",
              role === "grandma" ? "#ffd895" : light,
              ink,
              2,
            );
          p.oval(3, 0, 21, 24, p.grad(-5, -19, 12, 20, "#c76d4b", skin, "#ffd495"), ink, 1.5);
          p.oval(-17, -2, 6, 7, skin, ink, 1.3);
          p.path("M-20 1Q-26 19 -12 23Q12 33 23 16Q12 9 2 17Q-5 7 -14 10L-15 0Z", hair);
          if (!winter && (role === "post" || role === "boss")) {
            p.path("M-24 13Q-47 34 -9 36Q30 39 22 17Z", light, ink, 2);
            p.box(-23, 12, 47, 8, coat, 2, ink);
            p.path("M6 13L39 13Q32 6 6 8Z", ink);
            p.star(7, 22, 5, gold, 6);
          }
          if (role === "fruiter") {
            p.path(
              "M-26 15L-28 26Q-28 45 4 43Q26 43 26 23L23 13Z",
              p.v(12, 48, "#352032", "#623f46", "#835b4d"),
              ink,
              1.9,
            );
            p.path("M-31 16Q-15 28 27 21L28 12Q-4 18 -25 6Z", "#f6d69d", ink, 1.7);
            p.path("M-28 17Q-13 25 25 18", null, "#15807b", 3.1);
            for (let j = -3; j <= 3; j++) p.star(j * 7.1, 17.5 - j * j * 0.34 + j * 0.65, 2.2, "#a84437", 4);
            p.oval(-23, 13, 6, 6, gold, ink, 1);
            p.star(-23, 13, 4, "#9d362c", 6);
          }
          if (role === "gramps") {
            p.path("M-27 19 Q-27 45 4 38Q21 39 25 21Z", "#845135", ink);
            p.line(-24, 17, 25, 19, "#bd7840", 5);
          }
          if (winter && !lady) {
            p.path("M-25 16L-25 28Q-23 42 -3 42Q22 42 23 25V16Z", "#533343", ink, 1.6);
            p.box(-26, 12, 51, 10, "#874534", 3, ink);
            for (let j = -3; j <= 3; j++) p.star(j * 7.4, 17, 3.4, gold, 4);
          }
          if (!winter && role === "bride")
            for (let i = -2; i <= 2; i++) {
              p.star(i * 9, 23 + 5 * cos(i), 7, "#ffefcc", 6);
              p.oval(i * 9, 23 + 5 * cos(i), 2, 2, gold);
            }
          const blink = abs(frac(t * 0.31 + rand(role.length)) - 0.5) < 0.023;
          for (const a of [1, 17]) {
            if (!smile && !blink) {
              p.oval(a, 2, 6.6, 7.6, "#fffbef", ink, 1);
              p.oval(a + 2, 2 + look * 2, 3.5, 4.7, ink);
              p.oval(a + 3, 4 + look * 2, 1.2, 1.2, "white");
            } else p.path(`M${a - 4} 0 q5 4 9 0`, null, ink, 2);
            p.path(`M${a - 5} 12q5 ${act === "worry" ? 6 : 3} 10 1`, null, hair, 2.3);
            if (old) p.oval(a, 1, 8.5, 9, "#ecfbff19", "#5e382d", 1.4);
          }
          p.oval(12, -5, 5, 4, "#e88851", "#bb5640", 1);
          if (act === "worry") p.oval(9, -15, 3.8, 4, ink);
          else p.path("M5 -15Q10 -19 16 -14", null, ink, 1.6);
          if (!lady && role !== "groom")
            p.path("M10 -9Q0 -4 -5 -12Q6 -16 11 -12Q18 -16 23 -10Q16 -6 10 -9Z", hair, ink, 1);
          if (role === "fruiter")
            p.path(
              "M10 -9Q6 -8 -2 -12Q-7 -14 -12 -9Q-11 -19 0 -16L10 -12Q23 -19 29 -9Q25 -12 21 -10Q15 -7 10 -9Z",
              hair,
              ink,
              1.1,
            );
          if (role === "gramps") p.path("M-13 -6Q-5 -23 5 -19Q14 -21 19 -15Q14 -38 1 -31Q-15 -27 -13 -6", hair, ink, 1);
        });
        arm(-1);
      });
    },
    size,
  );
}
export function crowd(p: Pen, t: number, x: number, y: number, k: number, counts: number) {
  for (let j = 0; j < counts; j++)
    player(
      p,
      t + j * 0.39,
      (["boss", "maid", "groom", "bride", "gramps"] as const)[j % 5],
      x + k * j * 63,
      y,
      k * (0.92 + 0.19 * rand(j)),
      "clap",
      true,
    );
}
