// The price of the rule: glass you make carries their stones too. At release this throws the same
// stone down a sheet without the other side's lanes, so the game can show what the loan was worth.

import { SHEET, inHouse } from '../sheet/geometry.js';
import { glassWithout } from '../sheet/glass.js';
import { forecastShot } from '../stones/simulate.js';

const WORTH_SAYING = 0.6; // metres

/** Compare a released stone's unswept rest with the rest it would find had the lender never swept. */
export function measureLoan(match, stone, unswept) {
  const lender = 1 - stone.team;
  const path = [];
  const bare = forecastShot(match.stones, glassWithout(match.glass, lender), match.ice, stone, { trace: path });
  const end = path.slice(-2);
  const rest = bare.knocks ? { x: end[0], y: end[1], live: true } : { ...bare.stone };
  const metres = Math.hypot(unswept.rest.x - rest.x, unswept.rest.y - rest.y);
  if (unswept.knocks || bare.knocks || metres < WORTH_SAYING) return null;
  return { lender, path, rest, metres, farther: unswept.rest.y - rest.y };
}

/** What would have become of the stone without the loan. */
export function fateWithout(loan) {
  const { rest } = loan;
  if (rest.y < SHEET.hogY) return 'HOGGED';
  if (!rest.live) return 'THROUGH';
  return inHouse(rest) ? 'ELSEWHERE' : 'SHORT';
}

/** Did the borrowed glass make this shot: a stone in the rings that would have missed them? */
export const loanPaid = (loan, stone) => Boolean(loan) && stone.live && inHouse(stone) && !(loan.rest.live && inHouse(loan.rest));
