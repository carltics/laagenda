import { esc, fmt } from "../core/util.js";
import { dayOf } from "../data/filters.js";
// Lista agrupada por mes y día; las tarjetas llegan ya ordenadas por hora.
export function renderList(root, list, onOpen) {
  root.innerHTML = ""; let lm = "", ld = "", box;
  for (const e of list) {
    const d = dayOf(e), month = fmt(d, { month: "long", year: "numeric" });
    if (month !== lm) { const h = document.createElement("h2"); h.className = "month-heading"; h.textContent = month; root.append(h); lm = month; ld = ""; }
    if (+d !== +ld) {
      const b = document.createElement("div"); b.className = "day-block";
      b.innerHTML = `<div class="day-label"><strong>${d.getDate()}</strong><span>${fmt(d, { weekday: "short" })}</span></div><div class="day-events"></div>`;
      root.append(b); box = b.querySelector(".day-events"); ld = d;
    }
    const c = document.createElement("button"); c.type = "button"; c.className = "event-card";
    const until = e.endDate && new Date(e.endDate) > new Date(e.startDate) && new Date(e.endDate).toDateString() !== new Date(e.startDate).toDateString() ? ` · hasta ${fmt(new Date(e.endDate), { day: "numeric", month: "short" })}` : "";
    c.innerHTML = `<div class="event-time">${esc(e.startTime || "Todo el día")}</div><div><div class="event-title">${esc(e.title)}</div><div class="event-place">${esc([e.venue, e.locality].filter(Boolean).join(" · ") || e.province)}${esc(until)}</div><span class="event-category">${esc(e.category)}</span></div>${e.image ? `<img class="thumb" src="${esc(e.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}`;
    c.onclick = () => onOpen(e); box.append(c);
  }
}
root_err();
function root_err() { document.getElementById("agendaView").addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.remove(); }, true); }
