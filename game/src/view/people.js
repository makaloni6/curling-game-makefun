// The crowd in woolly hats, with mugs, mittens and pennants. The curlers themselves are in curlers.js.

import { rgb, shade } from './shapes.js';

export const SKIN = [0xf1c7a3, 0xd9a273, 0xa9714a, 0x7a4a30, 0xf6d5bd].map(rgb);
export const BIRCH = rgb(0xd9b888);

/** A spectator, seated or standing, facing `turn`. */
export function buildSpectator(shape, x, y, z, turn, coat, hat, scarf, random, seated = true) {
  const phase = random() * 40;
  shape.sway = [phase, 0.045];
  shape.place(x, y, z, turn, 0.94 + random() * 0.18);
  const hip = seated ? 0.02 : 0.5;
  if (!seated) shape.box(-0.12, -0.08, 0, 0.12, 0.08, 0.52, shade(coat, 0.45));
  else shape.box(-0.15, 0.05, 0.0, 0.15, 0.42, 0.13, shade(coat, 0.5));
  shape.lathe([[0.19, hip], [0.245, hip + 0.2], [0.225, hip + 0.42], [0.1, hip + 0.55]], 7, coat);
  shape.lathe([[0.13, hip + 0.49], [0.15, hip + 0.54], [0.11, hip + 0.6]], 7, scarf);
  const skin = SKIN[Math.floor(random() * SKIN.length)];
  shape.ball(0, 0.02, hip + 0.69, 0.115, skin, { sides: 7, rows: 4 });
  shape.lathe([[0.135, hip + 0.7], [0.14, hip + 0.76], [0.1, hip + 0.86], [0, hip + 0.9]], 7, hat);
  shape.lathe([[0.146, hip + 0.69], [0.15, hip + 0.745]], 7, shade(hat, 1.35));
  if (random() < 0.6) shape.ball(0, 0, hip + 0.92, 0.052, rgb(0xfff3dc), { sides: 5, rows: 3 });
  const mood = random();
  if (mood < 0.16) {
    // A mug, a mitten in the air, or a pennant in the club colour.
    shape.bar([0.2, 0.06, hip + 0.4], [0.3, 0.16, hip + 0.86], 0.05, coat, { sides: 5 });
    shape.bar([0.3, 0.16, hip + 0.8], [0.3, 0.18, hip + 1.35], 0.012, BIRCH, { sides: 4 });
    shape.tri([0.3, 0.18, hip + 1.33], [0.3, 0.2, hip + 1.08], [0.66, 0.24, hip + 1.2], scarf);
  } else if (mood < 0.3) {
    shape.bar([0.2, 0.05, hip + 0.4], [0.16, 0.3, hip + 0.36], 0.05, coat, { sides: 5 });
    shape.lathe([[0.05, hip + 0.34], [0.055, hip + 0.46], [0, hip + 0.47]], 6, rgb(0xf4ead2), { x: 0.13, y: 0.32 });
  } else if (mood < 0.42) {
    shape.bar([0.2, 0.0, hip + 0.42], [0.34, 0.05, hip + 0.8], 0.05, coat, { sides: 5 });
    shape.bar([-0.2, 0.0, hip + 0.42], [-0.34, 0.05, hip + 0.8], 0.05, coat, { sides: 5 });
    shape.ball(0.35, 0.05, hip + 0.85, 0.06, scarf, { sides: 5, rows: 3 });
    shape.ball(-0.35, 0.05, hip + 0.85, 0.06, scarf, { sides: 5, rows: 3 });
  }
  shape.sway = [0, 0];
}
