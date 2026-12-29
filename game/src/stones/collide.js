// Granite on granite: equal masses trading momentum along the line of centres, a little lost to the
// knock, and a little spin rubbed off at the contact.

import { STONE_RADIUS } from '../sheet/geometry.js';

const BOUNCE = 0.86;
const RUB = 0.07;

/** Resolve every touching pair; `onKnock(a, b, force, x, y)` hears each real hit. */
export function collideStones(stones, onKnock) {
  const reach = STONE_RADIUS * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live || (a.vx === 0 && a.vy === 0 && b.vx === 0 && b.vy === 0)) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= reach * reach || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const push = (reach - d) / 2 + 1e-5;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const impulse = (closing * (1 + BOUNCE)) / 2;
      const across = (a.vx - b.vx) * -ny + (a.vy - b.vy) * nx;
      const rub = across * RUB;
      a.vx -= nx * impulse - ny * rub;
      a.vy -= ny * impulse + nx * rub;
      b.vx += nx * impulse - ny * rub;
      b.vy += ny * impulse + nx * rub;
      const spin = (a.spin + b.spin) * 0.28;
      a.spin = spin - rub * 2;
      b.spin = spin * 0.6 + rub * 2;
      a.touched = true;
      b.touched = true;
      if (onKnock) onKnock(a, b, closing, a.x + nx * STONE_RADIUS, a.y + ny * STONE_RADIUS);
    }
  }
}
