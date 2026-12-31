// Your nail: six shapes, ten lacquers, one nail to spin. A new lacquer runs up the nail while a pale wave of it crosses the silk.
import { $, $$, world, gsap, clamp, mix, still, fine, place } from './base.js';
import { LOOKS, NOTES, look, outline } from './looks.js';
import { play } from './sound.js';
const el = $('#yours'), form = $('[data-yours]'), spot = $('[data-spot]'), pad = $('[data-pad]'), note = $('[data-note]'), ask = $('[data-ask]'), tell = $('[data-tell]'), flat = $('[data-flat]'), calm = $$('[data-calm]', el), cells = $$('[data-lac]', el), T = world.T;
const LEN = world.lengthOf('almond'), TAU = Math.PI * 2, act = { in: 0 };
let scene, tilt, turn, big, minis = [], home, at = [], queued = null, started = false;

function write() {
  const l = LOOKS[look.lacquer].label; note.textContent = NOTES[look.shape]; ask.textContent = `Ask for ${look.shape} in ${l.toLowerCase()}`; tell.textContent = `${look.shape}, ${l}. ${NOTES[look.shape]}`;
  flat.style.clipPath = outline(look.shape); el.dataset.lac = look.lacquer; dispatchEvent(new CustomEvent('nv:look'));
}
function pickShape(name) {
  look.shape = name; write(); play.swish(0.5, 0.1); if (!world.on) return;
  big.shape(name, still ? 0.01 : 0.8); minis.forEach((m, i) => gsap.delayedCall(still ? 0 : 0.1 + i * 0.03, () => m.n.shape(look.shape, 0.7))); whirl(1);
}
function pickLac(name, from) {
  look.lacquer = name; write(); const v = LOOKS[name], i = cells.findIndex((c) => c.dataset.lac === name); play.tone(294 + i * 33, { a: 0.02, d: 0.9, v: 0.04 }); if (!world.on) return;
  if (minis[i] && !still) { minis[i].v += 15; minis[i].dip = 1; }
  const go = () => { queued = null; scene.flood(v.pool, { from, seconds: 1.4 }); big.recoat(v.finish, v.colour, { seconds: still ? 0.6 : 1.3, gold: 1 }); if (!still) spin.v += 3; };
  if (scene.wave) { queued = go; scene.wave.tween.timeScale(3.2); if (big.wet) big.wet.s = Math.min(big.wet.s, 0.4 + big.wet.t * 0.2); } else go(); // tapped again halfway: hurry the first one home
}
form.addEventListener('change', (e) => { if (e.target.name === 'shape') pickShape(e.target.value); else if (e.target.name === 'lacquer') { const r = e.target.parentElement.getBoundingClientRect(); pickLac(e.target.value, [r.left + r.width / 2, r.top + r.height / 2]); } });
form.addEventListener('submit', (e) => e.preventDefault());

// the nail follows the finger one to one, then carries on by itself and always comes to rest facing you
const spin = { a: 0, v: 0, goal: 0, free: false, held: false, x: 0, t: 0 };
const whirl = (n) => { if (still) return; spin.free = false; spin.goal = (Math.round(spin.a / TAU) + n) * TAU; spin.v += 5 * n; };
pad.addEventListener('pointerdown', (e) => { if (!world.on || e.button) return; pad.setPointerCapture(e.pointerId); Object.assign(spin, { held: true, free: false, v: 0, x: e.clientX, t: e.timeStamp }); });
pad.addEventListener('pointermove', (e) => { if (!spin.held) return; const dt = Math.max(4, e.timeStamp - spin.t) / 1000, d = (e.clientX - spin.x) / (home.len * 0.22); spin.a += d; spin.v = mix(spin.v, clamp(d / dt, -24, 24), 0.5); spin.x = e.clientX; spin.t = e.timeStamp; });
const drop = (e) => { if (!spin.held) return; spin.held = false; if (e.timeStamp - spin.t > 90 || still) spin.v = 0; spin.free = true; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, drop);
function physics(dt) {
  if (spin.held) return;
  if (spin.free) { spin.v *= Math.exp(-dt * 0.95); spin.a += spin.v * dt; if (Math.abs(spin.v) < 3.4) { spin.free = false; spin.goal = Math.round((spin.a + spin.v * 0.55) / TAU) * TAU; } return; }
  for (let i = 0; i < 3; i++) { const h = dt / 3; spin.v += ((spin.goal - spin.a) * 19 - spin.v * 7.4) * h; spin.a += spin.v * h; }
}

