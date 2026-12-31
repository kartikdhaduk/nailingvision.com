// The studio's facts. The hours come from the page itself (#studio), which the portal writes from content.json.
const { open, close, days } = JSON.parse(document.getElementById('studio').textContent);
export const STUDIO = {
  instagram: 'nailing.vision',
  whatsapp: '', // digits only, with 91 in front, e.g. '91XXXXXXXXXX'. once set, every button opens whatsapp
};
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], num = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
const say = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
export const isClosed = (d) => !days.includes(d);
export const closedDays = () => { const a = [1, 2, 3, 4, 5, 6, 0].filter(isClosed).map((d) => NAMES[d] + 's'); return a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`; };
/** "Open now" or when the door opens next, in Jamnagar time. */
export function doorSign() {
  const t = new Date(Date.now() + (new Date().getTimezoneOffset() + 330) * 60000), h = t.getHours() + t.getMinutes() / 60, d = t.getDay();
  if (!isClosed(d) && h >= num(open) && h < num(close)) return `Open now, until ${say(close)}`;
  let i = !isClosed(d) && h < num(open) ? 0 : 1; while (i < 7 && isClosed((d + i) % 7)) i++;
  return `Closed now, opens ${['today', 'tomorrow'][i] || NAMES[(d + i) % 7]} at ${say(open)}`;
}
