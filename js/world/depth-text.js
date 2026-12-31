// A line of the page's own text, drawn at a real depth so nails can pass in front of it and behind it.
// The text stays in the page (selectable, read aloud); only its paint is handed to the canvas, and only once this copy is on screen.
import * as T from '../vendor/three/three.module.min.js'
import { STUDIO, shared } from './studio.js'
export class DepthText extends T.Mesh {
  constructor(el, z) {
    super(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uMap: { value: null }, uRise: { value: 1 }, uLines: { value: 1 }, uFade: { value: 1 }, uShear: { value: 0 } },
      vertexShader: 'varying vec2 q; varying vec3 vP; void main(){ q = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: STUDIO + 'varying vec2 q; varying vec3 vP; uniform sampler2D uMap; uniform float uRise, uLines, uFade; void main(){ float y = (1. - q.y) * uLines, i = floor(y), k = clamp(uRise * (1. + uLines * .12) - i * .12, 0., 1.); k = 1. - pow(1. - k, 4.); float f = fract(y) - (1. - k); if (f < 0.) discard; float a = texture2D(uMap, vec2(q.x, 1. - (i + f) / uLines)).a * uFade; if (a < .004) discard; vec3 V = normalize(cameraPosition - vP), n = normalize(vec3(sin(vP.x * 1.7 + uT * .3) * .22, sin(vP.y * 2.3 + vP.x - uT * .25) * .18, 1.)); vec3 c = vec3(.90, .84, .87) + boxes(vP, reflect(-V, n), .25) * .10; gl_FragColor = vec4(develop(c), a); }' }))
    this.el = el; this.z = z; this.renderOrder = 60; this.frustumCulled = false; this.canvas = document.createElement('canvas')
  }
  /** Read the text, its lines and its place from the page and draw it again. Call after fonts load and on resize. */
  layout(world) {
    const q = this.el.getBoundingClientRect(), pin = this.el.closest('[data-stage]')?.getBoundingClientRect().top ?? 0, r = { left: q.left, top: q.top - pin, width: q.width, height: q.height }; if (!r.width) return; const cs = getComputedStyle(this.el), k = Math.min(devicePixelRatio || 1, 2), pad = Math.ceil(parseFloat(cs.fontSize) * .18), lines = [...this.el.querySelectorAll('[data-line]')], ls = lines.length ? lines : [this.el], lh = parseFloat(cs.lineHeight)
    const slot = lh, W = Math.ceil(r.width + pad * 2 + parseFloat(cs.fontSize) * .3), H = Math.ceil(slot * ls.length), c = this.canvas, over = Math.ceil(parseFloat(cs.fontSize) * .24), SH = slot + over; c.width = W * k; c.height = SH * ls.length * k; const g = c.getContext('2d'); g.scale(k, k)
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'
    const m = g.measureText('Hx'), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent, base = (lh - (asc + desc)) / 2 + asc
    this.rows = ls.map((l, i) => { const b = l.getBoundingClientRect(); g.fillText(l.textContent.trim(), pad + b.left - r.left, i * SH + base); return b.top - pin })
    this.box = { x: r.left - pad, y: r.top, w: W, h: H, SH, slot, n: ls.length }
    const u = this.material.uniforms; u.uLines.value = ls.length; u.uMap.value?.dispose(); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; u.uMap.value = t
    // each line has its own strip in the texture, a little taller than its line box so tails are not cut; strips overlap on screen
    this.geometry.dispose(); const P = [], U = [], I = []; ls.forEach((_, i) => { const y0 = this.rows[i] - r.top, y1 = y0 + SH, a = P.length / 3; P.push(0, -y0, 0, W, -y0, 0, 0, -y1, 0, W, -y1, 0); const e = .0005; U.push(0, 1 - i / ls.length - e, 1, 1 - i / ls.length - e, 0, 1 - (i + 1) / ls.length + e, 1, 1 - (i + 1) / ls.length + e); I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) })
    this.geometry = new T.BufferGeometry(); this.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); this.geometry.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.geometry.setIndex(I)
    const o = world.at(this.box.x, this.box.y, this.z), s = world.unit(this.z); this.home = o; this.position.copy(o); this.scale.set(s, s, 1)
  }
  set rise(v) { this.material.uniforms.uRise.value = v } get rise() { return this.material.uniforms.uRise.value }
  set fade(v) { this.material.uniforms.uFade.value = v; this.visible = v > .002 } get fade() { return this.material.uniforms.uFade.value }
}
