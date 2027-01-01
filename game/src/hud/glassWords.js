// Says what the glass is doing while it does it: a stone that slides on a swept lane is told so, in
// metres, and a shot that borrowed a lane leaves a mark where it would have died without it.

import { STONE_RADIUS } from '../sheet/geometry.js';
import { glassOwner } from '../sheet/glass.js';
import { fateWithout } from '../play/borrowed.js';
import { RIVAL, YOU } from '../rules/match.js';
import { toScreen } from '../view/camera.js';
import { ghostStone } from './callouts.js';
import { measure, write } from './lettering.js';
import { INK, roundBox } from './signs.js';

const EFFECT = 'FARTHER AND STRAIGHTER';
const LOSS = '#e2382c';
const HEAD = 166; // the strips of signs above and below the ice, kept clear
const FOOT = 206;

/** Whose glass it is, in words and colour, from your side of the ice. */
function voice(rally, owner) {
  if (rally.thrower === RIVAL && owner === YOU) return { whose: 'YOUR GLASS', fill: LOSS, ink: '#fff' };
  if (rally.thrower === YOU && owner === RIVAL) return { whose: 'THEIR GLASS', fill: INK.good, ink: '#06222a' };
  return { whose: 'GLASS', fill: INK.glass, ink: '#06222a' };
}

/** A two-line sign, the words large and the metres under them, kept whole inside the window. */
function sign(ctx, camera, wantX, wantY, words, small, { fill, ink, size = 21 }) {
  const w = Math.max(measure(words, size, { weight: 'black' }), small ? measure(small, size * 0.68, { weight: 'black' }) : 0) + 30;
  const h = small ? size * 2.35 : size + 18;
  const x = Math.max(w / 2 + 12, Math.min(camera.width - w / 2 - 12, wantX));
  const y = Math.max(HEAD, Math.min(camera.height - FOOT, wantY));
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
  sign(ctx, camera, p.x - 190, p.y + side * 78, `SLIDING ON ${whose}!`, small, { fill, ink });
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
  const side = p.y > camera.height / 2 - 20 ? 1 : -1;
  ctx.save();
  ctx.strokeStyle = fill;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x - 40, p.y + side * 70);
  ctx.stroke();
  ctx.restore();
  sign(ctx, camera, p.x - 60, p.y + side * 86, `SLIDES ON ${whose}`, preview.gain > 0.3 ? `+${preview.gain.toFixed(1)} M FARTHER` : EFFECT, { fill, ink, size: 19 });
}

/** After a borrowed shot: the road the stone took, bright where it rode, and where it would have died. */
export function drawLoan(ctx, camera, rally) {
  const { run, match, verdict } = rally;
  const loan = verdict?.loan;
  if (!loan) return;
  const { fill } = voice(rally, loan.lender);
  const road = [];
  for (let i = 0; i < run.track.length; i += 2) {
    const [x, y] = [run.track[i], run.track[i + 1]];
    if (y > -12) road.push({ ...toScreen(camera, x, y, 0.01), on: glassOwner(match.glass, x, y) });
  }
  const lay = (color, width, owner = null) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    road.forEach((p, i) => {
      if (!i || (owner !== null && p.on !== owner)) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  lay('rgba(8,17,39,0.85)', 11);
  lay('#fff', 6);
  lay(INK.glass, 6, 1 - loan.lender);
  lay(fill, 6, loan.lender);
  ctx.restore();
  const side = loan.rest.x > rally.stone.x ? 1 : -1;
  ghostStone(ctx, camera, loan.rest.x, loan.rest.y, '#d02c3c', `ON PLAIN ICE: ${fateWithout(loan)}`, { fill: INK.cream, ink: INK.navy, size: 15, dx: 0, dy: side * 54 });
}
