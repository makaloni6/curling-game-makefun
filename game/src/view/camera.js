// Where the rink is seen from. Each shot is a look point, a height above the ice expressed as pitch
// and distance, and the camera glides between them. It also turns pixels into places on the ice.

import { lookAt, multiply, perspective } from './gl.js';

export const VIEWS = {
  house: { x: 0, y: -1.2, z: 0, pitch: 1.03, distance: 11, turn: 0, fov: 0.6 },
  result: { x: 0, y: -0.55, z: 0, pitch: 1.03, distance: 11.2, turn: 0, fov: 0.6 },
  above: { x: 0, y: -1.5, z: 0, pitch: 1.5, distance: 12.4, turn: 0, fov: 0.6 },
  aim: { x: 0, y: -1.1, z: 0, pitch: 1.03, distance: 11.9, turn: 0, fov: 0.6 },
  hack: { x: 0, y: -34.4, z: 0.3, pitch: 0.42, distance: 7.2, turn: 0, fov: 0.7 },
  town: { x: 0, y: 1.5, z: 1.3, pitch: 0.2, distance: 15.5, turn: 0.32, fov: 0.66 },
  podium: { x: 0, y: 1.9, z: 0.3, pitch: 0.4, distance: 13, turn: 0.24, fov: 0.62 },
};

export function createCamera() {
  return { now: { ...VIEWS.town }, want: { ...VIEWS.town }, shake: 0, eye: [0, 0, 0], view: null, projection: null, both: null, rays: null, width: 1, height: 1 };
}

export function cameraTo(camera, view, { cut = false } = {}) {
  camera.want = { ...view };
  if (cut) camera.now = { ...view };
}

const smooth = (v) => Math.max(0, Math.min(1, v)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, v)));

/** Ride along with a stone, stand back so it shares the frame with the rings, then close in. */
export function followStone(camera, stone) {
  const near = smooth((stone.y + 13) / 7);
  const home = smooth((stone.y + 4.4) / 1.8);
  const { aim, house } = VIEWS;
  const mix = (ride, wide, close) => (ride * (1 - near) + wide * near) * (1 - home) + close * home;
  camera.want = {
    x: stone.x * 0.35 * (1 - near), y: Math.min(aim.y, stone.y + 2.6 + near * 0.45) * (1 - home) + house.y * home, z: 0,
    pitch: mix(0.8, aim.pitch, house.pitch), distance: mix(11.4, aim.distance, house.distance), turn: 0, fov: house.fov,
  };
}

export function updateCamera(camera, dt, width, height, time) {
  const k = 1 - Math.exp(-dt * 4.2);
  for (const key of Object.keys(camera.now)) camera.now[key] += (camera.want[key] - camera.now[key]) * k;
  const c = camera.now;
  camera.shake *= Math.exp(-dt * 6);
  const wobble = camera.shake * 0.05;
  const sx = Math.sin(time * 61) * wobble;
  const sy = Math.cos(time * 47) * wobble;
  const flat = Math.cos(c.pitch) * c.distance;
  const eye = [c.x + Math.sin(c.turn) * flat + sx, c.y - Math.cos(c.turn) * flat + sy, c.z + Math.sin(c.pitch) * c.distance];
  // A narrow window needs a wider lens to keep the sheet in frame.
  const aspect = width / height;
  const fov = aspect < 1.5 ? 2 * Math.atan(Math.tan(c.fov / 2) * (1.5 / aspect)) : c.fov;
  camera.eye = eye;
  camera.view = lookAt(eye, [c.x + sx, c.y + sy, c.z], c.pitch > 1.45 ? [Math.sin(-c.turn), Math.cos(c.turn), 0] : [0, 0, 1]);
  camera.projection = perspective(fov, aspect, 0.5, 220);
  camera.both = multiply(camera.projection, camera.view);
  camera.width = width;
  camera.height = height;
  const v = camera.view;
  const ty = Math.tan(fov / 2);
  const tx = ty * aspect;
  // Columns: right·tx, up·ty, forward. A clip point (x, y, 1) times this is its ray.
  camera.rays = new Float32Array([v[0] * tx, v[4] * tx, v[8] * tx, v[1] * ty, v[5] * ty, v[9] * ty, -v[2], -v[6], -v[10]]);
}

/** World point to pixels, with depth so callers can scale labels. */
export function toScreen(camera, x, y, z = 0) {
  const m = camera.both;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  const cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  const cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  return { x: (cx * 0.5 + 0.5) * camera.width, y: (0.5 - cy * 0.5) * camera.height, w, scale: camera.projection[5] * camera.height * 0.5 / w };
}

/** Pixels to the point on the ice under them. */
export function toIce(camera, px, py) {
  const x = (px / camera.width) * 2 - 1;
  const y = 1 - (py / camera.height) * 2;
  const r = camera.rays;
  const d = [r[0] * x + r[3] * y + r[6], r[1] * x + r[4] * y + r[7], r[2] * x + r[5] * y + r[8]];
  if (d[2] >= -1e-4) return null;
  const t = -camera.eye[2] / d[2];
  return { x: camera.eye[0] + d[0] * t, y: camera.eye[1] + d[1] * t };
}
