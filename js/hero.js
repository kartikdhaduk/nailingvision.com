// The opening: five nails rise out of pale silk and are painted one after another. They lean from the pointer, change coats while you look, and float away as you scroll.
import { $, world, gsap, clamp, mix, still } from './base.js';
const el = $('#top'), text = $('[data-hero-text]'), LEN = world.lengthOf('almond');
// x and y in nail lengths from the middle nail, turn in radians, z towards you
const HAND = [
  { finish: 'glaze', colour: 'glaze', size: 0.8, x: -2, y: -0.25, turn: 0.3, z: -0.5, yaw: -0.3, gold: 1 }, { finish: 'cateye', colour: 'violet', size: 0.94, x: -1, y: -0.05, turn: 0.14, z: 0, yaw: -0.15 },
  { finish: 'gloss', colour: 'oxblood', size: 1.04, x: 0, y: 0.05, turn: 0, z: 0.5, yaw: 0, gold: 1 },
  { finish: 'gloss', colour: 'indigo', size: 0.94, x: 1, y: -0.05, turn: -0.14, z: 0, yaw: 0.15 }, { finish: 'chrome', colour: 'chrome', size: 0.8, x: 2, y: -0.25, turn: -0.3, z: -0.5, yaw: 0.3 },
];
const COATS = [[3, 'gloss', 'rose'], [1, 'gloss', 'smoke'], [4, 'cateye', 'indigo'], [0, 'gloss', 'red'], [2, 'gloss', 'indigo', 1], [3, 'chrome', 'chrome'], [1, 'cateye', 'violet'], [4, 'gloss', 'butter'], [0, 'glaze', 'glaze', 1], [2, 'gloss', 'oxblood', 1], [3, 'gloss', 'indigo'], [4, 'chrome', 'chrome']];
const intro = { paint: [0, 0, 0, 0, 0], fan: 0 }, sway = HAND.map((_, i) => ({ a: 0, b: 0, c: 0, va: 0, vb: 0, vc: 0, s: i * 1.7 }));
let hand, home, coat = 0, wait = 4;
world.scene({
  name: 'hero', el, lacquer: 'silk',
  setup(s) {
    hand = HAND.map((h) => { const n = s.nail({ shape: 'almond', finish: h.finish, colour: h.colour, paint: 0, lines: 2 }); n.rotation.order = 'ZYX'; return n; });
    world.ready.then((ok) => {
      if (!ok) return; const gild = () => HAND.forEach((h, i) => h.gold && gsap.to(hand[i], { gold: 1, duration: 0.9, ease: 'power1.inOut' }));
      if (scrollY > innerHeight * 0.5) { intro.paint.fill(1); intro.fan = 1; gild(); return; }
      const t = gsap.timeline(); t.to(intro, { fan: 1, duration: still ? 0.01 : 1.8, ease: 'expo.out' }, 0); [2, 1, 3, 0, 4].forEach((i, k) => t.to(intro.paint, { [i]: 1, duration: 1.15, ease: 'power2.inOut' }, 0.15 + k * 0.14)); t.add(gild, 1.5);
    });
  },
  resize(s) {
    const { w, h } = world.view, top = s.el.getBoundingClientRect().top, low = text.getBoundingClientRect().top - top, port = w / h < 1, high = 84, room = Math.max(120, low - high);
    const len = port ? Math.min(room * 0.8, w * 0.62) : Math.min(room * 0.84, w * 0.3); home = { x: w / 2, y: high + room * (port ? 0.5 : 0.49), len, step: port ? 0.45 : Math.min(0.6, (w * 0.4) / len / 2.0) };
  },
  update(s, dt, t) {
    const P = world.pointer, u = world.unit(0), top = -s.leave * world.view.h, k = still ? 0 : 1, go = s.leave;
    if (!still && go < 0.1 && intro.paint[4] >= 1 && (wait -= dt) < 0) { const [i, f, c, g = 0] = COATS[coat++ % COATS.length]; hand[i].recoat(f, c, { seconds: 1.6, gold: g }); wait = 3.2; }
    hand.forEach((n, i) => {
      const h = HAND[i], q = sway[i], x = home.x + h.x * home.len * home.step * mix(0.5, 1, intro.fan) * (1 + go * 0.35), y = home.y - h.y * home.len + top * (0.75 + Math.abs(h.x) * 0.14 + (i % 2) * 0.1) + (1 - intro.fan) * home.len * 0.5, p = world.at(x, y, h.z);
      if (!still) { // a finger passing near a nail sets it swinging, and it settles by itself
        const d = P.x - (x / world.view.w * 2 - 1), hit = Math.exp(-d * d * 9);
        q.va += P.vx * hit * dt * 24; q.vb += -P.vy * hit * dt * 20 + world.speed * dt * 0.3; q.vc += (P.vx * 0.6 - world.speed * 0.02) * hit * dt * 12;
        q.va += (-q.a * 24 - q.va * 3.4) * dt; q.vb += (-q.b * 24 - q.vb * 3.4) * dt; q.vc += (-q.c * 30 - q.vc * 3.8) * dt; q.a = clamp(q.a + q.va * dt, -1, 1); q.b = clamp(q.b + q.vb * dt, -0.8, 0.8); q.c = clamp(q.c + q.vc * dt, -0.5, 0.5);
      }
      n.position.set(p.x, p.y + Math.sin(t * 0.8 + q.s) * 0.05 * k, h.z + Math.sin(t * 0.6 + q.s * 2) * 0.07 * k);
      n.rotation.set(0.15 + q.b + Math.sin(t * 0.62 + q.s) * 0.06 * k - (1 - intro.fan) * 0.7 - go * 0.9 * k, h.yaw + q.a + Math.sin(t * 0.5 + q.s * 1.4) * 0.14 * k + world.light.x * 0.16 + go * h.x * 0.5 * k, h.turn * mix(0.4, 1, intro.fan) + q.c);
      n.scale.setScalar((home.len * u / LEN) * h.size); n.paint = intro.paint[i]; n.band = Math.sin(t * 0.55 + 1) * 0.22 - world.light.x * 0.45 + world.light.y * 0.3 - go * 1.4;
    });
  },
});
