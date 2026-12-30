// Says what the glass is doing while it does it: a stone that slides on a swept lane is told so, in
// metres, and a shot that borrowed the other side's lane shows where it would have died without it.

import { STONE_RADIUS } from '../sheet/geometry.js';
import { glassOwner } from '../sheet/glass.js';
import { fateWithout } from '../play/borrowed.js';
import { RIVAL, YOU } from '../rules/match.js';
import { toScreen } from '../view/camera.js';
import { ghostStone, tag } from './callouts.js';
import { measure, write } from './lettering.js';
import { INK, roundBox } from './signs.js';

const EFFECT = 'FARTHER AND STRAIGHTER';
const LOSS = '#e2382c';
const BAR_ROOM = 150; // the hand bar's strip at the foot of the window, kept clear

/** Whose glass it is, in words and colour, from your side of the ice. */
function voice(rally, owner) {
  if (rally.thrower === RIVAL && owner === YOU) return { whose: 'YOUR GLASS', fill: LOSS, ink: '#fff' };
  if (rally.thrower === YOU && owner === RIVAL) return { whose: 'THEIR GLASS', fill: INK.good, ink: '#06222a' };
  return { whose: 'GLASS', fill: INK.glass, ink: '#06222a' };
}

/** A two-line sign, the words large and the metres under them, kept whole inside the window. */
function sign(ctx, camera, wantX, y, words, small, { fill, ink, size = 21 }) {
  const w = Math.max(measure(words, size, { weight: 'black' }), small ? measure(small, size * 0.68, { weight: 'black' }) : 0) + 30;
  const h = small ? size * 2.35 : size + 18;
  const x = Math.max(w / 2 + 12, Math.min(camera.width - w / 2 - 12, wantX));
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.55)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = fill;
  roundBox(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.restore();
  write(ctx, words, x, small ? y - size * 0.48 : y, size, { color: ink, weight: 'black', align: 'center' });
  if (small) write(ctx, small, x, y + size * 0.62, size * 0.68, { color: ink, weight: 'black', align: 'center' });
}

/** Streaks of light the stone leaves on the glass behind it. */
function streaks(ctx, camera, stone, color, time) {
  const v = Math.hypot(stone.vx, stone.vy) || 1;
  const dx = stone.vx / v;
  const dy = stone.vy / v;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [side, length, width] of [[-0.15, 1.0, 4], [-0.06, 1.7, 5], [0.05, 1.4, 6], [0.14, 0.9, 4]]) {
    const run = length * (0.85 + 0.15 * Math.sin(time * 21 + side * 60)) * Math.min(1, 0.55 + v * 0.4);
    const x = stone.x + dy * side - dx * STONE_RADIUS;
    const y = stone.y - dx * side - dy * STONE_RADIUS;
    const a = toScreen(camera, x, y, 0.01);
    const b = toScreen(camera, x - dx * run, y - dy * run, 0.01);
    const fade = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(0.35, color);
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = fade;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** While a stone is on glass: SLIDING, whose glass, and how much farther it now goes. */
export function drawSlide(ctx, camera, rally, time) {
  const { run, stone } = rally;
  const { slide } = run;
  if (!slide || run.knocks || !stone.live || run.steps - slide.since < 10) return;
  const { whose, fill, ink } = voice(rally, slide.owner);
  const p = toScreen(camera, stone.x, stone.y, 0.05);
  if (p.w < 0.6 || p.x < 0 || p.x > camera.width || p.y > camera.height) return;
  streaks(ctx, camera, stone, fill, time);
  // Stand on the side away from the line it would have taken unswept.
  const side = run.base.rest.x > stone.x ? -1 : 1;
  const small = run.gain > 0.3 ? `+${run.gain.toFixed(1)} M FARTHER THAN PLAIN ICE` : EFFECT;
  sign(ctx, camera, p.x + side * 200, Math.min(p.y + 12, camera.height - BAR_ROOM - 18), `SLIDING ON ${whose}!`, small, { fill, ink });
}

/** While aiming: the stretch of the line that runs on glass, and what it adds. */
export function drawGlassAhead(ctx, camera, rally) {
  const { preview, match } = rally;
  if (!preview || preview.onGlass < 0.08) return;
  let spot = null;
  for (let i = 0; i < preview.path.length; i += 2) {
    const [x, y] = [preview.path[i], preview.path[i + 1]];
    const owner = glassOwner(match.glass, x, y);
    if (owner !== null && y < -1.6 && (!spot || Math.abs(y + 2.7) < Math.abs(spot.y + 2.7))) spot = { x, y, owner };
  }
  if (!spot || spot.y < -4.5) return;
  const { whose, fill, ink } = voice(rally, spot.owner);
  const p = toScreen(camera, spot.x, spot.y, 0.02);
  const side = p.x > camera.width / 2 ? -1 : 1;
  ctx.save();
  ctx.strokeStyle = fill;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + side * 100, p.y);
  ctx.stroke();
  ctx.restore();
  sign(ctx, camera, p.x + side * 190, p.y, `SLIDES ON ${whose}`, preview.gain > 0.3 ? `+${preview.gain.toFixed(1)} M FARTHER` : EFFECT, { fill, ink, size: 19 });
}

/** After a borrowed shot: the metres the lane gave it, and the place it would have died. */
export function drawLoan(ctx, camera, rally) {
  const { stone, club, thrower, verdict } = rally;
  const loan = verdict?.loan;
  if (!loan) return;
  const theirs = thrower === RIVAL;
  const { fill, ink } = voice(rally, loan.lender);
  const a = toScreen(camera, loan.rest.x, loan.rest.y, 0.02);
  const seen = a.y < camera.height - BAR_ROOM;
  const b = toScreen(camera, stone.x, stone.y, 0.02);
  if (!seen) {
    const cut = (camera.height - BAR_ROOM + 10 - b.y) / (a.y - b.y);
    a.x = b.x + (a.x - b.x) * cut;
    a.y = b.y + (a.y - b.y) * cut;
  }
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const gap = STONE_RADIUS * b.scale * 1.3;
  const tip = { x: b.x - Math.cos(angle) * gap, y: b.y - Math.sin(angle) * gap };
  ctx.save();
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK.deep, 16], [fill, 9]]) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(tip.x - Math.cos(angle) * 16, tip.y - Math.sin(angle) * 16);
    ctx.stroke();
    const r = width + 8;
    ctx.beginPath();
    for (const turn of [0, 2.45, -2.45]) ctx.lineTo(tip.x - Math.cos(angle) * 8 + Math.cos(angle + turn) * r, tip.y - Math.sin(angle) * 8 + Math.sin(angle + turn) * r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const side = (a.x + tip.x) / 2 > camera.width / 2 ? -1 : 1;
  if (seen) ghostStone(ctx, camera, loan.rest.x, loan.rest.y, fill, null);
  tag(ctx, a.x, a.y - (seen ? 0 : 22), `WITHOUT IT: ${fateWithout(loan)}`, { fill: INK.cream, ink: '#8a1f12', size: 15, dx: -side * 125, dy: 0 });
  sign(ctx, camera, (a.x + tip.x) / 2 + side * 165, (a.y + tip.y) / 2, `+${loan.metres.toFixed(1)} M FARTHER`, `ON ${theirs ? 'YOUR' : `${club.name}'S`} GLASS`, { fill, ink, size: 24 });
}
