// The whole sheet to scale along the top, hack on the left and house on the right, with every lane of
// glass on it in the colour of the brooms that made it.

import { GLASS_AREA, GLASS_COLUMNS, GLASS_ROWS, glassLength } from '../sheet/glass.js';
import { HOUSE, SHEET } from '../sheet/geometry.js';
import { YOU } from '../rules/match.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { write } from './lettering.js';
import { INK, css, panel, roundBox, stoneIcon } from './signs.js';

const CELL = GLASS_AREA.width / GLASS_COLUMNS;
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
  for (let i = 0; i < glass.polish.length; i++) {
    const p = glass.polish[i];
    if (p < 0.12) continue;
    const c = i % GLASS_COLUMNS;
    const rim = c > 0 && c < GLASS_COLUMNS - 1 && (glass.polish[i - 1] < p * 0.4 || glass.polish[i + 1] < p * 0.4);
    image.data.set([...(rim ? tones[glass.owner[i]] : [34, 148, 200]), Math.min(255, 110 + p * 160)], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  lanes.version = glass.version;
  lanes.owner = glass;
  return lanes.canvas;
}

export function drawSheetMap(ctx, box, rally, look) {
  const { match, club, run, preview, phase } = rally;
  panel(ctx, box.x, box.y, box.w, box.h);
  write(ctx, 'FULL SHEET', box.x + 18, box.y + 20, 11, { color: INK.amber, weight: 'black' });
  write(ctx, 'GLASS EDGE: WHOSE BROOM', box.x + box.w / 2, box.y + 20, 9, { color: INK.dim, weight: 'bold', align: 'center' });
  write(ctx, `${glassLength(match.glass).toFixed(0)} M OF GLASS`, box.x + box.w - 18, box.y + 20, 13, { color: INK.glass, weight: 'black', align: 'right' });
  const x = box.x + 14;
  const y = box.y + 34;
  const w = box.w - 28;
  const h = box.h - 46;
  const kx = w / (SHEET.boardY - SHEET.hackY + 0.8);
  const ky = h / (SHEET.halfWidth * 2);
  const px = (along) => x + (along - SHEET.hackY + 0.5) * kx;
  const py = (across) => y + h / 2 + across * ky;
  ctx.save();
  roundBox(ctx, x, y, w, h, 6);
  ctx.clip();
  ctx.fillStyle = '#e8f1ff';
  ctx.fillRect(x, y, w, h);
  const tone = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
  for (const [r, color] of [[HOUSE.twelveFoot, tone(look.ringOuter)], [HOUSE.eightFoot, '#f3f8ff'], [HOUSE.fourFoot, tone(look.ringInner)], [HOUSE.button, '#ffffff']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(px(0), py(0), r * kx, r * ky, 0, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#c9302c';
  for (const line of [SHEET.hogY, SHEET.releaseHogY]) ctx.fillRect(px(line) - 1.5, y, 3, h);
  ctx.fillStyle = 'rgba(20,50,110,0.35)';
  ctx.fillRect(px(SHEET.hackY), py(0) - 0.5, px(SHEET.boardY) - px(SHEET.hackY), 1);
  // The lane picture is stored across by along; turn it to run with the map.
  ctx.save();
  ctx.transform(0, CELL * ky, (GLASS_AREA.length / GLASS_ROWS) * kx, 0, px(GLASS_AREA.y0), py(GLASS_AREA.x0));
  ctx.drawImage(lanePicture(match.glass, club), 0, 0);
  ctx.restore();
  const trail = (path, color, width, dash) => {
    if (!path || path.length < 4) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = 0; i < path.length; i += 2) ctx.lineTo(px(path[i + 1]), py(path[i]));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  if (phase === 'run') {
    trail(run.base.path, 'rgba(200,40,40,0.9)', 1.8, [5, 4]);
    trail(run.track, '#0c1f4a', 2.2, []);
  } else if (phase === 'aim' && preview) trail(preview.path, '#0c1f4a', 2.2, [6, 4]);
  ctx.fillStyle = '#14203f';
  ctx.fillRect(px(SHEET.hackY) - 2, py(0) - 5, 4, 10);
  for (const s of match.stones) if (s.live) stoneIcon(ctx, px(s.y), py(s.x), 5.2, s.team === YOU ? HOME_CLUB : club, s.team === YOU);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,244,217,0.7)';
  ctx.lineWidth = 1.6;
  roundBox(ctx, x, y, w, h, 6);
  ctx.stroke();
}
