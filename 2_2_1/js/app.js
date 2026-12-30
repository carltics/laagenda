import { KEYS, loadJSON } from "./core/config.js";
import { $, store, esc, todayStart, hhmm } from "./core/util.js";
import { getAll, getMeta, clearAll, applySync } from "./data/storage.js";
import { sync } from "./data/sync.js";
import { applyFilters, emptyFilters, countActive } from "./data/filters.js";
import { loadFavs } from "./data/favorites.js";
import { availableProvinces, sourcesFor } from "./sources/index.js";
import { renderList } from "./ui/list.js";
import { showMap } from "./ui/map.js";
import { openDetail } from "./ui/detail.js";
import { openGate, closeGate } from "./ui/gate.js";
import { initSettings, fillSettings } from "./ui/settings.js";

const VIEWS = ["agenda", "map", "favs", "settings"];
let settings = store.get(KEYS.settings, { province: "" }), provinces = [], avail = new Map(), events = [], view = "agenda", filters = emptyFilters(), syncing = false, hasSources = true, lastSync = 0;
const setStatus = t => $("status").textContent = t;
const center = () => { const p = provinces.find(x => x[0] === settings.province); return p ? [p[1], p[2]] : [40.4, -3.7]; };
const load = async () => (await getAll()).filter(e => e.province === settings.province && new Date(e.endDate || e.startDate) >= todayStart());

