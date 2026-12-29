// Who stands where on the ice each frame: thrower in the slide, sweepers with the stone, skips at
// the house. Positions ease so nobody teleports when a stone is struck.

import { SHEET } from '../sheet/geometry.js';
import { YOU } from '../rules/match.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { buildSkip, buildSweeper, buildThrower, buildWinner, makeKit } from './curlers.js';

export function createCast(club) {
  return {
    kits: [makeKit(HOME_CLUB.coat, HOME_CLUB.coatTrim, HOME_CLUB.hat, 'ring', 0), makeKit(club.cap, club.trim, club.hat, 'cross', 2)],
    mates: [makeKit(HOME_CLUB.coat, HOME_CLUB.coatTrim, HOME_CLUB.hat, 'ring', 3), makeKit(club.cap, club.trim, club.hat, 'cross', 1)],
    at: { x: 0, y: -30, apart: 0 }, skipX: 0, scrub: 0, effort: 0,
  };
}

export function updateCast(cast, rally, dt) {
  const { stone, run, phase, thrower } = rally;
  const running = phase === 'run' && stone.live && !run.knocks;
  if (running || phase === 'slide') {
    cast.at.x = stone.x;
    cast.at.y = stone.y;
    cast.at.apart = Math.max(0, cast.at.apart - dt * 4);
  } else cast.at.apart = Math.min(1, cast.at.apart + dt * 1.6);
  const sweeping = phase === 'run' && run.sweep !== null;
  cast.effort += ((sweeping ? 1 : 0) - cast.effort) * Math.min(1, dt * 10);
  cast.scrub += dt * (sweeping ? 21 : 5);
  const want = thrower === YOU ? rally.aim.aimX : rally.call?.shot.aimX ?? 0;
  cast.skipX += (want - cast.skipX) * Math.min(1, dt * 9);
}

/** Returns the function that models everyone for this frame. */
export function poseCast(cast, rally) {
  const { phase, thrower, stone, run } = rally;
  const kit = cast.kits[thrower];
  const mate = cast.mates[thrower];
  return (shape) => {
    const waiting = phase === 'aim' || phase === 'think';
    // The throwing side's skip gives the line from behind the house, clear of the stones.
    if (waiting) buildSkip(shape, kit, cast.skipX, SHEET.backY + 0.05, true);
    else buildSkip(shape, kit, Math.max(-1.5, Math.min(1.5, cast.skipX * 1.2)), 2.25, run?.sweep !== null);
    buildSkip(shape, cast.kits[1 - thrower], thrower === YOU ? 1.75 : -1.75, 2.35, false);
    if (phase === 'slide') buildThrower(shape, kit, stone.x, stone.y);
    else if (phase === 'run' && stone.y < -20) buildThrower(shape, kit, 0, Math.min(stone.y - 0.6, SHEET.releaseHogY - 0.4));
    if (phase !== 'slide' && phase !== 'run' && phase !== 'settle') return;
    const { x, y, apart } = cast.at;
    if (phase === 'settle' && apart >= 1) return;
    const side = run?.sweep ?? 0;
    const lead = phase === 'slide' ? 0.7 : 0.18;
    // Across the front both brooms work; on one edge the far sweeper lifts.
    const spread = 0.12 + apart * 1.1 + (phase === 'slide' ? 0.4 : 0);
    buildSweeper(shape, kit, x - spread - (side < 0 ? 0.04 : 0), y + lead, -1, cast.scrub, side > 0 ? 0.1 : cast.effort);
    buildSweeper(shape, mate, x + spread + (side > 0 ? 0.04 : 0), y + lead + 0.16, 1, cast.scrub + 1.9, side < 0 ? 0.1 : cast.effort);
  };
}

/** After the match the winning four jump either side of the house. */
export function poseWinners(cast, team, time) {
  const spots = [[-2.0, -2.5], [-1.45, -3.2], [1.5, -3.3], [2.05, -2.5]];
  return (shape) => spots.forEach(([x, y], i) => buildWinner(shape, (i % 2 ? cast.mates : cast.kits)[team], x, y, time * 6.2 + i * 1.9));
}
