// The right sign: the whole sheet from hack to backboard with every lane of glass on it, and the
// measured house, nearest stone first.

import { GLASS_AREA, GLASS_COLUMNS, GLASS_ROWS, glassLength } from '../sheet/glass.js';
import { SHEET } from '../sheet/geometry.js';
import { rankHouse } from '../rules/end.js';
import { RIVAL, YOU } from '../rules/match.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { write } from './lettering.js';
import { INK, css, panel, roundBox, stoneIcon } from './signs.js';

const W = 262;
const H = 470;
const lanes = { canvas: null, version: -1, owner: null };

/** The glass as a small picture, redrawn only when a broom has touched the ice. */
function lanePicture(glass, club) {
  if (!lanes.canvas) {
    lanes.canvas = document.createElement('canvas');
    lanes.canvas.width = GLASS_COLUMNS;
    lanes.canvas.height = GLASS_ROWS;
  }
  if (lanes.version === glass.version && lanes.owner === glass) return lanes.canvas;
  const ctx = lanes.canvas.getContext('2d');
  const image = ctx.createImageData(GLASS_COLUMNS, GLASS_ROWS);
  const tones = [HOME_CLUB.cap, club.cap].map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
  for (let r = 0; r < GLASS_ROWS; r++) {
    for (let c = 0; c < GLASS_COLUMNS; c++) {
      const i = r * GLASS_COLUMNS + c;
      const p = glass.polish[i];
      if (p < 0.12) continue;
      const o = ((GLASS_ROWS - 1 - r) * GLASS_COLUMNS + c) * 4;
      const rim = c > 0 && c < GLASS_COLUMNS - 1 && (glass.polish[i - 1] < p * 0.4 || glass.polish[i + 1] < p * 0.4);
      const tone = rim ? tones[glass.owner[i]] : [12, 104, 148];
      image.data[o] = tone[0];
      image.data[o + 1] = tone[1];
      image.data[o + 2] = tone[2];
      image.data[o + 3] = Math.min(255, 110 + p * 160);
    }
  }
  ctx.putImageData(image, 0, 0);
  lanes.version = glass.version;
  lanes.owner = glass;
  return lanes.canvas;
}

function drawSheetMap(ctx, x, y, w, h, rally, look) {
  const { match, club, run, preview, phase } = rally;
  const length = SHEET.boardY - SHEET.hackY + 0.6;
  const ky = h / length;
  const kx = w / (SHEET.halfWidth * 2);
  const px = (v) => x + w / 2 + v * kx;
  const py = (v) => y + (SHEET.boardY - v) * ky;
  ctx.save();
  roundBox(ctx, x, y, w, h, 6);
  ctx.clip();
  ctx.fillStyle = '#e8f1ff';
  ctx.fillRect(x, y, w, h);
  // The map is wider than true so lanes can be told apart; the rings follow the same stretch.
  const ring = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(px(0), py(0), r * kx, r * ky, 0, 0, 7);
    ctx.fill();
  };
  const tone = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
  ring(1.829, tone(look.ringOuter));
  ring(1.219, '#f3f8ff');
  ring(0.61, tone(look.ringInner));
  ring(0.17, '#ffffff');
  ctx.strokeStyle = '#c9302c';
  ctx.lineWidth = 2.5;
  for (const line of [SHEET.hogY, SHEET.releaseHogY]) {
    ctx.beginPath();
    ctx.moveTo(x, py(line));
    ctx.lineTo(x + w, py(line));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,50,110,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px(0), y);
  ctx.lineTo(px(0), py(SHEET.hackY));
  ctx.stroke();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(lanePicture(match.glass, club), px(GLASS_AREA.x0), py(GLASS_AREA.y0 + GLASS_AREA.length), GLASS_AREA.width * kx, GLASS_AREA.length * ky);
  const trail = (path, color, width, dash) => {
    if (!path || path.length < 4) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(px(path[0]), py(path[1]));
    for (let i = 2; i < path.length; i += 2) ctx.lineTo(px(path[i]), py(path[i + 1]));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  if (phase === 'run') {
    trail(run.base.path, 'rgba(200,40,40,0.85)', 1.6, [4, 4]);
    trail(run.track, '#0c1f4a', 2, []);
  } else if (phase === 'aim' && preview) trail(preview.path, '#0c1f4a', 2, [5, 4]);
  ctx.fillStyle = '#14203f';
  ctx.fillRect(px(0) - 5, py(SHEET.hackY) - 2, 10, 4);
  for (const s of match.stones) if (s.live) stoneIcon(ctx, px(s.x), py(s.y), 5.4, s.team === YOU ? HOME_CLUB : club, s.team === YOU);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,244,217,0.7)';
  ctx.lineWidth = 1.6;
  roundBox(ctx, x, y, w, h, 6);
  ctx.stroke();
}

