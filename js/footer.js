// The close: the logo rises out of the ink, letter by letter, as poured chrome (from version 9).
import { $, world, gsap, still } from './base.js';
import { STUDIO, shared } from './world/studio.js';
import { liquidUniforms } from './world/liquid.js';
import { Photo } from './world/photo.js';
import { doorSign } from './studio.js?v=3';
const el = $('[data-foot]'), logo = $('[data-logo]', el), door = $('[data-door]', el), home = $('[data-foot-home]', el), T = world.T;
const sign = () => { door.textContent = doorSign(); }; sign(); setInterval(sign, 60000);
// img/logo-relief.webp: the logo blown up like a bead of polish. red and green are the direction of the surface, blue is where the letters are
const u = { uMap: { value: null }, uRise: { value: 0 }, uRing: liquidUniforms.uRing, uTexel: { value: 1 } }
const FRAG = STUDIO + /* glsl */`uniform sampler2D uMap; uniform float uRise, uTexel; uniform vec4 uRing[3]; varying vec2 q; varying vec3 vP; varying mat3 vM;
void main(){
  vec3 m = texture2D(uMap, q, -.5).rgb; float k = clamp(uRise * 1.9 - q.x * .75 - (1. - q.y) * .15, 0., 1.), e = k * k * (3. - 2. * k), a = m.b * smoothstep(0., .35, k);
  float sh = textureLod(uMap, q + vec2(-.008, .022), 4.2).b * .62 * e * (1. - m.b);
  if (a + sh < .004) discard;
  vec2 s = (gl_FragCoord.xy * 2. - uPx) / min(uPx.x, uPx.y), g = (m.rg * 2. - 1.) * mix(.15, 1., e); for (int i = 0; i < 3; i++) { if (uRing[i].w <= 0.) continue; vec2 d = s - uRing[i].xy; float l = length(d), x = l - uRing[i].z * 1.15; g += d / max(l, .02) * sin(x * 21.) * uRing[i].w * exp(-x * x * 26.) * .7; }
  g *= min(1., .96 / max(length(g), .001)); vec3 n = normalize(vM * vec3(g + .030 * vec2(sin(vP.y * 2.7 + uT * .5) + .6 * sin(vP.x * 3. - uT * .3), sin(vP.x * 2.1 - uT * .4) + .6 * sin(vP.y * 4.3 + uT * .35)), sqrt(max(.04, 1. - dot(g, g)))));
  vec3 V = normalize(cameraPosition - vP), r = reflect(-V, n); float hz = r.y * .74 + r.x * .34 + .10 + .10 * sin(vP.x * .9 + uT * .35);
  // a mirror room at dusk: plum floor, a hard horizon, a pale sky that darkens overhead, one slot of light
  vec3 sky = mix(vec3(.98, .92, 1.), vec3(.40, .28, .50), smoothstep(.02, .62, hz)); sky = mix(sky, vec3(.075, .035, .10), smoothstep(.60, .66, hz)); sky = mix(sky, vec3(1., .93, .97), smoothstep(.76, .775, hz) * smoothstep(.90, .885, hz));
  vec3 flr = mix(vec3(.20, .085, .26), vec3(.36, .10, .20), smoothstep(-.2, -.8, hz)) + vec3(.62, .46, .56) * smoothstep(-.36, -.345, hz) * smoothstep(-.27, -.285, hz);
  vec3 c = mix(flr, sky, smoothstep(-.02, .02, hz)) + boxes(vP, r, .02) * .10 * vec3(1., .95, .97); c = max(c, vec3(.13, .07, .15)); c = mix(c, vec3(.62, .52, .62), clamp(uTexel * .5 - .55, 0., .45) * step(.28, 1. - q.y > .62 ? 0. : 1.)); // fine strokes on a small screen keep an even light
  c += exp(-pow((k - .5) / .22, 2.)) * vec3(.9, .55, .75) * step(.001, 1. - k) * step(.001, k); // the wet front, as each letter rises
  float al = a + sh * (1. - a); gl_FragColor = vec4(develop(c) * (a / al), al); }`
let mesh, box
world.scene({
  name: 'footer', el, lacquer: ['#2a1050', '#0b0322'],
  setup(s) { mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { ...shared, ...u }, vertexShader: 'varying vec2 q; varying vec3 vP; varying mat3 vM; void main(){ q = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vM = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz)); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FRAG })); mesh.frustumCulled = false; mesh.renderOrder = 70; s.group.add(mesh) },
  words(s) { s.quiet([home], .7) },
  update(s, dt, t) {
    if (!s.asked) { s.asked = true; const src = 'img/logo-relief.webp'; (async () => { let m; try { const b = await createImageBitmap(await (await fetch(src)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); m = new T.Texture(b); m.flipY = false } catch { m = await new T.TextureLoader().loadAsync(src) } m.colorSpace = T.NoColorSpace; m.generateMipmaps = true; m.minFilter = T.LinearMipmapLinearFilter; m.anisotropy = 4; m.needsUpdate = true; Photo.upload?.(m); u.uMap.value = m; logo.dataset.gl = '' })() }
    const r = logo.getBoundingClientRect(), V = world.view; mesh.visible = !!u.uMap.value && r.top < V.h + 60; if (!mesh.visible) return
    if (!s.shown && r.top + r.height * .12 < V.h) { s.shown = true; gsap.to(u.uRise, { value: 1, duration: still ? .6 : 1.25, ease: 'power1.out' }) }
    const z = .35, w = r.width * 1489 / 1473, h = r.height * 755 / 739, sc = world.unit(z), c = world.at(r.left + r.width / 2, r.top + r.height / 2, z), sway = still ? .25 : 1; u.uTexel.value = 1489 / (w * world.quality.ratio)
    mesh.position.copy(c); mesh.scale.set(w * sc, h * sc, 1); mesh.rotation.set((-world.light.y * .10 + Math.sin(t * .5) * .035 - world.speed * .05) * sway, (world.light.x * .12 + Math.sin(t * .37) * .05) * sway, 0)
  },
})
