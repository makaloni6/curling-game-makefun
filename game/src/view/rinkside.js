// The place around the sheet: boards, lantern posts, packed stands, market stalls, boats caught in
// the harbour ice and the lit town behind. Built once per rink from the theme's colours.

import { SHEET } from '../sheet/geometry.js';
import { buildSpectator } from './people.js';
import { Shape, rgb, shade } from './shapes.js';

const pick = (list, random) => list[Math.floor(random() * list.length)];

function lanternPost(shape, lamps, x, y, theme) {
  shape.place(x, y, 0);
  shape.lathe([[0.1, 0], [0.07, 0.1], [0.035, 0.18], [0.03, 1.62]], 6, theme.post);
  shape.bar([0, 0, 1.6], [x > 0 ? -0.26 : 0.26, 0, 1.74], 0.022, theme.post, { sides: 5 });
  shape.place(x + (x > 0 ? -0.26 : 0.26), y, 1.32);
  shape.lathe([[0.05, 0], [0.12, 0.05], [0.14, 0.18], [0.12, 0.31], [0.05, 0.36]], 8, theme.lamp, { glow: 1 });
  shape.lathe([[0.15, 0.35], [0.05, 0.43], [0, 0.45]], 8, theme.post);
  lamps.push([shape.at[0], y, 1.5, 0.62]);
}

function boards(shape, theme, random) {
  const y0 = SHEET.hackY - 2.4;
  const y1 = SHEET.boardY;
  const plank = 1.55;
  for (const side of [-1, 1]) {
    const inner = side * (SHEET.halfWidth + 0.1);
    const outer = inner + side * 0.13;
    let n = 0;
    for (let y = y0; y < y1 - 0.01; y += plank) {
      const end = Math.min(y + plank - 0.03, y1);
      const paint = n % 3 === 1 ? theme.trimA : n % 3 === 2 ? theme.trimB : theme.wood;
      shape.place(0, 0);
      shape.box(Math.min(inner, outer), y, 0, Math.max(inner, outer), end, 0.27, shade(paint, 0.9 + random() * 0.16), { top: theme.snow });
      if (n % 3 === 0) shape.box(Math.min(inner, outer) - 0.005, y + 0.62, 0.05, Math.max(inner, outer) + 0.005, y + 0.9, 0.2, theme.trimA);
      n++;
    }
  }
  for (let x = -SHEET.halfWidth - 0.2; x < SHEET.halfWidth + 0.1; x += 0.8) {
    const i = Math.round((x + 3) / 0.8);
    shape.place(0, 0).box(x, y1, 0, Math.min(x + 0.78, SHEET.halfWidth + 0.23), y1 + 0.22, 0.32, i % 2 ? theme.trimA : theme.trimB, { top: theme.snow });
  }
}

function stand(shape, theme, random, { x, y, turn, length, tiers, fill }) {
  const depth = 0.72;
  const rise = 0.36;
  for (let t = 0; t < tiers; t++) {
    shape.place(x, y, 0, turn);
    shape.box(-length / 2, t * depth, 0, length / 2, (t + 1) * depth, 0.16 + t * rise, shade(theme.wood, 0.72 + (t % 2) * 0.12), { top: shade(theme.wood, 1.05) });
    for (let s = -length / 2 + 0.3; s < length / 2 - 0.2; s += 0.52) {
      if (random() > fill) continue;
      const c = Math.cos(turn);
      const q = Math.sin(turn);
      const u = s + (random() - 0.5) * 0.12;
      const v = t * depth + 0.4;
      const club = random();
      const coat = club < 0.34 ? theme.home : club < 0.6 ? theme.away : pick(theme.coats, random);
      const hat = club < 0.34 ? pick([theme.homeTrim, theme.home], random) : club < 0.6 ? pick([theme.awayTrim, theme.away], random) : pick(theme.hats, random);
      const scarf = club < 0.34 ? theme.homeTrim : club < 0.6 ? theme.awayTrim : pick(theme.hats, random);
      buildSpectator(shape, x + u * c - v * q, y + u * q + v * c, 0.16 + t * rise, turn + Math.PI, shade(coat, 0.6 + random() * 0.3), shade(hat, 0.85), scarf, random, random() < 0.72);
    }
  }
}

