// One match, stone by stone: read the ice, call it, slide, sweep, settle, count, next end. This file
// owns the turn order and the clock; drawing and sound only read what it leaves behind.

import { SHEET, describeSpot, distanceToButton, inHouse } from '../sheet/geometry.js';
import { glassAt, glassLength, glassOwner, layGlass } from '../sheet/glass.js';
import { brokenGuards, rankHouse, restoreSheet, shotCount } from '../rules/end.js';
import { RIVAL, YOU, finishEnd, isEndOver, isLastStone, sideToThrow, startNextEnd, stonesLeft, takeStone, totalScore, winner } from '../rules/match.js';
import { SWEEP_COST, callBrooms } from '../rival/brooms.js';
import { noisy, readTheIce, threeCalls } from '../rival/skip.js';
import { BROOM, STEP } from '../stones/slide.js';
import { advanceStones, copyStones, forecastShot, isMoving, releaseStone } from '../stones/simulate.js';
import { followSlide, loanPaid, measureLoan, metresGained, restOnPlainIce } from './borrowed.js';
import { SLIDE_SECONDS, judgeRelease, slideProgress, slideY } from './release.js';

export const ICE_SPEED = 2.3; // seconds of ice time per second of play
const HASTE = 3; // how much faster it runs while you hold the hurry key
const THINK_AT_LEAST = 1.3;
const CLEAN_HAND = { aim: 0.1, hit: 0.075, weight: 6 };
const STEADY_HAND = { aim: 0.02, hit: 0.015, weight: 1 }; // a problem is about the choice, not luck
const LOOSE_HAND = { aim: 0.15, hit: 0.12, weight: 7 };

const freshTally = () => ({ thrown: 0, made: 0, takeouts: 0, laid: 0, ridden: 0, swept: 0, clean: 0, best: 0 });

export function createRally(match, club, hand, { emit = () => {}, random = Math.random, puzzle = null } = {}) {
  const rally = {
    match, club, hand, emit, random, puzzle,
    phase: 'ready', clock: 0, thrower: null, stone: null, before: null,
    aim: { aimX: -1.15, weight: 45, handle: 1 }, calls: [null, null, null], picked: -1, reading: null, preview: null,
    call: null, run: null, verdict: null, end: null, tally: [freshTally(), freshTally()], lastEvent: '',
  };
  beginTurn(rally);
  return rally;
}

// ---- before the throw -----------------------------------------------------------------------

function beginTurn(rally) {
  const { match } = rally;
  rally.thrower = sideToThrow(match);
  rally.stone = takeStone(match);
  rally.clock = 0;
  rally.verdict = null;
  rally.run = null;
  rally.call = null;
  rally.calls = [null, null, null];
  rally.picked = -1;
  rally.touchedAim = false;
  rally.phase = rally.thrower === YOU ? 'aim' : 'think';
  const mine = rally.thrower === YOU;
  // The stone being thrown is already on the match's list, so the skip reads the sheet without it.
  const sheet = { ...match, stones: match.stones.filter((s) => s !== rally.stone) };
  rally.reading = readTheIce(sheet, rally.thrower, mine ? { random: rally.random, error: rally.puzzle ? STEADY_HAND : CLEAN_HAND } : { random: rally.random, error: rally.hand, style: rally.club.style });
  rally.preview = null;
  rally.emit('turn', rally);
}

/** Give the skip a few milliseconds of thinking each frame. */
function thinkOn(rally, budget = 7) {
  if (!rally.reading) return;
  const until = performance.now() + budget;
  while (performance.now() < until) {
    const step = rally.reading.next();
    if (!step.done) continue;
    rally.reading = null;
    if (rally.thrower === YOU) {
      rally.calls = threeCalls(step.value);
      const best = rally.calls.indexOf(step.value[0]);
      rally.advice = best;
      if (!rally.touchedAim && best >= 0) pickCall(rally, best);
    } else rally.call = step.value[0] ?? { shot: { aimX: -1.15, weight: 45, handle: 1 }, name: 'DRAW', family: 'DRAW', made: 0.5, result: { stone: { x: 0, y: 0 }, knocks: 0 }, glass: 0, path: [] };
    return;
  }
}

