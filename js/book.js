// Ask for a time: the choices become one message to Drashti. The nail beside the form wears what was designed above.
import { $, $$, world, clamp, still, place } from './base.js';
import { STUDIO, isClosed, closedDays } from './studio.js?v=3';
import { LOOKS, look } from './looks.js';
const form = $('#form'), E = form.elements, out = $('[data-message]'), send = $('[data-send]'), note = $('[data-form-note]'), d0 = new Date(), pad = (n) => String(n).padStart(2, '0'), keys = ['service', 'look', 'day', 'time', 'who'], store = 'nv-silk';
E.day.min = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
try { const old = JSON.parse(sessionStorage.getItem(store)) || {}; for (const k of keys) if (typeof old[k] === 'string' && !(k === 'day' && old[k] < E.day.min)) E[k].value = old[k]; } catch { /* private mode */ }
if (E.service.selectedIndex < 0) E.service.selectedIndex = 0; // a service that is no longer offered
function write() {
  const v = (k) => E[k].value.trim(), date = v('day') && new Date(v('day') + 'T12:00'), closed = date && isClosed(date.getDay());
  const when = date ? `on ${date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}, in the ${v('time')}` : `one ${v('time')} soon`;
  out.textContent = `Hi Drashti${v('who') ? `, this is ${v('who')}` : ''}. I’d like to book ${v('service')}${v('look') ? `. The look I have in mind: ${v('look')}` : ''}. Are you free ${when}?`;
  send.textContent = STUDIO.whatsapp ? 'Send on WhatsApp' : 'Copy and open Instagram'; send.href = STUDIO.whatsapp ? `https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(out.textContent)}` : `https://ig.me/m/${STUDIO.instagram}`;
  note.textContent = closed ? `The studio is closed on ${closedDays()}. Please choose another day.` : 'Your time is confirmed when Drashti replies.';
  try { sessionStorage.setItem(store, JSON.stringify(Object.fromEntries(keys.map((k) => [k, E[k].value])))); } catch { /* private mode */ }
}
export const set = (k, v) => { E[k].value = v; write(); };
form.addEventListener('input', write); form.addEventListener('submit', (e) => e.preventDefault());
send.addEventListener('click', () => {
  if (STUDIO.whatsapp) return; const manual = () => { getSelection().selectAllChildren(out); note.textContent = 'We couldn’t copy it for you. The message is selected above: copy it, then paste it into the chat.'; };
  if (!navigator.clipboard) return manual(); navigator.clipboard.writeText(out.textContent).then(() => { note.textContent = 'Copied. Paste it into the chat with @nailing.vision and send.'; }, manual);
});
$$('[data-pick]').forEach((a) => a.addEventListener('click', () => { const p = a.dataset.pick, i = p.indexOf('='); set(p.slice(0, i), p.slice(i + 1)); }));
$('[data-ask]').addEventListener('click', () => set('look', `${look.shape} nails in ${LOOKS[look.lacquer].label.toLowerCase()}`));
write();

const el = $('[data-end]'), spot = $('[data-book-spot]'), LEN = world.lengthOf('almond'); let nail, home, worn = 'oxblood', a = 0, v = 0;
addEventListener('nv:look', () => { if (!nail) return; nail.shape(look.shape, 0.01); if (worn !== look.lacquer) { worn = look.lacquer; const l = LOOKS[worn]; nail.finish(l.finish, 0).colour(l.colour, 0); } });
world.scene({
  name: 'end', el, lacquer: 'ink',
  setup(s) { const l = LOOKS[look.lacquer]; worn = look.lacquer; nail = s.nail({ shape: look.shape, finish: l.finish, colour: l.colour, gold: 1, lines: 2 }); nail.rotation.order = 'ZYX'; },
  resize() { home = place(spot, el.getBoundingClientRect().top); },
  words(s) { s.quiet([form], 0.55); },
  onEnter() { v = still ? 0 : 7; },
  update(s, dt, t) {
    const top = el.getBoundingClientRect().top, k = still ? 0 : 1, y = home.y + top, p = world.at(home.x, y, 0.2), goal = Math.round(a / 6.2832) * 6.2832; v += world.speed * dt * 10 * k; v += ((goal - a) * 14 - v * 3.2) * dt; a += v * dt;
    nail.visible = home.h > 0 && y > -home.h * 2; const len = Math.min(home.h * 0.96, home.w * 1.6);
    nail.position.set(p.x, p.y + Math.sin(t * 0.8) * 0.05 * k, 0.2); nail.rotation.set(0.14 + Math.sin(t * 0.6) * 0.06 * k, a + Math.sin(t * 0.5) * 0.22 * k + world.light.x * 0.2, -0.16 + clamp(v * -0.01, -0.15, 0.15)); nail.scale.setScalar((len * world.unit(0.2)) / LEN * Math.min(1, LEN / nail.u.uL.value)); nail.band = Math.sin(t * 0.55) * 0.3 - world.light.x * 0.4;
  },
});
