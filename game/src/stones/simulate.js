// Runs a whole shot. Live play and every forecast go through advanceStones, so a stone that is not
// touched by a broom stops exactly where the forecast put it.

import { SHEET, overBackLine, overSideLine, shortOfHog } from '../sheet/geometry.js';
import { collideStones } from './collide.js';
import { SLIDE, STEP, slideStone } from './slide.js';

export const TRUE_ICE = { drag: 1, swing: 1, glass: 1 };

let nextId = 1;

export function createStone(team, number) {
  return { id: nextId++, team, number, x: 0, y: SHEET.hackY, vx: 0, vy: 0, spin: 0, angle: 0, live: true, touched: false };
}

export const copyStones = (stones) => stones.map((s) => ({ ...s }));

export const isMoving = (stones) => stones.some((s) => s.live && (s.vx !== 0 || s.vy !== 0));

/** Weight 0–60 names a stopping place, 60–100 a hitting speed: the speed at release for each. */
export function speedForWeight(weight) {
  if (weight > 60) return 2.32 + (weight - 60) * 0.0315;
  const stopAt = -6.9 + (weight / 60) * 9.1;
  const run = stopAt - SHEET.releaseHogY;
  // The drag is a little stronger at the end of the run; this fits the simulated stopping distance.
  return Math.sqrt(2 * SLIDE.drag * run) * WEIGHT_FIT(run);
}

const WEIGHT_FIT = (run) => 1.0385 - (run - 25) * 0.0006;

export const WEIGHT_BANDS = [
  { name: 'GUARD', from: 4, to: 26 },
  { name: 'DRAW', from: 26, to: 58 },
  { name: 'HACK', from: 58, to: 68 },
  { name: 'HIT', from: 68, to: 88 },
  { name: 'PEEL', from: 88, to: 100 },
];

export const weightName = (weight) => (WEIGHT_BANDS.find((b) => weight < b.to) ?? WEIGHT_BANDS[4]).name;

/** Put a stone at the release line heading for the broom at `aimX` on the tee line. */
export function releaseStone(stone, shot) {
  const speed = speedForWeight(shot.weight) + (shot.push ?? 0);
  const dy = SHEET.teeY - SHEET.releaseHogY;
  const d = Math.hypot(shot.aimX, dy);
  stone.x = 0;
  stone.y = SHEET.releaseHogY;
  stone.vx = (shot.aimX / d) * speed;
  stone.vy = (dy / d) * speed;
  stone.spin = shot.handle * 1.5;
}

/** Take a stone off the sheet once it crosses a line that ends its day. */
function retireStones(stones, onOut) {
  for (const s of stones) {
    if (!s.live) continue;
    const stopped = s.vx === 0 && s.vy === 0;
    const out = overSideLine(s) ? 'side' : overBackLine(s) ? 'back' : stopped && !s.touched && shortOfHog(s) ? 'hog' : stopped && s.y < SHEET.hogY ? 'hog' : null;
    if (!out) continue;
    s.live = false;
    if (onOut) onOut(s, out);
    s.vx = 0;
    s.vy = 0;
  }
}

/** One step of ice time for every stone. `sweep` applies to `swept` only. */
export function advanceStones(stones, glass, ice, sweep, swept, events) {
  for (const s of stones) if (s.live && (s.vx !== 0 || s.vy !== 0)) slideStone(s, glass, ice, s === swept ? sweep : null);
  collideStones(stones, events?.onKnock);
  retireStones(stones, events?.onOut);
}

/**
 * Play a shot out on copies. `plan(stone)` may return a sweep for the delivered stone each step;
 * `trace` collects the delivered stone's path as [x, y, x, y, ...].
 */
export function forecastShot(stones, glass, ice, delivered, { plan = null, trace = null, maxSeconds = 60 } = {}) {
  const all = copyStones(stones);
  const stone = all.find((s) => s.id === delivered.id);
  let knocks = 0;
  const events = { onKnock: () => knocks++ };
  const steps = maxSeconds / STEP;
  for (let i = 0; i < steps; i++) {
    if (trace && i % 12 === 0 && stone.live && !knocks) trace.push(stone.x, stone.y);
    advanceStones(all, glass, ice, plan ? plan(stone) : null, stone, events);
    if (!isMoving(all)) break;
  }
  if (trace && stone.live && !knocks) trace.push(stone.x, stone.y);
  return { stones: all, stone, knocks };
}
