// Lays the signs out for each moment of play and keeps every one inside the window.

import { YOU, isLastStone } from '../rules/match.js';
import { situation } from '../play/rally.js';
import { drawAim, drawBroomMark, drawCounting, drawFloaters, drawKnocks, drawRun } from './callouts.js';
import { drawGlassAhead, drawLoan, drawSlide } from './glassWords.js';
import { HAND_BAR, drawHandBar } from './handBar.js';
import { ICE_PANEL_WIDTH, drawIcePanel } from './icePanel.js';
import { measure, write } from './lettering.js';
import { drawScoreboard, rackCounts } from './scoreboard.js';
import { RULE, drawBonspiel, drawEndCard, drawFinal, drawFriendly, drawHelp, drawPause, drawProblemEnd, drawProblems, drawTitle } from './screens.js';
import { drawShotPanel } from './shotPanel.js';
import { INK, beginSigns, button, css, hammerIcon, roundBox } from './signs.js';

const EDGE = 12;

function banner(ctx, cx, y, text, { fill, ink, size = 14.5, hammer = false }) {
  const w = measure(text, size, { weight: 'black' }) + (hammer ? 66 : 40);
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.5)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = fill;
  roundBox(ctx, cx - w / 2, y, w, size + 18, 8);
  ctx.fill();
  ctx.restore();
  if (hammer) hammerIcon(ctx, cx - w / 2 + 22, y + size / 2 + 10, 13, ink);
  write(ctx, text, cx + (hammer ? 12 : 0), y + size / 2 + 9, size, { color: ink, weight: 'black', align: 'center' });
}

/** The big word when a stone comes to rest. */
function verdictWords(ctx, cx, y, rally) {
  const { verdict, clock, club } = rally;
  if (!verdict) return;
  const pop = 1 + Math.max(0, 0.18 - clock) * 2.4;
  const mine = verdict.team === YOU;
  const color = verdict.loan && !mine ? '#ff8f7d' : verdict.tone === 'bad' ? '#ffb0a4' : mine ? '#ffd052' : css(club.trim);
  write(ctx, verdict.title, cx, y, 40 * pop, { color, weight: 'black', align: 'center', outline: '#0a1430', outlineWidth: 7, fit: 640 });
  write(ctx, verdict.detail, cx, y + 42, 16, { color: '#fff', weight: 'black', align: 'center', outline: '#0a1430', outlineWidth: 5 });
}

function drawPlay(ctx, vw, vh, app) {
  const { rally, camera, rink, season } = app;
  const { match, club, phase, thrower } = rally;
  const cx = vw / 2;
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

  const bottom = drawScoreboard(ctx, cx, 8, match, club, { rack: rackCounts(match, phase === 'run' || phase === 'settle' ? thrower : null), drop: phase === 'endcard' ? rally.clock : 1, throwing: phase === 'endcard' ? null : thrower });
  if (phase === 'endcard') {
    drawEndCard(ctx, vw, vh - 268, rally);
    drawIcePanel(ctx, vw - ICE_PANEL_WIDTH - EDGE, bottom + 18, rally, rink.look);
    return;
  }
  if (phase === 'puzzleEnd') {
    drawProblemEnd(ctx, vw, vh - 240, rally, app.context.problem);
    drawIcePanel(ctx, vw - ICE_PANEL_WIDTH - EDGE, bottom + 18, rally, rink.look);
    return;
  }
  const last = isLastStone(match);
  const mine = thrower === YOU;
  const text = rally.puzzle && phase !== 'settle' ? `${rally.puzzle.name.toUpperCase()} · SCORE ${rally.puzzle.need}` : situation(rally);
  if (phase !== 'settle') banner(ctx, cx, bottom + 8, text, { fill: last ? INK.amber : mine ? '#fff4d9' : css(club.cap), ink: last || mine ? '#1c1405' : '#fff', hammer: last });
  drawShotPanel(ctx, EDGE, bottom + 18, rally);
  drawIcePanel(ctx, vw - ICE_PANEL_WIDTH - EDGE, bottom + 18, rally, rink.look);
  drawHandBar(ctx, cx, vh - HAND_BAR.height - 34, rally);
  write(ctx, RULE, cx, vh - 17, 15.5, { color: INK.glass, weight: 'black', align: 'center', outline: INK.deep, outlineWidth: 4 });
  if (phase === 'settle') verdictWords(ctx, cx, bottom + 44, rally);
  button(ctx, 'pause', EDGE, vh - 48, 84, 36, 'PAUSE', { size: 10, quiet: true });
  button(ctx, 'mute', EDGE + 92, vh - 48, 84, 36, season.muted ? 'SOUND OFF' : 'SOUND ON', { size: 8.5, quiet: true });
  button(ctx, 'camera', vw - EDGE - 118, vh - 48, 118, 36, app.above ? 'C · RINKSIDE' : 'C · FROM ABOVE', { size: 9, quiet: true });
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
