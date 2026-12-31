// The studio: five softboxes standing at real places in the room. Every surface in the world (nails, liquid) reflects these same lights,
// worked out in the shader by following the reflected ray to each box. Because the boxes are near and moving, highlights travel.
import * as T from '../vendor/three/three.module.min.js'
const N = 5
export const shared = {
  uT: { value: 0 }, uLP: { value: Array.from({ length: N }, () => new T.Vector3()) }, uLX: { value: Array.from({ length: N }, () => new T.Vector3(1)) }, uLY: { value: Array.from({ length: N }, () => new T.Vector3(0, 1)) },
  uLC: { value: Array.from({ length: N }, () => new T.Color()) }, uLS: { value: Array.from({ length: N }, () => new T.Vector4()) },
  uRoom: { value: new T.Color('#3f1f43') }, uPx: { value: new T.Vector2(1, 1) }, uDpr: { value: 1 }, uAir: { value: 1 },
}
// where, half width, half height, edge softness, inner falloff, power, tint. The last one follows the finger.
const BOXES = [
  { at: [-5.2, 1.6, 6.4], w: .34, h: 5.4, soft: .05, fall: .1, power: 26, tint: '#fff6f2', orbit: [.75, .5], roll: .10 },
  { at: [6.4, 3.4, 5.2], w: 2.1, h: 3.1, soft: .14, fall: .75, power: 11, tint: '#ffeef0', orbit: [.55, .37], roll: -.12 },
  { at: [.6, 8.2, 2.6], w: 4.2, h: 1.1, soft: .12, fall: .4, power: 12, tint: '#ffffff', orbit: [.4, .61], roll: 0 },
  { at: [-7, -2.6, -2.2], w: 1.6, h: 5, soft: .3, fall: .3, power: 8, tint: '#ffc4b8', orbit: [.3, .43], roll: .2 },
  { at: [1.2, -3.4, 8], w: .75, h: 1.9, soft: .42, fall: .6, power: 6, tint: '#f6e8ff', orbit: [.9, .7], roll: .5 },
]
BOXES.forEach((b, i) => { shared.uLS.value[i].set(b.w, b.h, b.soft, b.fall); shared.uLC.value[i].set(b.tint).multiplyScalar(b.power) })
const P = new T.Vector3(), M = new T.Matrix4(), O = new T.Vector3(), U = new T.Vector3(0, 1, 0), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3()
/** light = { sweep, x, y, power }: sweep turns the whole rig (radians), x and y (-1..1) lead the small box, power dims or lifts everything */
export function moveLights(t, light) {
  shared.uT.value = t
  BOXES.forEach((b, i) => {
    P.set(b.at[0] + Math.sin(t * b.orbit[0] + i * 1.7) * .95, b.at[1] + Math.sin(t * b.orbit[1] + i * 2.3) * .8, b.at[2])
    if (i === 4) { P.x = light.x * 4.6 + Math.sin(t * .6) * .5; P.y = light.y * 3.8 + Math.cos(t * .5) * .4 } else { P.x += light.x * .9; P.y += light.y * .6 }
    const a = light.sweep * (i === 3 ? .3 : 1) + Math.sin(t * .23 + i) * .07, c = Math.cos(a), s = Math.sin(a), x = P.x * c + P.z * s; P.z = P.z * c - P.x * s; P.x = x
    M.lookAt(P, O, U); M.extractBasis(X, Y, Z); const r = b.roll + Math.sin(t * .19 + i * 2) * .08, rc = Math.cos(r), rs = Math.sin(r)
    shared.uLP.value[i].copy(P); shared.uLX.value[i].copy(X).multiplyScalar(rc).addScaledVector(Y, rs); shared.uLY.value[i].copy(Y).multiplyScalar(rc).addScaledVector(X, -rs)
    shared.uLC.value[i].set(b.tint).multiplyScalar(b.power * light.power)
  })
}
export const STUDIO = /* glsl */`
#define PI 3.14159265
uniform float uT, uDpr, uAir; uniform vec2 uPx; uniform vec3 uRoom;
uniform vec3 uLP[${N}], uLX[${N}], uLY[${N}], uLC[${N}]; uniform vec4 uLS[${N}]; const float uLR[5] = float[5](.9, .22, .3, .5, .95);
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
// what a mirror at p sees of the softboxes along r. rough widens the edge of each box the further away it is
vec3 boxes(vec3 p, vec3 r, float rough){
  vec3 c = vec3(0.);
  for (int i = 0; i < ${N}; i++) {
    vec3 X = uLX[i], Y = uLY[i], N = cross(X, Y), d = uLP[i] - p; float t = dot(d, N) / dot(r, N); if (t <= 0.) continue;
    vec3 q = r * t - d; vec2 a = vec2(dot(q, X), dot(q, Y)), h = uLS[i].xy; float b = uLS[i].z + rough * min(t, 30.), k = min(h.x, h.y) * uLR[i];
    float s = length(max(abs(a) - h + k, 0.)) - k + min(max(abs(a.x) - h.x, abs(a.y) - h.y) + k, 0.);
    float m = smoothstep(b, -b, s) * min(1., min(h.x, h.y) / b) * mix(.62, 1., smoothstep(0., -.6 * min(h.x, h.y), s));
    c += uLC[i] * m * mix(1., smoothstep(-1.15, 1.1, a.y / h.y), uLS[i].w);
  }
  return c;
}
// broad light falling on a matte surface at p
vec3 soft(vec3 p, vec3 n){
  vec3 c = vec3(0.);
  for (int i = 0; i < ${N}; i++) { vec3 d = uLP[i] - p; float l2 = dot(d, d), w = max(dot(n, d / sqrt(l2)) * .72 + .28, 0.); c += uLC[i] * (w * w * uLS[i].x * uLS[i].y / (l2 + 6.)); }
  return c * .26;
}
// the unlit room: dark below, the scene's lacquer glowing on the walls, a horizon for metals
vec3 room(vec3 r){ float h = r.y * .5 + .5; return uRoom * (.10 + .95 * pow(h, 2.2)) + (uRoom * .8 + .06) * exp(-pow((r.y - .12) * 3.6, 2.)) * .55; }
float schlick(float c, float f0){ return f0 + (1. - f0) * pow(1. - clamp(c, 0., 1.), 5.); }
// hue-keeping tone curve (Khronos neutral), then sRGB and a little noise against banding
vec3 develop(vec3 c){
  float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b));
  if (p > .74) { float q = 1. - .0676 / (p + .26 - .74); c *= q / p; c = mix(vec3(q), c, 1. / (.17 * (p - q) + 1.)); }
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(.41666)) - .055, step(.0031308, c));
  return c + (hash(gl_FragCoord.xy + fract(uT) * 61.) - .5) / 190.;
}
`
