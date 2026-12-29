// Full-page signs: the title, how to play, choosing a match, the bonspiel ladder, last-stone
// problems, the card between ends and the final result.

import { RINKS, findRink } from '../sheet/rinks.js';
import { RIVAL, YOU, totalScore, winner } from '../rules/match.js';
import { CLUBS, HOME_CLUB, LEVELS } from '../rival/clubs.js';
import { isOpen, nextRival } from '../play/season.js';
import { PROBLEMS } from '../play/problems.js';
import { measure, wrap, write } from './lettering.js';
import { INK, button, css, hammerIcon, keycap, panel, plate, roundBox, stoneIcon, timber } from './signs.js';

export const RULE = 'SWEPT ICE TURNS TO GLASS, AND BOTH TEAMS CAN RIDE IT';

/** The name of the game, with a lane of glass running under it. */
export function drawLogo(ctx, cx, y, size) {
  const w = measure('GLASSWAKE', size, { weight: 'black' });
  ctx.save();
  const sweep = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  sweep.addColorStop(0, 'rgba(95,227,242,0)');
  sweep.addColorStop(0.25, 'rgba(95,227,242,0.95)');
  sweep.addColorStop(1, 'rgba(226,253,255,1)');
  write(ctx, 'GLASSWAKE', cx, y, size, { color: '#fff6dc', weight: 'black', align: 'center', outline: '#0a1636', outlineWidth: size * 0.14 });
  ctx.strokeStyle = '#0a1636';
  ctx.lineWidth = size * 0.36;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.46, y + size * 1.02);
  ctx.quadraticCurveTo(cx, y + size * 0.74, cx + w * 0.42, y + size * 0.96);
  ctx.stroke();
  ctx.strokeStyle = sweep;
  ctx.lineWidth = size * 0.17;
  ctx.stroke();
  ctx.restore();
  stoneIcon(ctx, cx + w * 0.45, y + size * 0.97, size * 0.27, HOME_CLUB, true);
}

export function drawTitle(ctx, vw, vh, season, hasKept) {
  const cx = vw * 0.5;
  drawLogo(ctx, cx, 116, 74);
  write(ctx, 'THE ICE REMEMBERS EVERY BROOM', cx, 238, 17, { color: INK.cream, weight: 'bold', align: 'center', outline: INK.deep, outlineWidth: 4 });
  const x = cx - 190;
  let y = 290;
  if (hasKept) {
    button(ctx, 'resume', x, y, 380, 58, 'CONTINUE THE MATCH', { on: true, size: 17 });
    y += 68;
  }
  const rival = nextRival(season);
  button(ctx, 'bonspiel', x, y, 380, 62, 'LANTERN BONSPIEL', { on: !hasKept, size: 18, sub: `Next: ${rival.name} at ${findRink(rival.rink).name}`, badge: `${season.beaten.length}/${CLUBS.length}` });
  button(ctx, 'friendly', x, y + 72, 380, 58, 'FRIENDLY MATCH', { size: 17, sub: 'Pick the club, the rink and the length' });
  button(ctx, 'problems', x, y + 140, 380, 58, 'LAST STONE', { size: 17, sub: 'Twelve ends, one throw each', badge: `${season.solved.length}/${PROBLEMS.length}` });
  button(ctx, 'help', x, y + 208, 185, 46, 'HOW TO PLAY', { size: 12.5 });
  button(ctx, 'mute', x + 195, y + 208, 88, 46, season.muted ? 'SOUND OFF' : 'SOUND ON', { size: 9.5 });
  button(ctx, 'quality', x + 293, y + 208, 87, 46, season.quality === 'high' ? 'FULL LIGHT' : 'LOW LIGHT', { size: 9.5 });
  write(ctx, 'KEYBOARD AND MOUSE · PLAYS OFFLINE', cx, vh - 26, 10, { color: INK.cream, weight: 'bold', align: 'center', outline: INK.deep });
}

