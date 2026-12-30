// Everything written onto the ice itself: the aiming line and broom, the path the stone would have
// taken unswept, the place it is heading for, and the numbers hung on counting stones.

import { SHEET, STONE_RADIUS, inHouse } from '../sheet/geometry.js';
import { RIVAL, YOU } from '../rules/match.js';
import { fateWithout } from '../play/borrowed.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { toScreen } from '../view/camera.js';
import { measure, write } from './lettering.js';
import { INK, css, roundBox } from './signs.js';

function icePath(ctx, camera, path, from = -99) {
  ctx.beginPath();
  let open = false;
  for (let i = 0; i < path.length; i += 2) {
    if (path[i + 1] < from) continue;
    const p = toScreen(camera, path[i], path[i + 1], 0.01);
    if (p.w < 0.6) continue;
    if (open) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
    open = true;
  }
}

/** A circle lying on the ice. */
function iceRing(ctx, camera, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const p = toScreen(camera, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.01);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
}

/** A small painted tag pointing at a spot. */
export function tag(ctx, x, y, text, { fill = INK.navy, ink = INK.cream, size = 12, dx = 0, dy = -34, line = true } = {}) {
  const w = measure(text, size, { weight: 'black' }) + 20;
  const h = size + 14;
  const cx = x + dx;
  const cy = y + dy;
  ctx.save();
  if (line) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();
  }
  ctx.shadowColor = 'rgba(2,6,20,0.5)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = fill;
  roundBox(ctx, cx - w / 2, cy - h / 2, w, h, 6);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  roundBox(ctx, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, 4);
  ctx.stroke();
  write(ctx, text, cx, cy, size, { color: ink, weight: 'black', align: 'center' });
  ctx.restore();
}

function ghostStone(ctx, camera, x, y, color, label, options) {
  const p = toScreen(camera, x, y, 0.02);
  ctx.save();
  iceRing(ctx, camera, x, y, STONE_RADIUS);
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  if (label) tag(ctx, p.x, p.y, label, options);
}

