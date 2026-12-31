// The world: one canvas, one clock, one camera, behind the whole page. Sections register scenes; see README.md.
import * as T from '../vendor/three/three.module.min.js'
import { moveLights, shared } from './studio.js'
import { liquidUniforms as L, makeLiquid } from './liquid.js'
import { Nail, FINISHES, SHAPES } from './nail.js'
import { lengthOf } from './nail-shape.js'
import { Photo } from './photo.js'
import { DepthText } from './depth-text.js'
import { LACQUERS, lacquer } from './colours.js'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), Q = new URLSearchParams(location.search)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, FOV = 30, FAR = 12, TAN = Math.tan(FOV * Math.PI / 360)
const root = document.documentElement, ruler = document.createElement('i'); ruler.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:100svh'
const V3 = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), scenes = [], watchers = new Set()

export const world = {
  T, still, coarse: touch, on: false, time: 0, speed: 0, view: { w: 1, h: 1, H: 1 }, pointer: { x: 0, y: 0, vx: 0, vy: 0, down: false, energy: 0, seen: false }, light: { sweep: 0, x: 0, y: 0, power: 1 },
  /** camera for this frame. Reset to home before scenes update, so a scene only sets what it needs */
  cam: { x: 0, y: 0, z: FAR, tx: 0, ty: 0, tz: 0, roll: 0 }, cover: 0,
  /** light: is the lacquer behind the top of the page a light one */
  tone: { light: false, lum: 0 },
  /** world units per css pixel at depth z, seen from home */
  unit: (z = 0) => 2 * (FAR - z) * TAN / world.view.H,
  /** the world point behind a css pixel of the screen, at depth z, seen from home */
  at: (x, y, z = 0, out = new T.Vector3()) => { const s = world.unit(z); return out.set((x - world.view.w / 2) * s, (world.view.H / 2 - y) * s, z) },
  lengthOf, lacquer, LACQUERS, FINISHES, SHAPES: Object.keys(SHAPES).filter((s) => s !== 'natural'), scenes,
  /** resolves when the first frame is on screen */
  ready: null,
  scene(def) { const s = new Scene(def); scenes.push(s); scenes.sort((a, b) => a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1); if (started) { s.build(); measure() } return s },
  /** Pour a lacquer over the whole page (menu, hand-overs). pour('plum', 1) covers, pour('plum', 0) drains away. from: [x, y] in css pixels */
  pour(name, to = 1, { seconds = 1.1, from } = {}) { const l = lacquer(name), u = liquid.cover.material.uniforms; if (to) { u.uB.value.copy(l.body); u.uBd.value.copy(l.deep); u.uFrom.value.copy(from ? toShort(from, 1) : V3.set(0, 0, 0)) } gsap.killTweensOf(world, 'cover'); return gsap.to(world, { cover: to, duration: still ? .3 : seconds, ease: to ? 'power2.inOut' : 'power3.inOut' }) },
  /** Touch the liquid: a ring spreads from a css pixel of the screen. strength 0..1 */
  touch: (x, y, strength = 1) => { if (still || !world.on) return; const p = toShort([x, y], 0); rings[ringAt = (ringAt + 1) % 3] = { x: p.x, y: p.y, t: 0, k: strength } },
  /** the scene that owns the screen now */
  current: () => scenes.filter((s) => s.enter > .5).at(-1) ?? scenes[0],
  watch(f) { watchers.add(f); return () => watchers.delete(f) },
}
const rings = [null, null, null]; let ringAt = 0
const toShort = ([x, y], z) => { const m = Math.min(world.view.w, world.view.H); return new T.Vector3((x * 2 - world.view.w) / m, (world.view.H - y * 2) / m, z) }

