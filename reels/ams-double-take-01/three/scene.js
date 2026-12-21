import * as T from "three";
import { printPass } from "./print";
import { arcade } from "./arcade";
import { depot } from "./hall";
import { tram, cart } from "./tram";
import { PI, group, rand, lerp, r, halo } from "./kit";
export const seconds = 20;
export function motion(t) {
  const inbound = -5.3 * (1 - r(t, -1.52, 3.8));
  const slide = -5.2 + 10.4 * r(t, 8.35, 14.4);
  const outbound = 12.8 * r(t, 14.93, 21.8);
  return { x: slide, z: inbound + outbound };
}
export function create(width, height, print = false) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 9 / 16, 0.045, 126);
  scene.fog = new T.FogExp2("#ffdea4", 0.024);
  scene.background = new T.Color("#bfe7e7");
  const sky = new T.HemisphereLight("#cce7ff", "#f4bd9e", 0.86);
  scene.add(sky);
  const sun = new T.DirectionalLight("#fff0cb", 3.12);
  sun.position.set(-9, 13, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 45 });
  sun.shadow.bias = -0.00034;
  sun.shadow.normalBias = 0.019;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const kicker = new T.DirectionalLight("#9ae3ff", 0.79);
  kicker.position.set(6, 5, -11);
  scene.add(kicker);
  const wheelLight = new T.PointLight("#ffdb94", 0.48, 2.4);
  scene.add(wheelLight);
  const render = print ? printPass(renderer, width, height) : (s, c) => renderer.render(s, c);
  const site = depot(scene, print),
    car = tram(scene, print),
    platform = cart(scene);
  const bulb = new T.PointLight("#ffba61", 1.43, 4.8, 1.66);
  car.root.add(bulb);
  bulb.position.set(0, 1.31, 4.43);
  const dust = new T.BufferGeometry(),
    dots = [];
  for (let i = 0; i < 960; i++) dots.push(rand(i) * 30 - 15, rand(i + 998) * 7.2, rand(i + 1122) * 11 - 5.5);
  dust.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: "#fff6b0",
      size: 0.013,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(motes);
  const point = (x, y, z) => {
    let v = new T.Vector3(x, y, z).project(camera);
    return [(1 + v.x) * 540, (1 - v.y) * 960];
  };
  let present;
  function frame(t, option) {
    let { x, z } = option ?? motion(t);
    if (option) {
      if (option.modern && !present) present = arcade(scene);
      if (present) present.visible = option.modern;
      car.root.visible = platform.root.visible = !option.modern;
    }
    car.root.position.set(x, 0, z);
    platform.root.position.x = x;
    for (let w of car.wheels) w.rotation.x = z / 0.432;
    for (let w of platform.wheels) w.rotation.z = -x / 0.31;
    wheelLight.position.set(x + 0.94, -0.649, 4.32);
    wheelLight.visible = option?.wheels ?? (t >= 7.7 && t < 10.1);
    motes.position.set(0.35 * Math.sin(t * 0.56), 0.48 * Math.sin(t * 0.63), 0.21 * Math.cos(t));
    let overhead = option?.overhead ?? ((t >= 5.4 && t < 7.7) || (t >= 10.1 && t < 14.95));
    site.roof.visible = !overhead;
    if (print) site.decor.visible = option?.sign ?? (t >= 3.12 && t < 5.4);
    sky.intensity = overhead ? 1.27 : 0.86;
    sun.intensity = overhead ? 1.82 : 3.36;
    scene.fog.density = overhead ? 0.009 : 0.024;
    const shot = (eye, target, fov, up = [0, 1, 0]) => {
      camera.position.set(...eye);
      camera.up.set(...up);
      camera.fov = fov;
      camera.lookAt(...target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
    if (option) shot(...option.view);
    else if (t < 3.12) {
      let u = t / 3.12;
      shot(
        [x + 3.48 - 2.19 * r(u, -0.07, 0.3) - 0.68 * u, 0.872 + 1.61 * u, 5.02 + 6.19 * r(u, 0.21, 0.97)],
        [x, 1.76 + 0.08 * u, z + 2.744],
        58 - 11 * u + 8 * Math.sin(PI * u) ** 2,
      );
    } else if (t < 5.4) {
      let u = (t - 3.12) / 2.28;
      shot([8.28 - u * 3.1, 1.43 + 0.75 * u, 3.88 - u * 1.67], [x - 1, 2.964, 0], 64 + 3 * u);
    } else if (t < 7.7) {
      let u = (t - 5.4) / 2.3;
      shot([x + 1.22 + u * 0.36, 17 + 1.23 * u, 1.5 - u * 1.5], [x + 1.22 + u * 0.36, 0, 0], 57, [0, 0, 1]);
    } else if (t < 10.1) {
      let u = (t - 7.7) / 2.4;
      shot([x + 1.403 - 0.574 * u, -0.526 + 0.056 * Math.cos(PI * u), 5.034], [x + 1.15, -0.371, 3.51], 61);
    } else if (t < 14.95) {
      const u = (t - 10.1) / 4.85;
      shot([1.71 - 2.11 * u, 25.8 + 1.58 * Math.sin(u * PI), -3.6 + 3.6 * u], [0.76 - u * 0.91, 0, 0], 62, [0, 0, 1]);
    } else if (t < 17.3) {
      const u = (t - 14.95) / 2.35;
      shot([x - 1.44 + 0.54 * u, 0.47 + 1.63 * u, 10.26 + 2.52 * u], [x, 1.289 + 0.47 * u, z + 3.54], 55 + 2 * u);
    } else {
      const u = (t - 17.3) / 2.7;
      shot([x - 4.85 + 3.25 * u, 2.29 + 2.59 * u, -3.18 - 1.719 * u], [x, 2.17, 4.017 + u * 2.7], 60);
    }
    render(scene, camera);
    return { x, z, point, overhead, image: renderer.domElement };
  }
  return { frame };
}
