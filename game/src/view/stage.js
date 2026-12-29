// Draws one frame of the rink: shadows, the mirror under the glass, the scene, then bloom. The game
// hands it stones, people and glass; it never decides anything about play.

import { GLASS_AREA, GLASS_COLUMNS, GLASS_ROWS } from '../sheet/glass.js';
import { beginTarget, drawMesh, finishTarget, freeMesh, freeTarget, lookAt, makeMesh, makeProgram, makeShadowTarget, makeTarget, makeTexture, multiply, openGl, orthographic, placed, refillMesh } from './gl.js';
import { buildRinkside } from './rinkside.js';
import * as shaders from './shaders.js';
import { SHAPE_LAYOUT, Shape, rgb } from './shapes.js';
import { SPARK_LAYOUT } from './sparks.js';
import { buildStone } from './stoneModel.js';

const DECAL_AREA = { x0: -2.375, y0: -14, width: 4.75, length: 17 };
const STILL = placed(0, 0, 0);
const PEOPLE_ROOM = 60000;

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStage(canvas) {
  const gl = openGl(canvas);
  const square = makeMesh(gl, new Float32Array([-1, -1, 3, -1, -1, 3]), [2]);
  const flat = (x0, y0, x1, y1, z) => makeMesh(gl, new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z]), [3]);
  const glassTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glassTexture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG8, GLASS_COLUMNS, GLASS_ROWS);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return {
    gl, canvas,
    programs: {
      solid: makeProgram(gl, shaders.SOLID_VERTEX, shaders.SOLID_FRAGMENT),
      shadow: makeProgram(gl, shaders.SOLID_VERTEX, shaders.SHADOW_FRAGMENT),
      ice: makeProgram(gl, shaders.FLAT_VERTEX, shaders.ICE_FRAGMENT),
      snow: makeProgram(gl, shaders.FLAT_VERTEX, shaders.SNOW_FRAGMENT),
      sky: makeProgram(gl, shaders.SKY_VERTEX, shaders.SKY_FRAGMENT),
      spark: makeProgram(gl, shaders.SPARK_VERTEX, shaders.SPARK_FRAGMENT),
      bright: makeProgram(gl, shaders.COPY_VERTEX, shaders.BRIGHT_FRAGMENT),
      blur: makeProgram(gl, shaders.COPY_VERTEX, shaders.BLUR_FRAGMENT),
      finish: makeProgram(gl, shaders.COPY_VERTEX, shaders.FINISH_FRAGMENT),
    },
    square, ice: flat(-2.48, -41, 2.48, 3.35, 0), snow: flat(-120, -60, 120, 130, -0.02),
    people: makeMesh(gl, new Float32Array(PEOPLE_ROOM * 12), SHAPE_LAYOUT, true), sparks: makeMesh(gl, new Float32Array(1600 * 8), SPARK_LAYOUT, true),
    stones: [], rims: [[1, 0.8, 0.3], [1, 0.35, 0.3]], scenery: null, look: null, lamps: [], decal: null, glassTexture, glassBytes: new Uint8Array(GLASS_COLUMNS * GLASS_ROWS * 2), glassVersion: -1,
    shadow: makeShadowTarget(gl, 2048), targets: null, quality: 'high', cheer: 0, flash: 0, dim: 0,
  };
}

/** Move the whole stage to another rink. `decal` is a canvas painted by the lettering. */
export function setRink(stage, look, decal, seed = 7) {
  const { gl } = stage;
  if (stage.scenery) for (const mesh of [stage.scenery.solid, stage.scenery.mirror]) freeMesh(gl, mesh);
  const built = buildRinkside(look, seeded(seed));
  stage.scenery = { solid: makeMesh(gl, built.solid, SHAPE_LAYOUT), mirror: makeMesh(gl, built.mirror, SHAPE_LAYOUT) };
  stage.lamps = built.lamps;
  stage.look = look;
  if (stage.decal) gl.deleteTexture(stage.decal);
  stage.decal = makeTexture(gl, decal.width, decal.height, { mips: true });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, decal);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
}

