import * as T from "three";
import { texture, group, mesh, bake, box, rod, beam, plane, boards, mat, lettering, PI, r, lerp, rand, pool, halo } from "./kit";
import { cart } from "./tram";
import { coach } from "./coach";

// Geometry is schematic. The two sets of wheels and the track gauge share the same coordinates.
const half = 4.28,
  gauge = 0.718,
  edge = 5.1;
const navy = "#092537",
  steel = "#5b919a",
  yellow = "#ffbd30",
  paper = "#fff1bf",
  cream = "#efc585";
const basic = (color) => new T.MeshBasicMaterial({ color });
function slipways(root) {
  const board = group(root);
  const chalk = basic("#c9dfd4"),
    steelTop = basic("#bad2cb");
  const wood = boards("wood");
  wood.repeat.set(3, 5);
  const brick = mat("#d6ad85", { map: boards("brick") });
  const terracotta = "#bb5935";
  for (const d of [-1, 1]) {
    const x = d * half;
    const bay = group(board, x, 0, d * (edge + 5.33));
    box(bay, navy, 0, -0.52, 0, 4.81, 1, 10.64, 0.125);
    box(bay, steel, 0, -0.27, 0, 4.875, 0.096, 10.61);
    plane(bay, mat("#c7a984", { map: wood }), 0, -0.012, 0, 4.63, 10.56, 0, -PI / 2);
    for (const sign of [-1, 1]) {
      box(bay, cream, sign * 2.235, 0.012, 0, 0.112, 0.061, 10.52);
      for (let i = 0; i < 5; i++) {
        const dz = (i - 2) * 2.11;
        box(bay, brick, sign * 2.37, 0.168, dz, 0.37, 0.474, 2.079);
        box(bay, cream, sign * 2.37, 0.439, dz, 0.398, 0.073, 2.073);
      }
      const rz = d * 2.58;
      box(bay, brick, sign * 2.22, 1.08, rz, 0.51, 2.16, 0.63);
      for (let y of [0.29, 1.88, 2.18]) box(bay, cream, sign * 2.22, y, rz, 0.58, 0.122, 0.69);
      rod(bay, navy, [sign * 2.22, 2.19, rz], [sign * 2.22, 2.55, rz], 0.047);
      rod(bay, chalk, [sign * 2.22, 2.45, rz], [sign * 2.22, 2.68, rz], 0.115);
      halo(bay, sign * 2.22, 2.55, rz, 0.9);
    }
    for (let j = 0; j < 15; j++) {
      const z = -4.97 + j * 0.71;
      box(bay, navy, 0, 0.003, z, 2.32, 0.031, 0.18);
      for (let sign of [-1, 1]) box(bay, steel, sign * 0.91, 0.027, z, 0.091, 0.037, 0.089);
    }
    for (let s of [-1, 1]) {
      box(bay, navy, s * gauge, 0.015, 0, 0.227, 0.046, 10.65);
      box(bay, steelTop, s * gauge, 0.038, 0, 0.114, 0.019, 10.65);
    }
    // The traverse rails run from left to right, in a recessed channel.
    box(board, navy, 0, -0.857, d * 3.52, 14.53, 0.237, 0.434, 0.04);
    box(board, steelTop, 0, -0.731, d * 3.52, 14.55, 0.059, 0.19);
    for (let j = -13; j <= 13; j++) {
      box(board, steel, j * 0.513, -0.85, d * 3.52, 0.118, 0.123, 0.861);
    }
    box(board, navy, 0, -1.035, d * 4.951, 14.81, 0.22, 0.21);
    for (let q of [-1, 1]) {
      box(board, terracotta, 6.83 * q, -0.63, d * 3.52, 0.32, 0.6, 0.81);
      box(board, navy, 6.83 * q, -0.38, d * 3.52, 0.4, 0.14, 0.879);
    }
  }
  box(board, "#194351", 0, -1.23, 0, 14.9, 0.384, 10.15, 0.095);
  box(board, steel, 0, -1.297, 0, 14.96, 0.041, 10.06);
  for (let j = -12; j <= 12; j++) {
    box(board, "#34616b", j * 0.554, -1.019, 0, 0.032, 0.016, 9.78);
  }
  for (let d of [-1, 1]) {
    box(board, navy, 7.36 * d, -0.94, 0, 0.14, 0.352, 10.128);
    box(board, cream, 7.36 * d, -0.752, 0, 0.14, 0.078, 10.128);
  }
  bake(board);
  return board;
}
export function pose(t) {
  const intro = t < 2.87;
  // Car motion and carriage motion never overlap. Hold both joints before departure.
  const x = intro ? lerp(-2.87, 2.89, r(t, -0.16, 2.76)) : lerp(-half, half, r(t, 35.42, 38.67));
  const z = intro ? 0 : -10.14 * (1 - r(t, 26.26, 29.03)) + 10.1 * r(t, 39.27, 41.11);
  const separation = r(t, 29.86, 30.96) * (1 - r(t, 34.65, 35.43));
  return { x, z, separation };
}
export const isModel = (t) => t >= 15.73 && t < 41.12;
export function model(renderer, render) {
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 135);
  world.background = new T.Color("#092938");
  const sky = new T.HemisphereLight("#fffef6", "#fdd1b2", 1.38);
  const sun = new T.DirectionalLight("#fff1d2", 2.11);
  sun.position.set(-6, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 0.1, far: 50 });
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.021;
  sun.shadow.radius = 2;
  const rim = new T.DirectionalLight("#aecfff", 1.12);
  rim.position.set(6, 5, -11);
  world.add(sky, sun, rim);
  const stage = slipways(world),
    car = coach(world, false),
    deck = cart(world);
  const hi = basic(yellow),
    white = basic(paper);
  // Wide amber curb and a dark stripe make the rolling deck legible beneath the car.
  const curb = group(deck.root);
  for (let d of [-1, 1]) {
    box(curb, hi, d * 1.567, -0.075, 0, 0.396, 0.211, 10.15);
    box(curb, navy, d * 1.771, -0.115, 0, 0.022, 0.068, 10.17);
    box(curb, hi, 0, -0.113, d * 5.07, 3.54, 0.207, 0.086);
    box(curb, white, d * gauge, 0.05, 0, 0.108, 0.023, 10.16);
    for (let j = -6; j <= 6; j++) box(curb, navy, d * 1.567, 0.036, j * 0.767, 0.281, 0.011, 0.158).rotation.y = -0.31;
  }
  bake(curb);
  // Axles beneath the platform, independent of the vehicle's axles.
  const trucks = group(deck.root);
  for (const d of [-1, 1]) {
    rod(trucks, steel, [d * 1.153, -0.409, -3.52], [d * 1.153, -0.409, 3.52], 0.088);
    box(trucks, navy, 0, -0.444, d * 3.36, 2.4, 0.136, 0.14);
  }
  const guides = group(world);
  const key = new T.PointLight("#ffd4ad", 3.65, 7, 1.58);
  world.add(key);
  const plate = texture(1024, 1024, (c, W, H) => {
    c.fillStyle = "#15394b";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "#285261";
    c.lineWidth = 1.55;
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.moveTo(i * 64, 0);
      c.lineTo(i * 64, H);
      c.moveTo(0, i * 64);
      c.lineTo(W, i * 64);
      c.stroke();
    }
  });
  plate.wrapS = plate.wrapT = T.RepeatWrapping;
  plate.repeat.set(8, 8);
  plane(world, new T.MeshBasicMaterial({ map: plate }), 0, -2.36, 0, 180, 180, 0, -PI / 2);
  pool(world, 0, -2.34, 0, 25, 20, 0.75);
  pool(world, -half, -2.34, -10.16, 9, 18, 0.74);
  pool(world, half, -2.34, 10.16, 9, 18, 0.74);
  const dash = new T.LineDashedMaterial({ color: 0xffe6ad, dashSize: 0.14, gapSize: 0.105 });
  for (let s of [-1, 1])
    for (let q of [-1, 1]) {
      const a = new T.Line(
        new T.BufferGeometry().setFromPoints([new T.Vector3(s * 1.092, -0.44, q * 3.52), new T.Vector3(s * 1.092, 2.35, q * 3.52)]),
        dash,
      );
      a.computeLineDistances();
      guides.add(a);
    }
  const point = (x, y, z) => {
    const p = new T.Vector3(x, y, z).project(camera);
    return [(p.x + 1) * 540, (1 - p.y) * 960];
  };
  return (t) => {
    const { x, z, separation: k } = pose(t);
    const close = r(t, 21.88, 22.94) * (1 - r(t, 25.28, 26.45));
    const split = r(t, 29.63, 30.86) * (1 - r(t, 34.64, 35.53));
    const wide = r(t, 17.35, 18.55);
    const dir = r(t, 38.48, 39.45);

    const shift = r(t, 29.2, 29.87);
    car.root.position.set(x, 3.27 * k, z);
    car.shadow.visible = k < 0.03;
    deck.root.position.set(x, 0.96 * k, 0);
    trucks.position.y = -0.96 * k;
    for (let w of car.wheels) w.rotation.x = z / 0.432;
    for (let w of deck.wheels) {
      w.scale.setScalar(1 + 0.49 * k);
      w.rotation.z = -x / 0.31 - 0.63 * r(t, 31.48, 32.4);
      w.position.y = -0.409 - 0.96 * k;
    }
    key.position.set(x + 2.42, 0.51, 5.04);
    key.intensity = 9.7 * k;
    guides.position.set(x, 0, 0);
    guides.visible = k > 0.46;
    // Fixed oblique orientation for all three travel phases. The close-ups always return to this camera.
    const az = 0.057 + 0.39 * close + 0.57 * split;
    const elevation = 0.482 + 0.036 * (1 - wide) - 0.085 * close - 0.17 * split;
    const width = 17.35 - 3.16 * close - 5.6 * split;
    const height = (width * 16) / 9;
    const focusX = x * (close + split) - 0.48 * (1 - shift) + 0.74 * dir;
    const focusY = 1.64 * split + 0.19 * close + 0.92;
    const focusZ = 2.74 - 2.54 * close - 1.25 * split + 1.42 * dir;
    const target = new T.Vector3(focusX, focusY, focusZ);
    const axis = new T.Vector3(Math.sin(az) * Math.cos(elevation), Math.sin(elevation), Math.cos(az) * Math.cos(elevation));
    camera.position.copy(target).addScaledVector(axis, 50);
    camera.lookAt(target);
    Object.assign(camera, { left: -width / 2, right: width / 2, top: height * 0.441, bottom: -height * 0.559 });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    render(world, camera);
    return { x, z, k, point, image: renderer.domElement };
  };
}
