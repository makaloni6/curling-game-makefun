// The curling stone: forty pounds of speckled granite, a coloured cap and a gooseneck handle.
// The two sides differ in shape as well as colour: yours carries a ring, the rival's a cross.

import { STONE_RADIUS } from '../sheet/geometry.js';
import { Shape, rgb, shade } from './shapes.js';

const GRANITE = rgb(0x8b95a5);
const R = STONE_RADIUS;

export function buildStone(cap, mark, trim) {
  const shape = new Shape();
  shape.lathe([[R * 0.42, 0], [R * 0.8, 0.012], [R * 0.97, 0.045], [R, 0.075], [R * 0.97, 0.105], [R * 0.86, 0.135], [R * 0.74, 0.148]], 28, GRANITE);
  shape.lathe([[R * 1.004, 0.066], [R * 1.012, 0.075], [R * 1.004, 0.084]], 28, shade(GRANITE, 1.35));
  shape.lathe([[R * 0.8, 0.144], [R * 0.78, 0.156], [R * 0.7, 0.163], [0, 0.166]], 28, cap);
  if (mark === 'ring') {
    shape.lathe([[R * 0.64, 0.1665], [R * 0.44, 0.1675]], 28, trim, { hard: true });
  } else {
    for (const [w, h] of [[R * 0.13, R * 0.66], [R * 0.66, R * 0.13]]) shape.box(-w, -h, 0.16, w, h, 0.169, trim);
  }
  // Specks so the granite turns visibly.
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399;
    const r = R * 0.9;
    shape.box(Math.cos(a) * r - 0.006, Math.sin(a) * r - 0.006, 0.12, Math.cos(a) * r + 0.006, Math.sin(a) * r + 0.006, 0.129, i % 3 ? rgb(0x3c4350) : rgb(0xdfe6f0));
  }
  const grip = shade(cap, 0.92);
  shape.lathe([[0.022, 0.165], [0.018, 0.2]], 8, grip, { y: -R * 0.34 });
  shape.bar([0, -R * 0.34, 0.2], [0, -R * 0.2, 0.236], 0.018, grip, { sides: 7 });
  shape.bar([0, -R * 0.2, 0.236], [0, R * 0.62, 0.244], 0.0185, grip, { sides: 7, r2: 0.021 });
  shape.ball(0, R * 0.62, 0.244, 0.022, trim, { sides: 7, rows: 5 });
  return shape.finish();
}
