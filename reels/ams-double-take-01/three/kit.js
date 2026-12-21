import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const PI = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  rand = (i) => {
    const a = sin(i * 41.11 + 38.5) * 44321.123;
    return a - Math.floor(a);
  };
export const lerp = (a, b, t) => a + (b - a) * t,
  r = (t, a, b) => {
    let u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
const cube = new T.BoxGeometry(),
  worldUp = new T.Vector3(0, 1, 0),
  flat = new T.PlaneGeometry(),
  cache = new Map();
export function mat(c, props = {}) {
  return new T.MeshPhongMaterial({ color: c, specular: 0x282429, shininess: 35, ...props });
}
export function paint(c) {
  if (typeof c !== "string") return c;
  if (!cache.has(c)) cache.set(c, mat(c));
  return cache.get(c);
}
export function group(g, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  g.add(a);
  return a;
}
export function mesh(g, geo, c, x, y, z) {
  const m = new T.Mesh(geo, paint(c));
  m.position.set(x, y, z);
  m.castShadow = !m.material.transparent && !m.material.isMeshBasicMaterial;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
export function box(g, c, x, y, z, w, h, d, b = 0) {
  let a = mesh(g, b ? new RoundedBoxGeometry(w, h, d, 2, b) : cube, c, x, y, z);
  if (!b) a.scale.set(w, h, d);
  return a;
}
export function rod(g, c, a, b, r, n = 10) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    v = end.clone().sub(start),
    ctr = start.lerp(end, 0.5);
  const m = mesh(g, new T.CylinderGeometry(r, r, v.length(), n), c, ctr.x, ctr.y, ctr.z);
  m.quaternion.setFromUnitVectors(worldUp, v.normalize());
  return m;
}
export function beam(g, c, a, b, w, d = w) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a));
  let m = box(g, c, ...a.map((p, i) => (p + b[i]) / 2), w, v.length(), d);
  m.quaternion.setFromUnitVectors(worldUp, v.normalize());
  return m;
}
export function texture(w, h, draw) {
  const cn = document.createElement("canvas");
  cn.width = w;
  cn.height = h;
  draw(cn.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(cn);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function plane(g, m, x, y, z, w, h, ry = 0, rx = 0) {
  const a = mesh(g, flat, m, x, y, z);
  a.scale.set(w, h, 1);
  a.rotation.set(rx, ry, 0, "YXZ");
  a.castShadow = false;
  return a;
}
export function lettering(g, txt, x, y, z, w, h, col, bg = null, ry = 0) {
  const map = texture(768, Math.round((768 * h) / w), (c, W, H) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.strokeStyle = col;
      c.lineWidth = H * 0.035;
      c.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
    }
    c.fillStyle = col;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold " + H * (bg ? 0.69 : 0.96) + 'px "Arial Narrow", Helvetica, sans-serif';
    c.fillText(txt, W * 0.5, H * 0.525, W * 0.91);
  });
  return plane(g, new T.MeshBasicMaterial({ map, transparent: !bg, depthWrite: !!bg }), x, y, z, w, h, ry);
}
export function pool(g, x, y, z, w, d, a = 0.9) {
  const map = texture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 3, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.52, "rgba(0,0,0,.68)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
  const m = new T.MeshBasicMaterial({ map, color: 0x10121e, transparent: true, opacity: a, depthWrite: false });
  return plane(g, m, x, y, z, w, d, 0, -PI / 2);
}
let glowMap;
export function halo(g, x, y, z, size, color = "#ffb342", a = 0.55) {
  glowMap ??= texture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let [s, k] of [
      [0, 1],
      [0.12, 0.76],
      [0.33, 0.25],
      [0.64, 0.08],
      [1, 0],
    ])
      grad.addColorStop(s, "rgba(255,255,255," + k + ")");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
  let o = new T.Sprite(
    new T.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending }),
  );
  o.position.set(x, y, z);
  o.scale.set(size, size, 1);
  g.add(o);
  return o;
}
// Batch nonmoving parts per moving assembly. Retain the local pivot of each assembly.
export function bake(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  let groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o.userData.dynamic) return;
    const key = o.material.uuid + o.castShadow;
    if (!groups.has(key)) groups.set(key, { src: [], geo: [] });
    const b = groups.get(key),
      ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    ge.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    b.src.push(o);
    b.geo.push(ge);
  });
  for (let { src, geo } of groups.values()) {
    if (src.length < 2) continue;
    const n = mesh(root, mergeGeometries(geo), src[0].material, 0, 0, 0);
    n.castShadow = src[0].castShadow;
    src.forEach((o) => o.removeFromParent());
    geo.forEach((o) => o.dispose());
  }
}
export function boards(type) {
  const map = texture(1024, 1024, (c, W, H) => {
    let brick = type === "brick",
      wood = type === "wood",
      w = wood ? 512 : brick ? 128 : 64,
      h = wood ? 52 : brick ? 48 : 32;
    c.fillStyle = brick ? "#cc9973" : wood ? "#402817" : "#544b44";
    c.fillRect(0, 0, W, H);
    for (let j = 0; j * h < H; j++)
      for (let i = -1; i * w < W; i++) {
        let n = j * 118 + i,
          x = i * w + ((j % 2) * w) / 2,
          y = j * h,
          l = rand(n);
        c.fillStyle = brick
          ? "hsl(" + (10 + l * 11) + " 48% " + (34 + l * 19) + "%)"
          : wood
            ? "hsl(29 44% " + (36 + 14 * l) + "%)"
            : "hsl(" + (16 + l * 14) + " 23% " + (37 + 17 * l) + "%)";
        c.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
        c.fillStyle = "#ffce9d55";
        c.fillRect(x + 2, y + 2, w - 4, 2);
        c.fillStyle = "#07092135";
        c.fillRect(x + 1, y + h - 4, w - 2, 3);
        if (wood) for (let k = 0; k < 23; k++) c.fillRect(x + rand(n + k) * w, y + rand(k + n + 23) * h, rand(k) * 95, 1);
      }
    let bits = c.getImageData(0, 0, W, H);
    for (let i = 0; i < bits.data.length; i += 4) {
      let noise = (rand(i) - 0.5) * 27;
      for (let j = 0; j < 3; j++) bits.data[i + j] += noise;
    }
    c.putImageData(bits, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
