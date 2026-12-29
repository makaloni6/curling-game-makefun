// The rule of the game: swept ice turns to glass and stays glass until the end is over, for both
// teams. This file is the sheet's memory of every broom: how polished each spot is, from 0 (pebbled)
// to 1, and which side's brooms polished it.

import { SHEET } from './geometry.js';

const CELL = 0.05;
const X0 = -2.4;
const Y0 = -29;
export const GLASS_COLUMNS = 96;
export const GLASS_ROWS = 650;
export const GLASS_AREA = { x0: X0, y0: Y0, width: GLASS_COLUMNS * CELL, length: GLASS_ROWS * CELL };

export function createGlass() {
  const cells = GLASS_COLUMNS * GLASS_ROWS;
  return { polish: new Float32Array(cells), owner: new Uint8Array(cells), version: 1 };
}

/** The ice is pebbled again between ends; `keep` leaves a share of the old lanes behind. */
export function repebble(glass, keep = 0) {
  for (let i = 0; i < glass.polish.length; i++) glass.polish[i] *= keep;
  glass.version++;
}

export function copyGlass(glass) {
  return { polish: glass.polish.slice(), owner: glass.owner.slice(), version: 1 };
}

/** Polish under a point, blended between the four nearest cells. */
export function glassAt(glass, x, y) {
  const gx = (x - X0) / CELL - 0.5;
  const gy = (y - Y0) / CELL - 0.5;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  if (ix < 0 || iy < 0 || ix >= GLASS_COLUMNS - 1 || iy >= GLASS_ROWS - 1) return 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const i = iy * GLASS_COLUMNS + ix;
  const p = glass.polish;
  return (p[i] * (1 - fx) + p[i + 1] * fx) * (1 - fy) + (p[i + GLASS_COLUMNS] * (1 - fx) + p[i + GLASS_COLUMNS + 1] * fx) * fy;
}

/** The side whose brooms made the glass at a point, or null on pebble. */
export function glassOwner(glass, x, y) {
  const c = Math.floor((x - X0) / CELL);
  const r = Math.floor((y - Y0) / CELL);
  if (c < 0 || r < 0 || c >= GLASS_COLUMNS || r >= GLASS_ROWS) return null;
  const i = r * GLASS_COLUMNS + c;
  return glass.polish[i] > 0.35 ? glass.owner[i] : null;
}

/** One stroke of the brooms: polish a patch `width` wide around (x, y) up to `level`. */
export function layGlass(glass, x, y, width, level, team = 0) {
  const half = width / 2;
  const reach = half + CELL;
  const long = 0.12;
  const c0 = Math.max(0, Math.floor((x - reach - X0) / CELL));
  const c1 = Math.min(GLASS_COLUMNS - 1, Math.ceil((x + reach - X0) / CELL));
  const r0 = Math.max(0, Math.floor((y - long - Y0) / CELL));
  const r1 = Math.min(GLASS_ROWS - 1, Math.ceil((y + long - Y0) / CELL));
  for (let r = r0; r <= r1; r++) {
    const dy = Math.abs(Y0 + (r + 0.5) * CELL - y);
    if (dy > long) continue;
    for (let c = c0; c <= c1; c++) {
      const cx = X0 + (c + 0.5) * CELL;
      if (Math.abs(cx) > SHEET.halfWidth) continue;
      const edge = (half + CELL * 0.6 - Math.abs(cx - x)) / (CELL * 1.2);
      const want = level * Math.max(0, Math.min(1, edge));
      const i = r * GLASS_COLUMNS + c;
      if (want > glass.polish[i]) {
        glass.polish[i] = want;
        glass.owner[i] = team;
      }
    }
  }
  glass.version++;
}

/** Metres of the lane between the hog lines that are glass, for the ice report. */
export function glassLength(glass) {
  let rows = 0;
  for (let r = 0; r < GLASS_ROWS; r++) {
    let best = 0;
    for (let c = 0; c < GLASS_COLUMNS; c++) best = Math.max(best, glass.polish[r * GLASS_COLUMNS + c]);
    if (best > 0.35) rows++;
  }
  return rows * CELL;
}

/** Lanes that reach the house: runs of glass across the top of the 12-foot, as x positions. */
export function lanesIntoHouse(glass, y = -2) {
  const lanes = [];
  let start = null;
  for (let c = 0; c <= GLASS_COLUMNS; c++) {
    const x = X0 + (c + 0.5) * CELL;
    const on = c < GLASS_COLUMNS && glassAt(glass, x, y) > 0.35;
    if (on && start === null) start = x;
    if (!on && start !== null) {
      lanes.push((start + x - CELL) / 2);
      start = null;
    }
  }
  return lanes;
}
