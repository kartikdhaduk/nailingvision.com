// What a visitor can choose. finish and colour: the nail. pool: the silk behind it, always pale, so the words stay dark and easy to read.
import { SHAPES, surface } from './world/nail-shape.js';
export const LOOKS = {
  oxblood: { label: 'Oxblood', finish: 'gloss', colour: 'oxblood', pool: ['#f5e6e9', '#dfc2c9'] }, red: { label: 'Red', finish: 'gloss', colour: 'red', pool: ['#f9e6e4', '#e6c3c4'] },
  rose: { label: 'Rose', finish: 'gloss', colour: 'rose', pool: ['#faeaef', '#e7c9d4'] }, butter: { label: 'Butter', finish: 'gloss', colour: 'butter', pool: ['#faf4e3', '#eaddc0'] },
  pearl: { label: 'Pearl', finish: 'pearl', colour: 'pearl', pool: ['#f5eff4', '#dccfdc'] }, violet: { label: 'Violet', finish: 'gloss', colour: 'violet', pool: ['#eae4f7', '#ccc3e4'] },
  cateye: { label: 'Cat eye', finish: 'cateye', colour: 'violet', pool: ['#efe6f6', '#d2c2e1'] }, indigo: { label: 'Indigo', finish: 'gloss', colour: 'indigo', pool: ['#e6e6f7', '#c5c5e4'] },
  smoke: { label: 'Smoke', finish: 'gloss', colour: 'smoke', pool: ['#eceaef', '#ccc8d4'] }, chrome: { label: 'Chrome', finish: 'chrome', colour: 'chrome', pool: ['#efeff4', '#cdccd7'] },
};
export const NOTES = {
  square: 'Straight sides, a flat edge. Crisp, and best kept short.', squoval: 'Square with the corners softened. The easiest to live with.', oval: 'Follows the curve of the fingertip. Suits every length.',
  almond: 'Tapered to a soft point. Makes the fingers look longer.', coffin: 'Long, narrowed, then cut straight across. Needs an extension.', stiletto: 'A sharp, dramatic point. Always an extension.',
};
/** what is chosen now. The booking nail wears it too */
export const look = { shape: 'almond', lacquer: 'oxblood' };
const flat = new Map();
/** a shape seen from the front as a css polygon: the nail for browsers without WebGL */
export function outline(name) {
  if (flat.has(name)) return flat.get(name);
  const S = SHAPES[name], N = 22, p = [], put = (u, v) => { const o = surface(S, u, v); p.push(`${(50 + (o[0] / 1.9) * 100).toFixed(1)}% ${(100 - ((o[1] + S.L / 2) / 4.7) * 100).toFixed(1)}%`); }, c = (i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / N);
  for (let i = 0; i <= N; i++) put(-1, c(i)); for (let i = 1; i < N; i++) put(-1 + (2 * i) / N, 1); for (let i = N; i >= 0; i--) put(1, c(i)); for (let i = 1; i < N; i++) put(1 - (2 * i) / N, 0);
  const css = `polygon(${p.join(',')})`; flat.set(name, css); return css;
}