const LESSONS = [
  ['AIM', [['CLICK ICE', 'put the skip\'s broom down'], ['W S', 'more or less weight (or the wheel)'], ['Q E', 'choose which way it curls'], ['1 2 3', 'take one of the skip\'s calls']]],
  ['THROW', [['SPACE', 'start the slide from the hack'], ['SPACE', 'again at the mark to let go clean'], ['', 'Early is light, late is heavy.'], ['', 'Even a clean stone wanders. The brooms finish the shot.']]],
  ['SWEEP', [['SPACE', 'hold: farther and straighter'], ['A D', 'hold: polish one edge, the stone leans to it'], ['', 'Blue path: keep sweeping. Red path: never swept.'], ['', 'Broom strength is shared across the end.'], ['', 'Past the tee line you may sweep theirs too.']]],
  ['SCORE', [['', 'Only the side nearest the button scores: one for each stone inside the rival\'s best.'], ['', 'Whoever scores gives up the hammer, the last stone.'], ['', 'Early guards are protected and go back if removed.']]],
];

export function drawHelp(ctx, vw, vh) {
  const w = 980;
  const h = 640;
  const x = (vw - w) / 2;
  const y = (vh - h) / 2;
  panel(ctx, x, y, w, h);
  write(ctx, 'HOW TO PLAY', vw / 2, y + 42, 26, { color: INK.amber, weight: 'black', align: 'center' });
  ctx.fillStyle = 'rgba(95,227,242,0.16)';
  roundBox(ctx, x + 24, y + 72, w - 48, 92, 10);
  ctx.fill();
  write(ctx, 'THE ONE RULE OF THIS HARBOUR', vw / 2, y + 95, 12, { color: INK.glass, weight: 'black', align: 'center' });
  write(ctx, 'Swept ice turns to glass and stays glass until the end is over.', vw / 2, y + 120, 14, { color: '#fff', weight: 'bold', align: 'center' });
  write(ctx, 'Any stone on glass runs farther and curls less. Your rival throws next.', vw / 2, y + 144, 12, { color: INK.cream, align: 'center' });
  LESSONS.forEach(([title, lines], i) => {
    const bx = x + 24 + (i % 2) * (w / 2 - 18);
    const by = y + 184 + Math.floor(i / 2) * 192;
    write(ctx, title, bx + 8, by + 14, 17, { color: INK.amber, weight: 'black' });
    let ly = by + 46;
    for (const [key, words] of lines) {
      const kw = key ? keycap(ctx, bx + 8, ly, key, { size: 9 }) + 12 : 0;
      for (const line of wrap(words, 10.5, w / 2 - 60 - kw)) {
        write(ctx, line, bx + 8 + kw, ly, 10.5, { color: INK.cream });
        ly += 21;
      }
      ly += 11;
    }
  });
  write(ctx, 'F hurry · C look from above · P pause · M sound', x + 36, y + h - 40, 11, { color: INK.dim, weight: 'bold' });
  button(ctx, 'back', x + w - 200, y + h - 64, 172, 44, 'GOT IT', { on: true, size: 14 });
}

export function drawFriendly(ctx, vw, vh, choice) {
  const w = 1000;
  const h = 640;
  const x = (vw - w) / 2;
  const y = (vh - h) / 2;
  panel(ctx, x, y, w, h);
  write(ctx, 'FRIENDLY MATCH', vw / 2, y + 40, 24, { color: INK.amber, weight: 'black', align: 'center' });
  write(ctx, 'RIVAL', x + 34, y + 82, 12, { color: INK.dim, weight: 'black' });
  CLUBS.forEach((club, i) => {
    const bx = x + 28 + (i % 4) * 237;
    const by = y + 98 + Math.floor(i / 4) * 70;
    button(ctx, `club-${club.id}`, bx, by, 229, 62, '', { on: choice.club === club.id });
    stoneIcon(ctx, bx + 32, by + 31, 16, club, false);
    const on = choice.club === club.id;
    write(ctx, club.name, bx + 58, by + 23, 11.5, { color: on ? '#1c1405' : INK.cream, weight: 'black', fit: 160 });
    write(ctx, club.nature, bx + 58, by + 42, 8, { color: on ? '#4a3408' : INK.dim, fit: 160 });
  });
  write(ctx, 'RINK', x + 34, y + 262, 12, { color: INK.dim, weight: 'black' });
  RINKS.forEach((rink, i) => {
    button(ctx, `rink-${rink.id}`, x + 28 + (i % 3) * 316, y + 278 + Math.floor(i / 3) * 66, 308, 58, rink.name, { on: choice.rink === rink.id, size: 13.5, sub: rink.note });
  });
  const row = (label, by, options) => {
    write(ctx, label, x + 34, by + 21, 12, { color: INK.dim, weight: 'black' });
    options.forEach(([id, text, on], i) => button(ctx, id, x + 190 + i * 150, by, 142, 42, text, { on, size: 12 }));
  };
  row('LENGTH', y + 424, [['length-2-5', '2 ENDS, 5 STONES', choice.ends === 2], ['length-4-8', '4 ENDS, 8 STONES', choice.ends === 4], ['length-8-8', '8 ENDS, 8 STONES', choice.ends === 8]]);
  row('THEIR HAND', y + 478, LEVELS.map((l, i) => [`level-${i}`, l.name, choice.level === i]));
  button(ctx, 'back', x + 28, y + h - 76, 170, 50, 'BACK', { size: 14 });
  button(ctx, 'start-friendly', x + w - 308, y + h - 76, 280, 50, 'TO THE ICE', { on: true, size: 17 });
}

