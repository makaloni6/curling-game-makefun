// The left sign at the foot. Before a throw it lays out the skip's three calls with what each wins and
// risks; while the stone runs it shows called weight against thrown and what brooms and glass have done.

import { RIVAL, YOU } from '../rules/match.js';
import { shotCount } from '../rules/end.js';
import { inHouse } from '../sheet/geometry.js';
import { WEIGHT_BANDS, weightName } from '../stones/simulate.js';
import { wrap, write } from './lettering.js';
import { INK, bar, css, hotspot, keycap, panel, roundBox, stoneIcon } from './signs.js';
import { HOME_CLUB } from '../rival/clubs.js';

const LOSS = '#ff8a7a';

const lieWords = (lies, club) => (lies.team === null ? 'BLANK HOUSE' : lies.team === YOU ? `YOU LIE ${lies.count}` : `${club.name} LIE ${lies.count}`);

const why = { DRAW: 'Sits in the rings', GUARD: 'Shields what you have', HIT: 'Clears their stone' };

/** What a call changes: [words, 1 good | 0 even | -1 bad], against how the house lies now. */
function gainOf(call, rally) {
  const now = shotCount(rally.match.stones.filter((s) => s !== rally.stone));
  const { lies } = call;
  if (lies.team === YOU) return [lieWords(lies, rally.club), 1];
  if (lies.team === null) return [now.team === RIVAL ? 'WIPES IT CLEAN' : 'STAYS EMPTY', now.team === RIVAL ? 1 : 0];
  if (now.team === RIVAL && lies.count < now.count) return [`CUTS THEM TO ${lies.count}`, 1];
  return [`THEY STILL LIE ${lies.count}`, now.team === RIVAL ? 0 : -1];
}

/** What a call risks, said plainly. */
function costOf(call) {
  if (call.family === 'GUARD') return 'Scores nothing yet';
  if (call.family === 'HIT') return call.removed > 1 ? 'Thin margin for error' : call.result.stone.live ? 'Leaves you open' : 'Your stone is gone too';
  return call.name === 'COME-AROUND' ? 'Must curl past the guard' : call.name === 'FREEZE' ? 'Heavy taps it free' : 'Easy for them to hit';
}

function drawCalls(ctx, box, rally) {
  panel(ctx, box.x, box.y, box.w, box.h);
  const names = ['DRAW', 'GUARD', 'HIT'];
  const w = (box.w - 24 - 12) / 3;
  rally.calls.forEach((call, i) => {
    const x = box.x + 12 + i * (w + 6);
    const y = box.y + 12;
    const h = box.h - 24;
    const on = rally.picked === i;
    hotspot(`call-${i}`, x, y, w, h);
    ctx.fillStyle = on ? 'rgba(255,197,69,0.95)' : 'rgba(150,180,240,0.13)';
    roundBox(ctx, x, y, w, h, 8);
    ctx.fill();
    const ink = on ? '#1c1405' : INK.cream;
    const soft = on ? '#4d3a0c' : INK.dim;
    keycap(ctx, x + 7, y + 19, i + 1, { on: false, size: 11 });
    if (!call) {
      write(ctx, names[i], x + 36, y + 19, 15, { color: soft, weight: 'black' });
      write(ctx, rally.reading ? 'Reading the ice...' : 'Nothing worth it', x + 10, y + 58, 10, { color: soft });
      return;
    }
    const percent = Math.round(call.made * 100);
    write(ctx, call.name, x + 36, y + 19, 15, { color: ink, weight: 'black', fit: w - 44 });
    write(ctx, `${percent}%`, x + 10, y + 46, 19, { color: on ? '#1c1405' : percent > 70 ? INK.good : percent > 45 ? INK.amber : INK.bad, weight: 'black' });
    const [gain, good] = gainOf(call, rally);
    write(ctx, gain, x + 66, y + 47, 12, { color: good > 0 ? (on ? '#145a2b' : INK.good) : good < 0 ? (on ? '#8a1f12' : INK.bad) : soft, weight: 'black', fit: w - 74 });
    write(ctx, `– ${costOf(call)}`, x + 10, y + 68, 10, { color: on ? '#8a1f12' : INK.bad, weight: 'bold', fit: w - 18 });
    const glass = Math.round(call.glass * 100);
    write(ctx, glass > 8 ? `Glass for ${glass}% of the way` : why[call.family], x + 10, y + 89, 10, { color: glass > 8 ? (on ? '#0b5866' : INK.glass) : soft, weight: 'bold', fit: w - 18 });
  });
}

