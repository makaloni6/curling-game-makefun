// The measure: who lies what right now, and every stone in the rings by its distance from the button.

import { rankHouse } from '../rules/end.js';
import { YOU } from '../rules/match.js';
import { HOME_CLUB } from '../rival/clubs.js';
import { write } from './lettering.js';
import { INK, css, panel, roundBox, stoneIcon } from './signs.js';

export function drawHousePanel(ctx, { x, y, w, h }, rally) {
  const { match, club, phase, stone } = rally;
  panel(ctx, x, y, w, h);
  const inHand = phase === 'aim' || phase === 'think' || phase === 'slide';
  const ranked = rankHouse(inHand ? match.stones.filter((s) => s !== stone) : match.stones);
  const counting = ranked.filter((r) => r.counts);
  const team = counting[0]?.stone.team ?? null;
  const mine = team === YOU;
  ctx.fillStyle = team === null ? 'rgba(150,180,240,0.14)' : css(mine ? HOME_CLUB.cap : club.cap);
  roundBox(ctx, x + 12, y + 12, 86, h - 24, 8);
  ctx.fill();
  const ink = mine ? '#1c1405' : '#fff';
  write(ctx, team === null ? 'HOUSE' : mine ? 'YOU LIE' : 'THEY LIE', x + 55, y + 32, 13, { color: ink, weight: 'black', align: 'center', fit: 76 });
  write(ctx, team === null ? 'EMPTY' : counting.length, x + 55, y + 78, team === null ? 15 : 50, { color: ink, weight: 'black', align: 'center', fit: 74 });
  const room = (w - 116) / 2;
  ranked.slice(0, 6).forEach((entry, i) => {
    const cx = x + 106 + Math.floor(i / 3) * (room + 2);
    const ry = y + 31 + (i % 3) * 33;
    const yours = entry.stone.team === YOU;
    if (entry.counts) {
      ctx.fillStyle = yours ? 'rgba(246,178,27,0.26)' : 'rgba(255,125,107,0.24)';
      roundBox(ctx, cx, ry - 15, room - 2, 30, 6);
      ctx.fill();
    }
    stoneIcon(ctx, cx + 15, ry, 11, yours ? HOME_CLUB : club, yours);
    write(ctx, entry.distance.toFixed(2), cx + 31, ry, 12, { color: entry.counts ? '#fff' : INK.dim, weight: entry.counts ? 'black' : 'regular', fit: room - 36 });
  });
  if (!ranked.length) write(ctx, 'Nothing in the rings', x + 106 + room, y + h / 2, 10.5, { color: INK.dim, align: 'center' });
}