/** Load one of the skip's three calls onto the broom. */
export function pickCall(rally, index) {
  const call = rally.calls[index];
  if (rally.phase !== 'aim' || !call) return;
  rally.picked = index;
  rally.aim = { aimX: call.shot.aimX, weight: call.shot.weight, handle: call.shot.handle };
  refreshPreview(rally);
  rally.emit('pick');
}

export function setAim(rally, change) {
  if (rally.phase !== 'aim') return;
  const { aim } = rally;
  if (change.aimX !== undefined) aim.aimX = Math.max(-2.3, Math.min(2.3, change.aimX));
  if (change.weight !== undefined) aim.weight = Math.max(4, Math.min(100, change.weight));
  if (change.handle !== undefined) aim.handle = change.handle;
  rally.touchedAim = true;
  rally.picked = -1;
  refreshPreview(rally);
}

export function refreshPreview(rally) {
  const { match, stone, aim } = rally;
  const ghost = { ...stone };
  releaseStone(ghost, aim);
  const path = [];
  const sheet = { ...match, stones: [...match.stones.filter((s) => s !== stone), ghost] };
  const result = forecastShot(sheet.stones, match.glass, match.ice, ghost, { trace: path });
  let on = 0;
  let theirs = 0;
  for (let i = 0; i < path.length; i += 2) {
    const owner = glassOwner(match.glass, path[i], path[i + 1]);
    if (owner !== null) on++;
    if (owner === RIVAL) theirs++;
  }
  const points = Math.max(1, path.length / 2);
  rally.preview = { path, rest: result.stone, stones: result.stones, knocks: result.knocks, onGlass: on / points, onTheirs: theirs / points, gain: on && !result.knocks ? metresGained(result.stone, restOnPlainIce(sheet, ghost)) : 0, lies: shotCount(result.stones) };
}

// ---- the throw ------------------------------------------------------------------------------

export function startSlide(rally) {
  if (rally.phase !== 'aim' || !rally.preview) return;
  rally.reading = null;
  rally.phase = 'slide';
  rally.clock = 0;
  rally.emit('slide');
}

function rivalSlide(rally) {
  rally.phase = 'slide';
  rally.clock = 0;
  rally.emit('slide');
}

export function letGo(rally) {
  if (rally.phase !== 'slide' || rally.thrower !== YOU || rally.clock < 0.35) return;
  release(rally, judgeRelease(slideProgress(rally.clock)));
}

function release(rally, judged) {
  const { match, stone } = rally;
  const mine = rally.thrower === YOU;
  let shot;
  if (mine) {
    // Even a clean release wanders a little. The brooms are there to finish the shot.
    const hand = !judged.clean ? LOOSE_HAND : rally.puzzle ? STEADY_HAND : CLEAN_HAND;
    shot = noisy(rally.aim, hand, rally.random);
    shot.weight += judged.error;
    if (judged.clean) rally.tally[YOU].clean++;
  } else {
    shot = noisy(rally.call.shot, rally.hand, rally.random);
    if (rally.call.family !== 'HIT' && match.brooms[RIVAL] > 0.15) shot.weight -= rally.club.lean ?? 3;
  }
  const called = mine ? rally.aim : rally.call.shot;
  rally.before = copyStones(match.stones);
  releaseStone(stone, shot);
  const path = [];
  const still = forecastShot(match.stones, match.glass, match.ice, stone, { trace: path });
  rally.run = {
    called: called.weight, thrown: shot.weight, handle: shot.handle, judged, sweep: null, sweepAsked: null, sweptFor: 0, laidAt: null,
    base: { path, rest: { ...still.stone }, knocks: still.knocks }, now: null, reach: null, track: [stone.x, stone.y], nextLook: 0, nextCall: 0, steps: 0, debt: 0,
    knocks: 0, removed: [], out: null, ridden: 0, laid: 0, slide: null, plain: null, loan: null, gain: 0, carry: 0, held: 0, firstKnock: null,
  };
  rally.run.plain = restOnPlainIce(match, stone);
  rally.run.loan = measureLoan(match, stone, rally.run.base);
  rally.tally[rally.thrower].thrown++;
  rally.phase = 'run';
  rally.clock = 0;
  rally.emit('release', judged);
  look(rally);
  // Kept from the release: how far this stone gets if the brooms work it all the way.
  rally.run.atBest = rally.run.reach ?? rally.run.now;
}

