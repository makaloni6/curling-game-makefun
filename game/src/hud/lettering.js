// The harbour's own sign lettering: every character is a pen stroke on a 14-unit tall grid, so the
// game needs no font file and looks the same on every computer.

const PEN = {
  A: [8, 'M0,14L4,0L8,14M1.5,9.6L6.5,9.6'],
  B: [6.8, 'M0,0L3.5,0A3.1,3.3 0 0 1 3.5,6.6L0,6.6M3.5,6.6A3.3,3.7 0 0 1 3.5,14L0,14Z'],
  C: [7, 'M7,4.1L7,3.5A3.5,3.5 0 0 0 0,3.5L0,10.5A3.5,3.5 0 0 0 7,10.5L7,9.9'],
  D: [7, 'M0,0L3,0A4,4 0 0 1 7,4L7,10A4,4 0 0 1 3,14L0,14Z'],
  E: [5.8, 'M5.8,0L0,0L0,14L5.8,14M0,6.8L5,6.8'],
  F: [5.8, 'M5.8,0L0,0L0,14M0,6.8L5,6.8'],
  G: [7, 'M7,4L7,3.5A3.5,3.5 0 0 0 0,3.5L0,10.5A3.5,3.5 0 0 0 7,10.5L7,7.6L4.2,7.6'],
  H: [7, 'M0,0L0,14M7,0L7,14M0,6.8L7,6.8'],
  I: [0, 'M0,0L0,14'],
  J: [5.4, 'M5.4,0L5.4,11.2A2.7,2.8 0 0 1 0,11.2'],
  K: [7, 'M0,0L0,14M6.8,0L0,8.4M2.7,5.4L7,14'],
  L: [5.4, 'M0,0L0,14L5.4,14'],
  M: [9, 'M0,14L0,0L4.5,8.6L9,0L9,14'],
  N: [7, 'M0,14L0,0L7,14L7,0'],
  O: [7, 'M0,3.5A3.5,3.5 0 0 1 7,3.5L7,10.5A3.5,3.5 0 0 1 0,10.5Z'],
  P: [6.8, 'M0,14L0,0L3.2,0A3.6,3.8 0 0 1 3.2,7.6L0,7.6'],
  Q: [7, 'M0,3.5A3.5,3.5 0 0 1 7,3.5L7,10.5A3.5,3.5 0 0 1 0,10.5ZM4.4,10.4L7.6,14.8'],
  R: [6.8, 'M0,14L0,0L3.2,0A3.6,3.7 0 0 1 3.2,7.4L0,7.4M3.4,7.4L6.8,14'],
  S: [6.8, 'M6.6,3.4C6.2,-1.1 0.2,-1.1 0.2,3.4C0.2,7.4 6.8,6.4 6.8,10.6C6.8,15.1 0.3,15.1 0,10.6'],
  T: [7, 'M0,0L7,0M3.5,0L3.5,14'],
  U: [7, 'M0,0L0,10.5A3.5,3.5 0 0 0 7,10.5L7,0'],
  V: [7.6, 'M0,0L3.8,14L7.6,0'],
  W: [11, 'M0,0L2.7,14L5.5,3L8.3,14L11,0'],
  X: [7, 'M0,0L7,14M7,0L0,14'],
  Y: [7.6, 'M0,0L3.8,7.2L7.6,0M3.8,7.2L3.8,14'],
  Z: [6.8, 'M0,0L6.8,0L0,14L6.8,14'],
  0: [7, 'M0,3.5A3.5,3.5 0 0 1 7,3.5L7,10.5A3.5,3.5 0 0 1 0,10.5Z'],
  1: [3.4, 'M0,2.8L3.4,0L3.4,14'],
  2: [6.8, 'M0,3.5A3.4,3.5 0 0 1 6.8,3.5C6.8,7 0,9.6 0,14L6.8,14'],
  3: [6.8, 'M0.2,2.8C1.4,-1 6.4,-0.8 6.4,3.3C6.4,5.6 4.8,6.6 2.6,6.6C5,6.6 6.8,8 6.8,10.4C6.8,15 0.8,15.2 0,11.2'],
  4: [7.4, 'M5.4,14L5.4,0L0,10L7.4,10'],
  5: [6.8, 'M6.2,0L0.8,0L0.4,6.3C2.6,4.9 6.8,5 6.8,9.4C6.8,15.2 0.6,15.2 0,11.4'],
  6: [7, 'M6.4,2.4C5,-1.1 0,-1.2 0,6L0,10.3A3.5,3.7 0 0 0 7,10.3L7,9.4A3.5,3.5 0 0 0 0,9.4'],
  7: [6.6, 'M0,0L6.6,0L2.2,14'],
  8: [6.8, 'M3.4,6.6A3,3.3 0 0 1 3.4,0A3,3.3 0 0 1 3.4,6.6A3.4,3.7 0 0 1 3.4,14A3.4,3.7 0 0 1 3.4,6.6Z'],
  9: [7, 'M0.6,11.6C2,15.1 7,15.2 7,8L7,3.7A3.5,3.7 0 0 0 0,3.7L0,4.6A3.5,3.5 0 0 0 7,4.6'],
  '.': [0, 'M0,13.8L0,14'],
  ',': [0.4, 'M0.4,13.6L-0.4,16.2'],
  ':': [0, 'M0,4.6L0,4.8M0,12.4L0,12.6'],
  ';': [0.4, 'M0.4,4.6L0.4,4.8M0.4,12.6L-0.4,15.4'],
  '!': [0, 'M0,0L0,9M0,13.8L0,14'],
  '?': [6.2, 'M0,3.1C0.4,-1.1 6.2,-1 6.2,3.3C6.2,6.4 3.1,6.4 3.1,9.2M3.1,13.8L3.1,14'],
  "'": [0, 'M0,0L0,3'],
  '"': [2.6, 'M0,0L0,3M2.6,0L2.6,3'],
  '-': [3.6, 'M0,7.4L3.6,7.4'],
  '–': [6.4, 'M0,7.4L6.4,7.4'],
  '+': [6, 'M0,7.4L6,7.4M3,4.4L3,10.4'],
  '×': [5, 'M0,5L5,10M5,5L0,10'],
  '=': [5.4, 'M0,5.4L5.4,5.4M0,9.4L5.4,9.4'],
  '/': [5.4, 'M0,14.6L5.4,-0.6'],
  '%': [9.4, 'M1.2,14L8.2,0M0,2.8A1.7,2.4 0 0 1 3.4,2.8A1.7,2.4 0 0 1 0,2.8ZM6,11.2A1.7,2.4 0 0 1 9.4,11.2A1.7,2.4 0 0 1 6,11.2Z'],
  '(': [2.6, 'M2.6,-0.6C-0.9,4 -0.9,10 2.6,14.6'],
  ')': [2.6, 'M0,-0.6C3.5,4 3.5,10 0,14.6'],
  '#': [7, 'M2.2,1L1.2,13M5.8,1L4.8,13M0.2,4.8L7,4.8M0,9.2L6.8,9.2'],
  '&': [8.2, 'M8,14L1.6,4.4C-0.6,0.6 5.8,-1.6 5.8,2.4C5.8,6 0,6.4 0,10.4C0,15.4 6.8,15 7.6,8.6'],
  '·': [0, 'M0,7.2L0,7.5'],
  '→': [9, 'M0,7L9,7M5.4,3.2L9,7L5.4,10.8'],
  '←': [9, 'M9,7L0,7M3.6,3.2L0,7L3.6,10.8'],
  '↑': [6.6, 'M3.3,14L3.3,1M0,4.6L3.3,1L6.6,4.6'],
  '↓': [6.6, 'M3.3,0L3.3,13M0,9.4L3.3,13L6.6,9.4'],
  '★': [9, 'M4.5,1L6,5.4L9,5.6L6.6,8.4L7.4,12L4.5,9.9L1.6,12L2.4,8.4L0,5.6L3,5.4Z'],
};
const SPACE = 3.6;
export const WEIGHTS = { light: 1.45, regular: 1.95, bold: 2.65, black: 3.4 };

