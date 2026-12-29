// The curlers: whittled wooden figures with painted faces, scarves, and their club's mark on the
// back (a ring for you, a cross for the rival, the same marks as on the stones). A figure faces +y.

import { BIRCH, SKIN } from './people.js';
import { rgb, shade } from './shapes.js';

const TROUSERS = rgb(0x39415a);
const BOOT = rgb(0x6b4229);
const SOLE = rgb(0x2b1c14);
const INK = rgb(0x1d1a22);
const BLUSH = rgb(0xe07a62);
const HAIR = [0x5a3420, 0x2a2024, 0xb8682c, 0xd9b25c, 0x8c8a90].map(rgb);

/** `mark` is 'ring' or 'cross'; `look` picks skin and hair, and odd looks wear a braid. */
export function makeKit(coat, trim, hat, mark, look = 0) {
  const wool = rgb(hat);
  return {
    coat: rgb(coat), trim: rgb(trim), hat: wool, scarf: wool.map((c) => c * 1.15 + 0.13), mark,
    skin: SKIN[look % SKIN.length], hair: HAIR[look % HAIR.length], braid: look % 2 === 1,
  };
}

/** A frame on a leaning back: `at(u, v, w)` is u across, v out of the chest, w up the spine from the hip. */
function spine(hip, lean) {
  const c = Math.cos(lean);
  const s = Math.sin(lean);
  return (u, v, w) => [hip[0] + u, hip[1] + v * c + w * s, hip[2] - v * s + w * c];
}

/** The coat: eight flat sides through a stack of [height, half width, half depth, colour]. */
function coat(shape, at, kit) {
  const stack = [
    [-0.09, 0.2, 0.15], [-0.03, 0.205, 0.155, kit.trim], [0.12, 0.18, 0.135, kit.coat], [0.36, 0.225, 0.15, kit.coat], [0.47, 0.215, 0.135, kit.coat], [0.57, 0.09, 0.08, shade(kit.coat, 1.08)],
  ];
  const corner = ([w, across, deep], k) => {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    return at(Math.cos(a) * across * 1.06, Math.sin(a) * deep * 1.06, w);
  };
  for (let i = 1; i < stack.length; i++) {
    for (let k = 0; k < 8; k++) shape.quad(corner(stack[i - 1], k), corner(stack[i - 1], k + 1), corner(stack[i], k + 1), corner(stack[i], k), stack[i][3]);
  }
}

/** The club's mark, sewn on the back (`face` -1) or the chest (1). */
function badge(shape, at, kit, face) {
  const height = 0.27;
  const patch = (u, w, lift) => at(u * -face, face * (0.146 + lift), height + w);
  const disc = (r, lift, color) => {
    const p = Array.from({ length: 8 }, (_, k) => [Math.cos(((k + 0.5) / 8) * Math.PI * 2) * r, Math.sin(((k + 0.5) / 8) * Math.PI * 2) * r]);
    for (let k = 1; k < 7; k++) shape.tri(patch(p[0][0], p[0][1], lift), patch(p[k][0], p[k][1], lift), patch(p[k + 1][0], p[k + 1][1], lift), color);
  };
  const strip = (w, h, lift, color) => shape.quad(patch(-w, -h, lift), patch(w, -h, lift), patch(w, h, lift), patch(-w, h, lift), color);
  disc(0.115, 0.012, kit.hat);
  if (kit.mark === 'ring') {
    disc(0.092, 0.02, kit.trim);
    disc(0.055, 0.028, kit.coat);
  } else {
    strip(0.085, 0.026, 0.02, kit.trim);
    strip(0.026, 0.085, 0.02, kit.trim);
  }
}

