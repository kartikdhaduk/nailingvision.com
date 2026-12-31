// The studio's facts, used by version 10 only. Prices are in index.html, under Services.
export const STUDIO = {
  instagram: 'nailing.vision',
  whatsapp: '', // digits only, with 91 in front, e.g. '91XXXXXXXXXX'. once set, every button opens whatsapp
  open: [10, 18], closedDay: 1, // 10 am to 6 pm, closed on Monday (0 is Sunday)
};
/** "Open now" or when the door opens next, in Jamnagar time. */
export function doorSign() {
  const t = new Date(Date.now() + (new Date().getTimezoneOffset() + 330) * 60000), h = t.getHours() + t.getMinutes() / 60, d = t.getDay(), [a, b] = STUDIO.open;
  if (d !== STUDIO.closedDay && h >= a && h < b) return 'Open now, until 6 pm';
  const next = d !== STUDIO.closedDay && h < a ? 'today' : (d + 1) % 7 === STUDIO.closedDay ? 'Tuesday' : 'tomorrow';
  return `Closed now, opens ${next} at 10 am`;
}
