// All sound is made here with WebAudio: the growl of granite on pebble, brooms, knocks, a crowd in
// mittens, and a small squeezebox tune for the menu.

export function createSound() {
  return { ctx: null, master: null, noise: null, slide: null, broom: null, crowd: null, muted: false, tuneAt: 0, tuneStep: 0, tune: false };
}

/** Browsers only allow sound after a press, so this runs on the first one. */
export function wakeSound(sound) {
  if (sound.ctx) {
    if (sound.ctx.state === 'suspended') sound.ctx.resume();
    return;
  }
  const Context = window.AudioContext;
  if (!Context) return;
  const ctx = new Context();
  sound.ctx = ctx;
  sound.master = ctx.createGain();
  sound.master.gain.value = sound.muted ? 0 : 0.8;
  const limiter = ctx.createDynamicsCompressor();
  sound.master.connect(limiter).connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = brown * 0.96 + white * 0.04;
    data[i] = white * 0.35 + brown * 3;
  }
  sound.noise = buffer;
  sound.slide = loop(sound, 'lowpass', 260, 0.8);
  sound.broom = loop(sound, 'bandpass', 2600, 0.9);
  sound.crowd = loop(sound, 'bandpass', 520, 0.5);
}

function loop(sound, type, frequency, q) {
  const { ctx } = sound;
  const source = ctx.createBufferSource();
  source.buffer = sound.noise;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(sound.master);
  source.start(0, Math.random());
  return { filter, gain };
}

export function setMuted(sound, muted) {
  sound.muted = muted;
  if (sound.master) sound.master.gain.setTargetAtTime(muted ? 0 : 0.8, sound.ctx.currentTime, 0.03);
}

function tone(sound, frequency, seconds, { type = 'sine', gain = 0.2, delay = 0, slideTo = null, attack = 0.004 } = {}) {
  const { ctx } = sound;
  const at = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
  const level = ctx.createGain();
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(gain, at + attack);
  level.gain.exponentialRampToValueAtTime(0.0006, at + seconds);
  oscillator.connect(level).connect(sound.master);
  oscillator.start(at);
  oscillator.stop(at + seconds + 0.02);
}

function puff(sound, seconds, frequency, gain, { type = 'bandpass', delay = 0, q = 1 } = {}) {
  const { ctx } = sound;
  const at = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = sound.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const level = ctx.createGain();
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0005, at + seconds);
  source.connect(filter).connect(level).connect(sound.master);
  source.start(at, Math.random());
  source.stop(at + seconds + 0.02);
}

/** Granite: a short bright clack over a low thud, louder and higher with force. */
export function playKnock(sound, force) {
  if (!sound.ctx) return;
  const k = Math.min(1, force / 2.4);
  for (const [f, g] of [[1180, 0.24], [1830, 0.15], [2750, 0.09], [640, 0.2]]) tone(sound, f * (0.97 + Math.random() * 0.06), 0.09 + k * 0.1, { type: 'triangle', gain: g * (0.25 + k) });
  tone(sound, 150, 0.16, { gain: 0.4 * (0.2 + k), slideTo: 70 });
  puff(sound, 0.05, 3200, 0.4 * k);
}

export function playCheer(sound, size) {
  if (!sound.ctx) return;
  sound.crowd.lift = Math.max(sound.crowd.lift ?? 0, size);
  for (let i = 0; i < 5 + size * 12; i++) puff(sound, 0.07, 1300 + Math.random() * 1400, 0.05 + size * 0.06, { delay: 0.1 + Math.random() * (0.6 + size), q: 1.4 });
  if (size > 0.7) for (const [i, f] of [392, 494, 587, 784].entries()) tone(sound, f, 0.5, { type: 'triangle', gain: 0.09, delay: i * 0.1 });
}

export function playClick(sound) {
  if (sound.ctx) tone(sound, 720, 0.05, { type: 'triangle', gain: 0.12, slideTo: 520 });
}