/** Head, hat, hair and a painted face. `glad` opens the mouth. */
function head(shape, kit, [x, y, z], glad) {
  const flat = Math.PI / 8;
  const ring = (stack, dx = 0, dy = 0) => {
    for (let i = 1; i < stack.length; i++) {
      const [r0, z0] = stack[i - 1];
      const [r1, z1, color] = stack[i];
      for (let k = 0; k < 8; k++) {
        const a = flat + (k * Math.PI) / 4;
        const b = a + Math.PI / 4;
        const p = (r, t, h) => [x + dx + Math.cos(t) * r, y + dy + Math.sin(t) * r, z + h];
        shape.quad(p(r0, a, z0), p(r0, b, z0), p(r1, b, z1), p(r1, a, z1), color);
      }
    }
  };
  ring([[0.07, -0.15], [0.125, -0.09, kit.skin], [0.142, 0.05, kit.skin]]);
  ring([[0.1, -0.1], [0.138, -0.04, kit.hair], [0.146, 0.05, kit.hair]], 0, -0.028);
  if (kit.braid) shape.bar([x + 0.09, y - 0.12, z - 0.02], [x + 0.13, y - 0.2, z - 0.24], 0.04, kit.hair, { sides: 5, r2: 0.022 });
  ring([[0.15, 0.035], [0.168, 0.05, kit.trim], [0.168, 0.105, kit.trim], [0.15, 0.115, kit.trim]]);
  ring([[0.153, 0.11], [0.145, 0.17, kit.hat], [0.095, 0.245, kit.hat], [0.0, 0.27, kit.hat]]);
  shape.ball(x, y, z + 0.29, 0.062, kit.trim, { sides: 6, rows: 3 });

  const blush = kit.skin.map((c, i) => c * 0.55 + BLUSH[i] * 0.45);
  const front = y + 0.131;
  const paint = (cx, cz, w, h, color, out = 0.004) => shape.quad([x + cx + w, front + out, z + cz - h], [x + cx - w, front + out, z + cz - h], [x + cx - w, front + out, z + cz + h], [x + cx + w, front + out, z + cz + h], color);
  for (const side of [-1, 1]) {
    paint(side * 0.034, 0.0, 0.012, 0.019, INK);
    // Cheeks sit on the two slanted sides of the face.
    const cheek = (t, h) => [x + side * (0.056 + t * 0.045), front + 0.004 - t * 0.045, z + h];
    shape.quad(cheek(0.15, -0.056), cheek(0.75, -0.056), cheek(0.75, -0.026), cheek(0.15, -0.026), blush);
  }
  shape.tri([x - 0.017, front, z - 0.038], [x, front + 0.05, z - 0.034], [x, front, z + 0.004], shade(kit.skin, 0.94));
  shape.tri([x + 0.017, front, z - 0.038], [x, front, z + 0.004], [x, front + 0.05, z - 0.034], shade(kit.skin, 0.82));
  if (glad) {
    // A grin: wide at the top, with teeth.
    const at = (cx, cz) => [x + cx, front + 0.003, z + cz];
    shape.quad(at(0.022, -0.088), at(-0.022, -0.088), at(-0.042, -0.05), at(0.042, -0.05), rgb(0x8c2a2c));
    paint(0, -0.055, 0.034, 0.005, rgb(0xfff6ea), 0.006);
  } else paint(0, -0.062, 0.024, 0.005, INK, -0.001);
}

/** A scarf wound at the neck, both ends blown behind the shoulder. */
function scarf(shape, at, kit, flap) {
  const loop = (w, r, color) => Array.from({ length: 8 }, (_, k) => {
    const p = (t, h, rr) => at(Math.cos((t * Math.PI) / 4) * rr, Math.sin((t * Math.PI) / 4) * rr * 0.92, h);
    shape.quad(p(k, w, r), p(k + 1, w, r), p(k + 1, w + 0.045, r + 0.012), p(k, w + 0.045, r + 0.012), color);
    return shape.quad(p(k, w + 0.045, r + 0.012), p(k + 1, w + 0.045, r + 0.012), p(k + 1, w + 0.08, r - 0.04), p(k, w + 0.08, r - 0.04), color);
  });
  loop(0.49, 0.145, kit.scarf);
  const tail = (u, length) => {
    for (let i = 0; i < length; i++) {
      const w = 0.52 - i * 0.075;
      const out = (k) => -0.155 - k * 0.022 - Math.sin(flap + k) * 0.012 * k;
      const color = i % 2 ? kit.trim : kit.scarf;
      shape.quad(at(u - 0.036, out(i), w), at(u + 0.036, out(i), w), at(u + 0.036, out(i + 1), w - 0.075), at(u - 0.036, out(i + 1), w - 0.075), color);
    }
  };
  tail(-0.125, 4);
  tail(-0.16, 3);
}

