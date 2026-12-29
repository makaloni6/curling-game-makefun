// The timber scoreboard: a row for each club, a painted plate hung for every end, the hammer beside
// whoever throws last, and the stones each side still has in the rack.

import { RIVAL, YOU, stonesLeft, totalScore } from '../rules/match.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { write } from './lettering.js';
import { INK, css, hammerIcon, plate, roundBox, stoneIcon, timber } from './signs.js';

export const BOARD = { width: 610, height: 112 };

/** Draw the board centred on `cx`. `rack` counts stones not yet released, per side. */
export function drawScoreboard(ctx, cx, y, match, club, { rack = [0, 0], drop = 1, throwing = null } = {}) {
  const { width: w, height: h } = BOARD;
  const x = cx - w / 2;
  timber(ctx, x, y, w, h);
  // End block.
  ctx.fillStyle = 'rgba(20,10,4,0.55)';
  roundBox(ctx, x + 9, y + 9, 82, h - 18, 7);
  ctx.fill();
  const extra = match.end > match.ends;
  write(ctx, extra ? 'EXTRA' : 'END', x + 50, y + 23, 11, { color: '#ffd98f', weight: 'bold', align: 'center' });
  write(ctx, extra ? 'END' : match.end, x + 50, y + 55, extra ? 20 : 37, { color: '#fff6e0', weight: 'black', align: 'center' });
  write(ctx, `OF ${match.ends}`, x + 50, y + 90, 11, { color: '#ffd98f', weight: 'bold', align: 'center' });

  const cells = Math.max(match.ends, match.end);
  const rows = [HOME_CLUB, club];
  const cell = Math.min(32, 150 / cells);
  const endsAt = x + w - 74 - cells * cell - 8;
  rows.forEach((side, team) => {
    const ry = y + 9 + team * 48;
    const holds = match.hammer === team && !match.finished;
    ctx.fillStyle = throwing === team ? 'rgba(255,214,120,0.22)' : 'rgba(20,10,4,0.42)';
    roundBox(ctx, x + 97, ry, w - 106, 45, 6);
    ctx.fill();
    ctx.fillStyle = css(side.cap);
    ctx.fillRect(x + 97, ry + 6, 5, 33);
    stoneIcon(ctx, x + 122, ry + 22, 15, side, team === YOU);
    const nameWidth = endsAt - (x + 144) - (holds ? 74 : 8);
    write(ctx, side.name, x + 144, ry + 15, 14.5, { color: '#fff6e0', weight: 'black', fit: nameWidth });
    // Stones still in the rack.
    for (let i = 0; i < match.stonesEach; i++) {
      const left = rack[team] ?? stonesLeft(match, team);
      ctx.fillStyle = i < left ? css(side.cap) : 'rgba(255,240,210,0.16)';
      ctx.beginPath();
      ctx.arc(x + 149 + i * 12.5, ry + 34, 4.6, 0, 7);
      ctx.fill();
      if (i < left) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    if (holds) {
      ctx.fillStyle = INK.amber;
      roundBox(ctx, endsAt - 72, ry + 5, 64, 35, 6);
      ctx.fill();
      hammerIcon(ctx, endsAt - 40, ry + 17, 15, '#7a3a12');
      write(ctx, 'HAMMER', endsAt - 40, ry + 33, 7.6, { color: '#2a1604', weight: 'black', align: 'center' });
    }
    for (let e = 0; e < cells; e++) {
      const px = endsAt + e * cell;
      const score = match.scores[e];
      if (!score) {
        ctx.fillStyle = e === match.end - 1 ? 'rgba(255,197,69,0.35)' : 'rgba(255,240,210,0.09)';
        roundBox(ctx, px + 2, ry + 7, cell - 4, 31, 4);
        ctx.fill();
        if (team === 0 || e !== match.end - 1) write(ctx, e + 1, px + cell / 2, ry + 23, 9, { color: 'rgba(255,240,210,0.55)', weight: 'bold', align: 'center' });
        continue;
      }
      const points = score.team === team ? score.count : 0;
      const latest = e === match.scores.length - 1;
      const swing = latest ? Math.sin(drop * 9) * (1 - Math.min(1, drop)) * 0.5 : 0;
      plate(ctx, px + 2, ry + 6, cell - 4, 33, points, { tilt: swing, fill: points ? '#fff6e0' : '#cdb48c', ink: points ? '#1a2036' : '#6d5636', size: 17 });
    }
    plate(ctx, x + w - 70, ry + 3, 58, 39, totalScore(match, team), { fill: css(side.cap), ink: team === YOU ? '#241803' : '#ffffff', size: 26 });
  });
  return y + h;
}

export const rackCounts = (match, inHand) => [YOU, RIVAL].map((team) => stonesLeft(match, team) - (inHand === team ? 1 : 0));
