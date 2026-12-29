// The skip: reads the house, tries draws, guards and hits in the same physics the player gets, and
// ranks them by what they are worth and how often they come off. Rivals play its first choice; the
// player sees its best draw, guard and hit as three calls to pick from.

import { HOUSE, SHEET, STONE_RADIUS, describeSpot, distanceToButton, inGuardZone, inHouse } from '../sheet/geometry.js';
import { glassAt } from '../sheet/glass.js';
import { brokenGuards, protectedStones, rankHouse, shotCount } from '../rules/end.js';
import { YOU, isLastStone, totalScore } from '../rules/match.js';
import { createStone, forecastShot, releaseStone } from '../stones/simulate.js';

const REACH = STONE_RADIUS * 2;
export const PLAIN_STYLE = { hit: 1, guard: 1, draw: 1 };
export const CLUB_HAND = { aim: 0.075, hit: 0.12, weight: 1.9 };

// ---- solving for the shot -------------------------------------------------------------------

/** The weight and broom that rest an undisturbed stone on (x, y), lanes of glass included. */
export function solveDraw(match, x, y, handle) {
  const shot = { weight: ((y + 6.9) / 9.1) * 60, aimX: x - handle * 1.15, handle };
  const probe = createStone(0, 0);
  for (let i = 0; i < 6; i++) {
    releaseStone(probe, shot);
    probe.live = true;
    const { stone } = forecastShot([probe], match.glass, match.ice, probe);
    const ex = x - stone.x;
    const ey = y - stone.y;
    if (Math.abs(ex) < 0.02 && Math.abs(ey) < 0.03) break;
    shot.aimX += ex;
    // A stone that ran off the back only tells us it was too heavy.
    shot.weight += stone.live ? (ey / 9.1) * 56 : -5;
    shot.weight = Math.max(2, Math.min(72, shot.weight));
  }
  return shot;
}

/** The broom that brings a stone of this weight onto a rival at `offset` (in stone widths). */
export function solveHit(match, target, offset, weight, handle) {
  const shot = { weight, aimX: target.x - handle * 0.3, handle };
  const wantX = target.x + offset * REACH;
  const wantY = target.y - Math.sqrt(Math.max(0, 1 - offset * offset)) * REACH;
  const probe = createStone(0, 0);
  for (let i = 0; i < 4; i++) {
    releaseStone(probe, shot);
    probe.live = true;
    let crossing = null;
    forecastShot([probe], match.glass, match.ice, probe, {
      plan: (s) => {
        if (crossing === null && s.y >= wantY) crossing = s.x;
        return null;
      },
    });
    if (crossing === null) return null;
    const error = wantX - crossing;
    shot.aimX += error;
    if (Math.abs(error) < 0.004) break;
  }
  return shot;
}

// ---- judging the result ---------------------------------------------------------------------

/** What the finished end means to `team`, in points, with the match situation weighed in. */
function valueOfEnd(match, team, shot) {
  const mine = shot.team === team;
  const points = shot.count === 0 ? 0 : mine ? shot.count : -shot.count;
  const lead = totalScore(match, team) - totalScore(match, 1 - team) + points;
  if (match.end >= match.ends) return lead > 0 ? 9 + points * 0.1 : lead === 0 ? 1 + points * 0.1 : -9 + points * 0.1;
  const hammer = match.hammer === team;
  if (points === 0) return hammer ? 0.75 : -0.3;
  // Taking one with the hammer hands it over cheaply; stealing keeps the pressure on.
  return points * 1.6 + (hammer && points === 1 ? -0.9 : 0) + (!hammer && points > 0 ? 1.2 : 0);
}

const covers = (guard, stone) => guard.live && guard.y < stone.y - REACH && Math.abs(guard.x - stone.x) < 0.42 && guard.y > SHEET.hogY;

/** How good the sheet looks for `team` with stones still to come. */
export function judgeSheet(match, stones, team, stonesToCome) {
  const shot = shotCount(stones);
  if (stonesToCome === 0) return valueOfEnd(match, team, shot);
  let value = 0;
  // A stone in the open is only on loan while the other side still has stones to hit it with.
  const open = 1 - 0.68 * Math.min(1, stonesToCome / 9);
  const holds = (stone) => (stones.some((s) => s !== stone && covers(s, stone)) ? 1 : open);
  const ranked = rankHouse(stones);
  for (const { stone, distance } of ranked) {
    const sign = stone.team === team ? 1 : -1;
    value += sign * (0.2 + 0.55 * Math.max(0, 1 - distance / 2)) * holds(stone);
  }
  if (shot.count) {
    const sign = shot.team === team ? 1 : -1;
    value += sign * (0.55 + 0.6 * Math.min(4, shot.count)) * holds(ranked[0].stone);
  }
  // Guards help the side without the hammer in the middle and the side with it in the corners.
  const early = Math.min(1, stonesToCome / 9);
  for (const s of stones) {
    if (!s.live || !inGuardZone(s) || s.y < -5.7) continue;
    const centre = Math.abs(s.x) < 0.5;
    const helps = centre ? 1 - match.hammer : Math.abs(s.x) < 1.6 ? match.hammer : null;
    if (helps !== null) value += (helps === team ? 0.8 : -0.6) * early;
  }
  return value;
}

