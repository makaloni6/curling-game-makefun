// Everyone at the rink: the crowd in woolly hats, the two sweepers, the skip with the target broom
// and the thrower in the slide. Seen mostly from above, so hats and shoulders do the talking.

import { rgb, shade } from './shapes.js';

const SKIN = [0xf1c7a3, 0xd9a273, 0xa9714a, 0x7a4a30, 0xf6d5bd].map(rgb);
const DARK = rgb(0x23262f);
const BIRCH = rgb(0xd9b888);

/** A spectator, seated or standing, facing `turn`. */
export function buildSpectator(shape, x, y, z, turn, coat, hat, scarf, random, seated = true) {
  const phase = random() * 40;
  shape.sway = [phase, 0.045];
  shape.place(x, y, z, turn, 0.94 + random() * 0.18);
  const hip = seated ? 0.02 : 0.5;
  if (!seated) shape.box(-0.12, -0.08, 0, 0.12, 0.08, 0.52, shade(coat, 0.45));
  else shape.box(-0.15, 0.05, 0.0, 0.15, 0.42, 0.13, shade(coat, 0.5));
  shape.lathe([[0.19, hip], [0.245, hip + 0.2], [0.225, hip + 0.42], [0.1, hip + 0.55]], 7, coat);
  shape.lathe([[0.13, hip + 0.49], [0.15, hip + 0.54], [0.11, hip + 0.6]], 7, scarf);
  const skin = SKIN[Math.floor(random() * SKIN.length)];
  shape.ball(0, 0.02, hip + 0.69, 0.115, skin, { sides: 7, rows: 4 });
  shape.lathe([[0.135, hip + 0.7], [0.14, hip + 0.76], [0.1, hip + 0.86], [0, hip + 0.9]], 7, hat);
  shape.lathe([[0.146, hip + 0.69], [0.15, hip + 0.745]], 7, shade(hat, 1.35));
  if (random() < 0.6) shape.ball(0, 0, hip + 0.92, 0.052, rgb(0xfff3dc), { sides: 5, rows: 3 });
  const mood = random();
  if (mood < 0.16) {
    // A mug, a mitten in the air, or a pennant in the club colour.
    shape.bar([0.2, 0.06, hip + 0.4], [0.3, 0.16, hip + 0.86], 0.05, coat, { sides: 5 });
    shape.bar([0.3, 0.16, hip + 0.8], [0.3, 0.18, hip + 1.35], 0.012, BIRCH, { sides: 4 });
    shape.tri([0.3, 0.18, hip + 1.33], [0.3, 0.2, hip + 1.08], [0.66, 0.24, hip + 1.2], scarf);
  } else if (mood < 0.3) {
    shape.bar([0.2, 0.05, hip + 0.4], [0.16, 0.3, hip + 0.36], 0.05, coat, { sides: 5 });
    shape.lathe([[0.05, hip + 0.34], [0.055, hip + 0.46], [0, hip + 0.47]], 6, rgb(0xf4ead2), { x: 0.13, y: 0.32 });
  } else if (mood < 0.42) {
    shape.bar([0.2, 0.0, hip + 0.42], [0.34, 0.05, hip + 0.8], 0.05, coat, { sides: 5 });
    shape.bar([-0.2, 0.0, hip + 0.42], [-0.34, 0.05, hip + 0.8], 0.05, coat, { sides: 5 });
    shape.ball(0.35, 0.05, hip + 0.85, 0.06, scarf, { sides: 5, rows: 3 });
    shape.ball(-0.35, 0.05, hip + 0.85, 0.06, scarf, { sides: 5, rows: 3 });
  }
  shape.sway = [0, 0];
}