function bunting(shape, theme, from, to, sag) {
  const steps = 14;
  let before = from;
  const at = (k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k - Math.sin(k * Math.PI) * sag];
  shape.place(0, 0);
  for (let i = 1; i <= steps; i++) {
    const p = at(i / steps);
    shape.bar(before, p, 0.008, theme.post, { sides: 3 });
    const m = [(before[0] + p[0]) / 2, (before[1] + p[1]) / 2, (before[2] + p[2]) / 2 - 0.2];
    shape.sway = [i, 0.02];
    shape.tri(before, p, m, i % 3 === 0 ? theme.trimA : i % 3 === 1 ? theme.trimB : theme.lamp);
    shape.sway = [0, 0];
    before = p;
  }
}

/** Bulbs on strings; also hung above the sheet for the glass to reflect. */
function fairyLights(shape, theme, from, to, sag, bulbs, size) {
  shape.place(0, 0);
  let before = null;
  for (let i = 0; i <= bulbs; i++) {
    const k = i / bulbs;
    const p = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k - Math.sin(k * Math.PI) * sag];
    if (before) shape.bar(before, p, 0.006, theme.post, { sides: 3 });
    shape.ball(p[0], p[1], p[2] - size, size, i % 4 === 3 ? theme.trimB : i % 4 === 1 ? theme.trimA : theme.lamp, { sides: 6, rows: 4, glow: 1 });
    before = p;
  }
}

function pine(shape, x, y, size, theme, random) {
  shape.place(x, y, 0, random() * 6, size);
  shape.lathe([[0.16, 0], [0.12, 0.7]], 5, theme.trunk);
  for (let i = 0; i < 4; i++) {
    const r = 1.15 - i * 0.25;
    const z = 0.5 + i * 0.72;
    shape.lathe([[r, z], [r * 0.55, z + 0.45, theme.pine], [0.05, z + 1.05, i > 1 ? theme.snow : shade(theme.pine, 1.25)]], 8, theme.pine, { hard: true });
    shape.lathe([[r * 0.6, z + 0.42], [0.04, z + 1.08]], 8, theme.snow, { hard: true });
  }
}

function house(shape, x, y, turn, w, d, h, wall, theme, random) {
  shape.place(x, y, 0, turn);
  shape.box(-w / 2, -d / 2, 0, w / 2, d / 2, h, wall);
  const roof = h + w * 0.52;
  const e = 0.22;
  shape.quad([-w / 2 - e, -d / 2 - e, h - 0.12], [0, -d / 2 - e, roof], [0, d / 2 + e, roof], [-w / 2 - e, d / 2 + e, h - 0.12], theme.snow);
  shape.quad([0, -d / 2 - e, roof], [w / 2 + e, -d / 2 - e, h - 0.12], [w / 2 + e, d / 2 + e, h - 0.12], [0, d / 2 + e, roof], theme.snow);
  shape.tri([-w / 2, -d / 2, h], [w / 2, -d / 2, h], [0, -d / 2, roof - 0.1], wall);
  shape.bar([-w / 2 - e, -d / 2 - e, h - 0.16], [0, -d / 2 - e, roof - 0.04], 0.06, theme.trunk, { sides: 4 });
  shape.bar([w / 2 + e, -d / 2 - e, h - 0.16], [0, -d / 2 - e, roof - 0.04], 0.06, theme.trunk, { sides: 4 });
  for (let z = 0.55; z < h - 0.5; z += 1.0) {
    for (let u = -w / 2 + 0.45; u < w / 2 - 0.3; u += 0.85) {
      const lit = random() < 0.78;
      shape.box(u - 0.2, -d / 2 - 0.04, z, u + 0.2, -d / 2 - 0.01, z + 0.52, lit ? theme.window : rgb(0x2c3a4e), { glow: lit ? 0.9 : 0 });
      shape.box(u - 0.24, -d / 2 - 0.09, z - 0.06, u + 0.24, -d / 2, z, theme.snow);
    }
  }
  shape.box(w * 0.16, 0, h, w * 0.16 + 0.34, 0.34, roof + 0.35, shade(wall, 0.7), { top: theme.snow });
}

