import { $, $$, world, lenis, still, fine, clamp } from './base.js';
import './hero.js'; import './layers.js'; import './yours.js'; import './footer.js?v=3'; import { set } from './book.js?v=3';
import { play } from './sound.js';
const root = document.documentElement;
// the words paint first. the nails follow, so a slow phone never waits on an empty page
const boot = () => world.boot(); document.visibilityState === 'visible' ? requestAnimationFrame(() => setTimeout(boot, 60)) : setTimeout(boot, 60);

// the glass menu darkens over the ink
const nav = $('[data-nav]'), dark = $$('[data-dark]'), tint = () => nav.classList.toggle('is-dark', dark.some((d) => { const r = d.getBoundingClientRect(); return r.top < 46 && r.bottom > 46; })); addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); tint();

// things arrive once, quietly
if (!still) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-in], .strip li, .menu__list li, h2').forEach((e) => { if (!e.closest('dialog') && e.getBoundingClientRect().top > innerHeight * 0.9) { e.classList.add('will-in'); io.observe(e); } });
  $$('.strip li, .menu__list li').forEach((e) => e.style.setProperty('--d', `${Math.min(6, [...e.parentElement.children].indexOf(e)) * 70}ms`));
  const win = $('[data-window]'), frame = () => { const p = clamp((innerHeight - win.getBoundingClientRect().top) / (innerHeight * 0.7)), q = 1 - p * p * (3 - 2 * p); win.style.setProperty('--w', `${q * 10}%`); win.style.setProperty('--wr', `${q * 160}px`); }; addEventListener('scroll', frame, { passive: true }); frame();
}

// the strip: swipe it, drag it, or let the page's own scroll carry it along. pictures shift a little inside their frames
const strip = $('[data-strip]'), pics = $$('.strip__pic img', strip); let near = false, last = scrollY, held = null, moved = 0, v = 0, raf = 0;
const shift = () => { raf = 0; if (still) return; const w = innerWidth; for (const p of pics) { const r = p.parentElement.getBoundingClientRect(); if (r.right > -80 && r.left < w + 80) p.style.setProperty('--x', `${((r.left + r.width / 2) / w - 0.5) * -7}%`); } }, soon = () => { raf ||= requestAnimationFrame(shift); };
new IntersectionObserver((e) => { near = e[0].isIntersecting; last = scrollY; soon(); }).observe(strip); strip.addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
addEventListener('scroll', () => { const d = scrollY - last; last = scrollY; if (near && !still && !held && fine) strip.scrollLeft += d * 0.45; }, { passive: true });
if (fine) {
  strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; held = { x: e.clientX, t: e.timeStamp }; moved = 0; v = 0; });
  addEventListener('pointermove', (e) => { if (!held) return; const d = e.clientX - held.x; moved += Math.abs(d); if (moved > 5) strip.classList.add('is-held'); strip.scrollLeft -= d; v = d / Math.max(4, e.timeStamp - held.t); held = { x: e.clientX, t: e.timeStamp }; });
  const drop = (e) => { if (!held) return; if (e.timeStamp - held.t > 80 || still) v = 0; held = null; strip.classList.remove('is-held'); let t0 = performance.now(); const glide = (t) => { const dt = t - t0; t0 = t; if (held || Math.abs(v) < 0.02) return; strip.scrollLeft -= v * dt; v *= Math.exp(-dt / 380); requestAnimationFrame(glide); }; requestAnimationFrame(glide); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
}

// one set up close
const view = $('[data-view]'), big = $('[data-view-img]'), name = $('[data-view-name]'), all = $('[data-all]'), hold = () => { const on = view.open || all.open; root.classList.toggle('is-held', on); on ? lenis?.stop() : lenis?.start(); }; let at = 0;
const SETS = $$('[data-set]', strip).map((b) => { const i = $('img', b); return [$('.strip__name', b).textContent, i.getAttribute('src'), i.alt]; });
const show = (i) => { at = (i + SETS.length) % SETS.length; const [n, full, alt] = SETS[at]; big.src = full; big.alt = alt || n; name.textContent = n; if (!still) { big.style.animation = 'none'; void big.offsetWidth; big.style.animation = ''; } };
const look = (i) => { show(i); view.showModal(); hold(); play.tone(440, { a: 0.03, d: 1, v: 0.035 }); };
strip.addEventListener('click', (e) => { const c = e.target.closest('[data-set]'); if (c && moved < 6) look(+c.dataset.set); moved = 0; });
view.addEventListener('close', hold);
// every set, in a box that scrolls. a photo in it opens up close, and closing that comes back here
if (SETS.length > 6) {
  const grid = $('[data-all-grid]'); $('[data-more]').hidden = false; $('[data-all-open]').textContent = `Show all ${SETS.length} works`;
  $('[data-all-open]').addEventListener('click', () => { if (!grid.children.length) grid.append(...$$('[data-set]', strip).map((b) => { const li = document.createElement('li'), c = b.cloneNode(true), i = $('img', c); i.loading = 'lazy'; i.removeAttribute('style'); li.append(c); return li; })); all.showModal(); all.scrollTop = 0; hold(); });
  grid.addEventListener('click', (e) => { const c = e.target.closest('[data-set]'); if (c) look(+c.dataset.set); });
}
all.addEventListener('close', hold); $('[data-all-close]').addEventListener('click', () => all.close()); all.addEventListener('click', (e) => { if (e.target !== all) return; const r = all.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) all.close(); });
$('[data-prev]').addEventListener('click', () => show(at - 1)); $('[data-next]').addEventListener('click', () => show(at + 1)); $('[data-close]').addEventListener('click', () => view.close());
view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); }); view.addEventListener('click', (e) => { if (e.target === big || e.target === view) view.close(); });
// closed first, so the page can scroll again before the link travels
$('[data-view-ask]').addEventListener('click', () => { set('look', name.textContent.toLowerCase() || `photo ${at + 1} in My works`); view.close(); all.close(); root.classList.remove('is-held'); lenis?.start(); });

// the picture beside the prices follows the service being read
const shots = $$('[data-pic]'), rows = $$('[data-show]'); let on = shots[0];
const swap = (id) => { const n = shots.find((p) => p.dataset.pic === id); if (!n || n === on) return; shots.forEach((p) => p.classList.remove('was-on')); on.classList.replace('is-on', 'was-on'); void n.offsetWidth; n.classList.add('is-on'); on = n; };
rows.forEach((r) => { r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && swap(r.dataset.show)); r.addEventListener('focus', () => swap(r.dataset.show)); });

// the conversation arrives the way it did
const chat = $('[data-chat]'), typing = $('[data-typing]');
if (!still) {
  chat.classList.add('will-play'); const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  new IntersectionObserver(async (e, o) => {
    if (!e[0].isIntersecting) return; o.disconnect();
    for (const li of $$('li', chat)) {
      const her = li.classList.contains('msg--her');
      if (li.classList.contains('msg')) { typing.classList.toggle('is-her', her); typing.style.transform = `translateY(${li.offsetTop}px)`; typing.classList.add('is-on'); await nap(li.textContent.length > 60 ? 800 : 420); typing.classList.remove('is-on'); play.tone(her ? 587 : 440, { a: 0.01, d: 0.5, v: 0.03 }); }
      li.classList.add('is-in'); await nap(180);
    }
  }, { threshold: 0.25 }).observe(chat);
}
