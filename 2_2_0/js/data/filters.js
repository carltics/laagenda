import { norm, todayStart } from "../core/util.js";
export const emptyFilters = () => ({ q: "", from: "", to: "", locality: "", district: "", venue: "", category: "", free: false });
export const countActive = f => Object.values(f).filter(Boolean).length;
// Día bajo el que se muestra el evento (los que empezaron antes de hoy van a hoy).
export function dayOf(e) { const d = new Date(e.startDate), t = todayStart(); return d < t ? t : new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
const mins = e => (e.hasTime ? new Date(e.startDate).getHours() * 60 + new Date(e.startDate).getMinutes() : -1);
export function applyFilters(events, f) {
  const t0 = todayStart(), from = f.from ? new Date(f.from + "T00:00:00") : null, to = f.to ? new Date(f.to + "T23:59:59") : null;
  const q = norm(f.q), loc = norm(f.locality), ven = norm(f.venue);
  return events.filter(e => {
    const s = new Date(e.startDate), en = new Date(e.endDate || e.startDate);
    if (en < t0 || (from && en < from) || (to && s > to)) return false;
    if (loc && !norm(e.locality).includes(loc)) return false;
    if (f.district && !String(e.district || "").split(/\s*,\s*/).includes(f.district)) return false;
    if (ven && !norm(e.venue).includes(ven)) return false;
    if (f.category && e.category !== f.category) return false;
    if (f.free && !e.free) return false;
    return !q || norm([e.title, e.descText, e.venue, e.locality, e.district, e.category].join(" ")).includes(q);
  }).sort((a, b) => dayOf(a) - dayOf(b) || mins(a) - mins(b) || a.title.localeCompare(b.title, "es"));
}
