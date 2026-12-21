import * as T from "three";
import { boards, group, mesh, bake, box, rod, beam, plane, texture, lettering, halo, pool, mat, PI, r, lerp, rand } from "./kit";
import { coach } from "./coach";
import { cart } from "./tram";
import { model, isModel } from "./cutaway";
import { lens } from "./lens";
import { arcade } from "./arcade";
import { depot } from "./hall";
import { plan } from "./episode";
import cues from "./cards.json";

export function cinemaScene(w, h) {
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const render = lens(renderer, w, h);
  let diorama;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 9 / 16, 0.08, 126);
  scene.background = new T.Color("#ffe3a2");
  scene.fog = new T.FogExp2("#ffd7ad", 0.022);
  const sky = new T.HemisphereLight("#becfff", "#f8b489", 1.07);
  const sun = new T.DirectionalLight("#fff0c1", 2.45);
  sun.position.set(-5.3, 9.5, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 41 });
  sun.shadow.bias = -0.00043;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 4;
  const rim = new T.DirectionalLight("#ffe3a3", 2.22);
  rim.position.set(6, 4, -10);
  const fill = new T.DirectionalLight("#87c9ff", 0.61);
  fill.position.set(6, 4, 8);
  scene.add(sky, sun, sun.target, rim, fill);
  const hall = depot(scene, false, true);
  environment(scene);
  const vehicle = coach(scene),
    deck = cart(scene);
  const driverKey = new T.PointLight("#ffe0b0", 0.56, 2.2, 1.5);
  vehicle.root.add(driverKey);
  driverKey.position.set(-0.42, 2.85, 4.14);
  const light = new T.PointLight("#9dd6ff", 0.145, 1.75);
  vehicle.root.add(light);
  light.position.set(0.56, 2.27, 3.98);
  const lamp = new T.PointLight("#ffc869", 1.03, 6, 1.5);
  vehicle.root.add(lamp);
  lamp.position.set(0, 1.365, 4.38);
  const motes = [],
    spark = new T.BufferGeometry();
  for (let i = 0; i < 1210; i++) motes.push(rand(i) * 27 - 13.5, rand(i + 4123) * 8, rand(i + 353) * 10 - 5);
  spark.setAttribute("position", new T.Float32BufferAttribute(motes, 3));
  const dust = new T.Points(
    spark,
    new T.PointsMaterial({
      color: "#fff6b5",
      size: 0.0135,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(dust);
  const point = (x, y, z) => {
    let p = new T.Vector3(x, y, z).project(camera);
    return [(p.x + 1) * 540, (1 - p.y) * 960];
  };
  let present;
  function frame(t) {
    const portrait = t >= 20.57 && t < 22.02;
    if (isModel(t) && !portrait) {
      diorama ??= model(renderer, render);
      return { ...diorama(t), diagram: true };
    }
    const o = /** @type {{x:number,z:number,modern:boolean,sign:boolean,view:[[number,number,number],[number,number,number],number,number[]]}} */ (plan(t));
    if (o.modern && !present) present = arcade(scene);
    if (present) present.visible = o.modern;
    hall.decor.visible = o.sign;
    vehicle.root.visible = deck.root.visible = !o.modern;
    let {
        x,
        z,
        view: [eye, target, fov],
      } = o,
      focus,
      blur = 7.6;
    if (t < 2.86) {
      const u = r(t, 0.0, 1.57),
        s = r(t, 0.51, 2.85);
      x = lerp(-1.28, 1.04, s);
      z = 0;
      eye = [x * (1 - u) * 0.68 + 0.21 - 0.32 * u, 2.52 - 1.36 * u, 5.24 + 6.46 * u];
      target = [x * (1 - 0.26 * u), 2.403 - 0.58 * u, 3.634 - 0.69 * u];
      fov = 56 - 8 * u;
      focus = eye[2] - 3.68;
      blur = 9.8;
    } else if (portrait) {
      x = 0;
      z = 0;
      const a = r(t, 20.57, 22.02);
      eye = [-0.26 + 0.51 * a, 2.43 + 0.06 * a, 5.24 + 0.17 * a];
      target = [0, 2.46, 3.611];
      fov = 50;
      focus = eye[2] - 3.69;
      blur = 15.8;
    } else if (t >= 11.78 && t < 14.29) {
      let a = r(t, 11.78, 14.3);
      x = -5.2;
      z = -0.69 * a;
      eye = [5.7 - 2.3 * a, 1.56 + 2.01 * a, 3.7];
      target = [x, 2.23, 0];
      fov = 62;
      blur = 10;
    } else if (t >= 14.29 && t < 15.73) {
      x = -5.2;
      z = -7;
    } else if (t >= 41.12 && t < 43.57) {
      const f = r(t, 41.12, 43.57);
      eye = [4.53 - 2.11 * f, 2.57 - 0.65 * f, -3.91];
      target = [5.09, 2.5, 5.65];
      fov = 56;
    }
    vehicle.root.position.set(x, 0, z);
    deck.root.position.x = x;
    vehicle.animate(t);
    for (const w of vehicle.wheels) w.rotation.x = z / 0.432;
    for (const w of deck.wheels) w.rotation.z = -x / 0.31;
    dust.position.set(0.26 * Math.sin(0.6 * t), 0.47 * Math.sin(0.375 * t), 0.28 * Math.cos(0.38 * t));
    if (t >= 4.2 && t < 7.94) {
      eye[0] += 2.53;
      target[1] = 2.76;
    }
    camera.position.set(...eye);
    camera.fov = fov;
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    focus ??= camera.position.distanceTo(new T.Vector3(...target));
    render(scene, camera, focus, blur);
    return { image: renderer.domElement, point, x, z };
  }
  return { frame };
}
export { caption } from "./screen";

// Beyond the glass is a layered streetscape rather than a painted backdrop.
function environment(scene) {
  const street = group(scene),
    dark = "#213543",
    lit = new T.MeshBasicMaterial({ color: "#fff1ad" });
  const base = boards("pavers");
  base.repeat.set(18, 9);
  box(street, mat("#fff", { map: base }), -39, -0.13, 0, 26, 0.218, 40);
  for (let i = -5; i <= 5; i++) {
    const z = i * 3.59,
      h = 7 + rand(41 + i) * 4,
      x = -39 - 1.6 * rand(i);
    box(street, ["#7b2c1f", "#287281", "#d07440", "#473333", "#cd532d"][Math.abs(i) % 5], x, h / 2, z, 4, h, 3.54);
    for (let j = 0; j < 4; j++) box(street, "#c26837", x, h + 0.29 + 0.5 * j, z, 4, 0.58, 3.52 - 0.83 * j);
    for (let j = 0; j < 4; j++)
      for (let k = -1; k <= 1; k++) {
        box(street, "#fff0c8", x + 2.03, 1.22 + j * 1.82, z + 0.937 * k, 0.18, 1.37, 0.757);
        box(street, rand(i + 11 * j + 39 * k) > 0.69 ? lit : dark, x + 2.14, 1.22 + j * 1.82, z + 0.937 * k, 0.07, 1.16, 0.61);
        box(street, "#fff0c8", x + 2.18, 1.42 + j * 1.82, z + 0.937 * k, 0.063, 0.071, 0.638);
      }
    for (let k = 0; k < 8; k++) {
      let l = group(street, -33 + rand(i + 8 * k), 2.65 + 0.74 * rand(5 * i + k), z + 0.9 * rand(k + i));
      const crown = mesh(
        l,
        new T.IcosahedronGeometry(0.86 + rand(7 * i + k) * 0.62, 1),
        ["#49764e", "#77994a", "#d29924"][k % 3],
        0,
        0,
        0,
      );
    }
    rod(street, "#5d3523", [-32.53, 0, z], [-32.53, 3.54, z], 0.137);
  }
  for (let s of [-1, 1]) {
    const x = s * 28.12;
    for (let i = -3; i <= 3; i++) {
      box(street, dark, x, 3.84, i * 1.72, 0.167, 7.65, 0.079);
    }
    for (let i = 1; i <= 5; i++) box(street, dark, x, 1.51 * i, 0, 0.159, 0.079, 11.23);
    box(street, dark, x, 7.84, 0, 0.21, 0.36, 11.56);
  }
  for (let i = -5; i <= 5; i++) {
    for (let j of [-1, 1]) {
      let z = j * 4.77,
        x = i * 5.2 - 1;
      rod(street, dark, [x, 7.46, z], [x, 4.024, z], 0.017, 6);
      mesh(street, new T.CylinderGeometry(0.091, 0.256, 0.237, 16), "#316162", x, 4.053, z);
      mesh(street, new T.SphereGeometry(0.154, 14, 9), lit, x, 3.966, z);
      halo(street, x, 3.888, z, 1.737, "#ffb32f", 0.53);
    }
  }
  bake(street);
}
