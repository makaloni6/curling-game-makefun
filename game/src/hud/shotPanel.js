// The left sign. Before a throw it lists the skip's three calls with what each wins and leaves;
// while the stone runs it shows called weight against thrown weight and what the brooms have done.

import { RIVAL, YOU } from '../rules/match.js';
import { shotCount } from '../rules/end.js';
import { inHouse } from '../sheet/geometry.js';
import { WEIGHT_BANDS, weightName } from '../stones/simulate.js';
import { write, wrap } from './lettering.js';
import { INK, bar, css, hotspot, keycap, panel, roundBox, stoneIcon } from './signs.js';
import { HOME_CLUB } from '../rival/clubs.js';

const W = 262;

const lieWords = (lies, club) => (lies.team === null ? 'BLANK HOUSE' : lies.team === YOU ? `YOU LIE ${lies.count}` : `${club.name} LIE ${lies.count}`);

const why = { DRAW: 'Sits in the rings', GUARD: 'Shields what you have', HIT: 'Clears their stone' };

/** What a call changes: [words, 1 good | 0 even | -1 bad], against how the house lies now. */
function gainOf(call, rally) {
  const now = shotCount(rally.match.stones.filter((s) => s !== rally.stone));
  const { lies } = call;
  if (lies.team === YOU) return [lieWords(lies, rally.club), 1];
  if (lies.team === null) return [now.team === RIVAL ? 'WIPES THE HOUSE CLEAN' : 'HOUSE STAYS EMPTY', now.team === RIVAL ? 1 : 0];
  if (now.team === RIVAL && lies.count < now.count) return [`CUTS THEM TO ${lies.count}`, 1];
  return [`${rally.club.name} STILL LIE ${lies.count}`, now.team === RIVAL ? 0 : -1];
}

/** What a call risks, said plainly. */
function costOf(call) {
  if (call.family === 'GUARD') return 'Scores nothing yet';
  if (call.family === 'HIT') return call.removed > 1 ? 'Thin margin for error' : call.result.stone.live ? 'Leaves you in the open' : 'Your stone is gone too';
  return call.name === 'COME-AROUND' ? 'Must curl past the guard' : call.name === 'FREEZE' ? 'Heavy taps it free' : 'Easy for them to hit';
}