/** Paint the two sides' stones: [cap, trim] colours for you, then for the rival. */
export function setStoneColors(stage, pairs) {
  for (const mesh of stage.stones) freeMesh(stage.gl, mesh);
  stage.stones = pairs.map(([cap, trim], i) => makeMesh(stage.gl, buildStone(rgb(cap), i === 0 ? 'ring' : 'cross', rgb(trim)), SHAPE_LAYOUT));
  stage.rims = pairs.map(([cap]) => rgb(cap).map((c) => c * 0.75 + 0.25));
}

export function resizeStage(stage, width, height) {
  const { gl } = stage;
  if (stage.targets && stage.targets.scene.width === width && stage.targets.scene.height === height && stage.targets.quality === stage.quality) return;
  if (stage.targets) for (const key of ['scene', 'mirror', 'bloomA', 'bloomB']) freeTarget(gl, stage.targets[key]);
  stage.canvas.width = width;
  stage.canvas.height = height;
  const high = stage.quality === 'high';
  const w2 = Math.max(2, width >> 1);
  const h2 = Math.max(2, height >> 1);
  stage.targets = {
    quality: stage.quality,
    scene: makeTarget(gl, width, height, { samples: high ? 4 : 0 }),
    mirror: makeTarget(gl, high ? w2 : w2 >> 1, high ? h2 : h2 >> 1, { mips: true }),
    bloomA: makeTarget(gl, w2 >> 1, h2 >> 1, { depth: false }),
    bloomB: makeTarget(gl, w2 >> 1, h2 >> 1, { depth: false }),
  };
}

function sendGlass(stage, glass) {
  if (stage.glassVersion === glass.version && stage.glassOwner === glass) return;
  const { gl } = stage;
  const { polish, owner } = glass;
  for (let i = 0; i < polish.length; i++) {
    stage.glassBytes[i * 2] = polish[i] * 255;
    stage.glassBytes[i * 2 + 1] = owner[i] * 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, stage.glassTexture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GLASS_COLUMNS, GLASS_ROWS, gl.RG, gl.UNSIGNED_BYTE, stage.glassBytes);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  stage.glassVersion = glass.version;
  stage.glassOwner = glass;
}

function setLight(stage, { at }, frame) {
  const { gl, look } = stage;
  gl.uniform3fv(at.uSunDir, look.sunDir);
  gl.uniform3fv(at.uSunColor, look.sun);
  gl.uniform3fv(at.uSkyColor, look.sky);
  gl.uniform3fv(at.uGroundColor, look.ground);
  gl.uniform3fv(at.uFogColor, look.fog);
  gl.uniform3fv(at.uLampColor, look.lampColor);
  gl.uniform3fv(at.uEye, frame.eye);
  gl.uniform1f(at.uFogFar, look.fogFar);
  gl.uniform4fv(at.uLamps, frame.lamps);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, stage.shadow.texture);
  gl.uniform1i(at.uShadow, 0);
  gl.uniformMatrix4fv(at.uShadowMatrix, false, frame.shadowMatrix);
}

function drawSolids(stage, { at }, scene) {
  const { gl } = stage;
  gl.uniform1f(at.uCheer, stage.cheer);
  gl.uniform1f(at.uGloss, 0.12);
  gl.uniformMatrix4fv(at.uModel, false, STILL);
  drawMesh(gl, stage.scenery.solid);
  gl.uniform1f(at.uCheer, 0);
  drawMesh(gl, stage.people);
  gl.uniform1f(at.uGloss, 0.75);
  for (const s of scene.stones) {
    gl.uniformMatrix4fv(at.uModel, false, placed(s.x, s.y, s.z ?? 0, -s.angle, 0, s.scale ?? 1));
    drawMesh(gl, stage.stones[s.team]);
  }
  gl.uniformMatrix4fv(at.uModel, false, STILL);
}