/** Where the stone will rest if the brooms lift now, and if they work it all the way. */
function look(rally) {
  const { match, stone, run } = rally;
  const path = [];
  const now = forecastShot(match.stones, match.glass, match.ice, stone, { trace: path });
  run.now = { path, rest: { ...now.stone }, knocks: now.knocks, lies: shotCount(now.stones) };
  run.gain = now.knocks ? 0 : metresGained(now.stone, run.plain);
  if (match.brooms[rally.thrower] > 0.02) {
    const side = run.sweep ?? 0;
    const reach = [];
    const full = forecastShot(match.stones, match.glass, match.ice, stone, { plan: () => side, trace: reach });
    run.reach = { path: reach, rest: { ...full.stone }, knocks: full.knocks, lies: shotCount(full.stones) };
  } else run.reach = null;
  if (!run.knocks) {
    run.carry = run.now.rest.y - run.base.rest.y;
    run.held = run.now.rest.x - run.base.rest.x;
  }
}

/** Your brooms may work your own stone, or a rival's once it has crossed the tee line. */
export function mayYouSweep(rally) {
  if (rally.phase !== 'run' || !rally.stone.live) return false;
  if (rally.stone.vx === 0 && rally.stone.vy === 0) return false;
  return rally.thrower === YOU || rally.stone.y > SHEET.teeY;
}

function sweepStep(rally, asked) {
  const { match, stone, run } = rally;
  const yours = mayYouSweep(rally) && asked !== null;
  let side = null;
  let team = rally.thrower;
  if (yours) {
    side = asked;
    team = YOU;
  } else if (rally.thrower === RIVAL) side = run.sweepAsked;
  if (side === null || match.brooms[team] <= 0 || !stone.live) {
    run.sweep = null;
    return;
  }
  match.brooms[team] = Math.max(0, match.brooms[team] - SWEEP_COST * STEP);
  if (run.sweep === null) rally.emit('sweepStart', team);
  run.sweep = side;
  run.sweeper = team;
  run.sweptFor += STEP;
  const v = Math.hypot(stone.vx, stone.vy) || 1;
  const rx = stone.vy / v;
  const ry = -stone.vx / v;
  const ahead = 0.16;
  layGlass(match.glass, stone.x + rx * side * BROOM.sideOffset + (stone.vx / v) * ahead, stone.y + ry * side * BROOM.sideOffset + (stone.vy / v) * ahead, side ? BROOM.sideWidth : BROOM.width, BROOM.level, team);
  const laid = v * STEP;
  run.laid += laid;
  rally.tally[team].laid += laid;
}

