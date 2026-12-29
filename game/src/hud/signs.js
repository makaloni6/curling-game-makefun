// Painted signs: the enamel panels, timber boards, plates and buttons the HUD is made of. Buttons
// are drawn and registered in one call; the page asks buttonAt() when the mouse is pressed.

import { measure, write } from './lettering.js';

export const INK = {
  navy: '#0d1a38', deep: '#081127', cream: '#fff4d9', dim: '#a9bbdf', amber: '#ffc545', glass: '#5fe3f2', good: '#7fe39a', bad: '#ff7d6b', wood: '#7a4a26', line: 'rgba(255,244,217,0.28)',
};

const buttons = [];
let pointer = { x: -1, y: -1 };

export function beginSigns(mouse) {
  buttons.length = 0;
  pointer = mouse;
}

export const buttonAt = (x, y) => [...buttons].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)?.id ?? null;

export function roundBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** An enamel panel with a painted keyline and four screws. */
export function panel(ctx, x, y, w, h, { fill = INK.navy, edge = INK.cream, alpha = 0.93, screws = true, r = 12 } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = fill;
  roundBox(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.save();
  const sheen = ctx.createLinearGradient(x, y, x, y + h);
  sheen.addColorStop(0, 'rgba(150,185,255,0.17)');
  sheen.addColorStop(0.35, 'rgba(150,185,255,0.03)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen;
  roundBox(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.globalAlpha *= 0.75;
  ctx.lineWidth = 1.6;
  roundBox(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 4));
  ctx.stroke();
  if (screws) {
    ctx.fillStyle = edge;
    ctx.globalAlpha *= 0.7;
    for (const [sx, sy] of [[x + 11, y + 11], [x + w - 11, y + 11], [x + 11, y + h - 11], [x + w - 11, y + h - 11]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.9, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Planks for the scoreboard. */
export function timber(ctx, x, y, w, h, r = 10) {
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.6)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#6d4122';
  roundBox(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundBox(ctx, x, y, w, h, r);
  ctx.clip();
  const plank = h / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#7b4b29' : '#6f4324';
    ctx.fillRect(x, y + i * plank, w, plank - 1.5);
    ctx.strokeStyle = 'rgba(40,18,6,0.28)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = y + i * plank + 5 + g * 7;
      ctx.moveTo(x, gy);
      for (let gx = 0; gx <= w; gx += 40) ctx.lineTo(x + gx, gy + Math.sin(gx * 0.021 + i * 2 + g * 5) * 2.2);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#e9b765';
  ctx.lineWidth = 2.5;
  roundBox(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r);
  ctx.stroke();
  ctx.restore();
}

/** A painted number plate hanging from its nail. */
export function plate(ctx, x, y, w, h, text, { fill = '#fff6e0', ink = '#1a2036', size = h * 0.52, tilt = 0, weight = 'black' } = {}) {
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(20,8,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = fill;
  roundBox(ctx, -w / 2, 0, w, h, 4);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(40,20,5,0.7)';
  ctx.beginPath();
  ctx.arc(0, 0.5, 1.8, 0, 7);
  ctx.fill();
  write(ctx, text, 0, h / 2 + 1.5, size, { color: ink, weight, align: 'center', fit: w - 8 });
  ctx.restore();
}

/** A stone seen from above, with each side's own mark so colour is never the only clue. */
export function stoneIcon(ctx, x, y, r, club, ring, { alpha = 1, number = null } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#97a2b4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.fillStyle = css(club.cap);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, 0, 7);
  ctx.fill();
  if (number !== null) write(ctx, number, x, y, r * 0.95, { color: ring ? '#1c1405' : '#fff', weight: 'black', align: 'center' });
  else {
    ctx.strokeStyle = css(club.trim);
    ctx.lineWidth = r * 0.24;
    ctx.beginPath();
    if (ring) ctx.arc(x, y, r * 0.42, 0, 7);
    else {
      ctx.moveTo(x - r * 0.5, y);
      ctx.lineTo(x + r * 0.5, y);
      ctx.moveTo(x, y - r * 0.5);
      ctx.lineTo(x, y + r * 0.5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export const css = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** The hammer: whoever holds it throws last. */
export function hammerIcon(ctx, x, y, size, color = INK.amber) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.62);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = '#d9a25a';
  roundBox(ctx, -1.7, -4, 3.4, 16, 1.6);
  ctx.fill();
  ctx.fillStyle = color;
  roundBox(ctx, -8, -9.5, 16, 7.4, 1.8);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(4.6, -9.5, 1.6, 7.4);
  ctx.restore();
}

export function keycap(ctx, x, y, label, { size = 9, on = false, minWidth = 22 } = {}) {
  const w = Math.max(minWidth, measure(label, size, { weight: 'bold' }) + 13);
  const h = size + 13;
  ctx.save();
  ctx.fillStyle = on ? INK.amber : '#d9e4fb';
  roundBox(ctx, x, y - h / 2 + 2, w, h, 5);
  ctx.globalAlpha *= 0.5;
  ctx.fill();
  ctx.globalAlpha *= 2;
  ctx.fillStyle = on ? '#ffe19a' : '#f6f9ff';
  roundBox(ctx, x, y - h / 2, w, h - 2, 5);
  ctx.fill();
  write(ctx, label, x + w / 2, y - 1, size, { color: '#14203f', weight: 'bold', align: 'center' });
  ctx.restore();
  return w;
}

export function button(ctx, id, x, y, w, h, label, { on = false, sub = '', size = 13, quiet = false, badge = null } = {}) {
  const hover = pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
  buttons.push({ id, x, y, w, h });
  ctx.save();
  ctx.shadowColor = 'rgba(2,6,20,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = on ? (hover ? '#ffd873' : INK.amber) : hover ? '#24407e' : quiet ? 'rgba(13,26,56,0.88)' : '#182b59';
  roundBox(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = on ? '#fff4d9' : hover ? INK.amber : 'rgba(255,244,217,0.45)';
  ctx.lineWidth = 1.8;
  roundBox(ctx, x + 3, y + 3, w - 6, h - 6, 7);
  ctx.stroke();
  const ink = on ? '#1c1405' : INK.cream;
  if (sub) {
    write(ctx, label, x + 18, y + h * 0.36, size, { color: ink, weight: 'black', fit: w - 34 });
    write(ctx, sub, x + 18, y + h * 0.7, size * 0.62, { color: on ? '#4a3408' : INK.dim, weight: 'regular', fit: w - 34 });
  } else write(ctx, label, x + w / 2, y + h / 2, size, { color: ink, weight: 'black', align: 'center', fit: w - 18 });
  if (badge) write(ctx, badge, x + w - 16, y + h * 0.36, size * 0.7, { color: on ? '#4a3408' : INK.amber, weight: 'bold', align: 'right' });
  ctx.restore();
}

/** An invisible button over something already drawn. */
export const hotspot = (id, x, y, w, h) => buttons.push({ id, x, y, w, h });

export function bar(ctx, x, y, w, h, value, color, { back = 'rgba(255,255,255,0.14)' } = {}) {
  ctx.fillStyle = back;
  roundBox(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (value <= 0.01) return;
  ctx.fillStyle = color;
  roundBox(ctx, x, y, Math.max(h, w * Math.min(1, value)), h, h / 2);
  ctx.fill();
}
