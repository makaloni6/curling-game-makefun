// The bottom sign: what your hands are doing. Weight and curl while aiming, the release mark while
// sliding, the three ways to sweep while the stone runs.

import { RIVAL, YOU } from '../rules/match.js';
import { MARK, cleanZone, fairZone, slideProgress } from '../play/release.js';
import { mayYouSweep } from '../play/rally.js';
import { WEIGHT_BANDS, weightName } from '../stones/simulate.js';
import { measure, write } from './lettering.js';
import { INK, button, hotspot, keycap, panel, roundBox } from './signs.js';

export const HAND_BAR = { width: 700, height: 92 };
const BAND_TONES = ['#2f8fa3', '#2fa36b', '#c9a227', '#d8742c', '#c93a34'];

/** Where the draggable weight gauge sits, for the mouse. */
export const gaugeBox = (cx, y) => ({ x: cx - 178, y: y + 36, w: 356, h: 24 });

function curlArrow(ctx, x, y, handle, on) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(handle, 1);
  ctx.strokeStyle = on ? '#1c1405' : INK.cream;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 12);
  ctx.quadraticCurveTo(-7, -7, 9, -9);
  ctx.moveTo(3, -14);
  ctx.lineTo(9, -9);
  ctx.lineTo(4, -3);
  ctx.stroke();
  ctx.restore();
}

function drawAiming(ctx, cx, y, rally) {
  const { aim } = rally;
  const g = gaugeBox(cx, y);
  hotspot('gauge', g.x - 6, g.y - 12, g.w + 12, g.h + 22);
  write(ctx, `WEIGHT ${Math.round(aim.weight)}`, g.x, y + 20, 13.5, { color: '#fff', weight: 'black' });
  write(ctx, weightName(aim.weight), g.x + g.w, y + 20, 13.5, { color: INK.amber, weight: 'black', align: 'right' });
  WEIGHT_BANDS.forEach((band, i) => {
    const a = g.x + (band.from / 100) * g.w;
    const b = g.x + (band.to / 100) * g.w;
    ctx.fillStyle = BAND_TONES[i];
    roundBox(ctx, a, g.y, b - a - 2, g.h, 4);
    ctx.fill();
    write(ctx, band.name, (a + b) / 2, g.y + g.h / 2, 8.4, { color: 'rgba(255,255,255,0.95)', weight: 'black', align: 'center', fit: b - a - 8 });
  });
  const px = g.x + (aim.weight / 100) * g.w;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK.deep;
  ctx.lineWidth = 2;
  roundBox(ctx, px - 4, g.y - 6, 8, g.h + 12, 4);
  ctx.fill();
  ctx.stroke();
  let kx = g.x;
  kx += keycap(ctx, kx, y + 77, 'WHEEL', { size: 7.5 }) + 5;
  kx += keycap(ctx, kx, y + 77, 'W', { size: 7.5 }) + 3;
  kx += keycap(ctx, kx, y + 77, 'S', { size: 7.5 }) + 7;
  write(ctx, 'WEIGHT', kx, y + 77, 8, { color: INK.dim, weight: 'bold' });
  const click = measure('PLACE THE BROOM', 8, { weight: 'bold' });
  write(ctx, 'PLACE THE BROOM', g.x + g.w, y + 77, 8, { color: INK.dim, weight: 'bold', align: 'right' });
  const cw = measure('CLICK ICE', 7.5, { weight: 'bold' }) + 13;
  keycap(ctx, g.x + g.w - click - cw - 7, y + 77, 'CLICK ICE', { size: 7.5 });
  // Curl either side, throw at the far right.
  const x0 = cx - HAND_BAR.width / 2;
  for (const [i, handle] of [[0, -1], [1, 1]]) {
    const bx = x0 + 14 + i * 74;
    button(ctx, handle < 0 ? 'curl-left' : 'curl-right', bx, y + 14, 68, 64, '', { on: aim.handle === handle });
    curlArrow(ctx, bx + 34, y + 38, handle, aim.handle === handle);
    write(ctx, handle < 0 ? 'Q · CURL' : 'E · CURL', bx + 34, y + 65, 7.8, { color: aim.handle === handle ? '#1c1405' : INK.dim, weight: 'bold', align: 'center' });
  }
  button(ctx, 'throw', cx + HAND_BAR.width / 2 - 154, y + 14, 140, 64, 'SPACE', { on: true, size: 15 });
  write(ctx, 'SLIDE AND THROW', cx + HAND_BAR.width / 2 - 84, y + 66, 8, { color: '#4a3408', weight: 'bold', align: 'center' });
}

