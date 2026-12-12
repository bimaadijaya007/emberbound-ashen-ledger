// Synthesized WebAudio: no audio files, no network. Sounds are short oscillator /
// noise envelopes; the ambient pad is a slow detuned chord with a lowpass sweep.
let ctx = null, master = null, ambientNodes = null;
export const audioState = { enabled: true, music: true };

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || !audioState.enabled) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.15, freq = 1200, delay = 0) {
  if (!ctx || !audioState.enabled) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export const sfx = {
  play() { noise(0.12, 0.10, 2400); tone(520, 0.1, 'triangle', 0.08, 760); },
  hit() { noise(0.14, 0.22, 700); tone(150, 0.16, 'square', 0.12, 60); },
  block() { tone(300, 0.12, 'triangle', 0.14, 210); noise(0.06, 0.06, 3200); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.14, 90); },
  draw() { noise(0.07, 0.05, 3600); },
  coin() { tone(1180, 0.09, 'sine', 0.12); tone(1560, 0.14, 'sine', 0.12, null, 0.07); },
  potion() { tone(420, 0.18, 'sine', 0.14, 880); noise(0.15, 0.05, 1800); },
  power() { tone(330, 0.3, 'triangle', 0.14, 660); tone(495, 0.3, 'sine', 0.08, 990, 0.05); },
  death() { tone(320, 0.5, 'sawtooth', 0.12, 40); noise(0.4, 0.14, 400); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.16)); },
  click() { tone(700, 0.05, 'triangle', 0.06); },
  turn() { tone(440, 0.1, 'triangle', 0.08, 554); },
};
export function setMusic(on) {
  audioState.music = on;
  if (!ctx) return;
  if (on && !ambientNodes) {
    const g = ctx.createGain(); g.gain.value = 0.0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620;
    g.connect(f); f.connect(master);
    const oscs = [110, 164.8, 220, 261.6].map((fr, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = fr; o.detune.value = (i - 1.5) * 4; o.connect(g); o.start(); return o;
    });
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 260;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    g.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 2);
    ambientNodes = { g, oscs, lfo };
  } else if (!on && ambientNodes) {
    const { g, oscs, lfo } = ambientNodes; ambientNodes = null;
    g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    setTimeout(() => { oscs.forEach((o) => o.stop()); lfo.stop(); }, 800);
  }
}