/** Play the shot out and settle the free guard rule, as the umpire will. */
export function playOut(match, stones, delivered, options) {
  const result = forecastShot(stones, match.glass, match.ice, delivered, options);
  const broken = brokenGuards(stones, result.stones, delivered, match.thrown, match.stonesEach);
  if (broken.length) {
    result.stones = stones.map((s) => (s.id === delivered.id ? { ...s, live: false } : { ...s }));
    result.stone = result.stones.find((s) => s.id === delivered.id);
    result.broken = true;
  }
  return result;
}

/** Name the shot by what it did. */
function nameShot(match, stones, team, result, weight) {
  const removed = stones.filter((s) => s.live && s.team !== team && s.id !== result.stone.id && !result.stones.find((r) => r.id === s.id).live).length;
  const { stone, knocks } = result;
  if (removed > 1) return { family: 'HIT', name: 'DOUBLE TAKE-OUT', removed };
  if (removed === 1) {
    if (weight >= 88) return { family: 'HIT', name: 'PEEL', removed };
    return { family: 'HIT', name: stone.live && inHouse(stone) ? (Math.abs(stone.x) > 0.9 ? 'HIT AND ROLL' : 'HIT AND STAY') : 'TAKE-OUT', removed };
  }
  // A touch that shifts nothing is still a draw; otherwise name whose stone was moved.
  const moved = !knocks ? null : result.stones.map((now) => ({ now, was: stones.find((s) => s.id === now.id) }))
    .filter(({ now, was }) => was && was.id !== stone.id && Math.hypot(now.x - was.x, now.y - was.y) > 0.3)
    .sort((a, b) => distanceToButton(a.was) - distanceToButton(b.was))[0];
  if (moved) {
    const family = weight > 60 ? 'HIT' : 'DRAW';
    if (moved.was.team === team) return { family, name: distanceToButton(moved.now) < distanceToButton(moved.was) ? 'RAISE' : 'SPLIT', removed };
    return { family, name: family === 'HIT' ? 'BUMP AND STAY' : 'TAP-BACK', removed };
  }
  if (!stone.live) return { family: 'NONE', name: 'THROUGH', removed };
  if (!inHouse(stone)) return { family: 'GUARD', name: describeSpot(stone).toUpperCase(), removed };
  const frozen = result.stones.some((s) => s.live && s.team !== team && s.y > stone.y && Math.hypot(s.x - stone.x, s.y - stone.y) < REACH + 0.12);
  if (frozen) return { family: 'DRAW', name: 'FREEZE', removed };
  const around = result.stones.some((s) => s !== stone && covers(s, stone) && s.y < -1.9);
  return { family: 'DRAW', name: around ? 'COME-AROUND' : 'DRAW', removed };
}

/** Share of the path that runs on glass already laid. */
export function shareOnGlass(match, path) {
  if (path.length < 4) return 0;
  let on = 0;
  for (let i = 0; i < path.length; i += 2) if (glassAt(match.glass, path[i], path[i + 1]) > 0.35) on++;
  return on / (path.length / 2);
}

// ---- the list of shots worth trying ---------------------------------------------------------

function drawTargets(stones, team, hammer, early) {
  const targets = [[0, -0.05], [0, -0.7], [-0.55, 0.1], [0.55, 0.1], [0.95, -0.5], [-0.95, -0.5]];
  for (const s of stones) {
    if (!s.live) continue;
    if (inGuardZone(s) && Math.abs(s.x) < 1.6) targets.push([s.x * 0.85, -0.35], [s.x * 0.95, 0.3]);
    if (inHouse(s) && s.team !== team) targets.push([s.x, s.y - REACH - 0.03]);
    if (inHouse(s) && s.team === team && distanceToButton(s) < 1.1) targets.push([s.x * 0.9, -2.9], [s.x * 0.9, -3.9]);
  }
  if (early) targets.push(...(hammer ? [[1.15, -3.1], [-1.15, -3.1]] : [[0, -2.9], [0.1, -3.9]]));
  return targets;
}