/** Coat, badges, scarf and head on one leaning spine. Returns the spine to hang arms on. */
function upperBody(shape, kit, hip, lean, { glad = false, flap = 0, nod = 0.1 } = {}) {
  const at = spine(hip, lean);
  coat(shape, at, kit);
  badge(shape, at, kit, -1);
  badge(shape, at, kit, 1);
  scarf(shape, at, kit, flap);
  const neck = at(0, 0, 0.58);
  head(shape, kit, [neck[0], neck[1] + nod * Math.sin(lean), neck[2] + 0.13], glad);
  return at;
}

/** A sleeve with a cuff, a bent elbow when `elbow` is given, and a mitten. */
function arm(shape, kit, shoulder, hand, elbow = null) {
  const mid = elbow ?? [0, 1, 2].map((i) => (shoulder[i] + hand[i]) / 2);
  const wrist = [0, 1, 2].map((i) => mid[i] + (hand[i] - mid[i]) * 0.72);
  shape.bar(shoulder, mid, 0.075, kit.coat, { sides: 6, r2: 0.066 });
  shape.bar(mid, wrist, 0.066, kit.coat, { sides: 6, r2: 0.06 });
  shape.bar(wrist, [0, 1, 2].map((i) => mid[i] + (hand[i] - mid[i]) * 0.9), 0.07, kit.trim, { sides: 6 });
  shape.ball(hand[0], hand[1], hand[2], 0.068, kit.scarf, { sides: 6, rows: 3 });
}

function boot(shape, x, y) {
  shape.box(x - 0.06, y - 0.09, 0, x + 0.06, y + 0.19, 0.03, SOLE);
  shape.box(x - 0.055, y - 0.085, 0.03, x + 0.055, y + 0.17, 0.085, BOOT);
  shape.box(x - 0.055, y - 0.085, 0.085, x + 0.055, y + 0.05, 0.17, shade(BOOT, 1.12));
}

function legs(shape, stride) {
  for (const side of [-1, 1]) {
    const reach = stride * side;
    shape.bar([side * 0.09, 0, 0.8], [side * 0.13, reach * 0.55 + 0.03, 0.44], 0.098, TROUSERS, { sides: 6, r2: 0.082 });
    shape.bar([side * 0.13, reach * 0.55 + 0.03, 0.46], [side * 0.13, reach, 0.13], 0.082, TROUSERS, { sides: 6, r2: 0.064 });
    boot(shape, side * 0.13, reach);
  }
}

/** A pad on a birch handle. `turn` swings the pad about the handle. */
function broom(shape, kit, grip, foot, turn) {
  shape.bar(grip, [foot[0], foot[1], foot[2] + 0.06], 0.02, BIRCH, { sides: 5 });
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u, v, z) => [foot[0] + u * c - v * s, foot[1] + u * s + v * c, z];
  const pad = (z0, z1, w, d, colour) => {
    shape.quad(at(-w, -d, z1), at(w, -d, z1), at(w, d, z1), at(-w, d, z1), colour);
    shape.quad(at(-w, -d, z0), at(w, -d, z0), at(w, -d, z1), at(-w, -d, z1), shade(colour, 0.8));
    shape.quad(at(w, d, z0), at(-w, d, z0), at(-w, d, z1), at(w, d, z1), shade(colour, 0.7));
    shape.quad(at(-w, d, z0), at(-w, -d, z0), at(-w, -d, z1), at(-w, d, z1), shade(colour, 0.8));
    shape.quad(at(w, -d, z0), at(w, d, z0), at(w, d, z1), at(w, -d, z1), shade(colour, 0.8));
  };
  pad(0.0, 0.04, 0.165, 0.068, rgb(0xfdf6e3));
  pad(0.04, 0.085, 0.14, 0.05, kit.scarf);
}

/** World to figure: the spot (x, y) as seen by a figure already placed. */
function seenFrom(shape, x, y) {
  const c = Math.cos(shape.turn);
  const s = Math.sin(shape.turn);
  const dx = x - shape.at[0];
  const dy = y - shape.at[1];
  return [dx * c + dy * s, -dx * s + dy * c, 0];
}