function runStep(rally, asked) {
  const { match, stone, run } = rally;
  if (rally.thrower === RIVAL && run.steps >= run.nextCall) {
    run.sweepAsked = rally.random() < 0.35 + rally.club.brooms * 0.65 ? callBrooms(match, stone, rally.call, match.brooms[RIVAL]) : null;
    // A crew that has started keeps at it for a stretch: brooms leave lanes, not dashes.
    run.nextCall = run.steps + (run.sweepAsked === null ? 26 : 74);
  }
  const fromTeam = glassOwner(match.glass, stone.x, stone.y);
  if (fromTeam !== null && fromTeam !== rally.thrower && glassAt(match.glass, stone.x, stone.y) > 0.35) {
    const step = Math.hypot(stone.vx, stone.vy) * STEP;
    run.ridden += step;
    rally.tally[rally.thrower].ridden += step;
  }
  sweepStep(rally, asked);
  if (!run.knocks) followSlide(run, match, stone);
  advanceStones(match.stones, match.glass, match.ice, run.sweep, stone, {
    onKnock: (a, b, force, x, y) => {
      if (!run.knocks++) run.firstKnock = { x, y, force };
      rally.emit('knock', { a, b, force, x, y });
    },
    onOut: (s, why) => {
      if (s === stone) run.out = why;
      else run.removed.push(s);
      rally.emit('out', { stone: s, why });
    },
  });
  run.steps++;
  if (run.steps % 8 === 0 && stone.live && !run.knocks) run.track.push(stone.x, stone.y);
}

// ---- after it stops -------------------------------------------------------------------------

function settle(rally) {
  const { match, stone, run, thrower } = rally;
  const other = 1 - thrower;
  const broken = brokenGuards(rally.before, match.stones, stone, match.thrown, match.stonesEach);
  if (broken.length) restoreSheet(rally.before, match.stones, stone);
  const removed = broken.length ? 0 : run.removed.filter((s) => s.team === other).length;
  rally.tally[thrower].takeouts += removed;
  rally.tally[thrower].best = Math.max(rally.tally[thrower].best, removed);
  match.thrown++;
  match.stones = match.stones.filter((s) => s.live);
  const lies = shotCount(match.stones);
  const best = rankHouse(match.stones)[0]?.stone === stone;
  const loan = !broken.length && !run.knocks && loanPaid(run.loan, stone) ? run.loan : null;
  let title;
  let tone = 'fair';
  if (broken.length) {
    title = 'GUARD PUT BACK';
    tone = 'bad';
  } else if (removed > 1) title = removed > 2 ? 'TRIPLE TAKE-OUT!' : 'DOUBLE TAKE-OUT!';
  else if (removed === 1) title = stone.live && inHouse(stone) ? 'HIT AND STAY' : 'TAKE-OUT';
  else if (!stone.live) title = run.out === 'hog' ? 'HOGGED' : run.out === 'back' ? 'THROUGH THE HOUSE' : 'OFF THE SHEET';
  else if (loan) title = thrower === YOU ? 'YOU RODE THEIR GLASS!' : 'THEY RODE YOUR GLASS!';
  else if (best && distanceToButton(stone) < 0.36) title = 'ON THE BUTTON!';
  else if (best) title = 'SHOT STONE';
  else if (inHouse(stone)) title = 'IN THE HOUSE';
  else title = describeSpot(stone).toUpperCase();
  if (removed || best) tone = 'good';
  else if (!stone.live && !broken.length) tone = 'bad';
  if (tone === 'good') rally.tally[thrower].made++;
  const detail = broken.length
    ? `The first ${match.stonesEach >= 8 ? 'five' : 'three'} stones may not remove a guard`
    : lies.team === null ? 'Nobody in the house' : `${lies.team === YOU ? 'You lie' : `${rally.club.name} lie`} ${lies.count}`;
  rally.verdict = { title, detail, tone, team: thrower, removed, loan, onButton: best && distanceToButton(stone) < 0.36 };
  run.sweep = null;
  rally.phase = 'settle';
  rally.clock = 0;
  rally.emit('verdict', rally.verdict);
}

