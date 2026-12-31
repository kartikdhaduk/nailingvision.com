// Every sound is made in the browser: no audio files. Nothing plays until the visitor asks for sound.
let ctx, out, wet; export const sound = { on: false };
const listeners = new Set(); export const onSound = (f) => listeners.add(f);
export function toggleSound(v = !sound.on) {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ctx = new C(); out = ctx.createGain(); out.gain.value = 0;
    const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
    wet = ctx.createConvolver(); const n = ctx.sampleRate * 1.6, b = ctx.createBuffer(2, n, ctx.sampleRate); // a small warm room
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    wet.buffer = b; const g = ctx.createGain(); g.gain.value = 0.22; wet.connect(g).connect(out);
  }
  sound.on = v; ctx.resume?.(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.08);
  listeners.forEach((f) => f(v)); return v;
}
export const now = () => ctx?.currentTime ?? 0;
const ready = () => sound.on && ctx && !document.hidden;
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const send = (n, space) => { n.connect(out); if (space) n.connect(wet); };
function tone(f, { t = now(), type = 'sine', a = 0.004, d = 0.3, v = 0.2, to, space = true } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * 0.7);
  env(g, t, a, v, d); o.connect(g); send(g, space); o.start(t); o.stop(t + a + d + 0.05);
}
let hiss; function noise(t, d, f0, f1, v, q = 1.2, type = 'bandpass') {
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const b = hiss.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, d * 0.35, v, d * 0.65); s.connect(f).connect(g); send(g, true); s.start(t, Math.random()); s.stop(t + d + 0.1);
}
const strings = new Map(); // plucked string, worked out once per note
function string(f, bright) {
  const k = f.toFixed(1) + bright; if (strings.has(k)) return strings.get(k);
  const sr = ctx.sampleRate, n = Math.floor(sr * 2.4), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), P = Math.round(sr / f), ring = new Float32Array(P);
  let lp = 0; for (let i = 0; i < P; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; ring[i] = lp; }
  for (let i = 0, p = 0; i < n; i++) { const q = (p + 1) % P; d[i] = ring[p]; ring[p] = (ring[p] * 0.5 + ring[q] * 0.5) * 0.9965; p = q; }
  strings.set(k, b); return b;
}
export const play = {
  tone: (f, o) => ready() && tone(f, o),
  pop: (k = 1) => ready() && tone(320 * k, { to: 760 * k, d: 0.11, v: 0.3, space: false }),
  tap: (k = 1) => { if (!ready()) return; const t = now(); noise(t, 0.022, 3400 * k, 2600 * k, 0.5, 2.2); tone(1750 * k, { d: 0.045, v: 0.16, type: 'triangle' }); tone(820 * k, { d: 0.05, v: 0.12 }); },
  clink: (k = 1) => { if (!ready()) return; [2093, 3322, 5274].forEach((f, i) => tone(f * k, { d: 0.5 - i * 0.12, v: 0.09 / (i + 1) })); },
  swish: (d = 0.45, v = 0.16) => ready() && noise(now(), d, 900, 3200, v, 0.8),
  whoosh: () => ready() && noise(now(), 0.9, 180, 900, 0.3, 0.7),
  pluck: (f, { t = now(), v = 0.45, bright = 0.55 } = {}) => { if (!ready()) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(f, bright); g.gain.value = v; s.connect(g); send(g, true); s.start(t); },
  kalimba: (f, { t = now(), v = 0.2 } = {}) => { if (!ready()) return; tone(f, { t, d: 0.9, v }); tone(f * 5.4, { t, d: 0.09, v: v * 0.25 }); },
  bells: (n = 5, v = 0.05) => { if (!ready()) return; const t = now(); for (let i = 0; i < n; i++) { const a = t + i * 0.045 + Math.random() * 0.03; tone(3900 + Math.random() * 2600, { t: a, d: 0.16, v }); tone(6800 + Math.random() * 1800, { t: a, d: 0.1, v: v * 0.6 }); } },
  dhol: (low = true, { t = now(), v = 0.6 } = {}) => { if (!ready()) return; if (low) { tone(150, { t, to: 62, d: 0.32, v }); noise(t, 0.03, 500, 300, 0.2); } else { tone(420, { t, to: 330, d: 0.09, v: v * 0.45, type: 'triangle' }); noise(t, 0.04, 2600, 1900, 0.35, 1.5); } },
};
/** A loop that only runs while sound is on and the page is in view. */
export function loop(bpm, step) {
  let next = 0, i = 0;
  setInterval(() => { if (!ready()) { next = 0; return; } if (!next) next = now() + 0.1; while (next < now() + 0.25) { step(i++, next); next += 60 / bpm / 2; } }, 90);
}