function weightStrip(ctx, x, y, w, called, thrown) {
  ctx.save();
  WEIGHT_BANDS.forEach((band, i) => {
    const a = x + (band.from / 100) * w;
    const b = x + (band.to / 100) * w;
    ctx.fillStyle = ['#2f7f8f', '#2fa36b', '#c9a227', '#d8742c', '#c93a34'][i];
    ctx.fillRect(a, y, b - a - 1.5, 9);
  });
  for (const [value, color, up] of [[called, INK.cream, true], [thrown, INK.amber, false]]) {
    const px = x + (value / 100) * w;
    ctx.fillStyle = color;
    ctx.beginPath();
    const ty = up ? y - 2 : y + 11;
    const d = up ? -8 : 8;
    ctx.moveTo(px, ty);
    ctx.lineTo(px - 5, ty + d);
    ctx.lineTo(px + 5, ty + d);
    ctx.fill();
  }
  ctx.restore();
}

/** What the running shot is: the skip's call by name, or a hand-set one named by its weight and reach. */
function shotOf(rally) {
  const { run } = rally;
  const call = rally.thrower === YOU ? rally.calls[rally.picked] : rally.call;
  if (call) return { name: call.name, family: call.family };
  if (run.called > 60) return { name: 'YOUR HIT', family: 'HIT' };
  const { rest } = run.atBest;
  return inHouse(rest) || rest.y > 0 ? { name: 'YOUR DRAW', family: 'DRAW' } : { name: 'YOUR GUARD', family: 'GUARD' };
}

/** The band the weight falls in, unless a draw is thrown on less: then say what has to carry it. */
function weightNote(run, family) {
  const band = weightName(run.called);
  if (family !== 'DRAW' || band !== 'GUARD') return band;
  return !run.base.knocks && inHouse(run.base.rest) ? 'GLASS CARRIES IT' : 'LIGHT: SWEEP IT';
}

const signed = (v, digits = 1) => `${v >= 0 ? '+' : '–'}${Math.abs(v).toFixed(digits)}`;

/** The middle of the running sign: [heading, big words, words beside them, note, colour]. */
function effectOf(rally) {
  const { run, thrower, phase } = rally;
  const mine = thrower === YOU;
  const working = run.sweep !== null ? 'SWEEPING!' : 'THE BROOMS HAVE';
  if (run.knocks) {
    const words = run.removed.length > 2 ? 'TRIPLE!' : run.removed.length > 1 ? 'DOUBLE!' : run.removed.length ? 'TAKEN OUT' : 'CONTACT';
    return [phase === 'settle' ? 'THE HIT' : 'STONES MOVING', [[words, '']], `Hit at ${run.firstKnock.force.toFixed(1)} m/s · ${run.removed.length} off the sheet`, INK.amber];
  }
  if (run.loan && (run.sweptFor < 0.2 || phase === 'settle')) return [mine ? 'THEIR GLASS GIVES YOU' : 'YOUR GLASS GIVES THEM', [[`+${run.loan.metres.toFixed(1)} M`, 'FARTHER']], 'than on plain ice', mine ? INK.good : LOSS];
  if (run.base.knocks && !run.now.knocks && run.sweptFor > 0.2) return [working, [['CLEARED IT', '']], 'Unswept, it hits a stone', '#fff'];
  if (run.sweptFor <= 0.2) return mine ? ['BROOMS READY', [['SWEEP IT?', '']], 'It goes farther, and leaves glass', '#fff'] : ['THEIR STONE', [['WATCH IT', '']], 'Yours to sweep past the tee line', '#fff'];
  const held = `${Math.abs(run.held).toFixed(1)} M`;
  const bends = run.held * run.handle > 0 ? 'MORE BEND' : 'STRAIGHTER';
  if (run.called > 60) return [working, [[held, bends]], 'than the same stone unswept', '#fff'];
  return [working, [[`${signed(run.carry)} M`, 'FARTHER'], [held, bends]], 'than the same stone unswept', '#fff'];
}