class Scene {
  constructor(def) { Object.assign(this, { name: '', lacquer: 'aubergine', shine: 0, drift: .25 }, def); this.group = new T.Group(); this.group.visible = false; this.photos = []; this.texts = []; this.nails = []; this.p = this.q = this.enter = this.leave = 0; this.live = false; this.mixing = null; this.quietBox = null }
  build() { this.setup?.(this); this.built = true; stage.add(this.group) }
  nail(o) { const n = new Nail(o); this.nails.push(n); this.group.add(n); n.cast = o?.clear != null || o?.mark ? 0 : 1; return n }
  photo(img, o) { const p = new Photo(img, o); this.photos.push(p); this.group.add(p); return p }
  text(el, z = 0) { const t = new DepthText(el, z); this.texts.push(t); this.group.add(t); return t }
  /** two lacquers and how far the second has flowed over the first, worked out by this scene from its own progress */
  flow(a, b, f, { from } = {}) { this.mixing = { a, b, f, from } }
  /** change this scene's lacquer now, as a wave from a point of the screen */
  flood(name, { from, seconds = 1.5 } = {}) {
    if (name === this.lacquer && !this.wave) return; const w = this.wave; if (w) { w.tween.kill(); this.lacquer = w.b }
    const n = this.wave = { a: this.lacquer, b: name, f: 0, from }; n.tween = gsap.to(n, { f: 1, duration: still ? .5 : seconds, ease: 'power2.inOut', onComplete: () => { if (this.wave === n) { this.lacquer = name; this.wave = null } } })
  }
  /** calm the liquid behind text: pass one or two elements (or null). Eases in and out */
  quiet(el, k = 1) { this.quietBox = el ? { els: [el].flat(), k } : null }
  get mix() { return this.mixing ?? this.wave ?? { a: this.lacquer, b: this.lacquer, f: 0 } }
}

let renderer, stage, camera, liquid, started = false, frames = 0
const stir = { i: 0, t: 0, slots: Array.from({ length: 4 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, k: 0, s: 0 })) }

export function measure() {
  const w = root.clientWidth, h = ruler.offsetHeight || innerHeight, V = world.view, H = canvas.offsetHeight || innerHeight
  const wide = w !== V.w; if (wide || h !== V.h || H !== V.H) { V.w = w; V.h = h; V.H = H; if (renderer) resize() }
  const y = scrollY; for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.height = r.height; if (s.built) s.resize?.(s) }
  scenes.forEach((s) => s.texts.forEach((t) => t.layout(world)))
}
function resize() { renderer.setPixelRatio(quality.ratio); renderer.setSize(world.view.w, world.view.H, false); renderer.getDrawingBufferSize(shared.uPx.value); shared.uDpr.value = quality.ratio; camera.aspect = world.view.w / world.view.H; camera.updateProjectionMatrix() }

// Start sharp, step down only when frames are really slow, and only if stepping down helps
// (a big retina window starts lower: past about 3.4 million pixels the eye gains nothing and the gpu pays for all of them)
const sharp = Math.min(devicePixelRatio || 1, 2, Math.max(1.25, Math.sqrt(3.4e6 / (innerWidth * innerHeight)))), steps = Q.has('q') ? [+Q.get('q')] : [sharp, 1.6, 1.25].filter((v, i) => !i || v < sharp - .1)
const quality = world.quality = { step: 0, ratio: steps[0], ms: 16, n: 0, sum: 0, settle: 40, before: 0, locked: steps.length < 2, bad: 0, get level() { return this.step } }
function judge(ms) {
  if (ms > 250 || document.hidden) return; if ((quality.settle -= Math.max(1, ms / 16)) > 0) return; quality.sum += ms; if (++quality.n < 45 && quality.sum < 1400) return; const avg = quality.ms = quality.sum / quality.n; quality.n = quality.sum = 0
  if (quality.before) { if (avg > quality.before * .88 && avg < 40) { quality.step--; quality.locked = true; quality.ratio = steps[quality.step]; resize() } quality.before = 0; quality.settle = 30; return } // no faster: the browser is holding the frame rate (low power mode), so keep the sharper picture
  if (avg > 21.5 && quality.step < steps.length - 1 && !quality.locked) { quality.before = avg; quality.step++; quality.ratio = steps[quality.step]; quality.settle = 20; resize() }
  quality.bad = avg > 45 && quality.step >= steps.length - 1 ? quality.bad + 1 : 0; if (quality.bad > 3 && !Q.has('q')) stop()
}
function stop() { gsap.ticker.remove(tick); world.on = false; root.classList.remove('gl', 'gl-on'); root.classList.add('no-gl'); plain(); dispatchEvent(new Event('nv:still')) }