function stall(shape, lamps, x, y, turn, theme, stripe) {
  shape.place(x, y, 0, turn);
  shape.box(-1, -0.3, 0, 1, 0.3, 0.8, theme.wood, { top: rgb(0xe9d2a8) });
  for (const u of [-0.95, 0.95]) for (const v of [-0.6, 0.6]) shape.bar([u, v, 0], [u, v, 1.9], 0.035, theme.post, { sides: 4 });
  for (let i = 0; i < 6; i++) {
    const a = -1.15 + i * 0.3833;
    shape.quad([a, -0.95, 1.72], [a + 0.3833, -0.95, 1.72], [a + 0.3833, 0, 2.3], [a, 0, 2.3], i % 2 ? stripe : theme.snow);
    shape.quad([a, 0, 2.3], [a + 0.3833, 0, 2.3], [a + 0.3833, 0.95, 1.72], [a, 0.95, 1.72], i % 2 ? stripe : theme.snow);
  }
  for (const u of [-0.5, 0, 0.5]) shape.ball(u, -0.75, 1.58, 0.075, theme.lamp, { sides: 6, rows: 4, glow: 1 });
  lamps.push([x, y - 0.4, 1.5, 0.55]);
}

function boat(shape, x, y, turn, size, hull, theme) {
  shape.place(x, y, -0.05, turn, size);
  const ribs = [[-2.4, 0.55], [-1.2, 0.85], [0.4, 0.9], [1.7, 0.62], [2.7, 0.04]];
  for (let i = 0; i < ribs.length - 1; i++) {
    const [a, wa] = ribs[i];
    const [b, wb] = ribs[i + 1];
    for (const s of [-1, 1]) {
      shape.quad([a, s * wa * 0.7, 0], [b, s * wb * 0.7, 0], [b, s * wb, 0.72 + (i === 3 ? 0.22 : 0)], [a, s * wa, 0.72], hull);
      shape.quad([a, s * wa, 0.7], [b, s * wb, 0.7 + (i === 3 ? 0.22 : 0)], [b, s * wb * 1.05, 0.82 + (i === 3 ? 0.22 : 0)], [a, s * wa * 1.05, 0.82], theme.snow);
    }
    shape.quad([a, -wa, 0.62], [b, -wb, 0.62], [b, wb, 0.62], [a, wa, 0.62], theme.snow);
  }
  shape.box(-1.6, -0.45, 0.6, -0.2, 0.45, 1.45, theme.wood, { top: theme.snow });
  shape.box(-1.3, -0.47, 0.95, -0.6, -0.45, 1.25, theme.window, { glow: 0.9 });
  shape.box(-0.2, -0.3, 0.95, -0.18, 0.3, 1.25, theme.window, { glow: 0.9 });
  shape.bar([0.3, 0, 0.6], [0.3, 0, 4.4], 0.05, theme.trunk, { sides: 5 });
  shape.bar([0.3, 0, 1.6], [-2.0, 0, 1.9], 0.035, theme.trunk, { sides: 4 });
  for (let i = 1; i < 8; i++) {
    const k = i / 8;
    shape.ball(0.3 + 2.3 * k, 0, 4.4 - 3.5 * k, 0.07, i % 2 ? theme.lamp : theme.trimA, { sides: 5, rows: 3, glow: 1 });
    shape.ball(0.3 - 2.5 * k, 0, 4.4 - 3.5 * k, 0.07, i % 2 ? theme.lamp : theme.trimB, { sides: 5, rows: 3, glow: 1 });
  }
}

function lighthouse(shape, x, y, theme) {
  shape.place(x, y, 0);
  const bands = [];
  for (let i = 0; i <= 6; i++) bands.push([1.5 - i * 0.12, i * 1.5, i % 2 ? theme.trimA : theme.snow]);
  shape.lathe(bands, 12, theme.snow, { hard: true });
  shape.lathe([[1.15, 9], [1.15, 9.3]], 12, theme.post);
  shape.lathe([[0.5, 9.3], [0.5, 10.4]], 8, theme.lamp, { glow: 1 });
  shape.lathe([[0.8, 10.4], [0, 11.4]], 8, theme.trimA);
}

