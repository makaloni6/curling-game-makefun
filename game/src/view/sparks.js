// Loose bits in the air: frost thrown by the brooms, chips from a knock, snowfall and confetti.

const LIMIT = 1600;
export const SPARK_LAYOUT = [3, 4, 1];

export function createSparks() {
  return { list: [], data: new Float32Array(LIMIT * 8), count: 0 };
}

function add(sparks, p) {
  if (sparks.list.length < LIMIT) sparks.list.push(p);
}

const spread = (k) => (Math.random() - 0.5) * 2 * k;

export function frostFromBroom(sparks, x, y, push) {
  for (let i = 0; i < 3; i++) add(sparks, { x: x + spread(0.18), y: y + spread(0.08), z: 0.03, vx: spread(0.9) + push * 0.5, vy: 0.5 + Math.random() * 1.0, vz: 0.4 + Math.random() * 0.9, fall: 3.2, life: 0.45 + Math.random() * 0.35, size: 0.035 + Math.random() * 0.04, color: [0.86, 0.97, 1], alpha: 0.85 });
}

export function chipsFromKnock(sparks, x, y, force) {
  const n = Math.min(70, 10 + force * 26);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.4 + Math.random()) * (0.5 + force * 0.9);
    add(sparks, { x, y, z: 0.09, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.4 + Math.random() * 1.6, fall: 5, life: 0.35 + Math.random() * 0.5, size: 0.03 + Math.random() * 0.05, color: i % 3 ? [0.9, 0.97, 1] : [1, 0.86, 0.5], alpha: 1 });
  }
}

const PAPER = [[0.97, 0.72, 0.16], [0.9, 0.3, 0.24], [0.16, 0.66, 0.62], [1, 0.95, 0.84], [0.35, 0.55, 0.95]];

export function confetti(sparks, amount) {
  for (let i = 0; i < amount; i++) add(sparks, { x: spread(4.6), y: -5 + Math.random() * 9, z: 4 + Math.random() * 3.5, vx: spread(0.6), vy: spread(0.6), vz: -0.5 - Math.random() * 0.5, fall: 0.1, life: 5 + Math.random() * 4, size: 0.08 + Math.random() * 0.06, color: PAPER[i % PAPER.length], alpha: 1, flutter: Math.random() * 9 });
}

export function snowfall(sparks, dt, centre) {
  if (Math.random() < dt * 26) add(sparks, { x: centre[0] + spread(9), y: centre[1] + spread(9), z: 6.5, vx: 0.25 + spread(0.2), vy: spread(0.2), vz: -0.7 - Math.random() * 0.5, fall: 0, life: 9, size: 0.03 + Math.random() * 0.03, color: [0.95, 0.98, 1], alpha: 0.75, flutter: Math.random() * 9 });
}

export function updateSparks(sparks, dt) {
  const kept = [];
  let n = 0;
  for (const p of sparks.list) {
    p.life -= dt;
    p.vz -= p.fall * dt;
    p.x += (p.vx + (p.flutter ? Math.sin(p.life * 3 + p.flutter) * 0.35 : 0)) * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.life <= 0 || p.z < 0) continue;
    kept.push(p);
    const o = n * 8;
    const d = sparks.data;
    d[o] = p.x;
    d[o + 1] = p.y;
    d[o + 2] = p.z;
    d[o + 3] = p.color[0];
    d[o + 4] = p.color[1];
    d[o + 5] = p.color[2];
    d[o + 6] = p.alpha * Math.min(1, p.life * 4);
    d[o + 7] = p.size;
    n++;
  }
  sparks.list = kept;
  sparks.count = n;
}
