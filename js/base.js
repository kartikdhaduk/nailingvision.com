// Small helpers shared by every section. gsap is a global (js/vendor), loaded before the modules.
import Lenis from './vendor/lenis.js';
export { world } from './world/index.js';
export const gsap = window.gsap;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches, coarse = matchMedia('(pointer: coarse)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** a rectangle, measured from the top of its section: { x, y } is the middle */
export const place = (el, top) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top - top }; };
gsap.ticker.lagSmoothing(0);
// a mouse gets a softer scroll. touch keeps its own
export const lenis = still || coarse ? null : new Lenis({ lerp: 0.12, anchors: false });
if (lenis) gsap.ticker.add((t) => lenis.raf(t * 1000));
export function goTo(el) {
  const y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  if (lenis) lenis.scrollTo(y, { duration: 1.3, force: true, easing: (t) => 1 - (1 - t) ** 4 }); else scrollTo({ top: y, behavior: still ? 'instant' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'), el = a && $(a.getAttribute('href')); if (!el || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); goTo(el); history.replaceState(null, '', a.getAttribute('href')); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
});
