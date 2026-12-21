import * as T from "three";
import { PI, rod, box, mat, group, bake, plane, texture, pool, halo, lettering, mesh, boards, beam, rand } from "./kit";
const iron = "#1d4745",
  sea = "#428071",
  brass = "#d08a40",
  black = "#102630",
  buff = "#fbe2ad",
  red = "#aa3b24";
export function depot(scene, print = false, cinema = false) {
  const walls = group(scene),
    floor = group(scene),
    roof = group(scene),
    decor = group(scene);
  const brick = boards("brick"),
    pavers = boards("pavers");
  pavers.repeat.set(10, 4);
  const bricks = (w, h) => {
    let b = brick.clone();
    b.repeat.set(w / 2.63, h / 2.1);
    return mat("#ffffff", { map: b, specular: 0x151218 });
  };
  const stone = mat("#fff6de", { map: pavers, specular: 0x242025 }),
    pier = bricks(1.1, 7.23),
    arch = bricks(4.2, 2);
  const lit = new T.MeshBasicMaterial({ color: "#fff4c9" }),
    lightGlass = new T.MeshBasicMaterial({ color: "#fce7ac" });
  const tile = texture(512, 512, (c) => {
    c.fillStyle = "#061d24";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        c.fillStyle = (
          print ? ["#fcbc5c", "#ffe098", "#ffebc1", "#ffb14f", "#fb8548"] : ["#a6ccc0", "#f4e3bf", "#84adab", "#ffd89e", "#4f7a7f"]
        )[Math.floor(rand(i + j * 8) * 5)];
        c.fillRect(i * 64 + 3, j * 85 + 3, 58, 79);
      }
  });
  const skylight = new T.MeshBasicMaterial({ map: tile, side: T.DoubleSide });
  box(floor, print ? "#364549" : "#605247", 0, -0.896, 0, 69, 0.19, 11.02);
  for (let s of [-1, 1]) {
    const side = group(walls);
    side.rotation.y = s === 1 ? 0 : PI;
    box(floor, stone, 0, -0.384, s * 15.13, 68, 0.76, 20.05);
    box(floor, iron, 0, -0.048, s * 5.168, 67, 0.088, 0.128);
    for (let k of [-1, 1]) {
      box(floor, black, 0, -0.763, k * 3.52, 68, 0.077, 0.19);
      box(floor, "#97acae", 0, -0.74, k * 3.52, 68, 0.05, 0.106);
    }
    for (let k = 0; k < 51; k++) {
      let x = (k - 25) * 1.3;
      box(floor, "#755343", x, -0.797, 0, 0.209, 0.072, 8.53);
      box(floor, "#dad0ab", x, 0.006, s * 5.313, 0.539, 0.013, 0.067);
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 5.2;
      for (let d of [-1, 1]) {
        box(floor, black, x + 0.718 * d, 0.006, s * 15.126, 0.165, 0.021, 20.04);
        box(floor, "#a2acac", x + 0.718 * d, 0.033, s * 15.126, 0.075, 0.026, 20.04);
      }
      const p = x - 2.6;
      box(side, pier, p, 3.664, 5.906, 1.088, 7.326, 1.13);
      box(side, "#434341", p, 0.396, 5.883, 1.216, 0.792, 1.29);
      for (let y of [0.8, 4.14, 4.43, 6.35, 7.18]) box(side, y > 4.2 ? buff : brass, p, y, 5.87, 1.21, 0.117, 1.37);
      box(side, arch, x, 6.347, 5.923, 4.119, 1.973, 0.883);
      box(side, iron, x, 5.332, 5.867, 4.293, 0.219, 0.747);
      box(side, sea, x, 5.322, 5.453, 4.31, 0.064, 0.126);
      for (let k = -1; k <= 1; k++) {
        const px = x + k * 1.292;
        plane(side, skylight, px, 6.372, 5.453, 1.148, 1.269, PI);
        box(side, iron, px, 5.686, 5.435, 1.27, 0.101, 0.12);
      }
      for (let d of [-1, 1]) {
        box(side, iron, x + 1.972 * d, 2.644, 5.515, 0.139, 5.286, 0.318);
        beam(side, iron, [x + 1.92 * d, 4.316, 5.472], [x + 1.002 * d, 5.295, 5.472], 0.123, 0.133);
        box(side, sea, x + 1.965 * d, 2.637, 5.335, 0.063, 5.273, 0.041);
        for (let q = 1; q <= 7; q++) box(side, brass, x + 1.965 * d, q * 0.641, 5.296, 0.033, 0.036, 0.053);
      }
      box(side, "#773826", p, 3.443, 5.304, 0.778, 0.82, 0.112);
      lettering(side, "" + (6 + i), p, 3.443, 5.233, 0.696, 0.717, "#143c40", "#f4deae", PI);
      if (Math.abs(i) < 4) pool(side, p, 0.013, 5.835, 3.32, 3.76);
      // Deep workshops behind the open bay doors.
      for (let z of [11.4, 17.1, 22.7]) {
        box(side, iron, p, 3.477, z, 0.257, 6.954, 0.296);
        box(side, iron, x, 6.176, z, 5.21, 0.266, 0.248);
        beam(side, iron, [p, 4.526, z], [x - 0.916, 6.19, z], 0.179);
      }
      box(side, pier, x, 3.68, 24.49, 5.19, 7.46, 0.236);
      plane(side, skylight, x, 4.651, 24.32, 3.735, 3.886, PI);
      if (Math.abs(i) < 4) {
        rod(side, black, [x, 6.053, 11.417], [x, 4.761, 11.417], 0.023);
        rod(side, lit, [x, 4.696, 11.417], [x, 4.791, 11.417], 0.236);
        halo(side, x, 4.66, 11.417, 1.89);
      }
      if (i !== -1 && i !== 1) {
        for (let j = 0; j < 5; j++) {
          let px = x + 1.544 - j * 0.723,
            height = 0.77 + rand(j + i * 7) * 1.91;
          box(side, j % 2 ? "#576561" : "#814827", px, height / 2, 13.07, 0.728, height, 1.83);
          box(side, "#241f1c", px, height - 0.211, 12.137, 0.71, 0.043, 0.049);
        }
      }
      if (Math.abs(i) < 4) {
        pool(side, x, 0.012, 8.52, 8.1, 8.35, 0.49);
        pool(side, x, 0.012, 14.4, 8.5, 9.3, 0.57);
      }
      const truss = group(roof, x - 2.6, 0, 0);
      for (let v of [-1, 1]) {
        beam(truss, iron, [0, 7.32, 6.125 * v], [0, 9.731, 0], 0.17, 0.179);
        for (let j = 0; j < 4; j++) {
          const z = 1.46 * j;
          beam(truss, sea, [0, 7.232, v * z], [0, 9.709 - (z + 0.73) * 0.394, v * (z + 0.73)], 0.067);
          beam(truss, iron, [0, 9.709 - (z + 0.73) * 0.394, v * (z + 0.73)], [0, 7.232, v * (z + 1.46)], 0.075);
          box(truss, iron, 0, 7.235, z * v, 0.111, 0.284, 0.295);
        }
      }
      box(truss, iron, 0, 7.26, 0, 0.19, 0.209, 12);
      for (let z of [-3.61, 3.61]) {
        rod(truss, iron, [0, 7.2, z], [0, 5.95, z], 0.025);
        const shade = mesh(truss, new T.CylinderGeometry(0.104, 0.358, 0.216, 16), iron, 0, 5.877, z);
        rod(truss, lit, [0, 5.738, z], [0, 5.79, z], 0.305);
        halo(truss, 0, 5.65, z, 2.05, "#ffc677", 0.54);
      }
      // Glazing casts only the shadows of its steel ribs.
      for (let d of [-1, 1]) {
        let m = plane(roof, skylight, x, 8.546, d * 2.983, 5.175, 6.421, 0, PI / 2 + d * 0.378);
        m.receiveShadow = false;
      }
    }
    for (let k = 0; k < 4; k++) box(roof, iron, 0, 9.61 - k * 0.618, s * 1.561 * k, 57, 0.086, 0.084);
    box(roof, iron, 0, 7.322, s * 5.61, 57, 0.153, 0.287);
    if (!cinema) box(walls, pier, s * 28.62, 3.85, 0, 0.85, 7.7, 12.46);
    if (!cinema) plane(walls, skylight, s * 28.153, 3.76, 0, 9.6, 6.59, (-s * PI) / 2);
  }
  // Hooked chains and enamel location board above the centre aisle.
  for (let x of [-7.8]) {
    const sign = group(print || cinema ? decor : roof, x, 5.961, 0);
    sign.rotation.y = x < 0 ? PI / 2 : -PI / 2;
    for (let d of [-1, 1]) rod(sign, black, [d * 1.407, 0, 0], [d * 1.407, 1.252, 0], 0.022);
    box(sign, black, 0, 0, 0, 3.731, 0.853, 0.11);
    lettering(sign, "DE HALLEN", 0, 0, 0.069, 3.67, 0.831, "#feebc2", "#0c4647");
  }
  bake(walls);
  bake(floor);
  bake(roof);
  return { walls, roof, floor, decor };
}