function drawSky(stage, camera, time, flip) {
  const { gl, look } = stage;
  const { program, at } = stage.programs.sky;
  gl.useProgram(program);
  const rays = camera.rays.slice();
  if (flip) for (const i of [2, 5, 8]) rays[i] = -rays[i];
  gl.uniformMatrix3fv(at.uRays, false, rays);
  gl.uniform3fv(at.uSkyTop, look.skyTop);
  gl.uniform3fv(at.uSkyLow, look.skyLow);
  gl.uniform3fv(at.uAurora, look.aurora);
  gl.uniform3fv(at.uFogColor, look.fog);
  gl.uniform1f(at.uTime, time);
  gl.uniform1f(at.uStars, look.stars);
  drawMesh(gl, stage.square);
}

function nearestLamps(stage, camera) {
  const cx = camera.now.x;
  const cy = camera.now.y;
  const near = stage.lamps.map((l) => [l, (l[0] - cx) ** 2 + (l[1] - cy) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 12);
  const out = new Float32Array(48);
  near.forEach(([l], i) => out.set(l, i * 4));
  return out;
}

/** The people are posed afresh every frame by `pose(shape)`. */
function posePeople(stage, pose) {
  const shape = new Shape();
  pose(shape);
  const count = Math.min(PEOPLE_ROOM, shape.data.length / 12);
  refillMesh(stage.gl, stage.people, new Float32Array(shape.data.slice(0, count * 12)), count);
}

export function drawStage(stage, camera, scene, time) {
  const { gl, programs, targets, look } = stage;
  const high = stage.quality === 'high';
  sendGlass(stage, scene.glass);
  posePeople(stage, scene.pose);
  if (scene.sparks.count) refillMesh(gl, stage.sparks, scene.sparks.data, scene.sparks.count);
  else stage.sparks.count = 0;

  const cx = camera.now.x;
  const cy = camera.now.y + 0.6;
  const sun = look.sunDir;
  const span = camera.now.pitch < 0.5 ? 13 : 8.2;
  const shadowMatrix = multiply(orthographic(span, span, 1, 60), lookAt([cx + sun[0] * 30, cy + sun[1] * 30, sun[2] * 30], [cx, cy, 0], [0, 1, 0]));
  const frame = { eye: camera.eye, lamps: nearestLamps(stage, camera), shadowMatrix };

  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);

  // Shadows.
  gl.bindFramebuffer(gl.FRAMEBUFFER, stage.shadow.frame);
  gl.viewport(0, 0, stage.shadow.size, stage.shadow.size);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(programs.shadow.program);
  gl.uniformMatrix4fv(programs.shadow.at.uView, false, shadowMatrix);
  gl.uniform1f(programs.shadow.at.uTime, time);
  drawSolids(stage, programs.shadow, scene);

  // What the glass reflects: the same rink upside down, and the lights strung overhead.
  const upsideDown = multiply(camera.both, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]));
  beginTarget(gl, targets.mirror);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  drawSky(stage, camera, time, true);
  gl.useProgram(programs.solid.program);
  setLight(stage, programs.solid, { ...frame, eye: [camera.eye[0], camera.eye[1], -camera.eye[2]] });
  gl.uniformMatrix4fv(programs.solid.at.uView, false, upsideDown);
  gl.uniform1f(programs.solid.at.uTime, time);
  gl.uniform1f(programs.solid.at.uClip, 0.0);
  drawSolids(stage, programs.solid, scene);
  drawMesh(gl, stage.scenery.mirror);
  finishTarget(gl, targets.mirror);

  // The scene.
  beginTarget(gl, targets.scene);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(programs.solid.program);
  setLight(stage, programs.solid, frame);
  gl.uniformMatrix4fv(programs.solid.at.uView, false, camera.both);
  gl.uniform1f(programs.solid.at.uTime, time);
  gl.uniform1f(programs.solid.at.uClip, -5);
  drawSolids(stage, programs.solid, scene);

  const ice = programs.ice;
  gl.useProgram(ice.program);
  setLight(stage, ice, frame);
  gl.uniformMatrix4fv(ice.at.uView, false, camera.both);
  [stage.glassTexture, targets.mirror.texture, stage.decal].forEach((texture, i) => {
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  });
  gl.uniform1i(ice.at.uGlass, 1);
  gl.uniform1i(ice.at.uMirror, 2);
  gl.uniform1i(ice.at.uDecal, 3);
  gl.uniform4f(ice.at.uGlassArea, GLASS_AREA.x0, GLASS_AREA.y0, GLASS_AREA.width, GLASS_AREA.length);
  gl.uniform4f(ice.at.uDecalArea, DECAL_AREA.x0, DECAL_AREA.y0, DECAL_AREA.width, DECAL_AREA.length);
  gl.uniform2f(ice.at.uScreen, targets.scene.width, targets.scene.height);
  gl.uniform3fv(ice.at.uIceColor, look.iceColor);
  gl.uniform3fv(ice.at.uIceDeep, look.iceDeep);
  gl.uniform3fv(ice.at.uRingOuter, look.ringOuter);
  gl.uniform3fv(ice.at.uRingInner, look.ringInner);
  gl.uniform3fv(ice.at.uLineColor, look.line);
  gl.uniform1f(ice.at.uTime, time);
  gl.uniform1f(ice.at.uShine, look.shine);
  gl.uniform3fv(ice.at.uRimYou, stage.rims[0]);
  gl.uniform3fv(ice.at.uRimRival, stage.rims[1]);
  drawMesh(gl, stage.ice);

  const snow = programs.snow;
  gl.useProgram(snow.program);
  setLight(stage, snow, frame);
  gl.uniformMatrix4fv(snow.at.uView, false, camera.both);
  gl.uniform3fv(snow.at.uSnowColor, look.snowColor);
  gl.uniform3fv(snow.at.uSeaColor, look.seaColor);
  gl.uniform1f(snow.at.uTime, time);
  drawMesh(gl, stage.snow);
  gl.depthFunc(gl.LEQUAL);
  drawSky(stage, camera, time, false);
  gl.depthFunc(gl.LESS);

  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  gl.depthMask(false);
  gl.useProgram(programs.spark.program);
  gl.uniformMatrix4fv(programs.spark.at.uView, false, camera.both);
  gl.uniform1f(programs.spark.at.uPixels, camera.projection[5] * targets.scene.height * 0.5);
  drawMesh(gl, stage.sparks, gl.POINTS);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  finishTarget(gl, targets.scene);

  // Bloom and the finishing pass.
  gl.disable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE0);
  const pass = (target, { program, at }, texture, set) => {
    if (target) beginTarget(gl, target);
    else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, stage.canvas.width, stage.canvas.height);
    }
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(at.uImage, 0);
    if (set) set(at);
    drawMesh(gl, stage.square);
  };
  pass(targets.bloomA, programs.bright, targets.scene.texture);
  for (const spreadBy of high ? [1, 2.2, 4] : [1.6]) {
    pass(targets.bloomB, programs.blur, targets.bloomA.texture, (at) => gl.uniform2f(at.uStep, spreadBy / targets.bloomA.width, 0));
    pass(targets.bloomA, programs.blur, targets.bloomB.texture, (at) => gl.uniform2f(at.uStep, 0, spreadBy / targets.bloomA.height));
  }
  pass(null, programs.finish, targets.scene.texture, (at) => {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, targets.bloomA.texture);
    gl.uniform1i(at.uBloom, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(at.uFlash, stage.flash);
    gl.uniform1f(at.uDim, stage.dim);
  });
}

export { DECAL_AREA };
