import { cabGlass, wings } from "./print";
import * as T from "three";
import { PI, rod, box, mat, group, bake, plane, texture, pool, halo, lettering, mesh, boards, beam } from "./kit";
const ink = "#152835",
  cream = "#ffedc1",
  deep = "#092b5d",
  frame = "#30232a",
  metal = "#53606a",
  timber = "#994219";
export function tram(parent, print = false) {
  const root = group(parent),
    body = group(root),
    wheels = [];
  const brass = mat("#e5a749", { specular: 0xffe6a3, shininess: 22 }),
    blue = mat("#0d57b1", { specular: 0x536e9a });
  const glass = mat("#3c788a", {
    map: texture(256, 256, (c, w, h) => {
      let g = c.createLinearGradient(98, 0, 180, h);
      for (const [i, t] of [
        [0, "#2d4b68"],
        [0.46, "#69c2d2"],
        [0.47, "#24577b"],
        [1, "#0e213c"],
      ])
        g.addColorStop(i, t);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffedbe5c";
      for (let i = -1; i < 3; i++) {
        c.beginPath();
        c.moveTo(i * 120, 0);
        c.lineTo(i * 120 + 51, 0);
        c.lineTo(i * 120 - 60, h);
        c.lineTo(i * 120 - 111, h);
        c.fill();
      }
    }),
    color: "#ffffff",
    specular: 0x899799,
    shininess: 10,
  });
  const pane = (id, wide = false) => (print ? cabGlass(false, id, wide) : glass);
  const driver = print ? cabGlass(true) : glass;
  box(body, ink, 0, 0.76, 0, 1.96, 0.28, 7.85, 0.08);
  box(body, blue, 0, 1.33, 0, 2.18, 1.04, 7.9, 0.15);
  box(body, deep, 0, 0.895, 0, 2.23, 0.14, 7.86, 0.049);
  box(body, cream, 0, 1.862, 0, 2.219, 0.11, 7.925, 0.045);
  box(body, timber, 0, 2.465, 0, 2.12, 1.125, 7.74, 0.06);
  box(body, cream, 0, 3.101, 0, 2.25, 0.25, 7.94, 0.07);
  box(body, ink, 0, 3.239, 0, 2.468, 0.142, 8.24, 0.06);
  box(body, print ? "#568b9b" : "#b49f78", 0, 3.334, 0, 2.452, 0.17, 8.19, 0.08);
  box(body, "#75533c", 0, 3.487, 0, 1.48, 0.21, 5.79, 0.04);
  box(body, print ? "#ffe5ae" : "#cab18a", 0, 3.614, 0, 1.63, 0.081, 5.99, 0.04);
  for (let i = -7; i <= 7; i++) {
    box(body, "#76613e", 0, 3.431, i * 0.486, 2.27, 0.025, 0.042);
    if (Math.abs(i) <= 5) box(body, print ? "#946d51" : "#8e7349", 0, 3.658, i * 0.486, 1.577, 0.021, 0.027);
  }
  for (let s of [-1, 1]) {
    box(body, deep, 1.056 * s, 3.604, 0, 0.078, 0.405, 5.003);
    lettering(body, "A M S T E R D A M", 1.104 * s, 3.601, 0, 4.942, 0.39, "#fff0c7", "#0d3a6a", (s * PI) / 2);
    box(body, brass, 1.056 * s, 3.822, 0, 0.112, 0.038, 5.034);
    for (let dir of [-1, 1]) {
      const vent = group(body, s * 0.421, 3.673, dir * 2.013);
      box(vent, metal, 0, 0, 0, 0.387, 0.096, 0.972, 0.031);
      for (let j = -4; j <= 4; j++) box(vent, ink, 0, 0.049, j * 0.098, 0.332, 0.021, 0.046);
    }
    for (let k = 0; k < 8; k++) rod(body, brass, [s * 0.889, 1.078 + k * 0.089, 3.944], [s * 0.889, 1.078 + k * 0.089, 3.988], 0.016);
  }
  for (let s of [-1, 1]) {
    const end = group(body);
    if (print) wings(end);
    end.rotation.y = s === 1 ? 0 : PI;
    for (let i = -1; i <= 1; i++) {
      let x = i * 0.651;
      box(end, "#512919", x, 2.443, 3.878, 0.631, 1.059, 0.072, 0.036);
      box(end, brass, x, 2.447, 3.922, 0.587, 0.997, 0.035, 0.017);
      box(end, s === 1 && i === 0 ? driver : pane(s === 1 ? i : 4 + i), x, 2.445, 3.946, 0.552, 0.944, 0.027, 0.012);
      box(end, timber, x, 2.734, 3.966, 0.596, 0.039, 0.037);
    }
    for (const u of [-1, 1]) {
      rod(end, brass, [u * 1.014, 1.993, 3.895], [u * 1.014, 2.96, 3.895], 0.026);
      box(end, cream, u * 0.755, 1.349, 3.961, 0.035, 0.787, 0.018);
      rod(end, ink, [u * 0.69, 0.888, 3.91], [u * 0.69, 0.888, 4.104], 0.103);
      box(end, ink, u * 0.665, 0.86, 4.12, 0.584, 0.154, 0.16, 0.046);
    }
    box(end, ink, 0, 3.11, 4.118, 1.781, 0.334, 0.084, 0.03);
    lettering(end, "CENTRAAL STATION", 0, 3.11, 4.167, 1.709, 0.282, cream, "#0d2430");
    box(end, deep, 0, 3.658, 3.694, 0.51, 0.504, 0.23, 0.054);
    lettering(end, "4", 0, 3.667, 3.816, 0.404, 0.431, "#fffada", "#15496f");
    for (let y of [1.01, 1.759]) box(end, brass, 0, y, 3.962, 1.971, 0.026, 0.026);
    lettering(end, "144", 0, 1.62, 3.971, 0.65, 0.244, "#ffe398");
    for (const [z, d, c] of [
      [3.97, 0.2, ink],
      [4.048, 0.178, brass],
      [4.091, 0.139, new T.MeshBasicMaterial({ color: s > 0 ? "#fff8ca" : "#ff3120" })],
    ])
      rod(end, c, [0, 1.266, z], [0, 1.266, z + 0.063], d, 30);
    halo(end, 0, 1.266, 4.21, 0.94, s > 0 ? "#ffc471" : "#ff2c16", s > 0 ? 0.47 : 0.94);
    box(end, ink, 0, 0.604, 4.015, 1.87, 0.129, 0.15, 0.04);
    for (let k = -6; k <= 6; k++) rod(end, ink, [k * 0.136, 0.588, 4.044], [k * 0.127, 0.25, 4.288], 0.023);
    box(end, metal, 0, 0.26, 4.286, 1.807, 0.069, 0.094, 0.03);
    box(end, ink, 0, 0.717, 4.26, 0.27, 0.15, 0.54, 0.035);
    rod(end, brass, [0, 0.663, 4.46], [0, 0.816, 4.46], 0.064);
    // Two broad saloon windows with varnished timber surrounds.
    for (let i of [-1, 1]) {
      const z = i * 1.225;
      box(body, frame, 1.061 * s, 2.452, z, 0.069, 1.088, 2.398, 0.028);
      box(body, brass, 1.105 * s, 2.451, z, 0.036, 1.005, 2.285);
      box(body, pane(i + 10 * s, true), 1.132 * s, 2.45, z, 0.026, 0.944, 2.223);
      box(body, timber, 1.154 * s, 2.722, z, 0.056, 0.055, 2.28);
      for (let y of [1.034, 1.737]) box(body, brass, s * 1.104, y, z, 0.02, 0.025, 2.353);
      for (let off of [-1.17, 1.17]) box(body, brass, s * 1.104, 1.384, z + off, 0.02, 0.721, 0.025);
      for (let k = 0; k < 12; k++) box(body, "#29404a", s * 0.751, 3.499, z + (k - 5.5) * 0.198, 0.029, 0.116, 0.14);
      const v = i * 3.13;
      box(body, frame, 1.104 * s, 1.917, v, 0.064, 2.159, 1.19, 0.03);
      for (let u of [-1, 1]) {
        const f = v + u * 0.273;
        box(body, timber, 1.147 * s, 1.948, f, 0.04, 2.034, 0.51);
        box(body, pane(8 + i + u), 1.179 * s, 2.362, f, 0.025, 0.982, 0.404);
        box(body, "#662b13", 1.18 * s, 1.416, f, 0.024, 0.685, 0.364);
        rod(body, brass, [1.22 * s, 1.63, v + u * 0.486], [1.22 * s, 2.329, v + u * 0.486], 0.024);
      }
      for (let k = 0; k < 2; k++) box(body, ink, s * (1.105 + 0.071 * k), 0.8 - 0.195 * k, v, 0.282, 0.076, 1.21, 0.022);
    }
    lettering(body, "144", 1.132 * s, 1.394, 0, 0.753, 0.312, "#ffe8b1", "#0e437f", (s * PI) / 2);
    box(body, metal, s * 0.84, 0.55, 0, 0.22, 0.24, 4.46);
    for (let z of [-1.56, 1.56]) {
      let w = group(root, 0, 0.479, z);
      wheels.push(w);
      rod(w, ink, [0, 0, 0], [0.73 * s, 0, 0], 0.081);
      for (let [x0, x1, rad, col] of [
        [0.633, 0.795, 0.432, ink],
        [0.794, 0.822, 0.391, metal],
        [0.82, 0.83, 0.31, ink],
        [0.83, 0.863, 0.128, metal],
      ])
        rod(w, col, [s * x0, 0, 0], [s * x1, 0, 0], rad, 28);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        rod(w, metal, [s * 0.835, 0, 0], [s * 0.835, 0.328 * Math.cos(a), 0.328 * Math.sin(a)], 0.025);
      }
      box(body, ink, s * 0.94, 0.489, z, 0.19, 0.28, 0.284, 0.041);
      rod(body, brass, [s * 1.03, 0.49, z], [s * 1.054, 0.49, z], 0.086, 16);
    }
    for (let z of [-1, 1]) rod(body, ink, [0.439 * s, 3.712, 0.45 * z], [0.475 * s, 4.05, 1.104 * z], 0.034);
    rod(body, ink, [0.49 * s, 4.05, -1.104], [0.49 * s, 4.05, 1.104], 0.035);
    for (let z of [-1, 0, 1]) box(body, ink, s * 0.41, 3.695, z, 0.19, 0.139, 0.29);
  }
  for (let z of [-1.104, 1.104]) rod(body, metal, [-0.54, 4.05, z], [0.54, 4.05, z], 0.049);
  pool(root, 0, 0.051, 0, 3.8, 11.76, 0.97);
  pool(root, 0, 0.052, 0, 2.89, 8.71, 0.99);
  bake(body);
  wheels.forEach(bake);
  return { root, wheels };
}
export function cart(parent) {
  const root = group(parent),
    deck = group(root),
    wheels = [];
  const wood = boards("wood");
  wood.repeat.set(1, 3);
  box(deck, "#da7817", 0, -0.116, 0, 3.244, 0.216, 10.15, 0.048);
  plane(deck, mat("#fff", { map: wood }), 0, 0.002, 0, 3.003, 10.06, 0, -PI / 2);
  for (let s of [-1, 1]) {
    box(deck, ink, 1.475 * s, -0.235, 0, 0.15, 0.111, 10.114);
    box(deck, "#ffc348", 1.567 * s, 0.015, 0, 0.118, 0.043, 10.112);
    box(deck, metal, 0.718 * s, 0.022, 0, 0.089, 0.048, 10.16);
    for (let j = -15; j <= 15; j++) {
      let z = j * 0.32;
      box(deck, ink, s * 1.625, -0.122, z, 0.022, 0.18, 0.148).rotation.x = 0.42;
      box(deck, ink, 1.568 * s, 0.04, z, 0.135, 0.014, 0.134).rotation.y = 0.29;
      box(deck, ink, 0.718 * s, 0.01, z, 0.259, 0.017, 0.089);
    }
    if (s > 0)
      for (let j = -10; j <= 10; j++) {
        box(deck, "#342b28", 0, -0.222, j * 0.46, 2.89, 0.025, 0.026);
        for (let q of [-1, 1]) rod(deck, metal, [q * 0.79, -0.261, j * 0.46], [q * 0.79, -0.211, j * 0.46], 0.036, 6);
      }
    for (let v of [-1, 1]) {
      box(deck, metal, 1.153 * v, -0.323, s * 3.383, 0.294, 0.306, 0.174, 0.02);
      box(deck, ink, 1.153 * v, -0.247, s * 3.456, 0.705, 0.092, 0.218, 0.019);
      rod(deck, ink, [1.153 * v, -0.409, s * 3.381], [1.153 * v, -0.409, s * 3.61], 0.093, 20);
      const w = group(root, 1.153 * v, -0.409, 3.52 * s);
      wheels.push(w);
      for (let [d, rad, col] of [
        [0, 0.31, metal],
        [0.1, 0.263, ink],
        [0.144, 0.232, ink],
        [0.176, 0.126, metal],
        [0.216, 0.094, "#f8a839"],
      ])
        rod(w, col, [0, 0, s * d], [0, 0, s * (d + 0.048)], rad, 28);
      rod(w, ink, [0, 0, s * 0.269], [0, 0, s * 0.284], 0.064, 24);
      rod(w, "#e1b478", [0, 0, s * 0.282], [0, 0, s * 0.303], 0.046, 6);
      const lip = mesh(w, new T.TorusGeometry(0.271, 0.017, 8, 42), "#9d968d", 0, 0, 0.129 * s);
      for (let i = 0; i < 8; i++) {
        const dx = 0.18 * Math.sin((i * PI) / 4),
          dy = 0.18 * Math.cos((i * PI) / 4);
        rod(w, "#ffc471", [dx, dy, s * 0.198], [dx, dy, s * 0.241], 0.018, 6);
      }
      for (let i = 0; i < 8; i++)
        rod(w, metal, [0, 0, s * 0.211], [0.238 * Math.sin((i * PI) / 4), 0.238 * Math.cos((i * PI) / 4), s * 0.211], 0.028);
    }
  }
  bake(deck);
  wheels.forEach(bake);
  pool(root, 0, -0.785, 0, 5.61, 14.62, 0.93);
  return { root, wheels };
}