export function drawBonspiel(ctx, vw, vh, season) {
  const w = 1000;
  const h = 640;
  const x = (vw - w) / 2;
  const y = (vh - h) / 2;
  panel(ctx, x, y, w, h);
  write(ctx, 'THE LANTERN BONSPIEL', vw / 2, y + 40, 24, { color: INK.amber, weight: 'black', align: 'center' });
  write(ctx, 'Beat a club to light its lantern. Eight lanterns bring out The Old Lights for good.', vw / 2, y + 70, 10.5, { color: INK.cream, align: 'center' });
  const next = nextRival(season);
  CLUBS.forEach((club, i) => {
    const lit = season.beaten.includes(club.id);
    const open = isOpen(season, club);
    const bx = x + 28 + (i % 2) * 474;
    const by = y + 92 + Math.floor(i / 2) * 114;
    const on = club === next;
    ctx.save();
    if (!open) ctx.globalAlpha = 0.5;
    if (open) button(ctx, `play-${club.id}`, bx, by, 466, 104, '', { on });
    else {
      ctx.fillStyle = 'rgba(150,180,240,0.10)';
      roundBox(ctx, bx, by, 466, 104, 9);
      ctx.fill();
    }
    const ink = on ? '#1c1405' : INK.cream;
    const soft = on ? '#4a3408' : INK.dim;
    stoneIcon(ctx, bx + 48, by + 52, 27, club, false);
    write(ctx, `${i + 1}. ${club.name}`, bx + 90, by + 25, 16, { color: ink, weight: 'black', fit: 270 });
    write(ctx, `${club.skip} · ${club.nature}`, bx + 90, by + 48, 9.2, { color: soft, weight: 'bold', fit: 270 });
    const rink = findRink(club.rink);
    write(ctx, rink.name, bx + 90, by + 68, 9.2, { color: on ? '#7a3a12' : INK.amber, weight: 'bold', fit: 270 });
    write(ctx, rink.note, bx + 90, by + 86, 8, { color: soft, fit: 270 });
    // The lantern.
    const lx = bx + 418;
    ctx.fillStyle = lit ? '#ffc545' : 'rgba(8,17,39,0.6)';
    if (lit) {
      ctx.shadowColor = '#ffb52e';
      ctx.shadowBlur = 24;
    }
    roundBox(ctx, lx - 14, by + 28, 28, 40, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2a2430';
    ctx.fillRect(lx - 10, by + 22, 20, 6);
    ctx.fillRect(lx - 10, by + 68, 20, 6);
    write(ctx, lit ? 'LIT' : on ? 'PLAY' : open ? '' : 'LATER', lx, by + 88, 8.5, { color: ink, weight: 'black', align: 'center' });
    ctx.restore();
  });
  button(ctx, 'back', x + 28, y + h - 68, 170, 46, 'BACK', { size: 14 });
  write(ctx, '4 ENDS · 8 STONES EACH', x + w - 32, y + h - 45, 12, { color: INK.dim, weight: 'bold', align: 'right' });
}

export function drawProblems(ctx, vw, vh, season) {
  const w = 1000;
  const h = 600;
  const x = (vw - w) / 2;
  const y = (vh - h) / 2;
  panel(ctx, x, y, w, h);
  write(ctx, 'LAST STONE', vw / 2, y + 40, 24, { color: INK.amber, weight: 'black', align: 'center' });
  write(ctx, 'Fourth end, behind, your hammer. The glass is already there. One throw to win it.', vw / 2, y + 70, 10.5, { color: INK.cream, align: 'center' });
  PROBLEMS.forEach((problem, i) => {
    const bx = x + 28 + (i % 3) * 316;
    const by = y + 94 + Math.floor(i / 3) * 104;
    const done = season.solved.includes(i);
    button(ctx, `problem-${i}`, bx, by, 308, 94, '', { on: false });
    write(ctx, `${i + 1}. ${problem.name}`, bx + 18, by + 25, 12.5, { color: INK.cream, weight: 'black', fit: 240 });
    write(ctx, `Score ${problem.need}`, bx + 18, by + 50, 11, { color: INK.amber, weight: 'bold' });
    write(ctx, problem.hint, bx + 18, by + 73, 8, { color: INK.dim, fit: 272 });
    if (done) write(ctx, '★', bx + 280, by + 26, 17, { color: INK.amber, weight: 'bold', align: 'center' });
  });
  button(ctx, 'back', x + 28, y + h - 68, 170, 46, 'BACK', { size: 14 });
}

export function drawPause(ctx, vw, vh, season) {
  ctx.fillStyle = 'rgba(5,10,28,0.6)';
  ctx.fillRect(0, 0, vw, vh);
  const x = vw / 2 - 170;
  const y = vh / 2 - 190;
  panel(ctx, x, y, 340, 380);
  write(ctx, 'PAUSED', vw / 2, y + 44, 26, { color: INK.amber, weight: 'black', align: 'center' });
  button(ctx, 'unpause', x + 30, y + 80, 280, 50, 'BACK TO THE ICE', { on: true, size: 15 });
  button(ctx, 'restart', x + 30, y + 140, 280, 46, 'START AGAIN', { size: 14 });
  button(ctx, 'help', x + 30, y + 196, 280, 46, 'HOW TO PLAY', { size: 14 });
  button(ctx, 'mute', x + 30, y + 252, 135, 46, season.muted ? 'SOUND OFF' : 'SOUND ON', { size: 11 });
  button(ctx, 'quality', x + 175, y + 252, 135, 46, season.quality === 'high' ? 'FULL LIGHT' : 'LOW LIGHT', { size: 11 });
  button(ctx, 'leave', x + 30, y + 308, 280, 46, 'LEAVE THE RINK', { size: 14 });
}

/** Between ends: who scored, why, and who has the hammer now. */
export function drawEndCard(ctx, vw, y, rally) {
  const { end, match, club } = rally;
  const cx = vw / 2;
  const blank = end.count === 0;
  const yours = end.team === YOU;
  const title = blank ? 'BLANK END' : `${yours ? 'YOU' : club.name} ${end.stolen ? 'STEAL' : yours ? 'SCORE' : 'SCORE'} ${end.count}`;
  const w = Math.max(520, measure(title, 40, { weight: 'black' }) + 90);
  panel(ctx, cx - w / 2, y, w, 178, { edge: blank ? INK.cream : css(yours ? HOME_CLUB.cap : club.cap) });
  write(ctx, title, cx, y + 48, 40, { color: blank ? INK.cream : yours ? INK.amber : css(club.trim), weight: 'black', align: 'center', fit: w - 60 });
  const next = match.hammer;
  hammerIcon(ctx, cx - 178, y + 93, 17);
  const reason = blank ? 'Nobody scored, so the hammer stays put' : `${next === YOU ? 'You' : club.name} take the hammer for end ${match.end + 1}`;
  write(ctx, reason, cx - 156, y + 95, 12, { color: INK.cream, weight: 'bold', fit: 350 });
  write(ctx, `${end.glass.toFixed(0)} m of glass gets ${match.ice.keepGlass ? 'half ' : ''}pebbled over`, cx, y + 120, 10.5, { color: INK.glass, weight: 'bold', align: 'center' });
  button(ctx, 'next-end', cx - 110, y + 134, 220, 34, 'NEXT END · SPACE', { on: true, size: 12 });
}

export function drawFinal(ctx, vw, vh, rally, context) {
  const { match, club, tally } = rally;
  const won = winner(match) === YOU;
  const w = 760;
  const x = vw / 2 - w / 2;
  const y = 34;
  timber(ctx, x, y, w, 330, 14);
  write(ctx, won ? 'YOU WIN THE MATCH' : `${club.name} WIN`, vw / 2, y + 46, 38, { color: won ? '#ffd873' : '#ffe9e0', weight: 'black', align: 'center', outline: '#2c1405', outlineWidth: 4, fit: w - 60 });
  const cells = match.scores.length;
  const cell = Math.min(58, 380 / cells);
  const start = x + 240;
  for (let e = 0; e < cells; e++) write(ctx, e + 1, start + e * cell + cell / 2, y + 92, 13, { color: '#ffd98f', weight: 'black', align: 'center' });
  write(ctx, 'FINAL', x + w - 74, y + 92, 13, { color: '#ffd98f', weight: 'black', align: 'center' });
  [HOME_CLUB, club].forEach((side, team) => {
    const ry = y + 108 + team * 66;
    ctx.fillStyle = 'rgba(20,10,4,0.45)';
    roundBox(ctx, x + 18, ry, w - 36, 60, 7);
    ctx.fill();
    stoneIcon(ctx, x + 48, ry + 30, 19, side, team === YOU);
    write(ctx, side.name, x + 78, ry + 30, 17, { color: '#fff6e0', weight: 'black', fit: 150 });
    match.scores.forEach((s, e) => {
      const points = s.team === team ? s.count : 0;
      plate(ctx, start + e * cell + 4, ry + 8, cell - 8, 44, points, { size: 23, fill: points ? '#fff6e0' : '#cdb48c', ink: points ? '#1a2036' : '#6d5636' });
      if (s.hammer === team) hammerIcon(ctx, start + e * cell + cell - 11, ry + 12, 9);
    });
    plate(ctx, x + w - 112, ry + 5, 76, 50, totalScore(match, team), { size: 34, fill: css(side.cap), ink: team === YOU ? '#241803' : '#fff' });
  });
  const stats = [['SHOTS MADE', (t) => `${Math.round((100 * t.made) / Math.max(1, t.thrown))}%`], ['TAKE-OUTS', (t) => t.takeouts], ['GLASS LAID', (t) => `${t.laid.toFixed(0)} M`], ['RIVAL GLASS RIDDEN', (t) => `${t.ridden.toFixed(0)} M`]];
  stats.forEach(([name, value], i) => {
    const sx = x + 30 + i * 178;
    write(ctx, name, sx + 83, y + 260, 9.6, { color: '#ffd98f', weight: 'black', align: 'center', fit: 166 });
    write(ctx, value(tally[YOU]), sx + 46, y + 291, 18, { color: css(HOME_CLUB.cap), weight: 'black', align: 'center', fit: 74 });
    write(ctx, value(tally[RIVAL]), sx + 122, y + 291, 18, { color: '#ffffff', weight: 'black', align: 'center', fit: 74 });
  });
  const by = vh - 82;
  if (context.litNow) write(ctx, `${club.name}'S LANTERN IS LIT · ${context.beaten} OF ${CLUBS.length}`, vw / 2, by - 30, 17, { color: INK.amber, weight: 'black', align: 'center', outline: INK.deep, outlineWidth: 5 });
  button(ctx, 'restart', vw / 2 - 300, by, 290, 54, 'PLAY AGAIN · R', { on: true, size: 16 });
  write(ctx, `${CLUBS.length} CLUBS · ${RINKS.length} RINKS · ${PROBLEMS.length} LAST-STONE PROBLEMS`, vw / 2, vh - 15, 12.5, { color: INK.glass, weight: 'black', align: 'center', outline: INK.deep, outlineWidth: 4 });
  button(ctx, 'leave', vw / 2 + 10, by, 290, 54, context.bonspiel ? 'BACK TO THE LADDER' : 'LEAVE THE RINK', { size: 15 });
}

export function drawProblemEnd(ctx, vw, y, rally, index) {
  const cx = vw / 2;
  const { won, team, count } = rally.end;
  panel(ctx, cx - 280, y, 560, 170, { edge: won ? INK.amber : INK.bad });
  write(ctx, won ? 'SOLVED!' : 'NOT THIS TIME', cx, y + 46, 36, { color: won ? INK.amber : INK.bad, weight: 'black', align: 'center' });
  write(ctx, team === null ? 'Nobody scores' : `${team === YOU ? 'You score' : 'They steal'} ${count} · you needed ${rally.puzzle.need}`, cx, y + 88, 13, { color: INK.cream, weight: 'bold', align: 'center' });
  button(ctx, 'restart', cx - 262, y + 112, 168, 42, 'THROW IT AGAIN', { on: !won, size: 11.5 });
  if (index < PROBLEMS.length - 1) button(ctx, `problem-${index + 1}`, cx - 84, y + 112, 168, 42, 'NEXT PROBLEM', { on: won, size: 11.5 });
  button(ctx, 'leave', cx + 94, y + 112, 168, 42, 'ALL PROBLEMS', { size: 11.5 });
}