const canvas = document.createElement('canvas'); canvas.className = 'world'; canvas.setAttribute('aria-hidden', 'true')
function pointers() {
  const p = world.pointer; let lx = 0, ly = 0, lt = 0
  const move = (x, y, fresh) => { const t = performance.now(), dt = Math.max(8, t - lt), nx = x / world.view.w * 2 - 1, ny = 1 - y / world.view.h * 2; if (!fresh && lt && dt < 160) { p.vx = (x - lx) / dt; p.vy = (ly - y) / dt; p.energy = Math.min(1.6, p.energy + Math.hypot(p.vx, p.vy) * .16); drag(x, y) } lx = x; ly = y; lt = t; p.x = nx; p.y = ny; p.px = x; p.py = y; p.seen = true }
  const drag = (x, y) => { if (still) return; const c = toShort([x, y], 0), now = performance.now(); if (now - stir.t > 130) { stir.i = (stir.i + 1) % 4; stir.t = now; Object.assign(stir.slots[stir.i], { x: c.x, y: c.y, vx: 0, vy: 0, k: 0 }) } const s = stir.slots[stir.i]; s.x += (c.x - s.x) * .35; s.y += (c.y - s.y) * .35; s.vx = clamp(s.vx * .8 + p.vx * .16, -.42, .42); s.vy = clamp(s.vy * .8 + p.vy * .16, -.42, .42); s.hot = 1 }
  addEventListener('pointermove', (e) => e.pointerType !== 'touch' && move(e.clientX, e.clientY), { passive: true }); addEventListener('pointerdown', (e) => { p.down = true; if (e.pointerType !== 'touch') move(e.clientX, e.clientY) }, { passive: true }); addEventListener('pointerup', (e) => { p.down = false; if (e.pointerType !== 'touch') world.touch(e.clientX, e.clientY, .8) }, { passive: true })
  let tap = null // iOS sends no click for a tap on plain content, so a tap is read from the touches
  addEventListener('touchend', (e) => { const c = e.changedTouches[0]; if (tap && performance.now() - tap.t < 300 && Math.hypot(c.clientX - tap.x, c.clientY - tap.y) < 10) world.touch(c.clientX, c.clientY, .9); tap = null }, { passive: true })
  addEventListener('touchstart', (e) => { const c = e.touches[0]; tap = e.touches.length > 1 ? null : { x: c.clientX, y: c.clientY, t: performance.now() }; p.down = true; move(e.touches[0].clientX, e.touches[0].clientY, true) }, { passive: true }); addEventListener('touchmove', (e) => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true }); for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { p.down = false }, { passive: true })
}

/** where every scene stands. The text of a scene (words) needs only this, so it also runs without WebGL */
function progress(y, dt) {
  const V = world.view; for (const s of scenes) {
    const top = s.top - y; s.enter = clamp(1 - top / V.h); s.leave = clamp(1 - (top + s.height) / V.h); s.p = clamp(-top / Math.max(1, s.height - V.h)); s.q = Math.abs(s.p - s.q) > .6 ? s.p : damp(s.q, s.p, touch ? 14 : 10, dt)
    s.live = s.enter > 0 && s.leave < 1; if (s.live) s.words?.(s)
  }
}
let plainOn = false
function plain() { if (plainOn) return; plainOn = true; measure(); let last = performance.now(); gsap.ticker.add(() => { const n = performance.now(); progress(scrollY, Math.min(.05, (n - last) / 1000)); last = n }) }

/** Is the liquid behind the top of the screen light or dark? html.on-light follows it, and nv:tone tells you */
let behind = ''; const glow = new T.Color()
const lum = (c) => c.r * .2126 + c.g * .7152 + c.b * .0722
function tone() { const f = L.uFrom.value.z > .5 ? L.uFlow.value > .6 : L.uFlow.value > .84, l = lum((f ? L.uB : L.uA).value), on = l > .42 && !(f ? L.uShine.value.y : L.uShine.value.x); world.tone.lum = l; const h = (on ? glow.copy((f ? L.uB : L.uA).value).multiplyScalar(.86) : (f ? L.uBd : L.uAd).value).getHexString(); if (h !== behind) { behind = h; root.style.setProperty('--behind', '#' + h) } if (on === world.tone.light) return; world.tone.light = on; root.classList.toggle('on-light', on); dispatchEvent(new CustomEvent('nv:tone', { detail: { light: on } })) }