function drawRunning(ctx, box, rally) {
  const { run, thrower, match, club } = rally;
  const { x, y, w, h } = box;
  const mine = thrower === YOU;
  panel(ctx, x, y, w, h);
  const side = mine ? HOME_CLUB : club;
  // Who throws what, and how it left the hand.
  stoneIcon(ctx, x + 30, y + 31, 15, side, mine);
  const shot = shotOf(rally);
  write(ctx, shot.name, x + 52, y + 23, 15, { color: INK.cream, weight: 'black', fit: 118 });
  write(ctx, weightNote(run, shot.family), x + 52, y + 42, 9.5, { color: mine ? INK.amber : css(club.trim), weight: 'bold', fit: 118 });
  write(ctx, 'CALLED', x + 16, y + 68, 9, { color: INK.cream, weight: 'bold' });
  write(ctx, Math.round(run.called), x + 64, y + 68, 16, { color: INK.cream, weight: 'black' });
  write(ctx, 'THROWN', x + 94, y + 68, 9, { color: INK.amber, weight: 'bold' });
  write(ctx, Math.round(run.thrown), x + 170, y + 68, 16, { color: INK.amber, weight: 'black', align: 'right' });
  weightStrip(ctx, x + 16, y + 96, 154, run.called, run.thrown);
  // What brooms or glass have made of it.
  const bx = x + 180;
  const bw = 196;
  ctx.fillStyle = 'rgba(95,227,242,0.13)';
  roundBox(ctx, bx, y + 12, bw, h - 24, 8);
  ctx.fill();
  const [heading, rows, note, color] = effectOf(rally);
  write(ctx, heading, bx + bw / 2, y + 27, 11.5, { color: INK.glass, weight: 'black', align: 'center', fit: bw - 16 });
  rows.forEach(([big, beside], i) => {
    const ry = rows.length > 1 ? y + 53 + i * 29 : y + 66;
    const size = rows.length > 1 ? 23 : 31;
    if (!beside) write(ctx, big, bx + bw / 2, ry, size, { color, weight: 'black', align: 'center', fit: bw - 18 });
    else {
      write(ctx, big, bx + 10, ry, size, { color, weight: 'black', fit: 110 });
      write(ctx, beside, bx + bw - 10, ry, 11, { color: INK.glass, weight: 'bold', align: 'right', fit: 76 });
    }
  });
  write(ctx, note, bx + bw / 2, y + h - 22, 9, { color: INK.dim, weight: 'bold', align: 'center', fit: bw - 14 });
  // What is left in the brooms, and whose road this is.
  const cx = x + 388;
  const room = w - 388 - 16;
  const strength = match.brooms[run.sweeper ?? thrower];
  write(ctx, 'BROOMS', cx, y + 27, 10, { color: INK.dim, weight: 'bold' });
  write(ctx, `${Math.round(strength * 100)}%`, cx + room, y + 27, 14, { color: INK.cream, weight: 'black', align: 'right' });
  bar(ctx, cx, y + 39, room, 11, strength, strength > 0.35 ? INK.glass : INK.bad);
  const ridden = run.ridden;
  const line = ridden > 1 ? `${ridden.toFixed(0)} m ridden on ${mine ? 'their' : 'your'} glass` : `${run.laid.toFixed(0)} m of new glass for both sides`;
  wrap(line, 10.5, room, { weight: 'bold' }).forEach((text, i) => write(ctx, text, cx, y + 70 + i * 17, 10.5, { color: ridden > 1 ? (mine ? INK.good : LOSS) : INK.amber, weight: 'bold', fit: room }));
}

function drawRivalThinking(ctx, box, rally) {
  const { club, call } = rally;
  const { x, y, w, h } = box;
  panel(ctx, x, y, w, h, { edge: css(club.cap) });
  stoneIcon(ctx, x + 38, y + 42, 20, club, false);
  write(ctx, club.name, x + 70, y + 33, 17, { color: INK.cream, weight: 'black', fit: 150 });
  write(ctx, club.skip, x + 70, y + 54, 10, { color: INK.dim, fit: 150 });
  wrap(club.nature, 10, 196).slice(0, 2).forEach((t, i) => write(ctx, t, x + 20, y + 84 + i * 17, 10, { color: INK.dim }));
  const cx = x + 236;
  const room = w - 256;
  if (!call) {
    write(ctx, `Reading the ice${'.'.repeat(1 + (Math.floor(rally.clock * 3) % 3))}`, cx, y + h / 2, 15, { color: INK.cream, weight: 'bold' });
    return;
  }
  write(ctx, 'THEIR CALL', cx, y + 25, 9.5, { color: INK.dim, weight: 'bold' });
  write(ctx, call.name, cx, y + 48, 21, { color: INK.amber, weight: 'black', fit: room });
  write(ctx, `${weightName(call.shot.weight)} WEIGHT · CURLS ${call.shot.handle > 0 ? 'DOWN' : 'UP'}`, cx, y + 71, 10, { color: INK.cream, weight: 'bold', fit: room });
  if (call.lies) write(ctx, call.lies.team === YOU ? `LEAVES YOU LYING ${call.lies.count}` : lieWords(call.lies, club), cx, y + 89, 10.5, { color: call.lies.team === RIVAL ? INK.bad : INK.good, weight: 'bold', fit: room });
  const glass = Math.round((call.glass ?? 0) * 100);
  write(ctx, glass > 8 ? `Glass for ${glass}% of the way` : 'Throwing on fresh pebble', cx, y + 107, 10.5, { color: glass > 8 ? INK.glass : INK.dim, weight: 'bold', fit: room });
}

export function drawShotPanel(ctx, box, rally) {
  if (rally.phase === 'aim' || (rally.phase === 'slide' && rally.thrower === YOU)) drawCalls(ctx, box, rally);
  else if (rally.phase === 'think' || (rally.phase === 'slide' && rally.thrower === RIVAL)) drawRivalThinking(ctx, box, rally);
  else if (rally.run) drawRunning(ctx, box, rally);
}
