import * as T from "three";
import { group, mesh, bake, box, rod, beam, plane, texture, lettering, halo, pool, mat, PI, r, sin, cos } from "./kit";
import { conductor, oval, curve } from "./conductor";
const enamel = mat("#006cbd", { specular: 0x9dcafd, shininess: 47 }),
  ink = "#0b2241",
  frame = "#562613",
  teal = "#007fa8";
const cream = mat("#ffeabe", { specular: 0xac9063, shininess: 27 }),
  brass = mat("#ffbc4c", { specular: 0xffe6a3, shininess: 24 });
const steel = mat("#293c56", { specular: 0x8597ae, shininess: 42 });
const lamp = new T.MeshBasicMaterial({ color: "#fffacf" });
function pane() {
  const map = texture(256, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 45, h);
    g.addColorStop(0, "#d7faffc4");
    g.addColorStop(0.31, "#70c8ff18");
    g.addColorStop(0.72, "#b3edff08");
    g.addColorStop(1, "#79d7ff70");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fffae01c";
    c.fill(new Path2D("M0 0H63L0 210ZM219 384H250L256 348V244Z"));
  });
  return mat("#cbf3ff", {
    map,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    shininess: 92,
    specular: 0x6688bb,
    side: T.DoubleSide,
  });
}
export function coach(scene, staff = true) {
  const root = group(scene),
    body = group(root),
    wheels = [],
    glass = pane();
  const timber = mat("#a34e1e", { specular: 0x754125 });
  box(body, steel, 0, 0.673, 0, 1.98, 0.342, 7.66, 0.142);
  box(body, ink, 0, 0.885, 0, 2.284, 0.253, 7.992, 0.125);
  box(body, enamel, 0, 1.39, 0, 2.36, 1.22, 8, 0.35);
  box(body, brass, 0, 0.974, 0, 2.37, 0.066, 7.995, 0.03);
  box(body, cream, 0, 1.812, 0, 2.399, 0.218, 8.059, 0.107);
  box(body, brass, 0, 1.947, 0, 2.34, 0.066, 7.985, 0.03);
  box(body, timber, 0, 3.126, 0, 2.328, 0.252, 7.85, 0.115);
  box(body, cream, 0, 3.277, 0, 2.51, 0.273, 8.178, 0.128);
  box(body, ink, 0, 3.425, 0, 2.626, 0.13, 8.312, 0.064);
  box(body, teal, 0, 3.536, 0, 2.589, 0.277, 8.248, 0.135);
  box(body, "#ffecbc", 0, 3.722, 0, 1.748, 0.217, 6.51, 0.103);
  for (let i = -6; i <= 6; i++) box(body, "#c68641", 0, 3.828, i * 0.477, 1.58, 0.024, 0.051, 0.011);
  for (let i = -2; i <= 2; i++) {
    box(body, frame, 0, 2.006, i * 1.14, 1.968, 0.239, 0.242, 0.088);
    rod(body, brass, [0, 3.007, i * 1.22], [0, 2.911, i * 1.22], 0.083, 16);
    oval(body, lamp, 0, 2.914, i * 1.22, 0.168, 0.082, 0.168);
    halo(body, 0, 2.862, i * 1.22, 0.829, "#ffba61", 0.69);
  }
  for (let d of [-1, 1]) {
    const end = group(body);
    end.rotation.y = d === 1 ? 0 : PI;
    for (let s of [-1, 1]) {
      box(end, timber, s * 1.017, 2.468, 3.789, 0.202, 1.177, 0.245, 0.097);
      box(end, brass, s * 0.966, 2.466, 3.919, 0.038, 1.163, 0.041, 0.018);
      rod(end, brass, [s * 0.889, 2.01, 3.943], [s * 0.889, 3.062, 3.943], 0.021);
      box(end, ink, s * 0.791, 0.762, 4.039, 0.504, 0.206, 0.253, 0.086);
      box(end, brass, s * 0.789, 0.778, 4.163, 0.393, 0.065, 0.037, 0.016);
      for (let j = 0; j < 3; j++) {
        const len = 0.641 - j * 0.114;
        box(end, brass, (0.346 + len / 2) * s, 1.412 - j * 0.068, 4.013, len, 0.041, 0.04, 0.019).rotation.z = s * 0.07;
      }
      for (let j = 0; j < 4; j++)
        rod(end, brass, [s * 0.912, 1.14 + j * 0.138, 3.96], [s * 0.912, 1.14 + j * 0.138, 4.009], 0.019, 10);
    }
    plane(end, glass, 0, 2.465, 3.928, 1.856, 1.085);
    box(end, ink, 0, 3.183, 4.062, 1.998, 0.397, 0.199, 0.085);
    box(end, brass, 0, 3.183, 4.164, 1.859, 0.325, 0.043, 0.02);
    lettering(end, "CENTRAAL STATION", 0, 3.183, 4.192, 1.819, 0.292, "#fff2c2", "#102b3c");
    box(end, ink, 0, 3.91, 3.612, 0.637, 0.615, 0.301, 0.116);
    box(end, brass, 0, 3.91, 3.76, 0.545, 0.54, 0.055, 0.026);
    lettering(end, "4", 0, 3.91, 3.797, 0.517, 0.518, "#fff1c8", "#105284");
    lettering(end, "144", 0, 1.808, 4.04, 0.593, 0.191, "#173454");
    for (const [z, size, m] of /** @type {const} */ ([
      [3.97, 0.313, ink],
      [4.052, 0.273, brass],
      [4.119, 0.228, steel],
    ]))
      rod(end, m, [0, 1.363, z], [0, 1.363, z + 0.096], size, 40);
    oval(end, d > 0 ? lamp : new T.MeshBasicMaterial({ color: "#ff3022" }), 0, 1.363, 4.205, 0.195, 0.195, 0.079);
    halo(end, 0, 1.36, 4.33, 1.46, d > 0 ? "#ffcd68" : "#ff2b15", d > 0 ? 0.72 : 0.51);
    box(end, steel, 0, 0.531, 4.082, 1.875, 0.1, 0.152, 0.04);
    for (let i = -6; i <= 6; i++) rod(end, ink, [i * 0.136, 0.56, 4.071], [i * 0.12, 0.2, 4.349], 0.023);
    box(end, steel, 0, 0.206, 4.341, 1.68, 0.083, 0.086, 0.041);
    box(end, ink, 0, 0.651, 4.25, 0.25, 0.124, 0.482, 0.04);
    for (let k = -3; k <= 3; k++) {
      let z = 1.145 * k;
      box(body, timber, d * 1.06, 2.478, z, 0.151, 1.242, 0.107, 0.049);
      box(body, brass, d * 1.143, 2.478, z, 0.029, 1.154, 0.034, 0.013);
    }
    plane(body, glass, d * 1.105, 2.46, 0, 7.503, 1.129, (d * PI) / 2);
    for (const k of [-1, 1]) {
      const z = k * 2.88;
      box(body, timber, d * 1.133, 1.385, z, 0.138, 1.177, 1.027, 0.058);
      box(body, frame, d * 1.209, 1.352, z, 0.035, 0.761, 0.831, 0.017);
      rod(body, brass, [d * 1.235, 1.112, z - 0.381], [d * 1.235, 2.595, z - 0.381], 0.026);
      for (let j = 0; j < 2; j++) box(body, steel, d * (1.145 + 0.063 * j), 0.801 - 0.19 * j, z, 0.248, 0.082, 1.177, 0.039);
    }
    box(body, timber, d * 1.134, 2.827, 0, 0.076, 0.067, 7.42, 0.022);
    lettering(body, "144", d * 1.193, 1.374, 0, 0.754, 0.351, "#ffc876", "#134388", (d * PI) / 2);
    box(body, steel, d * 0.846, 0.49, 0, 0.17, 0.164, 4.22, 0.059);
    for (let z of [-1.56, 1.56]) {
      const w = group(root, 0, 0.479, z);
      wheels.push(w);
      for (let [x0, x1, rad, m] of /** @type {const} */ ([
        [0, 0.729, 0.096, steel],
        [0.632, 0.819, 0.432, ink],
        [0.818, 0.849, 0.398, steel],
        [0.85, 0.872, 0.302, ink],
        [0.875, 0.949, 0.137, brass],
      ]))
        rod(w, m, [x0 * d, 0, 0], [x1 * d, 0, 0], rad, 24);
      for (let j = 0; j < 10; j++)
        rod(w, steel, [d * 0.882, 0, 0], [d * 0.882, 0.325 * sin((j * PI) / 5), 0.325 * cos((j * PI) / 5)], 0.024);
    }
    for (const q of [-1, 1]) rod(body, steel, [0.41 * d, 3.873, q * 0.942], [0.41 * d, 4.367, 0], 0.035);
    rod(body, ink, [0.41 * d, 3.873, -1.119], [0.41 * d, 3.873, 1.119], 0.038);
  }
  rod(body, brass, [-0.59, 4.367, 0], [0.59, 4.367, 0], 0.044);
  bake(body);
  wheels.forEach(bake);
  const shadow = group(root);
  pool(shadow, 0, 0.06, 0, 3.48, 11.44, 0.95);
  pool(shadow, 0, 0.062, 0, 2.64, 8.67, 0.9);
  const animate = staff ? conductor(root) : () => {};
  return { root, shadow, wheels, animate };
}
