// The middle sign at the foot: what your hands are doing. Weight and curl while aiming, the release
// mark while sliding, the three ways to sweep while the stone runs.

import { RIVAL, YOU } from '../rules/match.js';
import { MARK, cleanZone, fairZone, slideProgress } from '../play/release.js';
import { mayYouSweep } from '../play/rally.js';
import { WEIGHT_BANDS, weightName } from '../stones/simulate.js';
import { measure, wrap, write } from './lettering.js';
import { INK, button, hotspot, keycap, panel, roundBox } from './signs.js';

const BAND_TONES = ['#2f8fa3', '#2fa36b', '#c9a227', '#d8742c', '#c93a34'];

/** Where the draggable weight gauge sits in the hand sign, for the mouse too. */
export const gaugeBox = (hand) => ({ x: hand.x + 18, y: hand.y + 34, w: hand.w - 36, h: 24 });

/** A stone's way across the window that breaks up or down. */
function curlArrow(ctx, x, y, handle, on) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, handle);
  ctx.strokeStyle = on ? '#1c1405' : INK.cream;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(6, -7, 11, 7);
  ctx.moveTo(4, 3);
  ctx.lineTo(11, 7);
  ctx.lineTo(15, 0);
  ctx.stroke();
  ctx.restore();
}

function drawAiming(ctx, hand, rally) {
  const { aim } = rally;
  const g = gaugeBox(hand);
  hotspot('gauge', g.x - 6, g.y - 10, g.w + 12, g.h + 18);
  write(ctx, `WEIGHT ${Math.round(aim.weight)}`, g.x, hand.y + 20, 14, { color: '#fff', weight: 'black' });
  write(ctx, weightName(aim.weight), g.x + 112, hand.y + 20, 14, { color: INK.amber, weight: 'black' });
  write(ctx, 'CLICK THE ICE TO PLACE THE BROOM', g.x + g.w, hand.y + 20, 8.6, { color: INK.dim, weight: 'bold', align: 'right' });
  WEIGHT_BANDS.forEach((band, i) => {
    const a = g.x + (band.from / 100) * g.w;
    const b = g.x + (band.to / 100) * g.w;
    ctx.fillStyle = BAND_TONES[i];
    roundBox(ctx, a, g.y, b - a - 2, g.h, 4);
    ctx.fill();
    write(ctx, band.name, (a + b) / 2, g.y + g.h / 2, 9.5, { color: 'rgba(255,255,255,0.95)', weight: 'black', align: 'center', fit: b - a - 8 });
  });
  const px = g.x + (aim.weight / 100) * g.w;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK.deep;
  ctx.lineWidth = 2;
  roundBox(ctx, px - 4, g.y - 6, 8, g.h + 12, 4);
  ctx.fill();
  ctx.stroke();
  const y = hand.y + 68;
  for (const [i, handle] of [[0, -1], [1, 1]]) {
    const bx = g.x + i * 104;
    const on = aim.handle === handle;
    button(ctx, handle < 0 ? 'curl-up' : 'curl-down', bx, y, 98, 48, '', { on });
    curlArrow(ctx, bx + 23, y + 24, handle, on);
    write(ctx, handle < 0 ? 'Q' : 'E', bx + 66, y + 16, 12, { color: on ? '#1c1405' : INK.cream, weight: 'black', align: 'center' });
    write(ctx, handle < 0 ? 'CURL UP' : 'CURL DOWN', bx + 67, y + 34, 8, { color: on ? '#1c1405' : INK.dim, weight: 'bold', align: 'center', fit: 50 });
  }
  const tx = g.x + 212;
  const tw = g.w - 212;
  button(ctx, 'throw', tx, y, tw, 48, '', { on: true });
  write(ctx, 'SPACE', tx + 48, y + 25, 17, { color: '#1c1405', weight: 'black', align: 'center' });
  write(ctx, 'SLIDE AND THROW', tx + 90, y + 25, 11, { color: '#4a3408', weight: 'black', fit: tw - 102 });
}

