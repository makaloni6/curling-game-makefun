// When to sweep. The rival's front end asks the same forecast the player sees: let it curl, sweep
// across, or polish one edge, and takes whichever leaves the stone nearest to the call.

import { forecastShot } from '../stones/simulate.js';
import { STEP } from '../stones/slide.js';
import { judgeSheet, playOut } from './skip.js';

const BURST = 1.6; // seconds of sweeping each option is judged on
export const SWEEP_COST = 0.026; // broom strength per second of sweeping

const burst = (side) => {
  let left = BURST / STEP;
  return () => (left-- > 0 ? side : null);
};

/** -1, 0, 1 or null: the brooms the rival wants on its running stone right now. */
export function callBrooms(match, delivered, call, strength) {
  if (strength <= 0.02 || delivered.touched) return null;
  const goal = call.result.stone;
  const team = delivered.team;
  const hit = call.result.knocks > 0;
  const toCome = match.stonesEach * 2 - match.thrown - 1;
  let best = null;
  let bestCost = Infinity;
  for (const side of [null, 0, -1, 1]) {
    const options = { plan: side === null ? null : burst(side) };
    let cost;
    if (hit) cost = -judgeSheet(match, playOut(match, match.stones, delivered, options).stones, team, toCome);
    else {
      const { stone, knocks } = forecastShot(match.stones, match.glass, match.ice, delivered, options);
      cost = Math.hypot(stone.x - goal.x, (stone.y - goal.y) * 0.9) + (knocks ? 0.4 : 0) + (stone.live ? 0 : 2);
    }
    cost += side === null ? 0 : hit ? 0.12 : 0.05;
    if (cost < bestCost - 0.01) {
      best = side;
      bestCost = cost;
    }
  }
  return best;
}
