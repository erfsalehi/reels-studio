import * as T from "three";
import { group, mesh, mat, box, rod, halo, PI, r, sin, cos } from "./kit";
const sphere = new T.SphereGeometry(1, 38, 26);
export function oval(g, c, x, y, z, w, h, d) {
  const o = mesh(g, sphere, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function curve(g, c, points, size) {
  const pts = points.map((v) => new T.Vector3(...v));
  const o = mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, size, 10, false), c, 0, 0, 0);
  for (const p of [pts[0], pts.at(-1)]) oval(g, c, p.x, p.y, p.z, size, size, size);
  return o;
}
export function conductor(car) {
  const a = group(car, 0, 2.025, 3.32);
  const face = group(a, 0, 0.49, 0);
  const brass = mat("#ffc75a", { specular: 0xffe6bc, shininess: 27 });
  const coat = mat("#0f4572", { specular: 0x244061 }),
    lapel = "#1b6492";
  const skin = mat("#ffaf82", { specular: 0x2a1812, shininess: 26, emissive: 0x220900 });
  const blush = mat("#f88061", { specular: 0x31100c, shininess: 14, emissive: 0x38120a });
  const hair = mat("#6a2817", { specular: 0x472015, shininess: 24 }),
    shade = "#381d1c";
  const eyeWhite = mat("#ffefd9", { emissive: 0x423e31 });
  const dark = mat("#150f20", { specular: 0x39211b, shininess: 52 });
  const glint = new T.MeshBasicMaterial({ color: "#fffdf7" });
  const rim = mat("#112237", { specular: 0xa7ccf5, shininess: 39 });
  oval(a, coat, 0, -0.076, 0, 0.388, 0.411, 0.27);
  oval(a, skin, 0, 0.201, 0.015, 0.154, 0.191, 0.158);
  oval(a, "#fff2c7", 0, 0.085, 0.134, 0.21, 0.173, 0.123);
  oval(a, "#e24018", 0, 0.09, 0.264, 0.063, 0.071, 0.052);
  box(a, "#cc240d", 0, 0.009, 0.265, 0.063, 0.11, 0.027, 0.012);
  for (let d of [-1, 1]) {
    oval(a, lapel, d * 0.158, 0.08, 0.189, 0.081, 0.224, 0.057).rotation.z = -0.66 * d;
    oval(a, brass, d * 0.245, 0.086, 0.179, 0.036, 0.036, 0.031);
  }
  const faceGeo = new T.SphereGeometry(1, 64, 48),
    pos = faceGeo.attributes.position,
    skinTones = [];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const blushFactor = Math.exp(-((Math.abs(x) - 0.568) ** 2 / 0.062 + (y + 0.192) ** 2 / 0.062)) * Math.max(0, z);
    const col = new T.Color("#ffb588").lerp(new T.Color("#ed5e4d"), blushFactor * 0.86);
    col.multiplyScalar(0.84 + 0.16 * y + 0.11 * z);
    skinTones.push(col.r, col.g, col.b);
    pos.setXYZ(i, x * 0.376 * (1 - 0.1 * y), y * 0.396 - 0.005, z * 0.355 * (1 - y * 0.12) + 0.023 - 0.027 * y);
  }
  faceGeo.setAttribute("color", new T.Float32BufferAttribute(skinTones, 3));
  faceGeo.computeVertexNormals();
  mesh(face, faceGeo, mat("#fff", { vertexColors: true, specular: 0x35201c, shininess: 24, emissive: 0x200905 }), 0, 0, 0);
  oval(face, hair, 0, 0.128, -0.071, 0.388, 0.347, 0.343);
  const eyes = [];
  for (let d of [-1, 1]) {
    oval(face, skin, 0.377 * d, -0.013, -0.009, 0.095, 0.124, 0.088);
    oval(face, blush, 0.405 * d, -0.005, 0.047, 0.048, 0.075, 0.033);
    oval(face, hair, 0.331 * d, 0.108, 0.069, 0.061, 0.16, 0.147).rotation.z = d * 0.18;
    oval(face, hair, 0.332 * d, 0.023, 0.11, 0.043, 0.089, 0.092);
    const eye = group(face, 0.142 * d, 0.046, 0.335);
    eye.rotation.y = 0.27 * d;
    oval(eye, eyeWhite, 0, 0, 0, 0.112, 0.129, 0.072);
    const iris = group(eye, -d * 0.01, 0, 0.054);
    oval(iris, "#2d160b", 0, 0, 0, 0.069, 0.085, 0.033);
    oval(iris, "#8e491b", 0, -0.003, 0.009, 0.063, 0.078, 0.031);
    oval(iris, dark, 0, 0.009, 0.026, 0.046, 0.059, 0.022);
    oval(iris, glint, -0.019, 0.039, 0.045, 0.016, 0.018, 0.006);
    oval(iris, glint, 0.021, -0.014, 0.047, 0.006, 0.007, 0.003);
    curve(
      eye,
      shade,
      [
        [-0.102, 0.041, 0.018],
        [-0.046, 0.117, 0.012],
        [0.035, 0.119, 0.012],
        [0.098, 0.053, 0.015],
      ],
      0.009,
    );
    const brow = group(face, 0.152 * d, 0.208, 0.268);
    const br = curve(
      brow,
      hair,
      [
        [-0.078 * d, 0.002, 0.025],
        [-0.026 * d, 0.024, 0.021],
        [0.043 * d, 0.025, -0.006],
        [0.112 * d, -0.015, -0.06],
      ],
      0.028,
    );
    const m = oval(face, hair, 0.102 * d, -0.131, 0.373, 0.142, 0.065, 0.067);
    m.rotation.z = d * 0.14;
    oval(face, hair, 0.2 * d, -0.122, 0.358, 0.072, 0.036, 0.043).rotation.z = d * 0.48;
    for (let j = 0; j < 3; j++)
      oval(face, "#ba5732", d * (0.219 + 0.029 * j), -0.08 + 0.018 * sin(j * 2.7), 0.333 - j * 0.026, 0.008, 0.009, 0.006);
    eyes.push({ d, eye, iris, brow, m });
  }
  oval(face, blush, 0, -0.045, 0.416, 0.111, 0.084, 0.093);
  oval(face, shade, 0, -0.202, 0.339, 0.112, 0.055, 0.027);
  oval(face, "#fff5cd", 0, -0.191, 0.362, 0.091, 0.022, 0.011);
  oval(face, "#d9513b", 0, -0.234, 0.351, 0.044, 0.014, 0.013);
  // Soft peaked cap with a brass cockade.
  const hat = group(face, 0, 0.321, -0.014);
  hat.rotation.z = -0.08;
  oval(hat, coat, 0, 0.087, -0.018, 0.473, 0.155, 0.409);
  oval(hat, "#1b547d", 0, 0.103, -0.012, 0.468, 0.144, 0.405);
  oval(hat, rim, 0, -0.018, 0, 0.399, 0.083, 0.363);
  oval(hat, brass, 0, 0.021, 0, 0.424, 0.022, 0.377);
  oval(hat, rim, 0, -0.038, 0.269, 0.35, 0.029, 0.21).rotation.x = 0.075;
  curve(
    hat,
    brass,
    [
      [-0.345, -0.019, 0.181],
      [-0.198, -0.029, 0.314],
      [0, -0.031, 0.368],
      [0.198, -0.029, 0.314],
      [0.345, -0.019, 0.181],
    ],
    0.009,
  );
  oval(hat, brass, 0, 0.046, 0.39, 0.068, 0.073, 0.028);
  oval(hat, coat, 0, 0.046, 0.413, 0.053, 0.056, 0.013);
  box(hat, brass, 0, 0.046, 0.427, 0.051, 0.056, 0.009, 0.004).rotation.z = PI * 0.25;
  for (let d of [-1, 1]) {
    oval(hat, brass, d * 0.352, -0.01, 0.176, 0.02, 0.02, 0.024);
    curve(
      a,
      coat,
      [
        [d * 0.264, 0.04, 0],
        [d * 0.413, -0.118, 0.128],
        [d * 0.42, 0.009, 0.35],
      ],
      0.098,
    );
    oval(a, "#ffe9c9", 0.406 * d, 0.027, 0.359, 0.081, 0.081, 0.078);
    oval(a, skin, 0.389 * d, 0.05, 0.408, 0.091, 0.092, 0.073);
    for (let j = 0; j < 3; j++) oval(a, skin, 0.362 * d + d * j * 0.031, 0.054, 0.47, 0.02, 0.047, 0.029);
    rod(a, brass, [0.38 * d, -0.22, 0.408], [0.38 * d, 0.086, 0.408], 0.022, 16);
    oval(a, rim, 0.38 * d, 0.112, 0.409, 0.071, 0.047, 0.054);
  }
  return (t) => {
    const glance =
      -0.095 +
      0.52 * r(t, 0.03, 0.85) +
      0.32 * sin(t * 0.71) -
      1.1 * r(t, 19.74, 20.78) +
      1.85 * r(t, 20.88, 21.64) -
      1.1 * r(t, 22, 22.72);
    a.position.y = 2.025 + 0.009 * sin(3.21 * t) - 0.028 * sin(PI * r(t, 28.87, 29.24));
    face.rotation.set(0.053 * sin(2.4 * t) + 0.15 * r(t, 28.7, 29.27), 0.51 * glance, 0.058 * sin(t * 2.74));
    for (const { eye, brow, iris, d, m } of eyes) {
      const blink = [0.92, 12.88, 20.99, 27.71, 29.56, 36.64, 40.23].reduce(
        (b, p) => Math.max(b, Math.exp(-((t - p) ** 2) / 0.0019)),
        0,
      );
      eye.scale.y = 1 - 0.964 * blink;
      iris.position.x = -d * 0.012 + glance * 0.023;
      iris.position.y = 0.006 + 0.009 * cos(t * 2);
      brow.position.y = 0.197 + 0.012 * sin(t * 4.3 + d) + 0.042 * r(t, 20.84, 21.17) * r(t, 22.11, 21.63);
      m.rotation.z = d * (0.188 + 0.048 * sin(3.41 * t));
    }
  };
}