function drawSliding(ctx, hand, rally) {
  const progress = slideProgress(rally.clock);
  const cx = hand.x + hand.w / 2;
  const { y } = hand;
  if (rally.thrower === RIVAL) {
    write(ctx, `${rally.club.skip} is in the slide`, cx, y + hand.h / 2, 16, { color: INK.cream, weight: 'bold', align: 'center', fit: hand.w - 40 });
    return;
  }
  const x = hand.x + 24;
  const w = hand.w - 48;
  const at = (p) => x + p * w;
  write(ctx, 'PRESS SPACE AT THE MARK TO LET GO', cx, y + 26, 14, { color: INK.amber, weight: 'black', align: 'center', fit: w });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundBox(ctx, x, y + 52, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#2f8f5b';
  ctx.fillRect(at(fairZone.from), y + 52, (fairZone.to - fairZone.from) * w, 28);
  ctx.fillStyle = '#9dffb8';
  ctx.fillRect(at(cleanZone.from), y + 47, (cleanZone.to - cleanZone.from) * w, 38);
  ctx.fillStyle = '#fff';
  roundBox(ctx, at(progress) - 4, y + 43, 8, 46, 4);
  ctx.fill();
  write(ctx, 'LIGHT', at(MARK - 0.3), y + 104, 9.5, { color: INK.dim, weight: 'bold', align: 'center' });
  write(ctx, 'CLEAN', at(MARK), y + 104, 10, { color: '#9dffb8', weight: 'black', align: 'center' });
  write(ctx, 'HEAVY', at(0.94), y + 104, 9.5, { color: INK.dim, weight: 'bold', align: 'center' });
}

function hurryHint(ctx, cx, y) {
  const w = keycap(ctx, cx - 62, y, 'F', { size: 9 });
  write(ctx, 'HOLD TO HURRY', cx - 62 + w + 7, y, 9.5, { color: INK.dim, weight: 'bold' });
}

/** One or two lines of plain words, centred. */
function speak(ctx, hand, words, size, color) {
  const lines = wrap(words, size, hand.w - 44, { weight: 'black' });
  const top = hand.y + 50 - (lines.length - 1) * size * 0.68;
  lines.forEach((line, i) => write(ctx, line, hand.x + hand.w / 2, top + i * size * 1.36, size, { color, weight: 'black', align: 'center', fit: hand.w - 40 }));
  hurryHint(ctx, hand.x + hand.w / 2, hand.y + hand.h - 24);
}

/** What the hand sign says while there is nothing for your brooms to do. */
function waitingWords(rally) {
  const { verdict, thrower } = rally;
  if (verdict?.loan) return thrower === YOU ? 'Their sweeping, your shot. Glass takes no sides.' : 'Your glass carries them too. Sweep only when it pays.';
  if (verdict) return verdict.detail;
  return thrower === YOU ? 'Let it run' : 'You may sweep their stone once it passes the tee line';
}

const SWEEPS = [['sweep-up', -1, 'W ↑', 'POLISH UPPER', 'bends it up'], ['sweep-across', 0, 'HOLD SPACE', 'SWEEP ACROSS', 'farther, straighter'], ['sweep-down', 1, 'S ↓', 'POLISH LOWER', 'bends it down']];

function drawSweeping(ctx, hand, rally) {
  const { run, match, thrower, verdict } = rally;
  if (!mayYouSweep(rally)) {
    speak(ctx, hand, waitingWords(rally), verdict ? 19 : 15, verdict ? INK.amber : INK.cream);
    return;
  }
  const cx = hand.x + hand.w / 2;
  if (match.brooms[YOU] <= 0 && thrower === YOU) {
    write(ctx, 'BROOMS ARE SPENT', cx, hand.y + 46, 21, { color: INK.bad, weight: 'black', align: 'center' });
    write(ctx, 'They rest until the next end. The glass stays.', cx, hand.y + 84, 11, { color: INK.cream, weight: 'bold', align: 'center', fit: hand.w - 40 });
    return;
  }
  const active = run.sweeper === YOU || thrower === YOU ? run.sweep : null;
  const w = (hand.w - 28 - 16) / 3;
  SWEEPS.forEach(([id, side, key, name, effect], i) => {
    const x = hand.x + 14 + i * (w + 8);
    const on = active === side;
    const h = hand.h - 28;
    hotspot(id, x, hand.y + 14, w, h);
    ctx.fillStyle = on ? INK.glass : 'rgba(95,227,242,0.13)';
    roundBox(ctx, x, hand.y + 14, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = on ? '#fff' : 'rgba(95,227,242,0.55)';
    ctx.lineWidth = 1.6;
    roundBox(ctx, x + 2.5, hand.y + 16.5, w - 5, h - 5, 6);
    ctx.stroke();
    const kw = measure(key, 10.5, { weight: 'bold' }) + 13;
    keycap(ctx, x + w / 2 - kw / 2, hand.y + 38, key, { size: 10.5, on });
    write(ctx, name, x + w / 2, hand.y + 70, 13.5, { color: on ? '#06222a' : '#fff', weight: 'black', align: 'center', fit: w - 14 });
    write(ctx, effect, x + w / 2, hand.y + 93, 10, { color: on ? '#0b4450' : INK.glass, weight: 'bold', align: 'center', fit: w - 12 });
  });
}

export function drawHandBar(ctx, hand, rally) {
  panel(ctx, hand.x, hand.y, hand.w, hand.h);
  if (rally.phase === 'aim') drawAiming(ctx, hand, rally);
  else if (rally.phase === 'slide') drawSliding(ctx, hand, rally);
  else if (rally.phase === 'think') speak(ctx, hand, rally.call ? `"${rally.club.words}"` : `${rally.club.skip} studies the lanes`, 15, INK.cream);
  else drawSweeping(ctx, hand, rally);
}