function drawCalls(ctx, x, y, rally) {
  const h = 392;
  panel(ctx, x, y, W, h);
  write(ctx, 'YOUR SKIP CALLS', x + W / 2, y + 26, 13, { color: INK.amber, weight: 'black', align: 'center' });
  const names = ['DRAW', 'GUARD', 'HIT'];
  rally.calls.forEach((call, i) => {
    const cy = y + 46 + i * 112;
    const on = rally.picked === i;
    hotspot(`call-${i}`, x + 12, cy, W - 24, 104);
    ctx.fillStyle = on ? 'rgba(255,197,69,0.95)' : 'rgba(150,180,240,0.13)';
    roundBox(ctx, x + 12, cy, W - 24, 104, 8);
    ctx.fill();
    const ink = on ? '#1c1405' : INK.cream;
    const soft = on ? '#4d3a0c' : INK.dim;
    keycap(ctx, x + 20, cy + 20, i + 1, { on: false, size: 11 });
    if (!call) {
      write(ctx, names[i], x + 52, cy + 20, 15, { color: soft, weight: 'black' });
      write(ctx, rally.reading ? 'Reading the ice...' : 'Nothing here worth it', x + 22, cy + 56, 9, { color: soft });
      return;
    }
    const percent = Math.round(call.made * 100);
    write(ctx, call.name, x + 52, cy + 20, 15, { color: ink, weight: 'black', fit: W - 128 });
    write(ctx, `${percent}%`, x + W - 22, cy + 20, 18, { color: on ? '#1c1405' : percent > 70 ? INK.good : percent > 45 ? INK.amber : INK.bad, weight: 'black', align: 'right' });
    const [gain, good] = gainOf(call, rally);
    write(ctx, `${good > 0 ? '+' : good < 0 ? '–' : '='} ${gain}`, x + 22, cy + 45, 11, { color: good > 0 ? (on ? '#145a2b' : INK.good) : good < 0 ? (on ? '#8a1f12' : INK.bad) : soft, weight: 'black', fit: W - 48 });
    write(ctx, `– ${costOf(call)}`, x + 22, cy + 65, 9.6, { color: on ? '#8a1f12' : INK.bad, weight: 'regular', fit: W - 48 });
    const glass = Math.round(call.glass * 100);
    write(ctx, glass > 8 ? `Rides glass for ${glass}% of the way` : why[call.family], x + 22, cy + 86, 9.6, { color: glass > 8 ? (on ? '#0b5866' : INK.glass) : soft, weight: glass > 8 ? 'bold' : 'regular', fit: W - 48 });
  });
  return y + h;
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
    if (value === null) continue;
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

function drawRunning(ctx, x, y, rally) {
  const { run, thrower, match, club } = rally;
  const mine = thrower === YOU;
  const h = 392;
  panel(ctx, x, y, W, h);
  const side = mine ? HOME_CLUB : club;
  stoneIcon(ctx, x + 34, y + 34, 15, side, mine);
  const shot = shotOf(rally);
  write(ctx, shot.name, x + 58, y + 27, 14.5, { color: INK.cream, weight: 'black', fit: W - 74 });
  write(ctx, mine ? 'WICKHAVEN THROWING' : `${club.name} THROWING`, x + 58, y + 45, 8, { color: mine ? INK.amber : css(club.trim), weight: 'bold', fit: W - 74 });

  write(ctx, 'WEIGHT', x + 18, y + 74, 9.5, { color: INK.dim, weight: 'bold' });
  write(ctx, weightNote(run, shot.family), x + W - 18, y + 74, 9.5, { color: INK.dim, weight: 'bold', align: 'right' });
  write(ctx, 'CALLED', x + 18, y + 94, 8.5, { color: INK.cream, weight: 'bold' });
  write(ctx, Math.round(run.called), x + 72, y + 94, 16, { color: INK.cream, weight: 'black' });
  write(ctx, 'THROWN', x + 138, y + 94, 8.5, { color: INK.amber, weight: 'bold' });
  write(ctx, Math.round(run.thrown), x + W - 18, y + 94, 16, { color: INK.amber, weight: 'black', align: 'right' });
  weightStrip(ctx, x + 18, y + 122, W - 36, run.called, run.thrown);

  ctx.fillStyle = 'rgba(95,227,242,0.13)';
  roundBox(ctx, x + 12, y + 150, W - 24, 130, 8);
  ctx.fill();
  const lent = run.loan && !run.knocks && (run.sweptFor < 0.2 || rally.phase === 'settle');
  write(ctx, lent ? (mine ? 'THEIR GLASS GIVES YOU' : 'YOUR GLASS GIVES THEM') : run.knocks ? (rally.phase === 'settle' ? 'THE HIT' : 'STONES MOVING') : run.sweep !== null ? 'SWEEPING!' : run.sweptFor > 0.2 ? 'THE BROOMS HAVE' : 'SWEEP TO MAKE GLASS', x + W / 2, y + 169, 11.5, { color: INK.glass, weight: 'black', align: 'center', fit: W - 44 });
  if (run.knocks) {
    write(ctx, run.removed.length > 2 ? 'TRIPLE!' : run.removed.length > 1 ? 'DOUBLE!' : run.removed.length ? 'TAKEN OUT' : 'CONTACT', x + W / 2, y + 205, 24, { color: INK.amber, weight: 'black', align: 'center', fit: W - 40 });
    write(ctx, `Hit at ${run.firstKnock.force.toFixed(1)} m/s`, x + W / 2, y + 236, 11, { color: INK.cream, align: 'center' });
    write(ctx, `${run.removed.length} off the sheet`, x + W / 2, y + 260, 11, { color: INK.dim, align: 'center' });
  } else if (lent) {
    write(ctx, `+${run.loan.metres.toFixed(1)} M`, x + W / 2, y + 206, 32, { color: mine ? INK.good : '#ff8a7a', weight: 'black', align: 'center' });
    write(ctx, 'FARTHER', x + W / 2, y + 243, 12.5, { color: '#fff', weight: 'black', align: 'center', fit: W - 44 });
    write(ctx, mine ? 'their sweeping, your shot' : 'your sweeping, their shot', x + W / 2, y + 267, 9, { color: INK.dim, align: 'center' });
  } else if (run.base.knocks && !run.now.knocks && run.sweptFor > 0.2) {
    write(ctx, 'CLEARED IT', x + W / 2, y + 208, 27, { color: '#fff', weight: 'black', align: 'center', fit: W - 40 });
    write(ctx, 'Unswept, it hits a stone', x + W / 2, y + 245, 10.5, { color: INK.glass, weight: 'bold', align: 'center' });
  } else if (run.called > 60) {
    write(ctx, `${Math.abs(run.held).toFixed(1)} M`, x + W / 2, y + 208, 32, { color: '#fff', weight: 'black', align: 'center' });
    write(ctx, run.held * run.handle > 0 ? 'MORE BEND' : 'HELD STRAIGHTER', x + W / 2, y + 243, 11.5, { color: INK.glass, weight: 'bold', align: 'center' });
    write(ctx, 'than the same stone unswept', x + W / 2, y + 268, 8.4, { color: INK.dim, align: 'center' });
  } else {
    const held = Math.abs(run.held);
    write(ctx, `${signed(run.carry)} M`, x + 22, y + 203, 24, { color: '#fff', weight: 'black' });
    write(ctx, 'FARTHER', x + W - 22, y + 203, 10.5, { color: INK.glass, weight: 'bold', align: 'right' });
    write(ctx, `${held.toFixed(1)} M`, x + 22, y + 243, 24, { color: '#fff', weight: 'black' });
    write(ctx, run.held * run.handle > 0 ? 'MORE BEND' : 'STRAIGHTER', x + W - 22, y + 243, 10.5, { color: INK.glass, weight: 'bold', align: 'right' });
    write(ctx, 'than the same stone unswept', x + W / 2, y + 268, 8.4, { color: INK.dim, align: 'center' });
  }

  const sweeper = run.sweeper ?? thrower;
  const strength = match.brooms[sweeper];
  write(ctx, 'BROOM STRENGTH', x + 18, y + 302, 9.5, { color: INK.dim, weight: 'bold' });
  write(ctx, `${Math.round(strength * 100)}%`, x + W - 18, y + 302, 11, { color: INK.cream, weight: 'black', align: 'right' });
  bar(ctx, x + 18, y + 314, W - 36, 11, strength, strength > 0.35 ? INK.glass : INK.bad);
  const ridden = run.ridden;
  const line = ridden > 1
    ? `Riding ${mine ? `${club.name}'s` : 'your'} glass: ${ridden.toFixed(0)} m`
    : `${run.laid.toFixed(0)} m of new glass for both sides`;
  wrap(line, 10, W - 40, { weight: 'bold' }).forEach((text, i) => write(ctx, text, x + W / 2, y + 347 + i * 17, 10, { color: ridden > 1 ? (mine ? INK.good : INK.bad) : INK.amber, weight: 'bold', align: 'center' }));
}

function drawRivalThinking(ctx, x, y, rally) {
  const { club, call } = rally;
  panel(ctx, x, y, W, 246, { edge: css(club.cap) });
  stoneIcon(ctx, x + 36, y + 38, 18, club, false);
  write(ctx, club.name, x + 64, y + 30, 15, { color: INK.cream, weight: 'black', fit: W - 80 });
  write(ctx, club.skip, x + 64, y + 50, 9, { color: INK.dim, fit: W - 80 });
  if (!call) {
    write(ctx, `Reading the ice${'.'.repeat(1 + (Math.floor(rally.clock * 3) % 3))}`, x + 20, y + 92, 12, { color: INK.cream, weight: 'bold' });
    wrap(club.nature, 10, W - 40).forEach((t, i) => write(ctx, t, x + 20, y + 124 + i * 18, 10, { color: INK.dim }));
    return;
  }
  write(ctx, 'THEIR CALL', x + 20, y + 80, 9.5, { color: INK.dim, weight: 'bold' });
  write(ctx, call.name, x + 20, y + 106, 20, { color: INK.amber, weight: 'black', fit: W - 40 });
  write(ctx, `${weightName(call.shot.weight)} WEIGHT · ${call.shot.handle > 0 ? 'CURLS RIGHT' : 'CURLS LEFT'}`, x + 20, y + 134, 9.6, { color: INK.cream, weight: 'bold', fit: W - 40 });
  write(ctx, call.lies ? lieWords(call.lies, club).replace('YOU LIE', 'LEAVES YOU LYING') : '', x + 20, y + 160, 10.5, { color: call.lies?.team === RIVAL ? INK.bad : INK.good, weight: 'bold', fit: W - 40 });
  const glass = Math.round((call.glass ?? 0) * 100);
  wrap(glass > 8 ? `Rides the glass for ${glass}% of the way` : 'Throwing on fresh pebble', 10.5, W - 40, { weight: 'bold' }).forEach((t, i) => write(ctx, t, x + 20, y + 188 + i * 19, 10.5, { color: glass > 8 ? INK.glass : INK.dim, weight: 'bold' }));
}

export function drawShotPanel(ctx, x, y, rally) {
  if (rally.phase === 'aim' || (rally.phase === 'slide' && rally.thrower === YOU)) drawCalls(ctx, x, y, rally);
  else if (rally.phase === 'think' || (rally.phase === 'slide' && rally.thrower === RIVAL)) drawRivalThinking(ctx, x, y, rally);
  else if (rally.run) drawRunning(ctx, x, y, rally);
}

export { W as SHOT_PANEL_WIDTH };
