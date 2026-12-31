// Named lacquers. `body` is the colour you see face on, `deep` the colour in the folds and where the surface turns away.
import * as T from '../vendor/three/three.module.min.js'
const HEX = {
  // the lacquers a visitor can ask for (names from the Shape section)
  oxblood: ['#7c0a1c', '#1c0209'], red: ['#d00a1c', '#4a0208'], rose: ['#cf6480', '#5a1430'], violet: ['#45208a', '#08021a'], butter: ['#f0d488', '#96692c'], smoke: ['#56505c', '#141118'],
  // the lacquers of the world
  aubergine: ['#3f1f43', '#0b050f'], plum: ['#561a40', '#14040f'], mulberry: ['#641d3a', '#16040d'], wine: ['#5e0a24', '#17030f'], pearl: ['#e6d3d8', '#8d6a80'], blush: ['#ecc2bb', '#a8727a'], chrome: ['#c9c3d0', '#2a2333'], glaze: ['#dc9a94', '#6e2338'], milk: ['#f0e6e6', '#a58c94'], indigo: ['#2b1c74', '#0a0430'],
  // version 10: the silk behind the opening and the ink behind the booking
  silk: ['#f4effc', '#d3c8ea'], ink: ['#1d1458', '#070322'],
}
const cache = new Map()
/** lacquer('oxblood') or lacquer('#8a0a1c') or lacquer(['#body', '#deep']) gives { body, deep } as linear colours. Do not change the result. */
export function lacquer(name) {
  if (name?.body) return name
  const k = String(name); if (cache.has(k)) return cache.get(k)
  const h = Array.isArray(name) ? name : HEX[name] ?? [name], body = new T.Color(h[0]), deep = h[1] ? new T.Color(h[1]) : new T.Color(body.r ** 1.5 * .3, body.g ** 1.5 * .3, body.b ** 1.5 * .3)
  const l = { name: k, body, deep }; cache.set(k, l); return l
}
export const LACQUERS = Object.keys(HEX)