/** The same shot from a human hand: a little off the broom, a little off the weight. */
export function noisy(shot, error, random) {
  const gauss = () => (random() + random() + random() - 1.5) * 1.15;
  const aim = shot.weight > 60 ? error.hit : error.aim;
  return { ...shot, aimX: shot.aimX + gauss() * aim, weight: shot.weight + gauss() * error.weight };
}

/**
 * Read the ice for `team`. A generator, so the page keeps drawing while the skip thinks; it
 * returns the calls best first, each with its shot, name, resting sheet, value and make rate.
 */
export function* readTheIce(match, team, { style = PLAIN_STYLE, error = CLUB_HAND, random = Math.random } = {}) {
  const stones = match.stones.filter((s) => s.live);
  const toCome = match.stonesEach * 2 - match.thrown - 1;
  const hammer = match.hammer === team;
  const delivered = createStone(team, 0);
  const tries = [];
  let work = 0;

  const consider = (shot, prefer) => {
    if (!shot || Math.abs(shot.aimX) > 2.35) return;
    releaseStone(delivered, shot);
    const path = [];
    const result = playOut(match, [...stones, delivered], delivered, { trace: path });
    const named = nameShot(match, stones, team, result, shot.weight);
    if (result.broken || named.family === 'NONE') return;
    const taste = named.family === 'HIT' ? style.hit : named.family === 'GUARD' ? style.guard : style.draw;
    const value = judgeSheet(match, result.stones, team, toCome);
    tries.push({ shot, ...named, value, taste, path, result, prefer, before: value });
  };

  for (const [x, y] of drawTargets(stones, team, hammer, match.thrown < match.stonesEach)) {
    for (const handle of [1, -1]) {
      consider(solveDraw(match, x, y, handle), 'draw');
      if (++work % 2 === 0) yield;
    }
  }
  const targets = stones.filter((s) => s.team !== team && (inHouse(s) || match.thrown >= protectedStones(match.stonesEach))).sort((a, b) => distanceToButton(a) - distanceToButton(b)).slice(0, 5);
  for (const target of targets) {
    for (const weight of [74, 92]) {
      for (const handle of [1, -1]) {
        for (const offset of [-0.62, -0.3, 0, 0.3, 0.62]) consider(solveHit(match, target, offset, weight, handle), 'hit');
        yield;
      }
    }
  }

  // Keep the best few of each family, then see how they stand up to a shaky hand.
  const nothing = judgeSheet(match, stones, team, toCome);
  const finalists = [];
  for (const family of ['DRAW', 'GUARD', 'HIT']) finalists.push(...tries.filter((t) => t.family === family).sort((a, b) => b.value - a.value).slice(0, 5));
  for (const t of finalists) {
    let sum = 0;
    let made = 0;
    const runs = 7;
    const bar = nothing + (t.value - nothing) * 0.55;
    for (let i = 0; i < runs; i++) {
      releaseStone(delivered, noisy(t.shot, error, random));
      const value = judgeSheet(match, playOut(match, [...stones, delivered], delivered).stones, team, toCome);
      sum += value;
      if (value >= bar - 0.05) made++;
    }
    t.made = (made + 0.6) / (runs + 1);
    t.worth = (t.value + sum) / (runs + 1);
    t.rank = nothing + (t.worth - nothing) * (t.worth > nothing ? t.taste : 1);
    t.spot = t.result.stone.live ? describeSpot(t.result.stone) : 'gone';
    t.lies = shotCount(t.result.stones);
    t.glass = shareOnGlass(match, t.path);
    yield;
  }
  return finalists.sort((a, b) => b.rank - a.rank);
}

/** Run the reading to the end at once, for tests and for simulated matches. */
export function readNow(match, team, options) {
  const reading = readTheIce(match, team, options);
  let step = reading.next();
  while (!step.done) step = reading.next();
  return step.value;
}

/** The best call of each family, in the order the panel shows them. */
export function threeCalls(calls) {
  return ['DRAW', 'GUARD', 'HIT'].map((family) => calls.find((c) => c.family === family) ?? null);
}

export const isDesperate = (match, team) => match.end >= match.ends && totalScore(match, team) < totalScore(match, 1 - team);

export const lastStoneFor = (match) => (isLastStone(match) ? (match.hammer === YOU ? 'yours' : 'theirs') : null);

export const ringName = (stone) => (distanceToButton(stone) < HOUSE.button + 0.1 ? 'button' : describeSpot(stone));