async function renderFavs() {
  const a = await loadFavs(); renderList($("favList"), a, openDetail, { real: true }); $("favEmpty").classList.toggle("hidden", !!a.length);
}
function showVenue(v) {
  $("venueName").textContent = `${v.name} · ${v.events.length} evento${v.events.length > 1 ? "s" : ""}`;
  renderList($("venueList"), v.events, openDetail); $("venuePanel").classList.remove("hidden");
  $("venuePanel").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function renderAll() {
  const filterable = view === "agenda" || view === "map";
  VIEWS.forEach(v => $(v + "View").classList.toggle("hidden", v !== view));
  document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  $("filterBtn").classList.toggle("hidden", !filterable); $("status").classList.toggle("hidden", !filterable);
  if (!filterable) { $("filterPanel").classList.add("hidden"); $("emptyState").classList.add("hidden"); }
  if (view === "settings") return fillSettings(settings.province);
  if (view === "favs") return renderFavs();
  const list = applyFilters(events, filters), cats = [...new Set(events.map(e => e.category))].sort(), locs = [...new Set(events.map(e => e.locality).filter(Boolean))].sort();
  const sel = $("fCategory"), sig = cats.join("|");
  if (sel.dataset.sig !== sig) { sel.innerHTML = '<option value="">Todos</option>' + cats.map(c => `<option>${esc(c)}</option>`).join(""); sel.value = filters.category; sel.dataset.sig = sig; }
  const dists = [...new Set(events.flatMap(e => String(e.district || "").split(/\s*,\s*/)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), venues = [...new Set(events.map(e => e.venue).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  if (locs.length < 2) filters.locality = ""; if (dists.length < 2) filters.district = ""; if (venues.length < 2) filters.venue = ""; // con una sola opción no se muestra el filtro
  $("fLocalityWrap").classList.toggle("hidden", locs.length < 2); $("fDistrictWrap").classList.toggle("hidden", dists.length < 2); $("fVenueWrap").classList.toggle("hidden", venues.length < 2);
  $("localityList").innerHTML = locs.map(l => `<option value="${esc(l)}">`).join(""); $("venueOptions").innerHTML = venues.map(l => `<option value="${esc(l)}">`).join("");
  const dsel = $("fDistrict"), dsig = dists.join("|");
  if (dsel.dataset.sig !== dsig) { dsel.innerHTML = '<option value="">Todos</option>' + dists.map(c => `<option>${esc(c)}</option>`).join(""); dsel.value = filters.district; dsel.dataset.sig = dsig; }
  const n = countActive(filters); $("filterBadge").textContent = n; $("filterBadge").classList.toggle("hidden", !n);
  $("resultCount").textContent = `${list.length} de ${events.length} eventos`;
  const loading = syncing && !events.length;
  $("emptyState").classList.toggle("hidden", view !== "agenda" || !!list.length || loading);
  $("emptyTitle").textContent = !hasSources ? "Aún no hay datos para esta provincia" : events.length ? "Sin resultados" : "Todavía no hay eventos";
  $("emptyText").textContent = !hasSources ? "Estamos incorporando nuevas fuentes. Prueba con otra provincia desde Configuración." : events.length ? "Prueba con otras fechas, localidad o tipo de evento." : "No hay actividades guardadas; se actualizarán en cuanto haya conexión.";
  if (view === "agenda") renderList($("agendaView"), list, openDetail);
  else { $("venuePanel").classList.add("hidden");
    showMap(list, center(), showVenue).then(r => $("mapNote").textContent = r.total ? `${r.venues} centros con ${r.mapped} de ${r.total} eventos ubicados. Pulsa un marcador para ver sus eventos.` : "No hay eventos con estos filtros.")
      .catch(() => $("mapNote").textContent = "No se pudo cargar el mapa (comprueba la conexión)."); }
}
async function startSync(force = false) {
  const p = settings.province; if (!p) return;
  hasSources = (await sourcesFor(p)).length > 0;
  if (force !== true) { // misma provincia y ya actualizada hoy sin errores: no se vuelve a pedir
    const m = await getMeta("lastSync");
    if (m && m.province === p && m.diag?.length && m.diag.every(d => d.ok) && new Date(m.at).toDateString() === new Date().toDateString()) {
      setStatus(`Datos de hoy ya actualizados a las ${hhmm(new Date(m.at))} · ${events.length} eventos`); return;
    }
  }
  syncing = true; $("spinner").classList.remove("hidden"); setStatus(navigator.onLine ? "Actualizando eventos en segundo plano…" : "Sin conexión: mostrando los datos guardados.");
  const res = await sync(p, { onData: async () => { if (settings.province === p) { events = await load(); if (view === "agenda") renderAll(); } } }).catch(() => null);
  if (settings.province !== p || res === null) return;
  syncing = false; lastSync = Date.now(); $("spinner").classList.add("hidden"); events = await load(); if (view === "agenda" || view === "map") renderAll();
  const bad = res.diag.filter(d => !d.ok).length;
  setStatus(!res.sources ? "" : `Actualizado a las ${hhmm(new Date())} · ${events.length} eventos${bad ? ` · ${bad} fuente(s) con error (ver Configuración)` : ""}`);
}
async function enter() {
  $("app").classList.remove("hidden"); view = "agenda"; await loadFavs(); await applySync({ province: settings.province, cutoff: todayStart() }); events = await load(); renderAll(); startSync();
}
async function choose(p) {
  if (p === settings.province) return closeGate();
  if (settings.province && !confirm(`Si cambias de provincia se eliminarán los datos de ${settings.province} y se descargarán los de ${p}. Tus favoritos se conservan. ¿Quieres continuar?`)) return;
  settings = { province: p }; store.set(KEYS.settings, settings); await clearAll(); events = []; closeGate(); enter();
}
const gate = () => openGate({ provinces: provinces.map(p => p[0]), avail, current: settings.province, onPick: choose, onCancel: settings.province ? closeGate : null });

function bind() {
  document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { view = b.dataset.view; scrollTo(0, 0); renderAll(); });
  $("filterBtn").onclick = () => { const h = $("filterPanel").classList.toggle("hidden"); $("filterBtn").setAttribute("aria-expanded", String(!h)); };
  $("provBtn").onclick = gate;
  $("venueClose").onclick = () => $("venuePanel").classList.add("hidden");
  const read = () => { filters = { q: $("fQ").value, from: $("fFrom").value, to: $("fTo").value, locality: $("fLocality").value, district: $("fDistrict").value, venue: $("fVenue").value, category: $("fCategory").value, free: $("fFree").checked }; renderAll(); };
  ["fQ", "fFrom", "fTo", "fLocality", "fDistrict", "fVenue", "fCategory", "fFree"].forEach(id => $(id).addEventListener(["fQ", "fLocality", "fVenue"].includes(id) ? "input" : "change", read));
  $("clearFilters").onclick = () => { filters = emptyFilters(); ["fQ", "fFrom", "fTo", "fLocality", "fDistrict", "fVenue", "fCategory"].forEach(id => $(id).value = ""); $("fFree").checked = false; renderAll(); };
  addEventListener("laagenda-favs", () => { if (view === "agenda" || view === "favs") renderAll(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && settings.province && Date.now() - lastSync > 30 * 60 * 1000) startSync(); });
  addEventListener("online", () => settings.province && startSync());
  initSettings({ onChangeProv: gate, onRefresh: () => startSync(true) });
}
(async () => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  provinces = await loadJSON("./assets/data/provinces.json"); avail = await availableProvinces(); bind();
  if (!settings.province) gate(); else enter();
})();