const same = { a: null, b: null, room: new T.Color() }; let lastY = 0, lastMs = 0, calmDrift = 0
function tick() {
  const ms = performance.now(); let dt = Math.min(.05, (ms - lastMs) / 1000 || .016); if (lastMs) judge(ms - lastMs); lastMs = ms; if (document.hidden) return
  const V = world.view, P = world.pointer, slow = still ? .35 : 1; world.time += dt * slow; const t = world.time
  const y = scrollY, sp = (y - lastY) / V.h / dt; lastY = y; world.speed = damp(world.speed, clamp(sp, -6, 6), 9, dt); world.scroll = y
  // lights lead the finger and travel with the page
  P.energy *= Math.exp(-dt * 1.6); P.vx *= Math.exp(-dt * 6); P.vy *= Math.exp(-dt * 6); const idle = P.seen ? 1 : 0
  world.light.x = damp(world.light.x, idle ? P.x : Math.sin(t * .4) * .5, 3.2, dt); world.light.y = damp(world.light.y, idle ? P.y : Math.cos(t * .33) * .4, 3.2, dt); world.light.power = 1
  world.light.sweep = damp(world.light.sweep, Math.sin(y / V.h * 1.15) * .55 * slow + Math.sin(t * .31) * .30, 5, dt)
  const c = world.cam; c.x = world.light.x * .32 * slow; c.y = world.light.y * .2 * slow; c.z = FAR; c.tx = c.ty = c.tz = c.roll = 0
  let cur = null, prev = null
  progress(y, dt); for (const s of scenes) if (s.enter > 0) { if (cur) prev = cur; cur = s }
  for (const s of scenes) { if (s.live !== s.was) { s.was = s.live; s.live ? s.onEnter?.(s) : s.onLeave?.(s) } s.group.visible = s.live; if (s.live) s.update?.(s, dt, t); if (s.live) { for (const n of s.nails) n.tick(dt); for (const f of s.photos) f.place(world) } if (s.photos.length && s.top - y < V.h * 3 && s.top + s.height > y - V.h * 3) for (const f of s.photos) f.load() }
  // the liquid: scroll carries one scene's lacquer over the last; inside a scene, its own wave
  if (cur) { const m = prev && cur.enter < 1 ? { a: prev.mix.f > .5 ? prev.mix.b : prev.mix.a, b: cur.mix.f > .5 && cur.mix.b || cur.mix.a, f: cur.enter } : cur.mix, a = lacquer(m.a), b = lacquer(m.b), sh = (n) => n === 'chrome' ? .8 : 0
    L.uA.value.copy(a.body); L.uAd.value.copy(a.deep); L.uB.value.copy(b.body); L.uBd.value.copy(b.deep); L.uShine.value.set(sh(a.name), sh(b.name)); L.uFlow.value = m.f <= .0005 ? 0 : m.f >= .9995 ? 1 : m.f; L.uFrom.value.copy(m.from ? toShort(m.from, 1) : V3.set(0, 0, 0))
    same.room.copy(a.body).lerp(b.body, m.f); shared.uRoom.value.lerp(same.room, 1 - Math.exp(-dt * 7)); if (frames < 2) shared.uRoom.value.copy(same.room)
    const qb = cur.quietBox; for (let i = 0; i < 2; i++) { const el = qb?.els[i], k = i ? 'y' : 'x'; L.uQuietK.value[k] = damp(L.uQuietK.value[k], el ? qb.k : 0, 6, dt); if (el) { const r = el.getBoundingClientRect(), o = toShort([r.left + r.width / 2, r.top + r.height / 2], 0), m2 = Math.min(V.w, V.H); L.uQuiet.value[i].set(o.x, o.y, r.width / m2, r.height / m2) } } }
  if (cur) tone()
  calmDrift = damp(calmDrift, y / V.h, 12, dt); L.uWarm.value.set(Math.sin(t * .13 + y / V.h * .9) * .9 + world.light.x * .3, Math.cos(t * .11 + y / V.h * .7) * V.H / Math.min(V.w, V.H) * .7, .55); L.uDrift.value.set(calmDrift * .07 + world.light.x * .05, -calmDrift * .30 * (still ? .3 : 1) + world.light.y * .04)
  stir.slots.forEach((s, i) => { s.k = damp(s.k, s.hot ? 1 : 0, s.hot ? 14 : 1.7, dt); if (performance.now() - stir.t > 120 || i !== stir.i) s.hot = 0; L.uStir.value[i].set(s.x, s.y, s.k, .13); L.uStirV.value[i].set(s.vx * 1.5, s.vy * 1.5, (s.vx - s.vy) * .5, 0) })
  rings.forEach((r, i) => { const u = L.uRing.value[i]; if (!r) return; r.t += dt; const k = r.k * Math.exp(-r.t * 1.15) * Math.min(1, r.t * 9); if (k < .008) { rings[i] = null; u.w = 0 } else u.set(r.x, r.y, r.t, k) })
  camera.position.set(c.x, c.y, c.z); camera.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); camera.lookAt(c.tx, c.ty, c.tz); camera.updateMatrixWorld()
  shade(); moveLights(t, world.light)
  const cv = liquid.cover; cv.visible = world.cover > .001; if (cv.visible) cv.material.uniforms.uFlow.value = world.cover > .999 ? 1 : world.cover; liquid.back.visible = world.cover < .999
  for (const f of watchers) f(dt, t); if (frames > 2 && !scenes.some((s) => s.live)) return // version 10: paper covers the canvas, so the graphics chip rests
  renderer.render(stage, camera); frames++
}
// soft shadows of the nearest nails on the liquid
function shade() {
  let i = 0; const m = Math.min(world.view.w, world.view.H), hx = world.view.w / m, hy = world.view.H / m
  for (const s of scenes) if (s.live) for (const n of s.nails) { if (i > 5 || !n.cast || !n.visible || n.melt > .98) continue; const l = n.u.uL.value; n.updateWorldMatrix(true, false); A.set(0, -l / 2, 0).applyMatrix4(n.matrixWorld).project(camera); B.set(0, l / 2, 0).applyMatrix4(n.matrixWorld).project(camera)
    const ax = A.x * hx, ay = A.y * hy, bx = B.x * hx, by = B.y * hy, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || .001, w = V3.setFromMatrixScale(n.matrixWorld).x * .9 / world.unit(0) / world.view.H * hy * 2, k = clamp(1 - n.melt) * n.cast * clamp(1.6 - w * .5)
    L.uShade.value[i].set((ax + bx) / 2 + .10, (ay + by) / 2 - .15, Math.max(0, len / 2 - w * .75), k); L.uShadeV.value[i].set(dx / len, dy / len, w, 0); i++ }
  for (; i < 6; i++) L.uShade.value[i].w = 0
}