function closeEnd(rally) {
  const { match } = rally;
  if (rally.puzzle) {
    const lies = shotCount(match.stones);
    const won = lies.team === YOU && lies.count >= rally.puzzle.need;
    rally.phase = 'puzzleEnd';
    rally.clock = 0;
    rally.end = { ...lies, won };
    rally.emit(won ? 'win' : 'lose');
    return;
  }
  const glass = glassLength(match.glass);
  const ranked = rankHouse(match.stones);
  const result = finishEnd(match);
  rally.end = { ...result, ranked, glass };
  rally.phase = match.finished ? 'final' : 'endcard';
  rally.clock = 0;
  if (match.finished) rally.emit(winner(match) === YOU ? 'win' : 'lose');
  else rally.emit('end', rally.end);
}

export function goOn(rally) {
  if (rally.phase !== 'endcard' || rally.clock < 0.5) return;
  startNextEnd(rally.match);
  rally.end = null;
  beginTurn(rally);
}

/** Move the match on by `dt` seconds. `controls` = { sweep: -1|0|1|null, hurry: boolean }. */
export function updateRally(rally, dt, controls) {
  rally.clock += dt;
  const { phase } = rally;
  if (phase === 'aim') {
    if (!rally.preview) refreshPreview(rally);
    thinkOn(rally);
  } else if (phase === 'think') {
    thinkOn(rally, 9);
    if (rally.call && !rally.announced) {
      rally.announced = rally.clock;
      rally.emit('announce', rally.call);
    }
    if (rally.call && rally.clock > THINK_AT_LEAST && rally.clock - rally.announced > 1.15 / (controls.hurry ? 2.5 : 1)) {
      rally.announced = 0;
      rivalSlide(rally);
    }
  } else if (phase === 'slide') {
    const progress = slideProgress(rally.clock);
    rally.stone.y = slideY(progress);
    if (rally.thrower === RIVAL && progress >= 0.98) release(rally, { error: 0, clean: true, words: '' });
    else if (rally.clock >= SLIDE_SECONDS) release(rally, judgeRelease(1));
  } else if (phase === 'run') {
    const { run } = rally;
    run.debt += dt * ICE_SPEED * (controls.hurry && run.sweep === null ? HASTE : 1);
    let steps = 0;
    while (run.debt >= STEP && steps < 40 && isMoving(rally.match.stones)) {
      runStep(rally, controls.sweep);
      run.debt -= STEP;
      steps++;
    }
    run.debt = Math.min(run.debt, STEP);
    if (!run.knocks && run.steps >= run.nextLook) {
      run.nextLook = run.steps + 14;
      if (rally.stone.live) look(rally);
    }
    if (!isMoving(rally.match.stones)) settle(rally);
  } else if (phase === 'settle') {
    const wait = rally.verdict.removed > 1 || rally.verdict.onButton || rally.verdict.loan ? 2.1 : 1.35;
    if (rally.clock > wait / (controls.hurry ? 2 : 1)) {
      if (isEndOver(rally.match) || rally.puzzle) closeEnd(rally);
      else beginTurn(rally);
    }
  }
}

/** One line for the banner: what this stone means. */
export function situation(rally) {
  const { match, thrower, club } = rally;
  const who = thrower === YOU ? 'YOUR' : `${club.name}'S`;
  const lead = totalScore(match, YOU) - totalScore(match, RIVAL);
  const lies = shotCount(match.stones.filter((s) => s !== rally.stone || rally.phase === 'settle'));
  if (isLastStone(match)) {
    if (match.end >= match.ends) {
      const behind = thrower === YOU ? -lead : lead;
      if (behind > 0) return `${who} HAMMER · NEEDS ${behind + 1} TO WIN`;
      if (behind === 0) return `${who} HAMMER · ONE WINS THE MATCH`;
    }
    return `${who} HAMMER · LAST STONE OF THE END`;
  }
  const left = stonesLeft(match, thrower);
  const state = lies.team === null ? 'HOUSE IS EMPTY' : lies.team === YOU ? `YOU LIE ${lies.count}` : `${club.name} LIE ${lies.count}`;
  return `${state} · ${left} ${left === 1 ? 'STONE' : 'STONES'} LEFT TO THROW`;
}