function curlerBody(shape, kit, lean) {
  const { coat, trim } = kit;
  const top = [0, lean, 1.28];
  shape.bar([0, 0, 0.82], [top[0], top[1], top[2]], 0.17, coat, { sides: 8, r2: 0.2 });
  shape.bar([top[0], top[1], top[2]], [0, lean * 1.18, 1.44], 0.2, coat, { sides: 8, r2: 0.08 });
  shape.bar([-0.02, lean * 0.45 - 0.17, 0.98], [-0.02, lean * 1.0 - 0.17, 1.34], 0.05, trim, { sides: 5 });
  const head = [0, lean * 1.32 + 0.03, 1.56];
  shape.ball(head[0], head[1], head[2], 0.115, kit.skin, { sides: 8, rows: 5 });
  shape.ball(head[0], head[1] - 0.01, head[2] + 0.03, 0.137, kit.hat, { sides: 9, rows: 4, from: -0.1 });
  shape.lathe([[0.142, head[2] + 0.0], [0.15, head[2] + 0.055], [0.138, head[2] + 0.07]], 9, trim, { x: head[0], y: head[1] - 0.01 });
  shape.ball(head[0], head[1] - 0.01, head[2] + 0.19, 0.055, trim, { sides: 6, rows: 4 });
  return top;
}

const legs = (shape, stride, colour = DARK) => {
  for (const side of [-1, 1]) {
    const reach = stride * side;
    shape.bar([side * 0.09, 0, 0.84], [side * 0.13, reach * 0.55, 0.42], 0.085, colour, { sides: 6 });
    shape.bar([side * 0.13, reach * 0.55, 0.42], [side * 0.13, reach, 0.07], 0.07, colour, { sides: 6 });
    shape.box(side * 0.13 - 0.05, reach - 0.08, 0, side * 0.13 + 0.05, reach + 0.18, 0.09, rgb(0x0f1116));
  }
};

function broom(shape, hands, head, turn, kit) {
  shape.bar(hands, [head[0], head[1], head[2] + 0.06], 0.017, BIRCH, { sides: 5 });
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const at = (u, v, z) => [head[0] + u * c - v * s, head[1] + u * s + v * c, z];
  const pad = (z0, z1, w, d, colour) => {
    shape.quad(at(-w, -d, z1), at(w, -d, z1), at(w, d, z1), at(-w, d, z1), colour);
    shape.quad(at(-w, -d, z0), at(w, -d, z0), at(w, -d, z1), at(-w, -d, z1), shade(colour, 0.8));
    shape.quad(at(w, d, z0), at(-w, d, z0), at(-w, d, z1), at(w, d, z1), shade(colour, 0.7));
    shape.quad(at(-w, d, z0), at(-w, -d, z0), at(-w, -d, z1), at(-w, d, z1), shade(colour, 0.8));
    shape.quad(at(w, -d, z0), at(w, d, z0), at(w, d, z1), at(w, -d, z1), shade(colour, 0.8));
  };
  pad(0.0, 0.035, 0.155, 0.062, rgb(0xfdf6e3));
  pad(0.035, 0.075, 0.13, 0.045, kit.trim);
}

/** A sweeper beside a running stone. `side` is the side of the stone they walk on. */
export function buildSweeper(shape, kit, x, y, side, scrub, effort) {
  // The body walks beside the line and leans over a brush that scrubs across it.
  const bodyX = x + side * 0.78;
  const bodyY = y + 0.34;
  shape.place(bodyX, bodyY, 0, side > 0 ? Math.PI * 0.62 : -Math.PI * 0.62);
  legs(shape, 0.2 + Math.sin(scrub * 0.32) * 0.16);
  const lean = 0.2 + effort * 0.26;
  curlerBody(shape, kit, lean);
  const brush = [x + Math.sin(scrub) * 0.13 * effort + side * 0.05, y + 0.3 + side * 0.05, 0];
  const c = Math.cos(shape.turn);
  const s = Math.sin(shape.turn);
  const local = (px, py, pz) => [(px - bodyX) * c + (py - bodyY) * s, -(px - bodyX) * s + (py - bodyY) * c, pz];
  const headAt = local(brush[0], brush[1], 0);
  const grip = [0.07, lean * 1.0 + 0.2, 1.24];
  const low = [grip[0] + (headAt[0] - grip[0]) * 0.42, grip[1] + (headAt[1] - grip[1]) * 0.42, 1.24 * 0.58];
  shape.bar([0.2, lean * 0.96, 1.27], grip, 0.055, kit.coat, { sides: 6 });
  shape.bar([-0.2, lean * 0.96, 1.27], low, 0.055, kit.coat, { sides: 6 });
  shape.ball(grip[0], grip[1], grip[2], 0.06, kit.trim, { sides: 6, rows: 4 });
  shape.ball(low[0], low[1], low[2], 0.06, kit.trim, { sides: 6, rows: 4 });
  broom(shape, grip, headAt, 0, kit);
}