const cache = new Map();

/** The whole string as one path in grid units, with its width for the given pen weight. */
function layout(text, pen, spacing) {
  const key = `${pen}|${spacing}|${text}`;
  const known = cache.get(key);
  if (known) return known;
  if (cache.size > 900) cache.clear();
  const path = new Path2D();
  let x = pen / 2;
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') {
      x += SPACE + spacing;
      continue;
    }
    const glyph = PEN[ch] ?? PEN['?'];
    path.addPath(new Path2D(glyph[1]), new DOMMatrix([1, 0, 0, 1, x, 0]));
    x += glyph[0] + pen + 1.75 + spacing;
  }
  const made = { path, width: Math.max(0, x - 1.75 - spacing - pen / 2) };
  cache.set(key, made);
  return made;
}

const penFor = (weight) => WEIGHTS[weight] ?? WEIGHTS.regular;

/** Width of `text` with capitals `size` pixels tall. */
export function measure(text, size, { weight = 'regular', spacing = 0 } = {}) {
  return (layout(String(text), penFor(weight), spacing).width * size) / 14;
}

/**
 * Write with capitals `size` pixels tall, centred vertically on `y`. `outline` draws a dark keyline
 * under the strokes; `fit` shrinks the line to a width instead of letting it run over.
 */
export function write(ctx, text, x, y, size, { color = '#fff', weight = 'regular', align = 'left', spacing = 0, outline = null, outlineWidth = 3, fit = 0, alpha = 1, slant = 0 } = {}) {
  const pen = penFor(weight);
  const { path, width } = layout(String(text), pen, spacing);
  let k = size / 14;
  if (fit && width * k > fit) k = fit / width;
  const left = align === 'center' ? x - (width * k) / 2 : align === 'right' ? x - width * k : x;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.transform(k, 0, -slant * k, k, left + slant * 7 * k, y - 7 * k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = pen + (outlineWidth * 2) / k;
    ctx.stroke(path);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = pen;
  ctx.stroke(path);
  ctx.restore();
  return width * k;
}

/** Break text into lines no wider than `width`. */
export function wrap(text, size, width, options) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size, options) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
