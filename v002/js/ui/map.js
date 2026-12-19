import { esc, fmt } from "../core/util.js";
const LF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/", MC = "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/";
const css = h => new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = h; l.onload = l.onerror = r; document.head.append(l); });
const js = s => new Promise((ok, ko) => { const e = document.createElement("script"); e.src = s; e.onload = ok; e.onerror = () => ko(new Error("No se pudo cargar " + s)); document.head.append(e); });
let map, layer, ready, pin;
function init() {
  return ready ??= (async () => {
    await Promise.all([css(LF + "leaflet.min.css"), css(MC + "MarkerCluster.css"), css(MC + "MarkerCluster.Default.css")]);
    await js(LF + "leaflet.min.js"); try { await js(MC + "leaflet.markercluster.js"); } catch {}
    map = L.map("map").setView([40.4, -3.7], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    pin = L.divIcon({ className: "pin", iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32],
      html: '<svg viewBox="0 0 24 30" width="30" height="38"><path d="M12 29C12 29 2 17.5 2 11a10 10 0 0 1 20 0c0 6.5-10 18-10 18z" fill="#FBC724" stroke="#0D7A7F" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="#0D7A7F"/></svg>' });
  })().catch(e => { ready = null; throw e; });
}
export async function showMap(list, center, onOpen) {
  await init(); map.invalidateSize(); layer?.remove();
  layer = L.markerClusterGroup ? L.markerClusterGroup({ showCoverageOnHover: false }) : L.layerGroup();
  const pts = [];
  for (const e of list) {
    if (e.latitude == null) continue;
    const m = L.marker([e.latitude, e.longitude], { icon: pin, title: e.title }), el = document.createElement("div"); el.className = "pop";
    el.innerHTML = `<b>${esc(e.title)}</b><br>${esc(fmt(new Date(e.startDate), { day: "numeric", month: "short" }))}${e.startTime ? " · " + esc(e.startTime) : ""}<br><button type="button">Ver detalle</button>`;
    el.querySelector("button").onclick = () => onOpen(e); m.bindPopup(el); layer.addLayer(m); pts.push([e.latitude, e.longitude]);
  }
  layer.addTo(map);
  if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 15 }); else map.setView(center, 9);
  setTimeout(() => map.invalidateSize(), 50);
  return { mapped: pts.length, total: list.length };
}
