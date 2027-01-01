// What the harbour paints under its own ice: the rink's name, a lantern crest and a tide scale.

import { write } from './lettering.js';

const SCALE = 128; // pixels per metre
const WIDTH = 4.75;
const LENGTH = 17;
const TOP = 3; // the decal runs from 3 m behind the tee back to 14 m in front of it

export function paintIceDecal(name) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = LENGTH * SCALE;
  const ctx = canvas.getContext('2d');
  const at = (x, y) => [(x + WIDTH / 2) * SCALE, (TOP - y) * SCALE];
  const ink = 'rgba(28,72,142,0.62)';
  // Everything painted here is read from beside the sheet, so it is turned to run along it.
  const along = (x, y, paint) => {
    ctx.save();
    ctx.translate(...at(x, y));
    ctx.rotate(-Math.PI / 2);
    paint();
    ctx.restore();
  };
  // The name along the near side, before the house and once more down the run.
  for (const y of [-4.25, -10.4]) along(1.72, y, () => write(ctx, name, 0, 0, 0.36 * SCALE, { color: ink, weight: 'black', align: 'center', spacing: 0.8, fit: 3.4 * SCALE }));
  // A lantern crest on the far side, across from the name.
  for (const y of [-3.1, -5.4]) along(-1.78, y, () => {
    ctx.strokeStyle = ink;
    ctx.fillStyle = 'rgba(214,120,30,0.62)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 16, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, -16);
    ctx.lineTo(10, -16);
    ctx.moveTo(-7, 20);
    ctx.lineTo(7, 20);
    ctx.stroke();
  });
  // A metre scale down both edges, so carry can be read off the ice.
  ctx.strokeStyle = 'rgba(28,72,142,0.45)';
  ctx.lineWidth = 4;
  for (let y = -13; y <= 2; y++) {
    for (const side of [-1, 1]) {
      const [px, py] = at(side * 2.375, y);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - side * (y % 5 === 0 ? 40 : 22), py);
      ctx.stroke();
    }
  }
  return canvas;
}