function listen() { let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (touch && innerWidth === w && Math.abs(innerHeight - h) < 160) return; w = innerWidth; h = innerHeight; measure() }); new ResizeObserver(() => measure()).observe(document.body); document.fonts?.ready.then(measure) }

/** Called once by js/start.js after the page's sections have registered their scenes. */
export async function start() {
  root.append(ruler); document.body.prepend(canvas)
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }) } catch { canvas.remove(); root.classList.add('no-gl'); plain(); listen(); return false }
  renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.setClearColor('#1a0b20'); renderer.debug.onShaderError = (gl, p, v, f) => console.error('shader', gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f))
  stage = new T.Scene(); camera = new T.PerspectiveCamera(FOV, 1, .05, 90); liquid = makeLiquid(); stage.add(liquid.back, liquid.cover)
  Photo.upload = (t) => renderer.initTexture(t); root.classList.add('gl'); measure(); started = true; for (const s of scenes) s.build(); measure(); lastY = scrollY; for (const s of scenes) { const top = s.top - scrollY; s.p = s.q = clamp(-top / Math.max(1, s.height - world.view.h)) }
  shared.uRoom.value.copy(lacquer(scenes[0]?.lacquer ?? 'aubergine').body); pointers()
  await renderer.compileAsync(stage, camera).catch(() => {})
  world.on = true; lastMs = 0; tick(); gsap.ticker.add(tick); requestAnimationFrame(() => root.classList.add('gl-on'))
  listen()
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('gl-on', 'gl') }); canvas.addEventListener('webglcontextrestored', () => root.classList.add('gl', 'gl-on'))
  world.info = () => ({ ratio: quality.ratio, ms: quality.ms, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs.length }); return true
}
let done; world.ready = new Promise((r) => { done = r }); world.boot = () => start().then((v) => { done(v); return v })
if (Q.has('debug')) window.world = world