import { norm, monthStart } from "../core/util.js";
export const emptyFilters = () => ({ q: "", from: "", to: "", locality: "", category: "", free: false });
export const countActive = f => Object.values(f).filter(Boolean).length;
// Día bajo el que se muestra el evento (los que empezaron antes del mes en curso van al día 1).
export function dayOf(e) { const d = new Date(e.startDate), ms = monthStart(); return d < ms ? ms : new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
const mins = e => (e.hasTime ? new Date(e.startDate).getHours() * 60 + new Date(e.startDate).getMinutes() : -1);
export function applyFilters(events, f) {
  const ms = monthStart(), from = f.from ? new Date(f.from + "T00:00:00") : null, to = f.to ? new Date(f.to + "T23:59:59") : null;
  const q = norm(f.q), loc = norm(f.locality);
  return events.filter(e => {
    const s = new Date(e.startDate), en = new Date(e.endDate || e.startDate);
    if (en < ms || (from && en < from) || (to && s > to)) return false;
    if (loc && !norm(e.locality).includes(loc)) return false;
    if (f.category && e.category !== f.category) return false;
    if (f.free && !e.free) return false;
    return !q || norm([e.title, e.descText, e.venue, e.locality, e.category].join(" ")).includes(q);
  }).sort((a, b) => dayOf(a) - dayOf(b) || mins(a) - mins(b) || a.title.localeCompare(b.title, "es"));
}
