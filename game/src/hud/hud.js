// Lays the signs out for each moment of play and keeps every one inside the window.

import { YOU, isLastStone } from '../rules/match.js';
import { situation } from '../play/rally.js';
import { drawAim, drawBroomMark, drawCounting, drawFloaters, drawKnocks, drawRun } from './callouts.js';
import { drawGlassAhead, drawLoan, drawSlide } from './glassWords.js';
import { drawHandBar } from './handBar.js';
import { drawHousePanel } from './housePanel.js';
import { layoutOf } from './layout.js';
import { measure, write } from './lettering.js';
import { drawScoreboard, rackCounts } from './scoreboard.js';
import { RULE, drawBonspiel, drawEndCard, drawFinal, drawFriendly, drawHelp, drawPause, drawProblemEnd, drawProblems, drawTitle } from './screens.js';
import { drawSheetMap } from './sheetMap.js';
import { drawShotPanel } from './shotPanel.js';
import { INK, beginSigns, button, css, hammerIcon, roundBox } from './signs.js';

/** What the house asks for, painted on a board hung over the near end of the lane. */
function banner(ctx, x, y, text, { fill, ink, size = 14.5, hammer = false }) {
  const w = measure(text, size, { weight: 'black' }) + (hammer ? 66 : 40);
  const cx = x + w / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.5)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = fill;
  roundBox(ctx, x, y, w, size + 18, 8);
  ctx.fill();
  ctx.restore();
  if (hammer) hammerIcon(ctx, cx - w / 2 + 22, y + size / 2 + 10, 13, ink);
  write(ctx, text, cx + (hammer ? 12 : 0), y + size / 2 + 9, size, { color: ink, weight: 'black', align: 'center' });
}

/** Big words over the lane, with one plain line under them. */
function bigWords(ctx, { x, y }, title, detail, color, age) {
  const pop = 1 + Math.max(0, 0.18 - age) * 2.4;
  write(ctx, title, x, y, 46 * pop, { color, weight: 'black', align: 'center', outline: '#0a1430', outlineWidth: 8, fit: 660 });
  if (detail) write(ctx, detail, x, y + 46, 19, { color: '#fff', weight: 'black', align: 'center', outline: '#0a1430', outlineWidth: 6, fit: 660 });
}

/** What the stone did, once it has come to rest. */
function verdictWords(ctx, at, rally) {
  const { verdict, clock, club } = rally;
  if (!verdict) return;
  const mine = verdict.team === YOU;
  const color = verdict.loan && !mine ? '#ff8f7d' : verdict.tone === 'bad' ? '#ffb0a4' : mine ? '#ffd052' : css(club.trim);
  const detail = verdict.loan ? `+${verdict.loan.metres.toFixed(1)} M FARTHER · ${verdict.detail}` : verdict.detail;
  bigWords(ctx, at, verdict.title, detail, color, clock);
}

/** The end's score in big words. */
function endWords(ctx, at, rally) {
  const { end, club, clock } = rally;
  const yours = end.team === YOU;
  const title = end.count === 0 ? 'BLANK END' : `${yours ? 'YOU' : club.name} ${end.stolen ? 'STEAL' : 'SCORE'} ${end.count}!`;
  bigWords(ctx, at, title, null, end.count === 0 ? INK.cream : yours ? '#ffd052' : css(club.trim), clock);
}

function drawPlay(ctx, vw, vh, app) {
  const { rally, camera, rink, season } = app;
  const { match, club, phase, thrower } = rally;
  if (phase === 'aim') {
    drawAim(ctx, camera, rally, app.time);
    drawGlassAhead(ctx, camera, rally);
    drawBroomMark(ctx, camera, rally);
  }
  if (phase === 'run') {
    drawRun(ctx, camera, rally);
    drawSlide(ctx, camera, rally, app.time);
  }
  if (phase === 'run' || phase === 'settle') {
    drawKnocks(ctx, camera, rally);
    drawLoan(ctx, camera, rally);
  }
  if (phase === 'endcard') drawCounting(ctx, camera, rally);
  drawFloaters(ctx, camera, app.floaters);
  if (phase === 'final') {
    drawFinal(ctx, vw, vh, rally, app.context);
    return;
  }

  const at = layoutOf(vw, vh);
  drawScoreboard(ctx, at.board.x + at.board.w / 2, at.board.y, match, club, { rack: rackCounts(match, phase === 'run' || phase === 'settle' ? thrower : null), drop: phase === 'endcard' ? rally.clock : 1, throwing: phase === 'endcard' ? null : thrower });
  drawSheetMap(ctx, at.map, rally, rink.look);
  drawHousePanel(ctx, at.house, rally);
  write(ctx, RULE, vw / 2, vh - 20, 16, { color: INK.glass, weight: 'black', align: 'center', outline: INK.deep, outlineWidth: 4 });
  if (phase === 'endcard') {
    endWords(ctx, at.words, rally);
    drawEndCard(ctx, at.card, rally);
    return;
  }
  if (phase === 'puzzleEnd') {
    drawProblemEnd(ctx, at.card, rally, app.context.problem);
    return;
  }
  const last = isLastStone(match);
  const mine = thrower === YOU;
  const text = rally.puzzle && phase !== 'settle' ? `${rally.puzzle.name.toUpperCase()} · SCORE ${rally.puzzle.need}` : situation(rally);
  if (phase === 'settle') verdictWords(ctx, at.words, rally);
  else banner(ctx, at.banner.x, at.banner.y, text, { fill: last ? INK.amber : mine ? '#fff4d9' : css(club.cap), ink: last || mine ? '#1c1405' : '#fff', hammer: last });
  drawShotPanel(ctx, at.shot, rally);
  drawHandBar(ctx, at.hand, rally);
  const { y, h } = at.small;
  button(ctx, 'pause', at.edge, y, 84, h, 'PAUSE', { size: 10, quiet: true });
  button(ctx, 'mute', at.edge + 92, y, 84, h, season.muted ? 'SOUND OFF' : 'SOUND ON', { size: 8.5, quiet: true });
  button(ctx, 'camera', vw - at.edge - 118, y, 118, h, app.above ? 'C · RINKSIDE' : 'C · FROM ABOVE', { size: 9, quiet: true });
}

/** Draw whatever page is up. `app.pixel` is the size of one layout unit in CSS pixels. */
export function drawHud(ctx, vw, vh, app) {
  beginSigns({ x: app.controls.mouse.x / app.pixel, y: app.controls.mouse.y / app.pixel });
  const { page, season } = app;
  if (page === 'title') drawTitle(ctx, vw, vh, season, app.hasKept);
  else if (page === 'help') drawHelp(ctx, vw, vh);
  else if (page === 'friendly') drawFriendly(ctx, vw, vh, app.choice);
  else if (page === 'bonspiel') drawBonspiel(ctx, vw, vh, season);
  else if (page === 'problems') drawProblems(ctx, vw, vh, season);
  else {
    drawPlay(ctx, vw, vh, app);
    if (page === 'pause') {
      beginSigns({ x: app.controls.mouse.x / app.pixel, y: app.controls.mouse.y / app.pixel });
      drawPause(ctx, vw, vh, season);
    }
  }
}
