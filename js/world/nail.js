// A lacquered nail. One geometry and one program for all of them; every finish, colour and coat is a uniform.
import * as T from '../vendor/three/three.module.min.js'
import { STUDIO, shared } from './studio.js'
import { LIQUID, liquidUniforms } from './liquid.js'
import { lacquer } from './colours.js'
import { FINE, LIGHT, SHAPES, SCALE, grid, shapeBuffers, lengthOf } from './nail-shape.js'
const FINISH = { gloss: [0, 0, 0, 0], chrome: [1, 0, 0, 0], pearl: [0, 1, 0, 0], cateye: [0, 0, 1, 0], glaze: [0, 0, 0, 1] }
export const FINISHES = Object.keys(FINISH)
const VERT = /* glsl */`
attribute vec4 p1, n1, p2, n2, p3, n3; attribute vec3 grid; uniform vec3 uW;
varying vec3 vP, vO; centroid varying vec3 vN; centroid varying vec4 vS; // vS: across, along (units), v 0..1, outer skin or not
void main(){
  vec4 p = p1 * uW.x + p2 * uW.y + p3 * uW.z, n = n1 * uW.x + n2 * uW.y + n3 * uW.z; vO = p.xyz * ${SCALE.toFixed(1)};
  vec4 w = modelMatrix * vec4(vO, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n.xyz; vS = vec4(p.w * ${SCALE.toFixed(1)}, n.w * 5., grid.y, grid.z);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const FRAG = STUDIO + LIQUID + /* glsl */`
uniform vec3 uBody, uDeep; uniform vec4 uFin; uniform vec2 uCat; uniform float uBlur, uLines, uL, uPaint, uGold, uMelt, uAlpha, uDim, uSeed, uMark, uBare, uOver; uniform vec3 uTone;
varying vec3 vP, vO; centroid varying vec3 vN; centroid varying vec4 vS;
// two lines drawn with a liner brush: x = f(y), thick in the middle of the stroke, fine at its ends. returns distance from the line's edge and how round it is there
vec2 stroke(vec2 q, float a, float b, vec4 c, float wide){ float k = (q.y - a) / (b - a), x = c.x + c.y * k + c.z * sin(k * 3.6 + c.w), s = c.y / (b - a) + c.z * 3.6 / (b - a) * cos(k * 3.6 + c.w);
  float w = wide * pow(max(sin(clamp(k, 0., 1.) * PI), 0.), .75), d = (q.x - x) / sqrt(1. + s * s); return vec2(k < 0. || k > 1. ? -1. : w - abs(d), k < 0. || k > 1. ? 0. : clamp(d / max(w, .001), -1., 1.)); }
