import { esc } from "../core/util.js";
const LF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/", MC = "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/";
const css = h => new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = h; l.onload = l.onerror = r; document.head.append(l); });
const js = s => new Promise((ok, ko) => { const e = document.createElement("script"); e.src = s; e.onload = ok; e.onerror = () => ko(new Error("No se pudo cargar " + s)); document.head.append(e); });
let map, layer, ready;
const SVG = '<svg viewBox="0 0 24 30" width="30" height="38"><path d="M12 29C12 29 2 17.5 2 11a10 10 0 0 1 20 0c0 6.5-10 18-10 18z" fill="#FBC724" stroke="#0D7A7F" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="#0D7A7F"/></svg>';
function init() {
  return ready ??= (async () => {
    await Promise.all([css(LF + "leaflet.min.css"), css(MC + "MarkerCluster.css"), css(MC + "MarkerCluster.Default.css")]);
    await js(LF + "leaflet.min.js"); try { await js(MC + "leaflet.markercluster.js"); } catch {}
    map = L.map("map").setView([40.4, -3.7], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
  })().catch(e => { ready = null; throw e; });
}
// Un marcador por centro/lugar de celebración; al pulsarlo se entregan sus eventos en el mismo orden que el listado.
export async function showMap(list, center, onVenue) {
  await init(); map.invalidateSize(); layer?.remove();
  layer = L.markerClusterGroup ? L.markerClusterGroup({ showCoverageOnHover: false }) : L.layerGroup();
  const g = new Map(), pts = []; let mapped = 0;
  for (const e of list) {
    if (e.latitude == null) continue;
    const k = e.latitude.toFixed(4) + "," + e.longitude.toFixed(4);
    const v = g.get(k) || g.set(k, { lat: e.latitude, lon: e.longitude, events: [], names: {} }).get(k);
    v.events.push(e); const n = e.venue || e.address || e.locality || "Lugar sin nombre"; v.names[n] = (v.names[n] || 0) + 1; mapped++;
  }
  for (const v of g.values()) {
    v.name = Object.entries(v.names).sort((a, b) => b[1] - a[1])[0][0];
    const icon = L.divIcon({ className: "pin", iconSize: [30, 38], iconAnchor: [15, 36], html: SVG + (v.events.length > 1 ? `<span class="pin-n">${v.events.length}</span>` : "") });
    const m = L.marker([v.lat, v.lon], { icon, title: v.name }); m.on("click", () => onVenue(v));
    layer.addLayer(m); pts.push([v.lat, v.lon]);
  }
  layer.addTo(map);
  if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 15 }); else map.setView(center, 9);
  setTimeout(() => map.invalidateSize(), 50);
  return { mapped, venues: pts.length, total: list.length };
}
