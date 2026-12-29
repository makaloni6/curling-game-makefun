// The match as a plain object that can be saved after every stone: ends, hammer, scores, brooms.

import { createGlass, repebble } from '../sheet/glass.js';
import { TRUE_ICE, createStone } from '../stones/simulate.js';
import { hammerAfter, shotCount, teamToThrow } from './end.js';

export const YOU = 0;
export const RIVAL = 1;

const BROOM_REST = 0.13; // broom strength won back before each of a side's stones

export function createMatch({ ends = 4, stonesEach = 8, hammer = RIVAL, ice = TRUE_ICE, seed = 1 } = {}) {
  const match = { ends, stonesEach, ice, seed, end: 1, hammer, firstHammer: hammer, scores: [], stones: [], thrown: 0, brooms: [1, 1], glass: createGlass(), finished: false };
  return match;
}

export const totalScore = (match, team) => match.scores.reduce((sum, s) => sum + (s.team === team ? s.count : 0), 0);

export const sideToThrow = (match) => teamToThrow(match.hammer, match.thrown);

export const stonesLeft = (match, team) => {
  const thrownBy = team === match.hammer ? Math.floor(match.thrown / 2) : Math.ceil(match.thrown / 2);
  return match.stonesEach - thrownBy;
};

export const isLastStone = (match) => match.thrown === match.stonesEach * 2 - 1;

export const isEndOver = (match) => match.thrown >= match.stonesEach * 2;

/** Hand the next stone to the side whose turn it is. */
export function takeStone(match) {
  const team = sideToThrow(match);
  const stone = createStone(team, match.stonesEach - stonesLeft(match, team) + 1);
  match.brooms[team] = Math.min(1, match.brooms[team] + (match.thrown > 1 ? BROOM_REST : 0));
  match.stones.push(stone);
  return stone;
}

/** Count the house, move the hammer and decide whether another end is needed. */
export function finishEnd(match) {
  const result = shotCount(match.stones);
  const hammer = match.hammer;
  match.scores.push({ team: result.team, count: result.count, hammer });
  match.hammer = hammerAfter(result, hammer);
  const level = totalScore(match, YOU) === totalScore(match, RIVAL);
  match.finished = match.end >= match.ends && !level;
  return { ...result, hammer, stolen: result.count > 0 && result.team !== hammer };
}

/** Fresh pebble, full brooms, no stones. */
export function startNextEnd(match) {
  match.end++;
  match.stones = [];
  match.thrown = 0;
  match.brooms = [1, 1];
  repebble(match.glass, match.ice.keepGlass ?? 0);
}

export const winner = (match) => (totalScore(match, YOU) > totalScore(match, RIVAL) ? YOU : RIVAL);

export function saveMatch(match) {
  const cells = Array.from(match.glass.polish, (p, i) => (p < 0.05 ? '.' : String.fromCharCode((match.glass.owner[i] ? 97 : 65) + Math.round(p * 25)))).join('');
  // Most of the sheet is pebble, so runs of it are written as a count.
  return JSON.stringify({ ...match, glass: cells.replace(/\.{4,}/g, (run) => `(${run.length})`) });
}

export function loadMatch(text) {
  const match = JSON.parse(text);
  const cells = match.glass.replace(/\((\d+)\)/g, (_, n) => '.'.repeat(Number(n)));
  match.glass = createGlass();
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === '.') continue;
    const code = cells.charCodeAt(i);
    match.glass.owner[i] = code >= 97 ? RIVAL : YOU;
    match.glass.polish[i] = (code - (code >= 97 ? 97 : 65)) / 25;
  }
  // Saved stones keep their place but need ids that new stones will not reuse.
  match.stones = match.stones.map((s) => ({ ...s, id: createStone(s.team, s.number).id }));
  return match;
}
