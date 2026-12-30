// What glass is worth to a stone. The same stone is thrown again on plain ice, and on a sheet the
// other side never swept, so the game can say in metres how far the glass carries it and whose it was.

import { SHEET, inHouse } from '../sheet/geometry.js';
import { createGlass, glassAt, glassOwner, glassWithout } from '../sheet/glass.js';
import { forecastShot } from '../stones/simulate.js';

const WORTH_SAYING = 1; // metres
const PLAIN = createGlass(); // never swept
const LINGER = 24; // steps the slide is still called after the stone leaves the glass

/** Where this stone would stop with no glass anywhere, or null if it hits something first. */
export function restOnPlainIce(match, stone) {
  const plain = forecastShot(match.stones, PLAIN, match.ice, stone);
  return plain.knocks ? null : { ...plain.stone };
}

/** Metres the glass adds to a shot that would have stopped at `plain`. */
export const metresGained = (rest, plain) => (plain ? Math.max(0, rest.y - plain.y) : 0);

/** Follow a running stone on and off the glass: whose lane it slides on, and since which step. */
export function followSlide(run, match, stone) {
  const owner = glassAt(match.glass, stone.x, stone.y) > 0.35 ? glassOwner(match.glass, stone.x, stone.y) : null;
  const { slide } = run;
  if (owner !== null) run.slide = slide && slide.owner === owner ? { ...slide, last: run.steps } : { owner, since: run.steps, last: run.steps };
  else if (slide && run.steps - slide.last > LINGER) run.slide = null;
}

/** Compare a released stone's unswept rest with the rest it would find had the lender never swept. */
export function measureLoan(match, stone, unswept) {
  const lender = 1 - stone.team;
  const bare = forecastShot(match.stones, glassWithout(match.glass, lender), match.ice, stone);
  const rest = { ...bare.stone };
  const metres = unswept.rest.y - rest.y;
  if (unswept.knocks || bare.knocks || metres < WORTH_SAYING) return null;
  return { lender, rest, metres };
}

/** What would have become of the stone without the loan. */
export function fateWithout({ rest }) {
  if (rest.y < SHEET.hogY) return 'HOGGED';
  return rest.live && inHouse(rest) ? 'STOPS HERE' : 'SHORT';
}

/** Did the borrowed glass make this shot: a stone in the rings that would have missed them? */
export const loanPaid = (loan, stone) => Boolean(loan) && stone.live && inHouse(stone) && !(loan.rest.live && inHouse(loan.rest));
