import * as T from "three";
import { group, mesh, plane, box, rod, beam, bake, texture, lettering, halo, pool, rand, boards, mat, PI } from "./kit";
const navy = "#092634",
  mint = "#77b7ab",
  saffron = "#ffc052",
  scarlet = "#ed4b2d";

function bicycle(g, x, z, colour) {
  const b = group(g, x, 0.349, z);
  for (const xx of [-0.57, 0.57]) {
    const rim = mesh(b, new T.TorusGeometry(0.35, 0.03, 8, 36), navy, xx, 0, 0);
    mesh(b, new T.TorusGeometry(0.324, 0.009, 5, 32), mint, xx, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 8,
        d = 0.316 * Math.cos(a),
        e = 0.316 * Math.sin(a);
      rod(b, mint, [xx - d, -e, 0], [xx + d, e, 0], 0.004, 4);
    }
  }
  for (const [a, d] of [
    [
      [-0.57, 0],
      [-0.2, 0.54],
    ],
    [
      [-0.57, 0],
      [0, 0.01],
    ],
    [
      [0, 0.01],
      [-0.224, 0.65],
    ],
    [
      [0, 0.01],
      [0.388, 0.47],
    ],
    [
      [-0.2, 0.54],
      [0.39, 0.51],
    ],
    [
      [0.57, 0],
      [0.32, 0.68],
    ],
  ]) {
    rod(b, colour, [...a, 0.041], [...d, 0.041], 0.028);
  }
  rod(b, navy, [0.32, 0.64, 0.04], [0.32, 0.82, 0.04], 0.021);
  rod(b, navy, [0.32, 0.82, -0.24], [0.32, 0.82, 0.27], 0.026);
  box(b, navy, -0.22, 0.665, 0.038, 0.268, 0.086, 0.185, 0.04);
  box(b, "#9b4b1f", 0.594, 0.59, 0.041, 0.396, 0.27, 0.374, 0.038);
  for (let i = 0; i < 4; i++) box(b, saffron, 0.594, 0.51 + i * 0.055, 0.041, 0.401, 0.013, 0.38);
  pool(b, 0, -0.339, 0.02, 2.4, 0.74, 0.57);
}
function plant(g, x, z, j) {
  const pot = group(g, x, 0, z);
  mesh(pot, new T.CylinderGeometry(0.358, 0.276, 0.62, 14), "#bc4625", 0, 0.32, 0);
  mesh(pot, new T.CylinderGeometry(0.385, 0.39, 0.09, 14), "#ffbc63", 0, 0.596, 0);
  mesh(pot, new T.CylinderGeometry(0.329, 0.329, 0.065, 14), "#412936", 0, 0.619, 0);
  for (let i = 0; i < 17; i++) {
    const h = 0.68 + 0.78 * rand(j + i * 4),
      a = i * 2.39;
    const v = group(pot, 0, 0.62, 0);
    v.rotation.y = a;
    v.rotation.z = 0.87 * rand(i + j);
    const o = mesh(v, new T.SphereGeometry(1, 7, 9), ["#154441", "#277664", "#79a948", "#387866"][i % 4], 0, h * 0.47, 0);
    o.scale.set(0.117, h / 2, 0.055);
  }
  pool(g, x, 0.023, z, 1.8, 1.82, 0.74);
}
export function arcade(parent) {
  const g = group(parent),
    stone = boards("pavers");
  stone.repeat.set(18, 3);
  box(g, mat("#fff6de", { map: stone }), 0, -0.086, 0, 56.2, 0.17, 10.36);
  const lights = new T.MeshBasicMaterial({ color: "#fff1bc" });
  for (const s of [-1, 1]) {
    const side = group(g);
    side.rotation.y = s === 1 ? 0 : PI;
    for (let rail of [1.19, 3.54]) {
      box(side, navy, 0, 0.003, rail, 56, 0.009, 0.112);
      box(side, "#bdbeb1", 0, 0.011, rail, 56, 0.011, 0.068);
    }
    for (let j = -4; j <= 4; j++) {
      const x = j * 5.2;
      const pane = texture(384, 480, (c, w, h) => {
        let grd = c.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, "#1b4755");
        grd.addColorStop(0.46, "#598388");
        grd.addColorStop(0.47, "#ec8832");
        grd.addColorStop(1, "#231d30");
        c.fillStyle = grd;
        c.fillRect(0, 0, w, h);
        for (let k = 0; k < 8; k++) {
          c.fillStyle = "#192837";
          c.fillRect(k * 52, 370 - rand(j + k) * 17, 10, 140);
          c.fillRect(k * 52, 367, 50, 8);
          c.fillStyle = "#ffd479";
          c.fillRect(k * 52 + 12, 360, 7, 7);
        }
        c.fillStyle = "#fff4c946";
        for (let i = 0; i < 3; i++) c.fill(new Path2D("M" + (112 * i + 42) + " 0h44l-166 480h-44Z"));
      });
      plane(side, new T.MeshBasicMaterial({ map: pane }), x, 2.608, 5.726, 4.118, 5.165, PI);
      for (let k = -2; k <= 2; k++) box(side, navy, x + k * 0.953, 2.59, 5.62, 0.078, 5.25, 0.126);
      for (let y of [0.15, 3.07, 4.21]) box(side, navy, x, y, 5.62, 4.02, 0.108, 0.103);
      for (let k of [-1, 1]) {
        rod(side, navy, [x + k, 4.14, 5.456], [x + k, 3.76, 5.456], 0.018);
        rod(side, lights, [x + k, 3.66, 5.456], [x + k, 3.76, 5.456], 0.17);
        halo(side, x + k, 3.62, 5.33, 1.08);
      }
      const label = ["CAFÉ", "FILM", "MARKT", "DE HALLEN", "CAFÉ"][Math.abs(j + 3) % 5];
      lettering(side, label, x, 2.668, 5.53, 2.76, 0.54, "#ffe9b8", navy, PI);
      if (Math.abs(j) < 4) plant(side, x - 2.6, 4.75, j + 5 * s);
      if (Math.abs(j) < 3) bicycle(side, x + 0.49, 4.68, j % 2 ? scarlet : mint);
      for (let k = -2; k <= 2; k++) {
        const top = 5.32 + Math.abs(k) * 0.05;
        box(side, k % 2 ? "#fbd99a" : scarlet, x + k * 0.711, top - 0.69, 5.02, 0.711, 0.074, 1.139).rotation.x = -0.19;
        box(side, k % 2 ? "#fbd99a" : scarlet, x + k * 0.711, 4.44, 4.49, 0.711, 0.261, 0.067);
      }
    }
  }
  bake(g);
  g.visible = false;
  return g;
}