function drawSliding(ctx, cx, y, rally) {
  const progress = slideProgress(rally.clock);
  const x = cx - 300;
  const w = 600;
  const at = (p) => x + p * w;
  if (rally.thrower === RIVAL) {
    write(ctx, `${rally.club.skip} is in the slide`, cx, y + 46, 16, { color: INK.cream, weight: 'bold', align: 'center' });
    return;
  }
  write(ctx, 'PRESS SPACE AT THE MARK TO LET GO', cx, y + 22, 14, { color: INK.amber, weight: 'black', align: 'center' });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundBox(ctx, x, y + 42, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#2f8f5b';
  ctx.fillRect(at(fairZone.from), y + 42, (fairZone.to - fairZone.from) * w, 24);
  ctx.fillStyle = '#9dffb8';
  ctx.fillRect(at(cleanZone.from), y + 38, (cleanZone.to - cleanZone.from) * w, 32);
  ctx.fillStyle = '#fff';
  roundBox(ctx, at(progress) - 4, y + 34, 8, 40, 4);
  ctx.fill();
  write(ctx, 'LIGHT', at(MARK - 0.3), y + 80, 8.5, { color: INK.dim, weight: 'bold', align: 'center' });
  write(ctx, 'CLEAN', at(MARK), y + 80, 8.5, { color: '#9dffb8', weight: 'black', align: 'center' });
  write(ctx, 'HEAVY', at(0.955), y + 80, 8.5, { color: INK.dim, weight: 'bold', align: 'center' });
}

function drawSweeping(ctx, cx, y, rally) {
  const { run, match, thrower } = rally;
  const may = mayYouSweep(rally);
  if (!may) {
    const { verdict } = rally;
    const lesson = thrower === YOU ? 'Their sweeping, your shot. Glass takes no sides.' : 'Your glass carries them too. Sweep only when it pays.';
    const words = verdict ? (verdict.loan ? lesson : verdict.detail) : thrower === YOU ? 'Let it run' : 'You may sweep their stone once it passes the tee line';
    write(ctx, words, cx, y + 35, verdict ? 21 : 14, { color: verdict ? INK.amber : INK.cream, weight: 'black', align: 'center', fit: HAND_BAR.width - 60 });
    const w = keycap(ctx, cx - 56, y + 66, 'F', { size: 8.5 });
    write(ctx, 'HOLD TO HURRY', cx - 56 + w + 7, y + 66, 9, { color: INK.dim, weight: 'bold' });
    return;
  }
  if (match.brooms[YOU] <= 0 && thrower === YOU) {
    write(ctx, 'BROOMS ARE SPENT', cx, y + 36, 20, { color: INK.bad, weight: 'black', align: 'center' });
    write(ctx, 'They rest until the next end. The glass you made still works.', cx, y + 66, 10, { color: INK.cream, weight: 'bold', align: 'center' });
    return;
  }
  const w = 214;
  const options = [['sweep-left', -1, '← A', 'POLISH LEFT', 'bends it left'], ['sweep-across', 0, 'HOLD SPACE', 'SWEEP ACROSS', 'farther and straighter'], ['sweep-right', 1, 'D →', 'POLISH RIGHT', 'bends it right']];
  const active = run.sweeper === YOU || thrower === YOU ? run.sweep : null;
  options.forEach(([id, side, key, name, effect], i) => {
    const x = cx - HAND_BAR.width / 2 + 16 + i * (w + 13);
    const on = active === side;
    hotspot(id, x, y + 10, w, 72);
    ctx.fillStyle = on ? INK.glass : 'rgba(95,227,242,0.13)';
    roundBox(ctx, x, y + 10, w, 72, 8);
    ctx.fill();
    ctx.strokeStyle = on ? '#fff' : 'rgba(95,227,242,0.55)';
    ctx.lineWidth = 1.6;
    roundBox(ctx, x + 2.5, y + 12.5, w - 5, 67, 6);
    ctx.stroke();
    const kw = measure(key, 9, { weight: 'bold' }) + 13;
    keycap(ctx, x + w / 2 - kw / 2, y + 29, key, { size: 9, on });
    write(ctx, name, x + w / 2, y + 52, 12.5, { color: on ? '#06222a' : '#fff', weight: 'black', align: 'center' });
    write(ctx, effect, x + w / 2, y + 69, 9, { color: on ? '#0b4450' : INK.glass, weight: 'bold', align: 'center' });
  });
}

export function drawHandBar(ctx, cx, y, rally) {
  panel(ctx, cx - HAND_BAR.width / 2, y, HAND_BAR.width, HAND_BAR.height);
  if (rally.phase === 'aim') drawAiming(ctx, cx, y, rally);
  else if (rally.phase === 'slide') drawSliding(ctx, cx, y, rally);
  else if (rally.phase === 'think') {
    write(ctx, rally.call ? `“${rally.club.words}”`.replace(/[“”]/g, '"') : `${rally.club.skip} studies the lanes`, cx, y + 36, 14, { color: INK.cream, weight: 'bold', align: 'center', fit: HAND_BAR.width - 50 });
    const w = keycap(ctx, cx - 56, y + 66, 'F', { size: 8.5 });
    write(ctx, 'HOLD TO HURRY', cx - 56 + w + 7, y + 66, 9, { color: INK.dim, weight: 'bold' });
  } else drawSweeping(ctx, cx, y, rally);
}
