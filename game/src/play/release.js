// Letting go. The thrower slides from the hack to the hog line; release on the mark and the stone
// carries exactly the weight you called. Early comes out light, late comes out heavy.

import { SHEET } from '../sheet/geometry.js';

export const SLIDE_SECONDS = 1.7;
export const MARK = 0.8; // where on the slide the perfect release sits
const CLEAN = 0.028; // half-width of a perfect release, as a share of the slide
const REACH = 0.2; // the slide share at which the error is largest
const WORST = 7; // weight units lost or gained at the worst

/** How far along the slide the stone is, easing off the hack. */
export const slideProgress = (seconds) => Math.min(1, seconds / SLIDE_SECONDS);

export const slideY = (progress) => SHEET.hackY + (SHEET.releaseHogY - SHEET.hackY) * (progress * progress * (3 - 2 * progress) * 0.35 + progress * 0.65);

/** Judge a release at `progress` along the slide. */
export function judgeRelease(progress) {
  const off = progress - MARK;
  const miss = Math.max(0, Math.abs(off) - CLEAN);
  const error = Math.sign(off) * Math.min(1, miss / REACH) * WORST;
  const clean = miss === 0;
  return { error, clean, words: clean ? 'CLEAN RELEASE' : Math.abs(error) < 1.6 ? (off < 0 ? 'A TOUCH LIGHT' : 'A TOUCH HEAVY') : off < 0 ? 'LIGHT' : 'HEAVY' };
}

export const cleanZone = { from: MARK - CLEAN, to: MARK + CLEAN };
export const fairZone = { from: MARK - CLEAN - REACH * 0.23, to: MARK + CLEAN + REACH * 0.23 };