/** Build everything that stands still. Returns the solids, the mirror-only lights and the lamps. */
export function buildRinkside(theme, random) {
  const shape = new Shape();
  const lamps = [];
  boards(shape, theme, random);
  const poles = [];
  for (let y = -40; y <= 3.4; y += 3.1) {
    for (const side of [-1, 1]) lanternPost(shape, lamps, side * (SHEET.halfWidth + 0.52), y, theme);
    poles.push(y);
  }
  for (let i = 0; i < poles.length - 1; i++) {
    for (const side of [-1, 1]) fairyLights(shape, theme, [side * 2.9, poles[i], 1.72], [side * 2.9, poles[i + 1], 1.72], 0.32, 9, 0.034);
  }
  for (const side of [-1, 1]) {
    stand(shape, theme, random, { x: side * 3.55, y: -4.2, turn: side > 0 ? -Math.PI / 2 : Math.PI / 2, length: 15.6, tiers: 5, fill: 0.93 });
    stand(shape, theme, random, { x: side * 3.55, y: -26, turn: side > 0 ? -Math.PI / 2 : Math.PI / 2, length: 20, tiers: 2, fill: 0.6 });
  }
  stand(shape, theme, random, { x: 0, y: 4.35, turn: 0, length: 7.4, tiers: 5, fill: 0.95 });
  for (const side of [-1, 1]) {
    stall(shape, lamps, side * 6.3, 6.4, side * -0.5, theme, side > 0 ? theme.trimA : theme.trimB);
    stall(shape, lamps, side * 9.4, 8.6, side * -0.3, theme, side > 0 ? theme.trimB : theme.trimA);
    bunting(shape, theme, [side * 3.9, 4.4, 2.6], [side * 7.4, 6.2, 2.9], 0.4);
    shape.place(side * 3.9, 4.4, 0).bar([0, 0, 0], [0, 0, 2.7], 0.05, theme.post);
  }
  if (theme.boats) {
    boat(shape, -11.4, -2.5, 1.2, 1.25, theme.trimB, theme);
    boat(shape, 11.8, 0.5, 1.9, 1.35, theme.trimA, theme);
    boat(shape, 12.6, -12, 1.5, 1.2, theme.wood, theme);
    boat(shape, -12.8, -14, 1.7, 1.3, theme.trimA, theme);
    boat(shape, -13.5, 9, 0.6, 1.4, theme.wood, theme);
  }
  for (let i = 0; i < theme.pines; i++) {
    const side = random() < 0.5 ? -1 : 1;
    pine(shape, side * (8.6 + random() * 9), -36 + random() * 50, 0.9 + random() * 0.9, theme, random);
  }
  for (let i = 0; i < 17; i++) {
    const x = -30 + i * 3.8 + random() * 1.2;
    const y = 17 + Math.abs(x) * 0.16 + random() * 4 + (i % 2) * 5;
    house(shape, x, y, (random() - 0.5) * 0.3, 2.6 + random() * 1.4, 3, 2.4 + random() * 2.6, pick(theme.walls, random), theme, random);
  }
  if (theme.lighthouse) lighthouse(shape, 15.5, 15, theme);
  for (let i = 0; i < 16; i++) {
    const x = -78 + i * 10.5 + random() * 5;
    const r = 11 + random() * 9;
    shape.place(x, 68 + random() * 14, -1);
    shape.lathe([[r, 0], [r * 0.6, r * 0.34], [r * 0.24, r * 0.66, theme.hillTop], [0, r * 0.8 + random() * 2, theme.hillTop]], 9, theme.hill, { hard: true });
  }
  const mirror = new Shape();
  for (let y = -39; y < 6; y += 1.9) fairyLights(mirror, theme, [-3.2, y, 4.2], [3.2, y + 0.9, 4.2], 0.6, 11, 0.085);
  return { solid: shape.finish(), mirror: mirror.finish(), lamps };
}
