// A photograph as a bending, glossy sheet. It sits exactly over its <img> in the page, bends with the speed of the scroll, and can open to the full screen.
import * as T from '../vendor/three/three.module.min.js'
import { STUDIO, shared } from './studio.js'
const mix = (a, b, t) => a + (b - a) * t, geo = new T.PlaneGeometry(1, 1, 28, 28), isolated = async (src) => { const b = await createImageBitmap(await (await fetch(src)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }), t = new T.Texture(b); t.flipY = false; t.needsUpdate = true; return t }, load = (src) => isolated(src).catch(() => new T.TextureLoader().loadAsync(src)) // decoded off the main thread
export class Photo extends T.Mesh {
  /** img: the <img>. options: z depth, bend how much it follows the scroll (1), focus [x, y] kept in view when cropping (0..1), zoom */
  constructor(img, { z = 0, bend = 1, focus = [.5, .5], zoom = 1 } = {}) {
    super(geo, new T.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { ...shared, uMap: { value: null }, uIn: { value: 0 }, uFit: { value: new T.Vector4(1, 1, 0, 0) }, uBend: { value: new T.Vector2() }, uSize: { value: new T.Vector2(1, 1) }, uOpen: { value: 0 }, uFade: { value: 1 }, uTouch: { value: new T.Vector3(.5, .5, 0) } },
      vertexShader: `uniform vec2 uBend, uSize; uniform float uT, uOpen; uniform vec3 uTouch; varying vec2 q; varying vec3 vP, vN;
        float lift(vec2 p){ float b = sin(p.x * 3.14159) * uBend.y * .55 + sin((p.y + p.x * .4) * 5. + uT * 1.1) * (.012 + abs(uBend.y) * .10) + sin(p.x * 7. - uT * 1.4 + p.y * 3.) * .006; float w = uOpen * (1. - uOpen) * 4.; b += w * .28 * sin(length(p - uTouch.xy) * 9. - uOpen * 9.); b += uTouch.z * .10 * exp(-dot(p - uTouch.xy, p - uTouch.xy) * 16.); return b; }
        void main(){ q = uv; float e = .01, z = lift(uv); vec3 p = position; p.z += z; p.y += sin(uv.x * 3.14159) * uBend.y * .10; vN = normalize(vec3(-(lift(uv + vec2(e, 0.)) - z) / e / uSize.x, -(lift(uv + vec2(0., e)) - z) / e / uSize.y, 1.)); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: STUDIO + `uniform sampler2D uMap; uniform vec4 uFit; uniform float uIn, uFade; varying vec2 q; varying vec3 vP, vN;
        void main(){ if (uIn <= 0.) discard; float f = q.y * 1.15 - uIn * 1.35 + .1 + (sin(q.x * 6. + uT * .4) * .05 + sin(q.x * 13. - uT * .3) * .018) * (1. - uIn), lip = uIn < 1. ? exp(-pow(f / .05 + .9, 2.)) : 0.; float a = uIn < 1. ? smoothstep(.004, -.004, f) : 1.; if (a < .01) discard;
        vec3 c = texture2D(uMap, (q - .5) * uFit.xy + uFit.zw + vec2(0., lip * .03)).rgb, V = normalize(cameraPosition - vP), n = normalize(vN + vec3(0., (f / .05 + .9) * lip * 1.2, 0.)); vec3 g = boxes(vP, reflect(-V, n), .02) * schlick(dot(n, V), .035) * .8; g = g / (1. + g); c = c + g * (1. - c * .6); gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., a * uFade); }` }))
    this.img = img; this.z = z; this.bend = bend; this.focus = focus; this.zoom = zoom; this.frustumCulled = false; this.renderOrder = 55; this.ready = false; this.full = 0; this.visible = false
  }
  load() { return this.job ??= load(this.img.currentSrc || this.img.src).then((t) => { t.colorSpace = T.NoColorSpace; t.anisotropy = 4; this.material.uniforms.uMap.value = t; Photo.upload?.(t); this.ready = true; this.img.dataset.gl = ''; return this }) }
  /** 0..1, the photograph is poured in from below */
  set pour(v) { this.material.uniforms.uIn.value = v } get pour() { return this.material.uniforms.uIn.value }
  /** open to the full screen from where it is: photo.expand(1), and back with 0. Drive it with a tween */
  expand(v) { this.full = v }
  /** called by the world each frame */
  place(world) {
    const r = this.img.getBoundingClientRect(), V = world.view; this.visible = this.ready && (this.full > 0 || (r.bottom > -80 && r.top < V.h + 80)); if (!this.visible) return
    const k = this.full, u = this.material.uniforms, x = mix(r.left, 0, k), y = mix(r.top, 0, k), w = mix(r.width, V.w, k), h = mix(r.height, V.h, k), z = mix(this.z, 2.4, Math.sin(k * Math.PI / 2)), s = world.unit(z)
    this.position.copy(world.at(x + w / 2, y + h / 2, z)); this.scale.set(w * s, h * s, 1); u.uSize.value.set(w * s, h * s); u.uOpen.value = k; this.renderOrder = k > 0 ? 800 : 55; this.material.depthTest = k === 0
    const t = u.uMap.value.image, ia = t.width / t.height, a = w / h, sx = (a > ia ? 1 : a / ia) / this.zoom, sy = (a > ia ? ia / a : 1) / this.zoom, fx = Math.min(1 - sx / 2, Math.max(sx / 2, this.focus[0])), fy = Math.min(1 - sy / 2, Math.max(sy / 2, 1 - this.focus[1])); u.uFit.value.set(sx, sy, fx, fy)
    u.uBend.value.y = world.still ? 0 : Math.max(-1, Math.min(1, world.speed * .35)) * this.bend * (1 - k)
  }
}