export function playRelease(sound, clean) {
  if (!sound.ctx) return;
  puff(sound, 0.35, 700, 0.22, { type: 'lowpass' });
  if (clean) for (const [i, f] of [880, 1319].entries()) tone(sound, f, 0.28, { gain: 0.1, delay: i * 0.07 });
}

export function playPlates(sound, count) {
  if (!sound.ctx) return;
  for (let i = 0; i < Math.max(1, count); i++) {
    tone(sound, 330 * 1.189 ** i, 0.5, { type: 'triangle', gain: 0.16, delay: 0.25 + i * 0.28 });
    puff(sound, 0.06, 1500, 0.25, { delay: 0.25 + i * 0.28 });
  }
}

export function playResult(sound, won) {
  if (!sound.ctx) return;
  const notes = won ? [392, 523, 659, 784, 659, 784, 1047] : [440, 392, 349, 330];
  notes.forEach((f, i) => {
    tone(sound, f, won ? 0.4 : 0.6, { type: 'triangle', gain: 0.16, delay: i * (won ? 0.15 : 0.3) });
    tone(sound, f / 2, 0.5, { type: 'sawtooth', gain: 0.03, delay: i * (won ? 0.15 : 0.3) });
  });
}

// An original round in G for squeezebox, eight bars: melody and bass, 0 is a rest.
const MELODY = [67, 0, 71, 74, 0, 71, 72, 0, 69, 67, 0, 0, 64, 0, 67, 72, 0, 71, 69, 0, 66, 62, 0, 0, 67, 0, 71, 74, 0, 76, 79, 0, 76, 74, 0, 71, 72, 71, 69, 66, 0, 69, 67, 0, 0, 67, 0, 0];
const BASS = [43, 47, 48, 43, 40, 45, 50, 50, 43, 47, 48, 43, 48, 50, 43, 43];
const pitch = (n) => 440 * 2 ** ((n - 69) / 12);

function playTune(sound) {
  const { ctx } = sound;
  if (sound.tuneAt < ctx.currentTime) sound.tuneAt = ctx.currentTime + 0.05;
  while (sound.tuneAt < ctx.currentTime + 0.25) {
    const delay = sound.tuneAt - ctx.currentTime;
    const step = sound.tuneStep % MELODY.length;
    if (MELODY[step]) {
      tone(sound, pitch(MELODY[step]), 0.42, { type: 'sawtooth', gain: 0.022, delay, attack: 0.03 });
      tone(sound, pitch(MELODY[step]) * 1.004, 0.42, { type: 'square', gain: 0.012, delay, attack: 0.03 });
    }
    if (step % 3 === 0) tone(sound, pitch(BASS[step / 3]), 0.45, { type: 'triangle', gain: 0.07, delay });
    else tone(sound, pitch(BASS[Math.floor(step / 3)] + 12 + (step % 3 === 1 ? 4 : 7)), 0.2, { type: 'triangle', gain: 0.022, delay });
    sound.tuneAt += 0.21;
    sound.tuneStep++;
  }
}

/** Follow the ice: `speed` of the running stone, whether brooms are down, and the menu tune. */
export function followIce(sound, { speed, sweeping, glass, time, tune }) {
  if (!sound.ctx) return;
  const now = sound.ctx.currentTime;
  sound.slide.gain.gain.setTargetAtTime(speed > 0.02 ? 0.1 + Math.min(0.3, speed * 0.12) : 0, now, 0.08);
  sound.slide.filter.frequency.setTargetAtTime((200 + speed * 170) * (glass ? 1.7 : 1), now, 0.1);
  const stroke = sweeping ? 0.1 + 0.16 * Math.abs(Math.sin(time * 15)) : 0;
  sound.broom.gain.gain.setTargetAtTime(stroke, now, 0.012);
  sound.crowd.lift = (sound.crowd.lift ?? 0) * 0.985;
  sound.crowd.gain.gain.setTargetAtTime(0.018 + sound.crowd.lift * 0.3 + (sweeping ? 0.012 : 0), now, 0.15);
  sound.crowd.filter.frequency.setTargetAtTime(480 + sound.crowd.lift * 500, now, 0.2);
  if (tune && !sound.muted) playTune(sound);
}
