import { $, esc, fmt, safeUrl } from "../core/util.js";
import { ids, toggleFav } from "../data/favorites.js";
const pad = n => String(n).padStart(2, "0"), ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const utc = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const ics = s => String(s || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
function download(e) {
  const s = new Date(e.startDate), en = e.endDate ? new Date(e.endDate) : null, place = [e.venue, e.address, e.locality, e.province].filter(Boolean).join(", ");
  const when = e.hasTime ? [`DTSTART:${utc(s)}`, `DTEND:${utc(en && en > s ? en : new Date(+s + 2 * 36e5))}`]
    : [`DTSTART;VALUE=DATE:${ymd(s)}`, `DTEND;VALUE=DATE:${ymd(new Date((en || s).getFullYear(), (en || s).getMonth(), (en || s).getDate() + 1))}`];
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//la Agenda//ES", "BEGIN:VEVENT", `UID:${ics(e.id)}@laagenda`, `DTSTAMP:${utc(new Date())}`, ...when,
    `SUMMARY:${ics(e.title)}`, `DESCRIPTION:${ics([e.descText, e.eventUrl].filter(Boolean).join("\n\n"))}`, `LOCATION:${ics(place)}`, ...(e.eventUrl ? [`URL:${e.eventUrl}`] : []), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  a.download = (e.title.replace(/[^\w]+/g, "-").slice(0, 40) || "evento") + ".ics"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function openDetail(e) {
  const s = new Date(e.startDate), en = e.endDate ? new Date(e.endDate) : null, multi = en && en.toDateString() !== s.toDateString();
  const date = multi ? `Del ${fmt(s, { day: "numeric", month: "long" })} al ${fmt(en, { day: "numeric", month: "long", year: "numeric" })}` : fmt(s, { dateStyle: "full" });
  const place = [e.venue, e.address, e.locality].filter(Boolean).join(", ") || e.province;
  const map = e.latitude != null ? `https://www.google.com/maps/search/?api=1&query=${e.latitude},${e.longitude}` : place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place + ", " + e.province)}` : null;
  $("eventDetail").innerHTML = `<button class="close-button" data-close aria-label="Cerrar">×</button>
    ${e.image ? `<img class="detail-image" src="${esc(e.image)}" alt="" referrerpolicy="no-referrer">` : ""}
    <div class="detail-content"><p class="eyebrow">${esc(e.category.toUpperCase())}</p><h2>${esc(e.title)}</h2>
    <p class="detail-meta">📅 ${esc(date)}${e.startTime ? " · " + esc(e.startTime) : ""}<br>📍 ${esc(place)}${e.price ? "<br>€ " + esc(e.price) : ""}</p>
    <div class="detail-description">${e.description || "<p>No hay descripción disponible.</p>"}</div>
    <div class="detail-actions"><button type="button" id="addCal" class="accent">📅 Añadir a mi agenda</button>
    <button type="button" id="favEv" class="outline">${ids.has(e.id) ? "♥ Quitar de favoritos" : "♡ Guardar en favoritos"}</button>
    ${map ? `<a class="outline" href="${esc(map)}" target="_blank" rel="noopener">Cómo llegar</a>` : ""}
    ${safeUrl(e.eventUrl) ? `<a class="outline" href="${esc(e.eventUrl)}" target="_blank" rel="noopener">Más información</a>` : ""}
    ${navigator.share ? '<button type="button" id="shareEv" class="outline">Compartir</button>' : ""}</div></div>`;
  const img = $("eventDetail").querySelector(".detail-image"); if (img) img.onerror = () => img.remove();
  $("addCal").onclick = () => download(e);
  $("favEv").onclick = async () => { $("favEv").textContent = (await toggleFav(e)) ? "♥ Quitar de favoritos" : "♡ Guardar en favoritos"; };
  $("shareEv")?.addEventListener("click", () => {
    const text = [
      e.title,
      `${date}${e.startTime ? " · " + e.startTime : ""}`,
      place,
      safeUrl(e.eventUrl),
      "",
      'Si quieres ver este y otros eventos descárgate laAgenda desde "https://carltics.github.io/laagenda/"'
    ].filter(x => x !== null && x !== undefined && x !== false).join("\n");
    navigator.share({ title: e.title, text }).catch(() => {});
  });
  $("eventDialog").showModal(); $("eventDetail").scrollTop = 0;
}
