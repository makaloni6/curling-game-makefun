// Everything written onto the ice itself: the aiming line and broom, the path the stone would have
// taken unswept, the place it is heading for, and the numbers hung on counting stones.

import { SHEET, STONE_RADIUS, inHouse } from '../sheet/geometry.js';
import { RIVAL, YOU } from '../rules/match.js';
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
  if (apart && (run.base.rest.live || run.base.knocks)) {
    const words = run.base.knocks ? 'UNSWEPT: HITS' : inHouse(run.base.rest) ? 'UNSWEPT' : run.base.rest.y < SHEET.hogY ? 'UNSWEPT: HOGGED' : 'UNSWEPT: SHORT';
    const left = run.base.rest.x < run.now.rest.x;
    const spot = run.base.path.length ? run.base.path.slice(-2) : [run.base.rest.x, run.base.rest.y];
    ghostStone(ctx, camera, spot[0], spot[1], '#d02c3c', words, { fill: '#b3202f', ink: '#fff', size: 11, dx: left ? -86 : 86, dy: 24 });
  }
  if (run.now.rest.live && !run.now.knocks) {
    const right = run.now.rest.x >= run.base.rest.x;
    const lies = run.now.lies;
    const words = lies.team === null ? 'RESTS HERE' : lies.team === thrower ? `LIES ${lies.count}` : 'RESTS HERE';
    ghostStone(ctx, camera, run.now.rest.x, run.now.rest.y, css(side.cap), run.sweptFor > 0.3 ? words : null, { fill: css(side.cap), ink: thrower === YOU ? '#1c1405' : '#fff', size: 13, dx: right ? 78 : -78, dy: -30 });
  }
}

/** Where the skip's broom stands on the tee line, as a mark the thrower can read. */
export function drawBroomMark(ctx, camera, rally) {
  const p = toScreen(camera, rally.aim.aimX, SHEET.teeY + 0.02, 0);
  tag(ctx, p.x, p.y, rally.aim.handle > 0 ? 'BROOM →' : '← BROOM', { size: 9.5, dy: 24, dx: 0, line: false, fill: '#1f3a6b' });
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
