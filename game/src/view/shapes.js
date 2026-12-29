// A small solid modeller: everything on and around the rink is built here from boxes, turned
// profiles and balls. Each vertex carries position, normal, colour, glow and a sway (phase, reach).

export const SHAPE_LAYOUT = [3, 3, 3, 1, 2];

export const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

export class Shape {
  constructor() {
    this.data = [];
    this.at = [0, 0, 0];
    this.turn = 0;
    this.scale = 1;
    this.sway = [0, 0];
    this.carved = false;
  }

  /** Move the modeller's hand: later solids are built around this spot. */
  place(x, y, z = 0, turn = 0, scale = 1) {
    this.at = [x, y, z];
    this.turn = turn;
    this.scale = scale;
    return this;
  }

  vertex(p, n, color, glow) {
    const c = Math.cos(this.turn);
    const s = Math.sin(this.turn);
    const k = this.scale;
    this.data.push(this.at[0] + (p[0] * c - p[1] * s) * k, this.at[1] + (p[0] * s + p[1] * c) * k, this.at[2] + p[2] * k, n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2], color[0], color[1], color[2], glow, this.sway[0], this.sway[1]);
  }

  /** Corners of one side of a round solid: smooth as given, or cut flat like whittled wood. */
  side(points, normals, order, color, glow) {
    if (!this.carved) {
      for (const k of order) this.vertex(points[k], normals[k], color, glow);
      return;
    }
    const [a, b, c] = order.map((k) => points[k]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const out = normals[order[0]];
    const l = (Math.hypot(n[0], n[1], n[2]) || 1) * (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1);
    n = [n[0] / l, n[1] / l, n[2] / l];
    for (const k of order) this.vertex(points[k], n, color, glow);
  }

  quad(a, b, c, d, color, glow = 0) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l;
    n[1] /= l;
    n[2] /= l;
    for (const p of [a, b, c, a, c, d]) this.vertex(p, n, color, glow);
    return this;
  }

  tri(a, b, c, color, glow = 0) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const p of [a, b, c]) this.vertex(p, [n[0] / l, n[1] / l, n[2] / l], color, glow);
    return this;
  }

  /** A box from its low corner to its high corner; `top` may recolour the lid (snow on a roof). */
  box(x0, y0, z0, x1, y1, z1, color, { top = color, glow = 0 } = {}) {
    const low = shade(color, 0.72);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], top, glow);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, glow);
    this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], low, glow);
    this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], color, glow);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], color, glow);
    return this;
  }

  /** Turn a profile of [radius, height, colour?] on a lathe. Smooth around, creased by `hard`. */
  lathe(profile, sides, color, { glow = 0, x = 0, y = 0, hard = false } = {}) {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, z0] = profile[i];
      const [r1, z1] = profile[i + 1];
      const paint = profile[i + 1][2] ?? color;
      const slopeOf = (k) => {
        const a = profile[Math.max(0, k)];
        const b = profile[Math.min(profile.length - 1, k + 1)];
        const l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1;
        return [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
      };
      const own = slopeOf(i);
      const mean = (p, q) => {
        const nx = p[0] + q[0];
        const nz = p[1] + q[1];
        const l = Math.hypot(nx, nz) || 1;
        return [nx / l, nz / l];
      };
      const n0 = hard || i === 0 ? own : mean(own, slopeOf(i - 1));
      const n1 = hard || i === profile.length - 2 ? own : mean(own, slopeOf(i + 1));
      for (let s = 0; s < sides; s++) {
        const a0 = (s / sides) * Math.PI * 2;
        const a1 = ((s + 1) / sides) * Math.PI * 2;
        const c0 = Math.cos(a0);
        const s0 = Math.sin(a0);
        const c1 = Math.cos(a1);
        const s1 = Math.sin(a1);
        const p = [[x + c0 * r0, y + s0 * r0, z0], [x + c1 * r0, y + s1 * r0, z0], [x + c1 * r1, y + s1 * r1, z1], [x + c0 * r1, y + s0 * r1, z1]];
        const n = [[c0 * n0[0], s0 * n0[0], n0[1]], [c1 * n0[0], s1 * n0[0], n0[1]], [c1 * n1[0], s1 * n1[0], n1[1]], [c0 * n1[0], s0 * n1[0], n1[1]]];
        const order = r0 < 1e-5 ? [0, 2, 3] : r1 < 1e-5 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
        this.side(p, n, order, paint, glow);
      }
    }
    return this;
  }

  ball(x, y, z, r, color, { sides = 8, rows = 5, glow = 0, squash = 1, from = -1 } = {}) {
    const profile = [];
    for (let i = 0; i <= rows; i++) {
      const a = Math.asin(from) + ((Math.PI / 2 - Math.asin(from)) * i) / rows;
      profile.push([Math.max(0, Math.cos(a) * r), z + Math.sin(a) * r * squash]);
    }
    return this.lathe(profile, sides, color, { glow, x, y });
  }

  /** A round bar between two points. */
  bar(a, b, r, color, { sides = 6, glow = 0, r2 = r } = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    const w = [d[0] / l, d[1] / l, d[2] / l];
    const h = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u = [h[1] * w[2] - h[2] * w[1], h[2] * w[0] - h[0] * w[2], h[0] * w[1] - h[1] * w[0]];
    const ul = Math.hypot(u[0], u[1], u[2]);
    u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    for (let s = 0; s < sides; s++) {
      const ring = [s, s + 1].map((k) => {
        const t = (k / sides) * Math.PI * 2;
        const c = Math.cos(t);
        const q = Math.sin(t);
        return [u[0] * c + v[0] * q, u[1] * c + v[1] * q, u[2] * c + v[2] * q];
      });
      const at = (p, n, rr) => [p[0] + n[0] * rr, p[1] + n[1] * rr, p[2] + n[2] * rr];
      this.side([at(a, ring[0], r), at(a, ring[1], r), at(b, ring[1], r2), at(b, ring[0], r2)], [ring[0], ring[1], ring[1], ring[0]], [0, 1, 2, 0, 2, 3], color, glow);
    }
    return this;
  }

  finish() {
    return new Float32Array(this.data);
  }
}