write();
scene = world.scene({
  name: 'yours', el, lacquer: LOOKS[look.lacquer].pool,
  setup(s) {
    tilt = new T.Group(); turn = new T.Group(); tilt.add(turn); s.group.add(tilt);
    const v = LOOKS[look.lacquer]; big = s.nail({ shape: look.shape, lines: 2, finish: v.finish, colour: v.colour, gold: 1 }); turn.add(big); big.cast = 1;
    minis = cells.map((c) => { const l = LOOKS[c.dataset.lac], n = s.nail({ shape: look.shape, finish: l.finish, colour: l.colour, light: true }); n.cast = 0; n.rotation.order = 'ZYX'; return { n, a: 0, v: 0, lift: 0, dip: 0 }; });
  },
  resize() {
    const top = el.getBoundingClientRect().top; home = place(spot, top); home.port = world.view.w < 900; home.len = Math.min(home.h * 0.94, home.w * (home.port ? 0.98 : 1.35));
    at = cells.map((c) => place($('i', c), top));
  },
  words(s) { const on = s.enter > 0.45; if (on && !started) { started = true; gsap.to(act, { in: 1, duration: still ? 0.01 : 1.5, ease: 'power3.out' }); if (!still) { spin.v = 3; spin.goal = TAU; } } s.quiet(on ? calm : null, 0.85); },
  update(s, dt, t) {
    physics(dt); if (queued && !s.wave) queued();
    const top = el.getBoundingClientRect().top, u = world.unit(0), k = still ? 0 : 1, Lb = big.u.uL.value, fit = Math.pow(LEN / Lb, Lb > LEN ? 1 : 0.5);
    const S = (home.len * u / LEN) * fit, c = world.at(home.x, home.y + top + (1 - act.in) * home.h * 0.5, 0);
    tilt.position.set(c.x, c.y + Math.sin(t * 0.8) * 0.045 * k, 0.2); tilt.scale.setScalar(S);
    tilt.rotation.set(Math.PI / 2 + 0.12 + Math.sin(t * 0.6) * 0.06 * k - world.light.y * 0.08, 0, -0.1 + Math.sin(t * 0.4) * 0.03 * k + clamp(spin.v * -0.006, -0.12, 0.12));
    const a = spin.a + Math.sin(t * 0.47) * 0.2 * k + world.light.x * 0.14 * (spin.held ? 0 : 1) + (1 - act.in) * -2.4 * k; big.rotation.set(-Math.PI / 2, a, 0);
    big.band = Math.sin(t * 0.55) * 0.3 - world.light.x * 0.4 - Math.sin(a) * 0.5;
    minis.forEach((m, i) => { // the swatches are small nails in the shape you chose. the chosen one stands up
      const p = at[i], on = cells[i].dataset.lac === look.lacquer; m.lift += ((on ? 1 : 0) + (m.hot ? 0.4 : 0) - m.lift) * (1 - Math.exp(-dt * 11)); m.dip *= Math.exp(-dt * 7); const goal = Math.round(m.a / TAU) * TAU; m.v += (-(Math.abs(m.v) > 5 ? 0 : m.a - goal) * 40 - m.v * 4) * dt; m.a += m.v * dt;
      const q = clamp(act.in * 1.7 - i * 0.07), r = 1 - (1 - q) ** 3, o = world.at(p.x, p.y + top - m.lift * p.h * 0.08 + m.dip * 8 + (1 - r) * 90, 0.3); m.n.visible = r > 0.001; m.n.position.copy(o);
      m.n.rotation.set(0.16 + m.dip * 0.5 + Math.sin(t * 0.7 + i) * 0.05 * k, m.a + (1 - r) * 2.5 * k + Math.sin(t * 0.55 + i * 0.7) * 0.22 * k, 0); m.n.scale.setScalar(((p.h * world.unit(0.3)) / LEN) * mix(0.9, 1.08, m.lift) * Math.pow(LEN / m.n.u.uL.value, 0.75)); m.n.band = Math.sin(t * 0.6 + i) * 0.25;
    });
  },
});
if (fine) cells.forEach((c, i) => { c.addEventListener('pointerenter', () => { if (minis[i]) { minis[i].hot = true; minis[i].v += 4; } }); c.addEventListener('pointerleave', () => { if (minis[i]) minis[i].hot = false; }); });
