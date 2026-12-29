// What an end is worth: who lies shot, how many count, the free guard zone, and who throws last.

import { distanceToButton, inGuardZone, inHouse } from '../sheet/geometry.js';

/** Stones in the house, nearest the button first, each marked with whether it counts. */
export function rankHouse(stones) {
  const ranked = stones.filter((s) => s.live && inHouse(s)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const team = ranked.length ? ranked[0].team : null;
  let counting = true;
  return ranked.map((stone) => {
    counting = counting && stone.team === team;
    return { stone, distance: distanceToButton(stone), counts: counting };
  });
}

/** The side lying shot and how many it would score if the end stopped now. */
export function shotCount(stones) {
  const ranked = rankHouse(stones);
  const counting = ranked.filter((r) => r.counts);
  return { team: counting.length ? counting[0].stone.team : null, count: counting.length };
}

/** The scoring side gives up the hammer; a blank end leaves it where it was. */
export const hammerAfter = (result, hammer) => (result.count === 0 ? hammer : 1 - result.team);

export const teamToThrow = (hammer, thrown) => (thrown % 2 === 0 ? 1 - hammer : hammer);

/** Five stones protect the guards in a full end, three in a short one. */
export const protectedStones = (stonesEach) => (stonesEach >= 8 ? 5 : 3);

/**
 * The free guard zone. While guards are protected, a thrower who knocks a rival guard out of play
 * loses the stone just thrown and everything else goes back. Returns the ids of guards put back.
 */
export function brokenGuards(before, after, delivered, thrown, stonesEach) {
  if (thrown >= protectedStones(stonesEach)) return [];
  return before
    .filter((s) => s.live && s.id !== delivered.id && s.team !== delivered.team && inGuardZone(s))
    .filter((s) => !after.find((a) => a.id === s.id).live)
    .map((s) => s.id);
}

/** Put the sheet back as it was before the throw, without the stone that broke the guard rule. */
export function restoreSheet(before, stones, delivered) {
  for (const old of before) {
    const stone = stones.find((s) => s.id === old.id);
    Object.assign(stone, old);
    if (stone.id === delivered.id) stone.live = false;
  }
}
