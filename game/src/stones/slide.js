// How one stone slides: friction that bites harder as it slows, curl that breaks late, and glass
// that makes it run further, hold its line and lean towards the polished side.

import { glassAt } from '../sheet/glass.js';

export const STEP = 1 / 60; // seconds of ice time per physics step, the same for play and forecasts

export const SLIDE = {
  drag: 0.0765, // m/s² on fresh pebble at speed
  slowBite: 0.42, // extra drag as the stone dies
  glide: 0.21, // share of drag that full glass takes away
  curl: 0.0102, // sideways m/s² of a dying stone on pebble
  hold: 0.8, // share of curl that full glass takes away
  lean: 0.0085, // sideways m/s² towards the glass when only one side has it
  edge: 0.1, // where the two edges of the running band sit
};

export const BROOM = { width: 0.42, sideWidth: 0.24, sideOffset: 0.15, level: 0.82 };

/** Glass under the left and right edge of the running band, the brooms' fresh work included. */
function bandGlass(stone, glass, rx, ry, sweep, out) {
  let left = glassAt(glass, stone.x - rx * SLIDE.edge, stone.y - ry * SLIDE.edge);
  let right = glassAt(glass, stone.x + rx * SLIDE.edge, stone.y + ry * SLIDE.edge);
  if (sweep !== null) {
    if (sweep <= 0) left = Math.max(left, BROOM.level);
    if (sweep >= 0) right = Math.max(right, BROOM.level);
  }
  out.left = left;
  out.right = right;
}

const band = { left: 0, right: 0 };

/**
 * Advance one stone by one step. `ice` scales the rink's drag, swing and glass; `sweep` is null, or
 * -1, 0, 1 for brooms on the left edge, across the front, or on the right edge.
 */
export function slideStone(stone, glass, ice, sweep = null) {
  const v = Math.hypot(stone.vx, stone.vy);
  if (v === 0) return;
  const dx = stone.vx / v;
  const dy = stone.vy / v;
  bandGlass(stone, glass, dy, -dx, sweep, band);
  const polish = (band.left + band.right) / 2;
  const dying = Math.exp(-v / 0.7);
  const drag = SLIDE.drag * ice.drag * (1 + SLIDE.slowBite * dying) * (1 - SLIDE.glide * ice.glass * polish);
  const loss = drag * STEP;
  if (v <= loss) {
    stone.vx = 0;
    stone.vy = 0;
    stone.spin = 0;
    return;
  }
  const settle = Math.min(1, v / 0.22);
  const curl = SLIDE.curl * ice.swing * stone.spin * (0.3 + 1.15 * dying) * (1 - SLIDE.hold * polish);
  const lean = SLIDE.lean * (band.right - band.left);
  const side = (curl + lean) * settle * STEP;
  stone.vx += -dx * loss + dy * side;
  stone.vy += -dy * loss - dx * side;
  stone.x += stone.vx * STEP;
  stone.y += stone.vy * STEP;
  stone.angle += stone.spin * STEP * (0.35 + v * 0.35);
}