void main(){
  bool under = vS.w > .5; if (under && (uMark > .5 || uBlur > 0.)) discard; vec3 V = normalize(cameraPosition - vP), n = normalize(vN); float face = dot(n, V); if (face < 0. && under) n = -n; else if (face < .03) n = normalize(n + V * (.03 - face)); // never let the rim look past its own edge
  vec2 q = vec2(vS.x, vS.y / uL * 3.6); // the drawing plane of the nail: same layout on every length
  float px = fwidth(q.x) + fwidth(q.y);
  // gel levels itself but never perfectly: a slow swell bends every reflection a little
  vec3 g = vec3(sin(vO.y * 2.1 + uSeed) + .6 * sin(vO.x * 3.3 + vO.y * 1.4 + uSeed * 2.), sin(vO.x * 2.6 + uSeed * 1.3) + .5 * sin(vO.y * 3.7 + uSeed), 0.) * .011;
  // the coat being painted: a bead of lacquer runs up from the cuticle, thick at its front
  float painted = 1., bead = 0., wetd = 0.;
  if (uPaint < 1.) { float f = uPaint * 1.34 - .14 + .10 * (1. - vS.x * vS.x) + .035 * sin(vS.x * 5. + uSeed * 3.) + .02 * sin(vS.x * 11. + uSeed), d = (f - vS.z) * uL; painted = smoothstep(-.006, .012, d); bead = painted * exp(-d * 5.5); wetd = bead; g.y += bead * 1.05 * (1. - smoothstep(0., .5, uPaint - .7)) - .16 * painted * sin(d * 9.) * exp(-d * 2.2); g.x += bead * vS.x * .35; }
  if (uOver > .5 && painted < .5) discard;
  mat3 mm = mat3(normalize(viewMatrix[0].xyz), vec3(0., 1., 0.), vec3(0., 0., 1.));
  n = normalize(n + g.x * vec3(1., 0., 0.) + g.y * vec3(0., 1., 0.));
  float nv = clamp(dot(n, V), 0., 1.), F = schlick(nv, .045); vec3 R = reflect(-V, n);
  vec3 irr = soft(vP, n) * 2.1 + uRoom * .10 + .035;
  if (under) irr *= .55;
  float chrome = uFin.x * painted, pearl = uFin.y * painted, cat = uFin.z * painted, glaze = uFin.w * painted, gloss = 1. - max(max(uFin.x, uFin.y), max(uFin.z, uFin.w));
  // lacquer: you look through more of it as the surface turns away, so it deepens
  vec3 body = mix(uDeep, uBody, pow(nv, 1.75)) , nude = mix(vec3(.42, .20, .19), vec3(.80, .56, .52), pow(nv, .8));
  nude = mix(nude, vec3(.86, .74, .72), smoothstep(.0, .9, vS.z) * .5);
  if (uBare > 0.) { // a natural nail: pink bed, a paler moon at the cuticle, a white free edge, fine ridges along it
    float moon = smoothstep(.07, -.05, length((q - vec2(0., .10)) * vec2(1., 1.12)) - .60), edge = smoothstep(-.03, .05, vS.y - uL + .40 - .20 * vS.x * vS.x); nude = mix(vec3(.62, .24, .22), vec3(.88, .50, .46), pow(nv, .8)); nude = mix(nude, vec3(.95, .72, .68), moon * .65); nude = mix(nude, vec3(.96, .90, .86), edge * .9); g.x += sin(vS.x * 70.) * .010; }
  vec3 c = mix(nude * (irr + .05), body * irr * 1.25 + body * .035, painted); vec3 satin = vec3(0.);
  if (uFin.y > 0.) { // pearl: white and fine face on; thin-film colour only where the surface turns away
    float w = nv * 1.7 + .10 * sin(vO.y * 1.3 + vO.x * 1.9 + uSeed); vec3 film = .5 + .5 * cos(6.2831 * (w * vec3(1., 1.07, 1.18) + vec3(.02, .30, .56))); float turn = pow(1. - nv, 1.15);
    vec3 pb = mix(vec3(.84, .76, .79), vec3(.965, .935, .925), pow(nv, .5)) * mix(vec3(1.), .62 + film * .72, .06 + .85 * turn);
    satin += boxes(vP, R, .085) * .06 * mix(vec3(1.), film * 1.3, .15 + .6 * turn) * pearl; c = mix(c, pb * (irr * 1.25 + .12) + (hash(floor(q * 130.)) - .5) * .025 * nv, pearl);
  }
  if (uFin.z > 0.) { // cat eye: iron dust under the gel, pulled into one bright band that slides as you look around it
    vec2 e = q * vec2(1., .9) - vec2(0., 1.75); vec3 tv = V - n * dot(V, n); e += vec2(tv.x, tv.y) * .22; float a = -.62, d = dot(e, vec2(sin(a), cos(a))) - uCat.x + .13 * e.x * e.x + .05 * sin(e.x * 3. + 1.);
    float band = exp(-pow(abs(d) / .088, 1.7)), halo = exp(-pow(d / .34, 2.)); vec2 cell = q * 95.; float s = hash(floor(cell) + uSeed), tw = pow(max(0., sin(s * 40. + dot(R, vec3(9., 7., 5.)) * 3.)), 6.);
    float dust = (.75 + .5 * noise(q * 60. + uSeed)) ; vec3 hot = mix(uBody * 2.2 + .05, vec3(1., .86, .94), band * .72);
    vec3 cc = mix(uDeep * .6, uBody, halo * .75) * (irr + .03) * .75 + hot * (band * 1.35 + halo * .17) * dust * (irr * .8 + .22) + vec3(1., .88, .96) * tw * (band * .9 + halo * .16) * step(.72, s) * (irr + .15); c = mix(c, cc, cat);
  }
  if (uFin.w > 0.) { // glaze: milky, half see-through, with a sugar sheen
    vec3 gb = mix(uDeep, uBody, pow(nv, .95)); gb = mix(gb, gb * gb * 1.15 + gb * .22, .55 * smoothstep(.75, .1, vS.z)); gb += vec3(.10, .055, .05) * smoothstep(.55, 1., vS.z) * nv; float moon = smoothstep(.10, -.10, length((q - vec2(0., .02)) * vec2(1., 1.05)) - .62); gb = mix(gb, gb * 1.12 + .05, moon * .5);
    satin += (boxes(vP, R, .10) * .075 + boxes(vP, R, .03) * .05) * glaze * vec3(1., .90, .93); c = mix(c, gb * (irr * 1.12 + .05), glaze);
  }
  vec3 dn = fwidth(n); float aa = smoothstep(.12, .75, length(dn)); float rough = mix(.05, .003, max(painted, uBare)) + min(.4, dot(dn, dn) * 1.6 + aa * .1); rough += uBlur * .13; vec3 bx = boxes(vP, R, rough), rm = room(R); bx *= 1. - aa * .7; if (uAlpha >= 1. && !under) satin += boxes(vP, R, .15) * .045 * painted * (.12 + uBody);
  if (uFin.x > 0.) { // liquid chrome: the reflection itself flows
    vec3 m = normalize(n + (.011) * vec3(sin(vO.y * 2.7 + uT * .5 + uSeed) + .6 * sin(vO.x * 5. - uT * .3), sin(vO.x * 3.1 - uT * .4) + .6 * sin(vO.y * 4.3 + uT * .35), 0.)); vec3 r = reflect(-V, m);
    float hz = r.x * .62 + r.y * .40 + .04 + .10 * sin(uT * .45 + uSeed) + .035 * sin(vO.y * 1.0 + uT * .5 + uSeed); // a mirror room: one dark floor, one crisp horizon, one bright wall that darkens towards the ceiling
    float sky = mix(1.08, .50, smoothstep(.0, .42, hz)); sky = mix(sky, .10, smoothstep(.42, 1.0, hz));
    float flr = mix(.010, .30, smoothstep(-.25, -1.05, hz));
    vec3 mc = boxes(vP, r, .012) * .12 + mix(flr * mix(vec3(1.), uRoom * 4. + .4, .35), sky * vec3(.97, .95, 1.), smoothstep(-.012, .012, hz));
    mc = mix(mc, vec3(.22, .20, .23), aa);
    c = mix(c, mc * vec3(.95, .92, .96) * (1. - .35 * pow(1. - nv, 3.)), chrome);
  }
  vec3 top = bx * min(F, .30) + rm * F * 1.3; c = c * (1. - F * .8) + (top + satin) * (1. - chrome * .8) * (under ? .35 : 1.);
  if (!under && uGold > 0.) { // gold, laid on the skin and just proud of it
    vec2 a = stroke(q, .30, 3.10, vec4(-.44, .56, .30, .2), .031 + uMark * .010), b = uLines > 1.5 ? stroke(q, .55, 2.75, vec4(-.20, .60, .27, .1), .015 + uMark * .011) : vec2(-1., 0.); vec2 bc = q - vec2(.30, .92); float bd = uLines > 1.5 ? .066 - length(bc) : -1.;
    vec2 s = a.x > b.x ? a : b; float k = smoothstep(-px * .7, px * .7, s.x) * step(q.y, .2 + uGold * 3.6), kb = smoothstep(-px * .7, px * .7, bd) * smoothstep(.8, 1., uGold), any = max(k, kb);
    float sh = max(smoothstep(.07, -.01, -s.x - .0), smoothstep(.09, 0., -bd) * smoothstep(.8, 1., uGold)) * step(q.y, .2 + uGold * 3.6); if (uMark < .5) c *= 1. - .34 * sh * (1. - any);
    if (any > 0.) { vec3 t = normalize(cross(vec3(0., 1., 0.), n)), u = cross(n, t); vec3 gn = kb > .5 ? normalize(n + (t * bc.x + u * bc.y) / .066 * 1.1) : normalize(n + t * s.y * .85 + u * .05 * sin(q.y * 23.)); vec3 r = reflect(-V, gn);
      float gz = r.y + .3 * r.x; vec3 gold = (boxes(vP, r, .05) * .14 + mix(.10, 1.0, smoothstep(-.10, .22, gz)) * mix(1., .30, smoothstep(.35, .7, gz)) + soft(vP, gn) * .6 + .04) * vec3(1.15, .80, .40); c = mix(c, gold, any); }
    if (uMark > .5) { if (any < .02) discard; gl_FragColor = vec4(develop(c * uDim) * any, any); return; }
  }
  c = c * uDim + uTone * pow(1. - nv, 2.5);
  if (uAlpha < 1.) { // a clear coat: nothing but its edges and its reflections
    float rim = pow(1. - nv, 3.), al = clamp(uAlpha + rim * .42, 0., 1.); vec3 cl = uBody * (irr * .9 + .08) * al + mix(top, vec3(dot(top, vec3(.33))), .6) * (under ? .5 : .85) + vec3(.9, .92, 1.) * rim * .16; cl = cl / (1. + cl * .55); cl *= uDim; al *= mix(.45, 1., min(1., uDim)); cl = develop(cl); float m = max(cl.r, max(cl.g, cl.b)); gl_FragColor = vec4(cl * (1. - uMelt), max(al, m * .9) * (1. - uMelt)); return;
  }
  if (uMelt > 0.) { float f; vec3 l = liquidAt(screenAt(), f).rgb; c = mix(c, l, uMelt); }
  gl_FragColor = vec4(develop(c), uBlur > 0. ? smoothstep(.0, uBlur, nv * nv * 1.15 - .02) * smoothstep(0., .16 * uBlur, vS.z) * smoothstep(1., 1. - .10 * uBlur, vS.z) : 1.);
}`
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
let seeds = 1
export class Nail extends T.Mesh {
  /** new Nail({ shape, finish, colour, light, clear, mark, paint, gold }) light: fewer triangles. clear: a see-through coat with this much body (0..1). mark: only the gold drawing. gold 0..1 draws the line, lines 1 or 2 (two adds the bead). bare: a natural nail. blur 0..1: out of focus, for a nail near the camera. */
  constructor({ shape = 'almond', finish = 'gloss', colour = 'oxblood', light = false, clear = null, mark = false, paint = 1, gold = 0, lines = 1, bare = 0, blur = 0 } = {}) {
    const res = light ? LIGHT : FINE, g = new T.BufferGeometry(), seed = (seeds++ * 1.913) % 6.28, l = lacquer(colour)
    const u = { ...shared, ...liquidUniforms, uBody: { value: l.body.clone() }, uDeep: { value: l.deep.clone() }, uFin: { value: new T.Vector4(...FINISH[finish]) }, uCat: { value: new T.Vector2() }, uL: { value: lengthOf(shape) }, uPaint: { value: paint }, uGold: { value: mark ? 1 : gold }, uMelt: { value: 0 }, uAlpha: { value: clear ?? 1 }, uDim: { value: 1 }, uSeed: { value: seed }, uMark: { value: mark ? 1 : 0 }, uBare: { value: bare }, uOver: { value: 0 }, uBlur: { value: blur }, uLines: { value: lines }, uTone: { value: new T.Color(0, 0, 0) }, uW: { value: new T.Vector3(1, 0, 0) } }
    const see = clear !== null || mark, out = blur > 0
    super(g, new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, forceSinglePass: true, transparent: see || out, depthWrite: (!see && !out) || mark, blending: see ? T.CustomBlending : T.NormalBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }))
    this.res = res; this.u = u; this.frustumCulled = false; this.now = shape; this.slot = [shape, shape, shape]; const G = grid(res); g.setIndex(G.index); g.setAttribute('grid', G.uvs); this.bind(0, shape); this.bind(1, shape); this.bind(2, shape)
    this.from = null; this.tint = null; this.look = null
  }
  bind(i, name) { const b = shapeBuffers(name, this.res); this.slot[i] = name; this.geometry.setAttribute('p' + (i + 1), b.pos); this.geometry.setAttribute('n' + (i + 1), b.nor) }
  /** Morph to a shape. Safe to call again halfway: it carries on from what is on screen. */
  shape(name, seconds = .9) {
    if (name === this.now) return this; const W = this.u.uW.value, w = [W.x, W.y, W.z]; let k = this.slot.findIndex((s, i) => s === name && w[i] > 0); if (k < 0) k = w.indexOf(Math.min(...w))
    if (w[k] <= .001) this.bind(k, name); this.now = name; this.from = { w, k, t: 0, s: seconds, L: this.u.uL.value, M: lengthOf(name) }; if (!seconds) this.tick(1); return this
  }
  /** Blend by hand between two shapes, for scroll: nail.between('oval', 'almond', .4) */
  between(a, b, t) { if (this.slot[0] !== a) this.bind(0, a); if (this.slot[1] !== b) this.bind(1, b); this.u.uW.value.set(1 - t, t, 0); this.u.uL.value = lengthOf(a) * (1 - t) + lengthOf(b) * t; this.now = t < .5 ? a : b; this.from = null; return this }
  colour(name, seconds = .6) { const l = lacquer(name); if (!seconds) { this.u.uBody.value.copy(l.body); this.u.uDeep.value.copy(l.deep); this.tint = null } else this.tint = { l, k: 4.5 / seconds }; return this }
  finish(name, seconds = .6) { const v = new T.Vector4(...FINISH[name]); if (!seconds) { this.u.uFin.value.copy(v); this.look = null } else this.look = { v, k: 4.5 / seconds }; return this }
  /** Paint a new coat over the one it wears, wet, from the cuticle up. Safe to call again halfway. gold: how much of the line it wears afterwards */
  recoat(finish, colour, { seconds = 1.3, gold = 0 } = {}) {
    this.dry(); const l = lacquer(colour); let c = this.coat
    if (!c) { const m = this.material, u = { ...this.u, uFin: { value: new T.Vector4() }, uBody: { value: new T.Color() }, uDeep: { value: new T.Color() }, uPaint: { value: 0 }, uGold: { value: 0 }, uOver: { value: 1 } }
      c = this.coat = new T.Mesh(this.geometry, new T.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, forceSinglePass: true, transparent: m.transparent, depthWrite: m.depthWrite, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 })); c.u = u; c.frustumCulled = false; this.add(c) }
    c.u.uFin.value.set(...FINISH[finish]); c.u.uBody.value.copy(l.body); c.u.uDeep.value.copy(l.deep); c.u.uPaint.value = 0; c.renderOrder = this.renderOrder + 1; c.visible = true; this.wet = { t: 0, s: seconds, gold }; return this
  }
  /** let the coat being painted finish now */
  dry() { if (!this.wet) return this; const c = this.coat.u; this.u.uFin.value.copy(c.uFin.value); this.u.uBody.value.copy(c.uBody.value); this.u.uDeep.value.copy(c.uDeep.value); this.tint = this.look = null; this.gold = 0; this.lay = this.wet.gold; this.coat.visible = false; this.wet = null; return this }
  set paint(v) { this.u.uPaint.value = v } get paint() { return this.u.uPaint.value }
  set gold(v) { this.u.uGold.value = v } get gold() { return this.u.uGold.value }
  set band(v) { this.u.uCat.value.x = v } get band() { return this.u.uCat.value.x }
  /** 0 the nail, 1 the liquid behind it: use it to dissolve a nail, or to become the next screen */
  set melt(v) { this.u.uMelt.value = v; if (this.see) this.visible = v < 1 } get melt() { return this.u.uMelt.value }
  set dim(v) { this.u.uDim.value = v } get dim() { return this.u.uDim.value }
  tick(dt) {
    const f = this.from; if (f) { f.t = Math.min(1, f.t + (f.s ? dt / f.s : 1)); const e = ease(f.t), w = f.w.map((v, i) => v * (1 - e) + (i === f.k ? e : 0)); this.u.uW.value.set(...w); this.u.uL.value = f.L + (f.M - f.L) * e; if (f.t >= 1) this.from = null }
    if (this.wet) { this.wet.t += dt / this.wet.s; const k = this.wet.t; this.coat.u.uPaint.value = Math.min(1, k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k >= 1) this.dry() } else if (this.lay > 0) { this.gold = Math.min(this.lay, this.gold + dt * 1.1); if (this.gold >= this.lay) this.lay = 0 }
    if (this.tint) { const e = 1 - Math.exp(-dt * this.tint.k); this.u.uBody.value.lerp(this.tint.l.body, e); this.u.uDeep.value.lerp(this.tint.l.deep, e) }
    if (this.look) this.u.uFin.value.lerp(this.look.v, 1 - Math.exp(-dt * this.look.k))
  }
}
export { SHAPES, lengthOf }
