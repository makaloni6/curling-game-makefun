// What is remembered between visits: the bonspiel ladder, solved last-stone problems, the match in
// progress and the settings. Everything stays in this browser.

import { CLUBS } from '../rival/clubs.js';

const KEY = 'glasswake.season';
const MATCH_KEY = 'glasswake.match';

const fresh = () => ({ beaten: [], solved: [], played: 0, won: 0, muted: false, quality: 'high', level: 1, ends: 4, stonesEach: 8 });

export function loadSeason() {
  try {
    return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return fresh();
  }
}

export function saveSeason(season) {
  try {
    localStorage.setItem(KEY, JSON.stringify(season));
  } catch {
    // Private windows may refuse storage; the game plays on without it.
  }
}

export function keepMatch(text) {
  try {
    if (text) localStorage.setItem(MATCH_KEY, text);
    else localStorage.removeItem(MATCH_KEY);
  } catch {
    // As above.
  }
}

export function keptMatch() {
  try {
    return localStorage.getItem(MATCH_KEY);
  } catch {
    return null;
  }
}

/** The next club on the ladder, or the last one again once every lantern is lit. */
export const nextRival = (season) => CLUBS.find((c) => !season.beaten.includes(c.id)) ?? CLUBS[CLUBS.length - 1];

export const isOpen = (season, club) => season.beaten.includes(club.id) || nextRival(season) === club;