export function drawAim(ctx, camera, rally, time) {
  const { preview, aim, club } = rally;
  if (!preview) return;
  ctx.save();
  ctx.lineCap = 'round';
  // The straight line from the hand to the broom, then the way the stone will really go.
  const broomAt = toScreen(camera, aim.aimX, SHEET.teeY, 0);
  const a = toScreen(camera, aim.aimX * 0.72, SHEET.releaseHogY * 0.28, 0);
  ctx.strokeStyle = 'rgba(12,31,74,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 8]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(broomAt.x, broomAt.y);
  ctx.stroke();
  icePath(ctx, camera, preview.path);
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(8,17,39,0.85)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.setLineDash([16, 11]);
  ctx.lineDashOffset = -time * 34;
  ctx.strokeStyle = css(HOME_CLUB.cap);
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const { rest } = preview;
  if (rest.live) {
    // A hand is never exact: the ring shows the length a fair release may gain or lose.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    iceRing(ctx, camera, rest.x, rest.y, 0.42);
    ctx.stroke();
    ctx.restore();
    ghostStone(ctx, camera, rest.x, rest.y, css(HOME_CLUB.cap), null);
  }
  for (const s of preview.stones) {
    if (s.id === rest.id) continue;
    const now = rally.match.stones.find((m) => m.id === s.id);
    if (!now || Math.hypot(now.x - s.x, now.y - s.y) < 0.05) continue;
    const from = toScreen(camera, now.x, now.y, 0.1);
    const to = toScreen(camera, s.x, s.y, 0.1);
    ctx.save();
    ctx.strokeStyle = s.team === RIVAL ? css(club.cap) : css(HOME_CLUB.cap);
    ctx.lineWidth = 4;
    ctx.setLineDash([4, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
    if (!s.live) tag(ctx, (from.x + to.x) / 2, (from.y + to.y) / 2, 'OUT', { fill: css(s.team === RIVAL ? club.cap : HOME_CLUB.cap), ink: s.team === RIVAL ? '#fff' : '#1c1405', size: 10, dy: 0, line: false });
  }
}

/** Your third future: where the stone goes if the brooms keep working all the way. */
function drawReach(ctx, camera, rally) {
  const { run, stone, thrower } = rally;
  const { reach, now } = run;
  if (!reach || thrower !== YOU) return;
  const further = Math.hypot(reach.rest.x - now.rest.x, reach.rest.y - now.rest.y);
  if (further < 0.35 && Boolean(reach.knocks) === Boolean(now.knocks)) return;
  ctx.save();
  ctx.lineCap = 'round';
  icePath(ctx, camera, [stone.x, stone.y, ...reach.path], stone.y - 0.01);
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = 'rgba(6,40,60,0.75)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = INK.glass;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.restore();
  const spot = reach.knocks ? reach.path.slice(-2) : [reach.rest.x, reach.rest.y];
  if (spot.length < 2 || (!reach.rest.live && !reach.knocks)) return;
  const end = reach.knocks ? 'HITS' : reach.lies.team === thrower ? `LIES ${reach.lies.count}` : inHouse(reach.rest) ? 'IN THE HOUSE' : 'SHORT';
  ghostStone(ctx, camera, spot[0], spot[1], INK.glass, `KEEP SWEEPING: ${end}`, { fill: INK.glass, ink: '#06222a', size: 16, dx: spot[0] > 0.6 ? 165 : -165, dy: -42 });
}

export function drawRun(ctx, camera, rally) {
  const { run, stone, thrower, club } = rally;
  if (!run || run.knocks || !stone.live) return;
  const side = thrower === YOU ? HOME_CLUB : club;
  const moved = Math.hypot(run.now.rest.x - run.base.rest.x, run.now.rest.y - run.base.rest.y);
  const apart = moved > 0.3 && run.sweptFor > 0.3;
  ctx.save();
  ctx.lineCap = 'round';
  if (apart) {
    icePath(ctx, camera, run.base.path, stone.y - 9);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.setLineDash([9, 9]);
    ctx.strokeStyle = '#d02c3c';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const ahead = [stone.x, stone.y, ...run.now.path];
  icePath(ctx, camera, ahead, stone.y - 0.01);
  ctx.strokeStyle = 'rgba(8,17,39,0.7)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = css(side.cap);
  ctx.lineWidth = 4.5;
  ctx.setLineDash([2, 10]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  drawReach(ctx, camera, rally);
  if (apart && (run.base.rest.live || run.base.knocks)) {
    const words = run.base.knocks ? 'UNSWEPT: HITS' : inHouse(run.base.rest) ? 'UNSWEPT' : run.base.rest.y < SHEET.hogY ? 'UNSWEPT: HOGGED' : 'UNSWEPT: SHORT';
    const left = run.base.rest.x < run.now.rest.x;
    const spot = run.base.path.length ? run.base.path.slice(-2) : [run.base.rest.x, run.base.rest.y];
    ghostStone(ctx, camera, spot[0], spot[1], '#d02c3c', words, { fill: '#b3202f', ink: '#fff', size: 15, dx: left ? -118 : 118, dy: 26 });
  }
  if (run.now.rest.live && !run.now.knocks) {
    const right = run.now.rest.x >= run.base.rest.x;
    const lies = run.now.lies;
    const words = lies.team === thrower ? `LIFT NOW: LIES ${lies.count}` : 'LIFT NOW';
    ghostStone(ctx, camera, run.now.rest.x, run.now.rest.y, css(side.cap), run.sweep !== null ? words : null, { fill: css(side.cap), ink: thrower === YOU ? '#1c1405' : '#fff', size: 13, dx: right ? 78 : -78, dy: -30 });
  }
}

/** What the other side's glass is worth to this stone: where it would have died without the loan. */
export function drawLoan(ctx, camera, rally) {
  const { run, stone, club, thrower, phase } = rally;
  const { loan } = run;
  if (!loan || run.knocks || !stone.live || (phase === 'settle' && !rally.verdict?.loan)) return;
  const theirs = thrower === RIVAL;
  const ink = theirs ? '#ff5a4a' : INK.good;
  const { rest } = loan;
  ctx.save();
  ctx.lineCap = 'round';
  if (phase === 'settle') {
    // The stretch it would never have travelled, drawn as one bold arrow of metres.
    const a = toScreen(camera, rest.x, rest.y, 0.02);
    const b = toScreen(camera, stone.x, stone.y, 0.02);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const tip = { x: b.x - Math.cos(angle) * STONE_RADIUS * b.scale * 1.25, y: b.y - Math.sin(angle) * STONE_RADIUS * b.scale * 1.25 };
    for (const [color, width] of [[INK.deep, 15], [ink, 9]]) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(tip.x - Math.cos(angle) * 14, tip.y - Math.sin(angle) * 14);
      ctx.stroke();
      ctx.beginPath();
      for (const turn of [0, 2.45, -2.45]) ctx.lineTo(tip.x - Math.cos(angle) * 6 + Math.cos(angle + turn) * (width + 7), tip.y - Math.sin(angle) * 6 + Math.sin(angle + turn) * (width + 7));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    tag(ctx, (a.x + tip.x) / 2, (a.y + tip.y) / 2, `+${loan.metres.toFixed(1)} M ON ${theirs ? 'YOUR' : `${club.name}'S`} GLASS`, { fill: ink, ink: theirs ? '#fff' : '#06222a', size: 19, dx: a.x < camera.width / 2 ? 170 : -170, dy: 0 });
  } else ctx.restore();
  ghostStone(ctx, camera, rest.x, rest.y, ink, `WITHOUT ${theirs ? 'YOUR' : 'THEIR'} GLASS: ${fateWithout(loan)}`, { fill: INK.cream, ink: '#8a1f12', size: 15, dx: rest.x > 0 ? 150 : -150, dy: 30 });
}

/** After contact: a trail from where each struck stone lay to where it went. */
export function drawKnocks(ctx, camera, rally) {
  const { run, before, match, club, stone } = rally;
  if (!run?.knocks || !before) return;
  const gone = [];
  for (const was of before) {
    if (was.id === stone.id) continue;
    const now = match.stones.find((s) => s.id === was.id) ?? run.removed.find((s) => s.id === was.id);
    if (!now || Math.hypot(now.x - was.x, now.y - was.y) < 0.12) continue;
    const a = toScreen(camera, was.x, was.y, 0.02);
    const x = Math.max(-2.3, Math.min(2.3, now.x));
    const y = Math.min(2.1, now.y);
    const b = toScreen(camera, x, y, 0.02);
    const color = css(was.team === YOU ? HOME_CLUB.cap : club.cap);
    ctx.save();
    ctx.lineCap = 'round';
    iceRing(ctx, camera, was.x, was.y, STONE_RADIUS);
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [ink, width] of [['rgba(255,255,255,0.85)', 9], [color, 5]]) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.restore();
    if (!now.live) gone.push([b, color, was.team]);
  }
  for (const [b, color, team] of gone) tag(ctx, b.x, b.y, 'OUT', { fill: color, ink: team === YOU ? '#1c1405' : '#fff', size: 15, dy: 0, line: false });
}

/** The spot on the tee line the thrower aims at: a painted cross, clear of any lettering. */
export function drawBroomMark(ctx, camera, rally) {
  const p = toScreen(camera, rally.aim.aimX, SHEET.teeY, 0);
  for (const [color, width] of [['#0d1a38', 7], ['#fff4d9', 3]]) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - 11, p.y);
    ctx.lineTo(p.x + 11, p.y);
    ctx.moveTo(p.x, p.y - 9);
    ctx.lineTo(p.x, p.y + 9);
    ctx.stroke();
    ctx.restore();
  }
}

/** Numbers on the stones that score, for the end card. */
export function drawCounting(ctx, camera, rally) {
  const { end, clock, club } = rally;
  if (!end?.ranked) return;
  const counting = end.ranked.filter((r) => r.counts);
  counting.forEach(({ stone, distance }, i) => {
    if (clock < 0.25 + i * 0.28) return;
    const p = toScreen(camera, stone.x, stone.y, 0.2);
    const button = toScreen(camera, 0, 0, 0.02);
    ctx.save();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(button.x, button.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
    const yours = stone.team === YOU;
    tag(ctx, p.x, p.y, `${i + 1} · ${distance.toFixed(2)} M`, { fill: css(yours ? HOME_CLUB.cap : club.cap), ink: yours ? '#1c1405' : '#fff', size: 13, dy: -36 });
  });
}

/** Short words that rise off the ice where something happened. */
export function drawFloaters(ctx, camera, floaters) {
  for (const f of floaters) {
    const p = toScreen(camera, f.x, f.y, 0.3 + f.age * 0.5);
    const fade = Math.min(1, (f.life - f.age) * 3);
    const pop = 1 + Math.max(0, 0.25 - f.age) * 1.6;
    write(ctx, f.text, p.x, p.y, f.size * pop, { color: f.color, weight: 'black', align: 'center', outline: '#0a1430', outlineWidth: 4, alpha: fade });
  }
}
