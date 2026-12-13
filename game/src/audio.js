// Jala Senja sound: a tiny gamelan synth. Pentatonic bronze plucks (slendro-ish
// ratios), a low gong for legendary moments, water noise for splashes.
// Everything is synthesized with WebAudio — no audio files, no network.

let ctx = null;
let master = null;
let muted = false;

// Slendro-flavoured pentatonic ladder around 262 Hz.
const SCALE = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52, 2.996, 3.364];
const BASE = 262;

export function audioReady() {
  return !!ctx;
}

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null; // headless or blocked: the game stays silent, never crashes
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

// One bronze key: bright attack, long shimmering decay, slight detuned pair.
function pluck(step, when = 0, gain = 0.22, decay = 1.6) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const freq = BASE * SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length];
  for (const detune of [0, 4]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.detune.value = detune;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + decay + 0.05);
  }
  // strike noise, the mallet hitting bronze
  const nb = noiseBuffer(0.05);
  const src = ctx.createBufferSource();
  src.buffer = nb;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2400;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(gain * 0.35, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(hp).connect(ng).connect(master);
  src.start(t);
}

let cachedNoise = null;
function noiseBuffer(seconds) {
  if (cachedNoise && cachedNoise.duration >= seconds) return cachedNoise;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  cachedNoise = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = cachedNoise.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return cachedNoise;
}

function splash(big = false) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.6);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(big ? 500 : 900, t);
  bp.frequency.exponentialRampToValueAtTime(220, t + 0.45);
  bp.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(big ? 0.5 : 0.28, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.7 : 0.45));
  src.connect(bp).connect(g).connect(master);
  src.start(t);
}

function gong() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  for (const [mult, gain, decay] of [[1, 0.5, 4.5], [2.02, 0.22, 3.2], [2.94, 0.1, 2.0]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 98 * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + decay + 0.1);
  }
}

export const sfx = {
  cast() { pluck(2, 0, 0.12, 0.7); pluck(4, 0.09, 0.1, 0.7); },
  splash() { splash(false); },
  bite() { pluck(7, 0, 0.3, 0.9); pluck(7, 0.14, 0.3, 0.9); },
  hook() { pluck(5, 0, 0.26, 1.0); splash(false); },
  snap() { pluck(9, 0, 0.3, 0.25); splash(true); },
  escape() { pluck(3, 0, 0.18, 0.8); pluck(1, 0.16, 0.16, 1.0); },
  coin() { pluck(8, 0, 0.2, 0.8); pluck(9, 0.07, 0.18, 0.9); },
  buy() { pluck(4, 0, 0.2, 0.9); pluck(6, 0.1, 0.2, 1.1); },
  travel() { pluck(0, 0, 0.18, 1.4); pluck(2, 0.18, 0.18, 1.4); pluck(4, 0.36, 0.18, 1.8); },
  quest() { [4, 6, 7, 9].forEach((s, i) => pluck(s, i * 0.11, 0.22, 1.6)); },
  catchFish(rarity) {
    const steps = { Common: [2, 4], Uncommon: [2, 4, 6], Rare: [2, 4, 6, 7], Epic: [2, 4, 6, 7, 9], Legendary: [0, 2, 4, 6, 7, 9] }[rarity] || [2, 4];
    steps.forEach((s, i) => pluck(s, i * 0.1, 0.24, 1.8));
    splash(rarity === 'Legendary' || rarity === 'Epic');
    if (rarity === 'Legendary') gong();
  },
  dusk() { gong(); pluck(4, 0.2, 0.2, 2.2); pluck(6, 0.5, 0.18, 2.2); },
  ambient(step) { pluck(step, 0, 0.05, 2.6); },
};
