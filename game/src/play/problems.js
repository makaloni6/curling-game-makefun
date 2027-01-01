// Last Stone: twelve ends one throw from the finish. Every sheet came out of a played end and has
// been solved by the skip in this same physics, so there is always a way.

import { createGlass, layGlass } from '../sheet/glass.js';
import { TRUE_ICE, createStone, forecastShot, releaseStone } from '../stones/simulate.js';
import { BROOM } from '../stones/slide.js';
import { YOU, createMatch } from '../rules/match.js';

// stones: [side, x, y]; lanes: [side, weight, broom, handle, from y, to y] of a stone swept earlier.
export const PROBLEMS = [
  {
    name: 'Clear the Doorstep', need: 3, hint: 'One red stone holds back three of yours.',
    stones: [[0, 1.96, -1.9], [0, 1.75, 0.09], [0, -1.84, 0.56], [1, -0.27, 0.02]],
    lanes: [[1, 37, 1.72, -1, -20.6, -2.3]],
  },
  {
    name: 'Two Birds', need: 2, hint: 'They are nearly in a line.',
    stones: [[1, -0.45, 0.59], [0, -0.16, 0.97], [1, -0.08, -0.24]],
    lanes: [[1, 38, 1.25, -1, -21.9, -5.7], [0, 48, -1.16, 1, -16.5, -1.5], [1, 45, 1.57, -1, -20, -6.4]],
  },
  {
    name: 'Their Own Lane', need: 2, hint: 'The glass they laid leads to their stone.',
    stones: [[1, -0.98, -1.73], [0, 1.73, -1.89], [1, -1.11, -2.16], [0, 0.35, -2.71], [0, -1.37, 0.4], [1, 0.03, -0.51]],
    lanes: [[1, 34, -1.19, 1, -19.9, -3.2], [1, 44, 0.91, -1, -22.9, -10.6]],
  },
  {
    name: 'Past the Corner', need: 2, hint: 'The gap is on the far side. Keep yours in the rings.',
    stones: [[1, -0.76, -2.05], [0, 0.81, -2.56], [0, -0.86, -0.62], [0, -0.47, 0.38], [1, -0.4, -0.08]],
    lanes: [[0, 41, -0.73, 1, -14.8, -8.3]],
  },
  {
    name: 'Full Rings', need: 5, hint: 'Big weight, and nothing of yours may leave.',
    stones: [[1, -0.77, -1.98], [0, 1.14, -1.74], [0, -0.6, 1.05], [0, -0.82, 0.03], [0, -0.4, -0.67], [1, 0.68, 1.99], [0, 0.36, 0.14], [1, -0.04, -0.1]],
    lanes: [[1, 40, 0.86, -1, -18.1, -9.2], [1, 36, 1.8, -1, -17.4, -1.5], [0, 38, -1.44, 1, -22.4, -14.8]],
  },
  {
    name: 'Tap on the Shoulder', need: 2, hint: 'Hitting is not the only way. Try the soft one.',
    stones: [[0, 1.41, -2.31], [1, -2.06, -1.7], [1, -0.33, 0.62], [0, 1.39, 0.12], [1, -1.61, 0.35], [1, -0.31, -2.54], [0, 0.02, 0.42], [1, -0.32, 0.07]],
    lanes: [[0, 35, 1.23, -1, -16.6, -10.1]],
  },
  {
    name: 'Four on the Table', need: 4, hint: 'Hit it thin and stay.',
    stones: [[1, -0.84, -2.02], [0, 0.96, -2.35], [0, -0.07, 1.76], [0, -1.07, -0.21], [0, 0.95, 0.62], [1, -0.56, 0.33]],
    lanes: [[1, 38, -0.71, 1, -12.4, -1.5], [1, 38, 0.92, -1, -19.7, -10]],
  },
  {
    name: 'Fast Side, Slow Side', need: 2, hint: 'Half of your line is glass. Sweep the other half?',
    stones: [[1, 0.67, -1.95], [0, -0.15, 1.05], [0, -0.9, -2.44], [0, 0.41, -2.6], [1, -0.78, 0.3]],
    lanes: [[1, 41, -0.94, 1, -22.2, -11.2], [1, 46, 0.59, -1, -22.6, -10]],
  },
  {
    name: 'Crossed Wakes', need: 3, hint: 'Three old lanes. Only one of them helps.',
    stones: [[0, 0.84, -2.46], [1, -0.7, 1.63], [0, -0.3, 1.71], [1, -1.64, -2.12], [0, -1.54, -0.25], [1, 0.56, 0.5]],
    lanes: [[1, 49, -0.79, 1, -16.1, -1.5], [0, 37, 1.47, -1, -16.7, -2.5], [0, 38, -0.66, 1, -16.5, -9.9]],
  },
  {
    name: 'The Long Double', need: 2, hint: 'One off the other, right across the house.',
    stones: [[0, -0.9, -2.2], [1, -0.35, -0.16], [0, -1.31, -0.76], [1, -0.39, -3.3], [1, 0.87, 0.46], [1, 0.53, -0.23]],
    lanes: [[1, 46, -1.94, 1, -18, -3.1], [1, 44, -1.4, 1, -23.5, -7.8]],
  },
  {
    name: 'Behind the Fence', need: 3, hint: 'Double at full weight, or go home.',
    stones: [[1, 1.06, -1.71], [0, -1.15, -1.8], [1, -0.27, -2.91], [1, 0.98, -0.26], [0, -0.6, 1.01], [1, -0.11, 1.58], [0, -0.22, 0.83], [1, 0.07, 0.27]],
    lanes: [[1, 42, -1.37, 1, -23.7, -12.7], [1, 41, -1.79, 1, -13.9, -1.5], [1, 36, 1.76, -1, -15.9, -1.5]],
  },
  {
    name: "Grandmother's Sheet", need: 5, hint: 'She left it like this on purpose.',
    stones: [[0, 2.18, -1.78], [1, -1.35, 1.55], [0, -0.56, 0.49], [0, -0.4, 0.01], [1, 0.94, -1.9], [0, -0.34, -1.17], [1, 1.28, 1.72], [0, 0.64, -0.08], [1, -0.03, -0.09]],
    lanes: [[1, 49, 1.55, -1, -16.2, -4.5], [1, 34, 1.25, -1, -19.8, -10.9], [1, 39, -0.63, 1, -20.9, -13.5]],
  },
];

/** Lay an old lane by running the stone that made it. */
function layLane(glass, [side, weight, aimX, handle, from, to]) {
  const stone = createStone(side, 0);
  releaseStone(stone, { weight, aimX, handle });
  forecastShot([stone], glass, TRUE_ICE, stone, {
    plan: (s) => {
      if (s.y > from && s.y < to) layGlass(glass, s.x, s.y, BROOM.width, BROOM.level, side);
      return null;
    },
  });
}

/** The match as it stands with only your last stone to come. */
export function setProblem(problem) {
  const match = createMatch({ ends: 4, stonesEach: 8, hammer: YOU });
  match.end = 4;
  match.thrown = 15;
  match.scores = [{ team: 1, count: 1, hammer: 1 }, { team: 0, count: 1, hammer: 0 }, { team: 1, count: problem.need - 1, hammer: 1 }];
  match.stones = problem.stones.map(([team, x, y], i) => Object.assign(createStone(team, i + 1), { x, y, angle: i * 1.3 }));
  match.brooms = [0.7, 0];
  match.glass = createGlass();
  for (const lane of problem.lanes) layLane(match.glass, lane);
  return match;
}