export function drawIcePanel(ctx, x, y, rally, look) {
  const { match, club } = rally;
  panel(ctx, x, y, W, H);
  drawSheetMap(ctx, x + 14, y + 40, 92, H - 56, rally, look);
  write(ctx, 'FULL SHEET', x + 60, y + 25, 9.5, { color: INK.amber, weight: 'black', align: 'center' });
  const cx = x + 118;
  const room = W - 132;
  const inHand = ['aim', 'think', 'slide'].includes(rally.phase);
  const live = inHand ? match.stones.filter((s) => s !== rally.stone) : match.stones;
  const ranked = rankHouse(live);
  write(ctx, 'IN THE HOUSE', cx + room / 2, y + 25, 9.5, { color: INK.amber, weight: 'black', align: 'center' });
  if (!ranked.length) write(ctx, 'Empty', cx + room / 2, y + 66, 12, { color: INK.dim, align: 'center' });
  ranked.slice(0, 6).forEach(({ stone, distance, counts }, i) => {
    const ry = y + 58 + i * 33;
    if (counts) {
      ctx.fillStyle = stone.team === YOU ? 'rgba(246,178,27,0.24)' : 'rgba(255,125,107,0.22)';
      roundBox(ctx, cx - 2, ry - 15, room + 4, 30, 6);
      ctx.fill();
    }
    stoneIcon(ctx, cx + 14, ry, 11, stone.team === YOU ? HOME_CLUB : club, stone.team === YOU);
    write(ctx, `${distance.toFixed(2)} M`, cx + 32, ry, 11.5, { color: counts ? '#fff' : INK.dim, weight: counts ? 'black' : 'regular' });
    if (counts) write(ctx, '+1', x + W - 18, ry, 11.5, { color: stone.team === YOU ? INK.amber : INK.bad, weight: 'black', align: 'right' });
  });
  const counting = ranked.filter((r) => r.counts);
  const sy = y + 58 + 6 * 33 + 8;
  const team = counting[0]?.stone.team ?? null;
  ctx.fillStyle = team === null ? 'rgba(150,180,240,0.14)' : css(team === YOU ? HOME_CLUB.cap : club.cap);
  roundBox(ctx, cx - 2, sy, room + 4, 58, 8);
  ctx.fill();
  const ink = team === YOU ? '#1c1405' : '#fff';
  write(ctx, team === null ? 'BLANK' : team === YOU ? 'YOU LIE' : 'THEY LIE', cx + (team === null ? room / 2 : 12), sy + 29, 13, { color: ink, weight: 'black', align: team === null ? 'center' : 'left', fit: room - 40 });
  if (team !== null) write(ctx, counting.length, x + W - 24, sy + 29, 30, { color: ink, weight: 'black', align: 'right' });
  const metres = glassLength(match.glass);
  write(ctx, 'GLASS ON THE ICE', cx, sy + 80, 8, { color: INK.dim, weight: 'bold', fit: room });
  write(ctx, `${metres.toFixed(0)} M`, cx, sy + 102, 20, { color: INK.glass, weight: 'black' });
  write(ctx, 'EDGE COLOUR:', cx, sy + 126, 7.6, { color: INK.dim, weight: 'bold' });
  write(ctx, 'whose broom', cx, sy + 141, 8.4, { color: INK.cream });
}

export { W as ICE_PANEL_WIDTH, RIVAL };
