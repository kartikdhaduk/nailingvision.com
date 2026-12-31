// One nail as a surface: near-parallel side walls, a real C-curve across, an apex a third of the way up, a hair-thin cuticle edge,
// a free edge you can see the thickness of, and a hollow underside. Every shape shares one grid, so any shape can blend into any other on the GPU.
import * as T from '../vendor/three/three.module.min.js'
const mix = (a, b, t) => a + (b - a) * t, sat = (v) => Math.min(1, Math.max(0, v)), ease = (v) => v * v * (3 - 2 * v)
// L length (a nail is 2 wide along its curve, about 1.68 seen from the front) · hip where the parallel sides end · a, b the convex run-in to the point (1 - x^a)^b
// or, for blunt shapes, taper to a flat end with tip height and pow squareness · cut depth of the cuticle curve · arch lengthwise
export const SHAPES = {
  square: { L: 3.0, taper: .02, bite: 1.4, hip: .3, tip: .09, pow: 9, cut: .5, arch: .05 }, squoval: { L: 3.15, taper: .05, bite: 1.6, hip: .4, tip: .34, pow: 3.2, cut: .5, arch: .05 },
  oval: { L: 3.5, hip: .40, a: 2.3, b: .52, cut: .58, arch: .046 }, almond: { L: 4.05, hip: .36, a: 1.95, b: .57, cut: .60, arch: .040 },
  coffin: { L: 4.1, taper: .44, bite: 1.16, hip: .38, tip: .08, pow: 10, cut: .52, arch: .038 }, stiletto: { L: 4.7, hip: .30, a: 1.45, b: .74, cut: .54, arch: .032 },
  natural: { L: 2.5, taper: .05, bite: 1.5, hip: .4, tip: .5, pow: 2.2, cut: .5, arch: .05, thin: .5 },
}
const y0a = (S, au) => S.cut * (1 - Math.max(0, 1 - au ** 2.35) ** (1 / 2.35))
const R0 = 1.0, R1 = .94, round = (d) => { const s = sat(d); return Math.sqrt(1 - (1 - s) ** 2) }
export const lengthOf = (name) => SHAPES[name].L
/** The point on the outer (side 1) or inner (side 0) skin. u -1..1 across, v 0..1 from cuticle to tip. lift floats it above the skin. */
export function surface(S, u, v, side = 1, lift = 0, out = []) {
  const au = Math.abs(u), f = v >= 1 ? 1 : sat((y0a(S, au) + v * (S.L - y0a(S, au))) / S.L), x = sat((f - S.hip) / (1 - S.hip)), w = (1 - .07 * (1 - sat(f / .34)) ** 2) * (S.a ? Math.max(1e-4, 1 - x ** S.a) ** S.b : 1 - S.taper * x ** S.bite);
  const y0 = y0a(S, au), y1 = S.a ? S.L : S.L - S.tip * (1 - Math.max(0, 1 - au ** S.pow) ** (1 / S.pow)), y = mix(y0, y1, v)
  const R = mix(R0, R1, ease(sat(y / S.L))), a = u * w / R, back = 1 - sat(y / S.L)
  const thick = (S.thin ?? 1) * ((.115 + .10 * Math.exp(-(((y / S.L - .38) / .27) ** 2))) * (1 - .36 * au * au))
  const h = side ? thick * round((1 - au) * w / .06) * round((y - y0) / .42) ** 1.15 * round((y1 - y) / .035) + lift : lift
  const k = y - S.L * .40, z = -S.arch * k * k - .10 * back ** 3, slope = -2 * S.arch * k, sl = Math.hypot(1, slope)
  const r = R + h; out[0] = r * Math.sin(a); out[1] = y - S.L / 2 - slope / sl * h * Math.cos(a); out[2] = r * Math.cos(a) - R * .62 + z; out[3] = u * w; out[4] = y
  return out
}
const SP = 3, q = (v) => Math.round(Math.min(1, Math.max(-1, v)) * 32767)
const grids = new Map(), made = new Map()
export function grid(res) {
  if (grids.has(res)) return grids.get(res)
  const [NU, NV] = res, n = (NU + 1) * (NV + 1), idx = [], uvs = new Float32Array(n * 2 * 3)
  for (let s = 0; s < 2; s++) for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = s * n + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c) }
  for (let s = 0; s < 2; s++) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const k = (s * n + j * (NU + 1) + i) * 3; uvs[k] = Math.sin((i / NU - .5) * Math.PI); uvs[k + 1] = .5 - .5 * Math.cos(Math.PI * j / NV); uvs[k + 2] = s }
  const g = { index: new T.BufferAttribute(new Uint32Array(idx), 1), uvs: new T.BufferAttribute(uvs, 3) }; grids.set(res, g); return g
}
export const FINE = [84, 132], LIGHT = [44, 64]
/** Buffers for one shape: position (w = distance across the skin) and normal (w = distance along it). Made once, shared by every nail. */
export function shapeBuffers(name, res) {
  const key = name + res; if (made.has(key)) return made.get(key)
  const S = SHAPES[name], [NU, NV] = res, n = (NU + 1) * (NV + 1), pos = new Int16Array(n * 8), nor = new Int16Array(n * 8), p = [], a = [], b = [], c = [], d = [], E = .004
  const at = (s, t, side, o) => surface(S, Math.sin(s * Math.PI / 2), .5 - .5 * Math.cos(Math.PI * t), side, 0, o)
  for (let side = 1; side >= 0; side--) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const s = i / NU * 2 - 1, t = j / NV, k = ((side ? 0 : n) + j * (NU + 1) + i) * 4, si = Math.min(1 - E, Math.max(-1 + E, s)), ti = Math.min(1 - E, Math.max(E, t))
    at(s, t, side, p); at(si + E, ti, side, a); at(si - E, ti, side, b); at(si, ti + E, side, c); at(si, ti - E, side, d)
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = (Math.hypot(nx, ny, nz) || 1) * (side ? 1 : -1)
    pos[k] = q(p[0] / SP); pos[k + 1] = q(p[1] / SP); pos[k + 2] = q(p[2] / SP); pos[k + 3] = q(p[3] / SP); nor[k] = q(nx / l); nor[k + 1] = q(ny / l); nor[k + 2] = q(nz / l); nor[k + 3] = q(p[4] / 5)
  }
  const g = { pos: new T.BufferAttribute(pos, 4, true), nor: new T.BufferAttribute(nor, 4, true) }; made.set(key, g); return g
}
export const SCALE = SP