/** The skip behind the house, holding a broom on the ice for the thrower to aim at. */
export function buildSkip(shape, kit, x, y, calling) {
  shape.place(x + 0.42, y + 0.75, 0, Math.PI * 0.84);
  legs(shape, 0.1);
  curlerBody(shape, kit, 0.13);
  const grip = [0.12, 0.38, 1.12];
  const c = Math.cos(shape.turn);
  const s = Math.sin(shape.turn);
  const dx = -0.42;
  const dy = -0.75;
  broom(shape, grip, [dx * c + dy * s, -dx * s + dy * c, 0], 0.4, kit);
  shape.bar([0.2, 0.13, 1.27], grip, 0.055, kit.coat, { sides: 6 });
  shape.ball(grip[0], grip[1], grip[2], 0.06, kit.trim, { sides: 6, rows: 4 });
  const hand = calling ? [-0.62, 0.22, 1.62] : [-0.3, 0.3, 0.98];
  shape.bar([-0.2, 0.13, 1.27], hand, 0.055, kit.coat, { sides: 6 });
  shape.ball(hand[0], hand[1], hand[2], 0.062, kit.trim, { sides: 6, rows: 4 });
}

/** The thrower, low in the slide behind the stone at (x, y). */
export function buildThrower(shape, kit, x, y) {
  shape.place(x, y, 0, 0);
  shape.bar([-0.06, -0.95, 0.34], [-0.05, -0.46, 0.55], 0.17, kit.coat, { sides: 8, r2: 0.19 });
  shape.ball(-0.04, -0.3, 0.72, 0.115, kit.skin, { sides: 8, rows: 5 });
  shape.ball(-0.04, -0.32, 0.75, 0.137, kit.hat, { sides: 9, rows: 4, from: -0.1 });
  shape.ball(-0.04, -0.32, 0.92, 0.05, kit.trim, { sides: 6, rows: 4 });
  shape.bar([0.12, -0.46, 0.55], [0.02, -0.02, 0.22], 0.055, kit.coat, { sides: 6 });
  shape.bar([-0.2, -0.5, 0.55], [-0.52, -0.2, 0.16], 0.055, kit.coat, { sides: 6 });
  shape.bar([-0.52, -0.2, 0.14], [-0.62, 0.62, 0.05], 0.017, BIRCH, { sides: 5 });
  shape.bar([-0.12, -0.95, 0.32], [-0.18, -0.55, 0.12], 0.09, DARK, { sides: 6 });
  shape.box(-0.25, -0.6, 0, -0.11, -0.28, 0.08, rgb(0x0f1116));
  shape.bar([0.04, -1.0, 0.32], [0.12, -1.95, 0.1], 0.085, DARK, { sides: 6, r2: 0.055 });
  shape.box(0.06, -2.1, 0, 0.18, -1.92, 0.16, rgb(0x0f1116));
}

export const makeKit = (coat, trim, hat, skin = 1) => ({ coat: rgb(coat), trim: rgb(trim), hat: rgb(hat), skin: SKIN[skin % SKIN.length] });

/** A curler who has just won, broom overhead, hopping to `beat`. */
export function buildWinner(shape, kit, x, y, beat) {
  shape.place(x, y, Math.max(0, Math.sin(beat)) * 0.16, Math.PI + Math.sin(beat * 0.5) * 0.35);
  legs(shape, 0.07);
  curlerBody(shape, kit, 0.02);
  const lift = 1.84 + Math.sin(beat) * 0.06;
  for (const side of [-1, 1]) {
    shape.bar([side * 0.2, 0.02, 1.3], [side * 0.3, 0.1, lift], 0.055, kit.coat, { sides: 6 });
    shape.ball(side * 0.3, 0.1, lift + 0.03, 0.062, kit.trim, { sides: 6, rows: 4 });
  }
  shape.bar([-0.62, 0.1, lift - 0.02], [0.66, 0.1, lift + 0.1], 0.02, BIRCH, { sides: 5 });
  shape.box(0.62, 0.03, lift + 0.02, 0.74, 0.17, lift + 0.2, kit.trim);
}
