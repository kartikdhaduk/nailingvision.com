// One nail, taken apart (after version 8). On a dark stage the nail opens into its six layers, side by side in perspective, and a fine line names each one. Then it closes again.
// The stage sticks (css) and the page's own scroll drives it, so there is no inner scroller. With reduced motion, or without WebGL, the six stand in a plain grid.
import { $, $$, world, clamp, mix, ramp, still, place } from './base.js';
import { play } from './sound.js';
const el = $('#layers'), pin = $('[data-pin]', el), room = $('[data-room]', el), calm = $('[data-names]', el), items = $$('[data-track] li', el), spots = $$('[data-layer]', el), LEN = world.lengthOf('almond'), BARE = world.lengthOf('natural'), N = 5, CHORD = [147, 220, 294, 370, 440, 587];
let L, box, wide, len, sep, rise, on = -2;
/** the layer being read: rests on each one, then glides to the next */
const focus = (q) => { const v = clamp((q - 0.15) / 0.7) * 6 - 0.5, c = clamp(v, 0, N), i = Math.min(N - 1, Math.floor(c)); return i + ramp(c - i, 0.28, 0.72); };
/** 1 closed, 0 fully apart */
const closed = (q) => Math.max(1 - ramp(q, 0.015, 0.15), ramp(q, 0.88, 0.98));
world.scene({
  name: 'layers', el, lacquer: 'ink',
  setup(s) {
    const o = { shape: 'almond', lines: 2 };
    L = [s.nail({ shape: 'natural', colour: 'blush', paint: 0, bare: 0.3 }), s.nail({ shape: 'natural', colour: 'smoke', clear: 0.1 }), s.nail({ ...o, colour: 'milk', clear: 0.34 }), s.nail({ ...o, colour: 'oxblood' }), s.nail({ ...o, mark: true }), s.nail({ ...o, colour: 'smoke', clear: 0.06 })];
    L.forEach((n, i) => { n.rotation.order = 'YXZ'; n.renderOrder = i === 0 || i === 3 ? 0 : 60 + i; });
  },
  resize() {
    const top = pin.getBoundingClientRect().top, head = place($('h2', el), top), r = place(room, top), from = Math.max(r.top, head.top + head.h + (world.view.h < 520 ? -30 : 4)); box = { h: r.top + r.h - from, y: (from + r.top + r.h) / 2 }; wide = world.view.w >= 768; const W = world.view.w;
    len = Math.min(box.h * (wide ? 0.84 : 0.86), W * (wide ? 0.4 : 1.02)); sep = wide ? Math.min(W * 0.135, 210) : Math.min(W * 0.27, len * 0.3); rise = wide ? box.h * 0.035 : 10;
  },
  words(s) {
    s.quiet([calm], 0.8); if (still || !world.on) return; const f = focus(s.q), c = closed(s.q), near = Math.round(f), now = c > 0.2 ? (s.q < 0.5 ? -1 : 6) : Math.abs(f - near) < 0.34 ? near : -3;
    if (now === on) return; const was = on; on = now; items.forEach((li, i) => li.classList.toggle('is-on', i === on)); el.classList.toggle('is-open', c <= 0.2); el.classList.toggle('is-closed', on === 6);
    if (was > -2 || was === -3) { if (on >= 0 && on < 6) play.tone(CHORD[on], { a: 0.4, d: 2.4, v: 0.045 }); else if (on === 6) CHORD.forEach((n, i) => play.tone(n, { a: 0.5 + i * 0.08, d: 3.2, v: 0.024 })); }
  },
  update(s, dt, t) {
    const k = still ? 0 : 1, u = world.unit(0), W = world.view.w, f = focus(s.q), j = still ? 0 : closed(s.q), top = still ? 0 : pin.getBoundingClientRect().top;
    L.forEach((n, i) => {
      let x, y, z = 0, size = len, near = 1;
      if (still) { const r = spots[i].getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; size = Math.min(r.height * 0.96, r.width * 1.5); n.visible = r.top < world.view.h && r.bottom > 0; } else {
        const from = i - (wide ? 2.5 : f), sx = W / 2 + from * sep, sy = box.y + top - from * rise + Math.sin(t * 0.7 + i * 0.8) * 5; near = 1 - Math.min(1, Math.abs(i - f));
        x = mix(sx, W / 2, j); y = mix(sy, box.y + top, j); z = (from * 0.42 + near * 0.35) * (1 - j); n.visible = j > 0 || (x > -len * 0.4 && x < W + len * 0.4);
        const a = items[i].style; a.setProperty('--x', `${x.toFixed(1)}px`); a.setProperty('--y', `${(y - top + size * (i < 2 ? 0.17 : i === 4 ? 0.35 : 0.3)).toFixed(1)}px`);
      }
      if (!n.visible) return; const S = (size * u) / LEN, p = world.at(x, y, z), sink = ramp(j, 0.6, 0.96);
      if (i === 0) n.visible = j < 0.96; else if (i !== 3 && i !== 4) n.melt = sink; // closed: the clear coats turn invisible and your own nail sits behind the colour
      n.scale.setScalar(S * (i === 0 ? 1 - 0.14 * j : 1)); n.rotation.set(0.1 + Math.sin(t * 0.5) * 0.03 * k, (still ? 0.6 : mix(1.04, 0.24, j)) + world.light.x * 0.12 + Math.sin(t * 0.42) * 0.05 * k, mix(-0.04, -0.08, j));
      n.position.set(p.x, p.y - (i < 2 ? ((LEN - BARE) / 2) * S * (still ? 0 : 1) : 0), z + (i === 0 ? -0.5 * S : i * 0.012) * j);
      n.dim = still ? 1 : mix(mix(0.62, 1.08, near), 1, j); n.cast = i === 3 ? 1 : (i === 4 ? 0.2 : 0.5) * (1 - j);
    });
  },
});
