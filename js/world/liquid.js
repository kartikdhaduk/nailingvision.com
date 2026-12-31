// The liquid lacquer behind everything: a folded, slowly moving sheet of wet polish lit by the studio.
// GLSL `liquid(vec2 screen)` gives its finished light at a point of the screen; nails use the same function to melt into it.
import * as T from '../vendor/three/three.module.min.js'
import { STUDIO, shared } from './studio.js'
const v4 = (n) => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0))
export const liquidUniforms = {
  uA: { value: new T.Color() }, uAd: { value: new T.Color() }, uB: { value: new T.Color() }, uBd: { value: new T.Color() }, uShine: { value: new T.Vector2(0, 0) },
  uFlow: { value: 0 }, uFrom: { value: new T.Vector3(0, 0, 0) }, uDrift: { value: new T.Vector2() }, uCalm: { value: .62 }, uFold: { value: 1 }, uSlope: { value: .30 }, uWarm: { value: new T.Vector3(.7, -.6, .8) }, uRing: { value: v4(3) },
  uQuiet: { value: v4(2) }, uQuietK: { value: new T.Vector2() }, uStir: { value: v4(4) }, uStirV: { value: v4(4) }, uShade: { value: v4(6) }, uShadeV: { value: v4(6) },
}
export const LIQUID = /* glsl */`
uniform vec3 uA, uAd, uB, uBd, uFrom; uniform vec2 uDrift, uShine; uniform vec3 uWarm; uniform vec4 uRing[3]; uniform float uSlope, uFlow, uCalm, uFold; uniform vec2 uQuietK; uniform vec4 uQuiet[2], uStir[4], uStirV[4], uShade[6], uShadeV[6];
// folds: a warped sine field with its exact slope, so one evaluation gives height and normal
vec3 folds(vec2 p, float t){
  mat2 J = mat2(1.); float f = .58, a = .80, ph = 0.;
  for (int i = 0; i < 4; i++) {
    float s1 = f * p.y + t * (.21 + ph * .03) + ph, s2 = f * 1.13 * p.x - t * (.17 + ph * .02) + ph * 1.7;
    mat2 M = mat2(1., a * f * 1.13 * cos(s2), a * f * cos(s1), 1.); p += a * vec2(sin(s1), sin(s2)); J = M * J; f *= 1.47; a *= .52; ph += 1.9;
  }
  float u = p.x * 1.9 + p.y * 1.15, v = p.y * .9 - p.x * .5, su = sin(u), cu = cos(u);
  // folds are sharper at the crest than in the valley, the way thick liquid piles up
  float k = 1. / (1.45 - su), hh = k * .9 - .62; vec2 gr = vec2(1.9, 1.15) * (cu * k * k * .9) * .62 + vec2(-.5, .9) * cos(v) * .34;
  return vec3(gr * J, clamp(hh * 1.1 + .3 * sin(v), -1.2, 1.4));
}
// where the new lacquer has reached: below 0 it has arrived, with a raised wet lip at the front
float front(vec2 s, vec2 w){ float n = sin(s.x * 3.1 + w.x * .7 + uT * .35) * .06 + sin(s.x * 7.3 - uT * .5 + s.y * 2.) * .022 + sin(s.y * 5. + s.x * 1.3) * .02;
  float d = uFrom.z > .5 ? length(s - uFrom.xy) - uFlow * (length(uPx / min(uPx.x, uPx.y) + abs(uFrom.xy)) + .25) + .1 : (s.y * min(uPx.x, uPx.y) / uPx.y * .5 + .5) * 1.16 - uFlow * 1.36 + .1; return d + n * (uFrom.z > .5 ? smoothstep(0., .3, uFlow) : 1.); }
vec4 liquidAt(vec2 s, out float fr){ // s: -1..1 on the short side
  vec2 p = s * 1.55 + uDrift; float near = 0.;
  for (int i = 0; i < 4; i++) { vec2 d = s - uStir[i].xy; float w = uStir[i].z * exp(-dot(d, d) / uStir[i].w); p -= uStirV[i].xy * w; p += vec2(-d.y, d.x) * w * uStirV[i].z; near += w; }
  vec3 h = folds(p, uT * uCalm); vec2 g = h.xy * uFold * uSlope; float z = h.z;
  vec2 e = vec2(.012, 0.); fr = 10.; float lip = 0., ring = 0.;
  // rings spreading from a touch
  for (int i = 0; i < 3; i++) { if (uRing[i].w <= 0.) continue; vec2 d = s - uRing[i].xy; float l = length(d), x = l - uRing[i].z * 1.15, k = uRing[i].w * exp(-x * x * 26.) / (1. + l * 1.1); g += d / max(l, .02) * sin(x * 21.) * k * .62; ring += k; }
  if (uFlow > 0. && uFlow < 1.) { fr = front(s, p); float w = .075; if (abs(fr) < .4) { vec2 df = vec2(front(s + e.xy, p) - fr, front(s + e.yx, p) - fr) / e.x; lip = exp(-pow(fr / w + .8, 2.)); g += df * (fr / w + .8) * lip * .85; } }
  else fr = uFlow >= 1. ? -1. : 1.;
  float q = 0.; for (int i = 0; i < 2; i++) { if (uQuietK[i] <= 0.) continue; vec2 b = max(abs(s - uQuiet[i].xy) - uQuiet[i].zw, 0.); q = max(q, uQuietK[i] * exp(-dot(b, b) * 7.)); }
  float m = smoothstep(.006, -.006, fr); vec3 body = mix(uA, uB, m), deep = mix(uAd, uBd, m); float shine = mix(uShine.x, uShine.y, m);
  float light = smoothstep(.35, .60, dot(body, vec3(.2126, .7152, .0722))) * (1. - shine); deep = mix(deep, body * body, .55 * light); // pale lacquers glow: light goes in and comes back out
  vec3 P = vec3(s * 3.2, -4.5), V = normalize(vec3(0., 0., 12.) - P), n = normalize(vec3(-g * (1. - q * .55), 1.)), r = reflect(-V, n);
  float nv = max(dot(n, V), 0.), F = schlick(nv, .045);
  vec3 fall = soft(P, n); fall = fall / (1. + fall * .55); vec3 lit = fall * 1.25 + uRoom * .05, c = mix(deep, body * 1.12, smoothstep(-.75, .95, z) * .86 + .14 * nv) * (lit + .10) * 1.30; c += body * vec3(.40, .15, .20) * pow(max(0., 1. - length(s - uWarm.xy) / 1.9), 2.) * uWarm.z; // one warm lamp somewhere in the room
  if (light > 0.) { float up = (uPx.y / min(uPx.x, uPx.y) - s.y) * min(uPx.x, uPx.y) * .5 / uDpr; c = mix(c, body * (.80 + .20 * smoothstep(-.8, .7, z)), light * mix(.62, .90, max(smoothstep(150., 50., up), q))); } // calmer and brighter still behind the menu and behind text
  float sh = 0.; for (int i = 0; i < 6; i++) { if (uShade[i].w <= 0.) continue; vec2 d = s - uShade[i].xy + g * .10, ax = uShadeV[i].xy; float k = clamp(dot(d, ax), -uShade[i].z, uShade[i].z), l = length(d - ax * k); sh = max(sh, uShade[i].w * smoothstep(uShadeV[i].z * 2.3, uShadeV[i].z * .25, l)); }
  c *= 1. - sh * mix(.62, .22, light);
  // at rest the sheen is long and soft, so the nails keep the brightest light; the moving lip of a new coat stays crisp
  float wet = min(1., lip * 1.4 + ring * .8); vec3 b = boxes(P, r, .045 + q * .12) * .30 + boxes(P, r, .17) * .42; if (wet > .004) b = mix(b, boxes(P, r, .008) * .9, wet); b *= mix(vec3(1.), body / max(max(body.r, max(body.g, body.b)), .02), .38); vec3 spec = b * F * mix(1., 9., shine) * mix(vec3(1.), body * 1.15 + .1, shine) + mix(room(r) * F * 1.5, room(r) * body * 1.3, shine);
  c = c * (1. - shine * .85) + spec * (1. - q * .85) * (1. - sh * .5);
  c *= 1. - .30 * shine * smoothstep(150., 50., (uPx.y / min(uPx.x, uPx.y) - s.y) * min(uPx.x, uPx.y) * .5 / uDpr);
  c *= 1. - q * .30 * (1. - light); c += body * lip * .10;
  return vec4(c, 1.);
}
vec2 screenAt(){ return (gl_FragCoord.xy * 2. - uPx) / min(uPx.x, uPx.y); }
`
export function makeLiquid() {
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const vertexShader = 'uniform float uZ; void main(){ gl_Position = vec4(position.xy, uZ, 1.); }'
  const back = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...shared, ...liquidUniforms, uZ: { value: .99999 } }, vertexShader, depthWrite: false, fragmentShader: STUDIO + LIQUID + 'void main(){ float f; gl_FragColor = vec4(develop(liquidAt(screenAt(), f).rgb), 1.); }' }))
  back.frustumCulled = false; back.renderOrder = 50
  // the same liquid poured over the top of everything, for the menu and for hand-overs
  const own = { uB: { value: new T.Color() }, uBd: { value: new T.Color() }, uFlow: { value: 0 }, uFrom: { value: new T.Vector3(0, 0, 0) }, uShine: { value: new T.Vector2() }, uShade: { value: v4(6) }, uQuietK: { value: new T.Vector2() } }
  const cover = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...shared, ...liquidUniforms, ...own, uZ: { value: 0 } }, vertexShader, transparent: true, depthTest: false, depthWrite: false, fragmentShader: STUDIO + LIQUID + 'void main(){ float f; vec2 s = screenAt(); if (uFlow < 1. && front(s, s * 1.55 + uDrift) > .12) discard; vec3 c = liquidAt(s, f).rgb; gl_FragColor = vec4(develop(c), smoothstep(.006, -.006, f)); }' }))
  cover.frustumCulled = false; cover.renderOrder = 900; cover.visible = false
  return { back, cover }
}