/** A sweeper beside a running stone. `side` is the side of the stone they walk on. */
export function buildSweeper(shape, kit, x, y, side, scrub, effort) {
  shape.carved = true;
  shape.place(x + side * 0.78, y + 0.34, 0, side > 0 ? Math.PI * 0.62 : -Math.PI * 0.62);
  legs(shape, 0.2 + Math.sin(scrub * 0.32) * 0.16);
  const lean = 0.36 + effort * 0.36;
  const at = upperBody(shape, kit, [0, 0, 0.82], lean, { flap: scrub * 0.6, glad: effort > 0.5 });
  const foot = seenFrom(shape, x + Math.sin(scrub) * 0.13 * effort + side * 0.05, y + 0.3 + side * 0.05);
  const chest = at(0, 0.2, 0.42);
  const grip = [0.09, chest[1] + 0.06, chest[2] + 0.02];
  const low = [0, 1, 2].map((i) => grip[i] + (foot[i] - grip[i]) * 0.42);
  arm(shape, kit, at(0.22, 0.02, 0.44), grip, at(0.31, 0.1, 0.26));
  arm(shape, kit, at(-0.22, 0.02, 0.44), low);
  broom(shape, kit, grip, foot, 0);
  shape.carved = false;
}

/** The skip behind the house, holding a broom on the ice for the thrower to aim at. */
export function buildSkip(shape, kit, x, y, calling) {
  shape.carved = true;
  shape.place(x + 0.42, y + 0.75, 0, Math.PI * 0.84);
  legs(shape, 0.1);
  const at = upperBody(shape, kit, [0, 0, 0.82], 0.16, { glad: calling });
  const grip = [0.14, 0.38, 1.12];
  broom(shape, kit, grip, seenFrom(shape, x, y), 0.4);
  arm(shape, kit, at(0.22, 0, 0.43), grip);
  arm(shape, kit, at(-0.22, 0, 0.43), calling ? [-0.64, 0.22, 1.62] : [-0.3, 0.3, 0.98]);
  shape.carved = false;
}

/** The thrower, low in the slide behind the stone at (x, y). */
export function buildThrower(shape, kit, x, y) {
  shape.carved = true;
  shape.place(x, y, 0, 0);
  const at = upperBody(shape, kit, [-0.05, -0.98, 0.36], 1.12, { nod: 0.02 });
  arm(shape, kit, at(0.2, 0.03, 0.44), [0.02, -0.02, 0.24]);
  arm(shape, kit, at(-0.2, 0.03, 0.44), [-0.52, -0.2, 0.16]);
  shape.bar([-0.52, -0.2, 0.14], [-0.62, 0.62, 0.05], 0.02, BIRCH, { sides: 5 });
  shape.bar([-0.14, -0.98, 0.34], [-0.2, -0.55, 0.16], 0.1, TROUSERS, { sides: 6, r2: 0.08 });
  boot(shape, -0.19, -0.5);
  shape.bar([0.05, -1.0, 0.32], [0.12, -1.95, 0.1], 0.095, TROUSERS, { sides: 6, r2: 0.06 });
  shape.box(0.06, -2.12, 0, 0.18, -1.9, 0.16, BOOT);
  shape.carved = false;
}

/** A curler who has just won, broom overhead, hopping to `beat`. */
export function buildWinner(shape, kit, x, y, beat) {
  shape.carved = true;
  shape.place(x, y, Math.max(0, Math.sin(beat)) * 0.16, Math.PI + Math.sin(beat * 0.5) * 0.35);
  legs(shape, 0.07);
  const at = upperBody(shape, kit, [0, 0, 0.82], 0.03, { glad: true, flap: beat });
  const lift = 1.98 + Math.sin(beat) * 0.06;
  for (const side of [-1, 1]) arm(shape, kit, at(side * 0.22, 0, 0.43), [side * 0.34, 0.1, lift], [side * 0.36, 0.04, 1.56]);
  shape.bar([-0.62, 0.1, lift - 0.02], [0.66, 0.1, lift + 0.1], 0.022, BIRCH, { sides: 5 });
  shape.box(0.64, 0.02, lift - 0.02, 0.7, 0.18, lift + 0.24, kit.scarf);
  shape.box(0.7, 0.0, lift - 0.04, 0.76, 0.2, lift + 0.26, rgb(0xfdf6e3));
  shape.carved = false;
}
