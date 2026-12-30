// Conectores genéricos: ods (OpenDataSoft v2.1), json, rss/xml y csv. Añadir una provincia = añadir una entrada en assets/data/sources.json.
import { mapRecord } from "../data/normalize.js";
import { norm } from "../core/util.js";
const http = async (url, signal, accept) => { const r = await fetch(url, { signal, headers: { Accept: accept } }); if (!r.ok) throw new Error("HTTP " + r.status); return r; };
// Si el servidor no permite CORS: URL alternativa, copia propia (./data, generada por GitHub Actions) y, por último, un proxy público.
const PROXIES = [u => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u), u => "https://corsproxy.io/?" + encodeURIComponent(u)];
async function fetchRes(src, accept, signal, url = src.url) {
  const tries = [url, ...(src.fallbackUrls || []), ...(src.proxy === false ? [] : PROXIES.map(p => p(url)))]; let err;
  for (const u of tries) { try { return await http(u, signal, accept); } catch (e) { if (e.name === "AbortError") throw e; err = err || e; } }
  throw err;
}
const ALIAS = { araba: "alava", bizkaia: "vizcaya", gipuzkoa: "guipuzcoa", girona: "gerona", lleida: "lerida", ourense: "orense", "a coruna": "coruna", "la coruna": "coruna", "illes balears": "baleares", valencia: "valencia/valencia" };
const nv = x => { x = norm(x); return ALIAS[x] || x; };
const sameProv = (a, b) => { a = nv(a); b = nv(b); return a === b || a.includes(b) || b.includes(a); };

async function ods(src, { signal, cutoff }) {
  const q = async s => (await http(src.url + "?" + s, signal, "application/json")).json();
  const sample = (await q("limit=1")).results?.[0] || {};
  const key = c => [].concat(src.map[c] || []).find(k => k in sample);
  const sk = key("startDate"), ek = key("endDate");
  const d = `date'${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}'`;
  const where = sk ? encodeURIComponent(ek ? `(${ek}>=${d}) OR (${sk}>=${d})` : `${sk}>=${d}`) : "";
  const order = sk ? "&order_by=" + encodeURIComponent(sk + " desc") : "";
  for (const w of where ? [where, ""] : [""]) { // si el servidor rechaza el filtro por fecha, se reintenta sin él
    try {
      const out = [];
      for (let o = 0; o < (src.maxRecords || 5000); o += 100) {
        const b = (await q(`limit=100&offset=${o}${w ? "&where=" + w : ""}${order}`)).results || [];
        out.push(...b); if (b.length < 100) break;
      }
      return out;
    } catch (e) { if (e.name === "AbortError" || !w) throw e; }
  }
  return [];
}
const findArray = (x, d = 0) => { if (Array.isArray(x)) return x; if (!x || typeof x !== "object" || d > 3) return null; let best = null; for (const v of Object.values(x)) { const a = findArray(v, d + 1); if (a && (!best || a.length > best.length)) best = a; } return best; };
async function json(src, { signal }) {
  const at = (d, p) => (p ? p.split(".").reduce((x, k) => x?.[k], d) : d);
  const pg = src.paginate, urls = pg ? [src.url, ...(src.fallbackUrls || [])] : [src.url]; let lastErr;
  for (const base of urls) {
    try {
      const out = []; let prev = "";
      for (let n = 1; n <= (pg?.maxPages || 1); n++) {
        const u = pg ? `${base}${base.includes("?") ? "&" : "?"}${pg.page}=${n}&${pg.size}=${pg.pageSize}` : base;
        const d = await (pg ? await http(u, signal, "application/json") : await fetchRes(src, "application/json", signal, base)).json();
        const b = findArray(src.itemsPath ? at(d, src.itemsPath) ?? d : d) || [];
        const sig = JSON.stringify(b[0] ?? ""); if (n > 1 && sig === prev) break; prev = sig; // la API ignora la paginación: no repetir
        out.push(...b); if (!pg || b.length < pg.pageSize) break;
      }
      if (out.length) return out;
    } catch (e) { if (e.name === "AbortError") throw e; lastErr = e; }
  }
  if (lastErr) throw lastErr; return [];
}
const MESES = { xaneiro: 0, febreiro: 1, marzo: 2, abril: 3, maio: 4, xuno: 5, xullo: 6, agosto: 7, setembro: 8, outubro: 9, novembro: 10, decembro: 11 };
const GAL_CAT = { 2: "Exposición", 7: "Música", 13: "Artes escénicas", 20: "Cine", 21: "Talleres", 22: "Charlas y presentaciones" };
// Axenda de Cultura de Galicia: la fecha de inicio es pubDate; lugar, municipio y provincia vienen en el HTML de la descripción.
function galicia(o) {
  const doc = new DOMParser().parseFromString(o.description || "", "text/html"), info = doc.querySelector(".info");
  const lines = info ? [...info.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean) : [];
  const parts = (lines[1] || "").replace(/^-\s*/, "").split(/\s+-\s+/), province = parts.pop() || "", locality = parts.pop() || "", venue = parts.join(" - ");
  const start = new Date(o.pubdate), rg = (lines[0] || "").match(/^De\s+\d+\s+de\s+\S+\s+a\s+(\d+)\s+de\s+([a-zñ]+)/i);
  let end = null;
  if (rg && MESES[norm(rg[2])] !== undefined) { end = new Date(start.getFullYear(), MESES[norm(rg[2])], +rg[1]); if (end < start) end.setFullYear(end.getFullYear() + 1); }
  const cat = (o.link || "").match(/\/evento\/\d+\/(\d+)\//);
  return { title: o.title, guid: o.guid, link: o.link, start: isNaN(start) ? "" : start.toISOString(), end: end ? end.toISOString() : null, venue, locality, province,
    category: GAL_CAT[cat?.[1]] || "Otros", image: doc.querySelector("img")?.getAttribute("src") || null, descHtml: [...doc.querySelectorAll(".info p")].map(p => p.outerHTML).join("") };
}
async function xml(src, { signal }) {
  const doc = new DOMParser().parseFromString(await (await fetchRes(src, "application/rss+xml, application/xml, text/xml", signal)).text(), "text/xml");
  if (doc.querySelector("parsererror")) throw new Error("XML no válido");
  return [...doc.querySelectorAll(src.itemTag || "item, entry")].map(it => {
    const o = {};
    for (const c of it.children) { const n = c.nodeName.toLowerCase(); o[n] = c.textContent; if (n === "enclosure" || (n === "link" && c.getAttribute("href"))) o[n] = c.getAttribute("url") || c.getAttribute("href") || c.textContent; }
    return src.parser === "galicia" ? galicia(o) : o;
  });
}
async function csv(src, { signal }) {
  const buf = await (await fetchRes(src, "text/csv", signal)).arrayBuffer();
  const t = new TextDecoder(src.encoding || "utf-8").decode(buf).replace(/^\uFEFF/, "");
  const l1 = t.split("\n")[0], sep = src.delimiter || ((l1.match(/;/g) || []).length > (l1.match(/,/g) || []).length ? ";" : ",");
  const rows = []; let row = [], f = "", inq = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inq) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else inq = false; } else f += c; }
    else if (c === '"') inq = true;
    else if (c === sep) { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; if (row.some(x => x)) rows.push(row); row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = (rows.shift() || []).map(x => x.trim());
  return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const TYPES = { ods, json, rss: xml, xml, csv };
export async function fetchSource(src, ctx) {
  if (!TYPES[src.type]) throw new Error("Tipo de fuente no soportado: " + src.type);
  const raw = await TYPES[src.type](src, ctx), out = new Map(), multi = src.provinces.length > 1;
  const stats = { received: raw.length, noDate: 0, past: 0, otherProvince: 0, noProvince: 0, tooLong: 0, noLocality: 0, noCoords: 0, noImage: 0, fields: Object.keys(raw[0] || {}).slice(0, 40).join(", ") };
  for (const r of raw) {
    const e = mapRecord(r, src);
    if (!e) { stats.noDate++; continue; }
    const s = new Date(e.startDate), en = new Date(e.endDate || e.startDate);
    if (en < ctx.cutoff) { stats.past++; continue; } // solo desde hoy (incluido)
    if (src.maxDurationDays && (en - s) / 864e5 > src.maxDurationDays) { stats.tooLong++; continue; } // programas "permanentes"
    if (!e.province && multi) { stats.noProvince++; continue; }
    if (e.province && !sameProv(e.province, ctx.province)) { stats.otherProvince++; continue; }
    e.province = ctx.province;
    if (!e.locality) stats.noLocality++; if (e.latitude == null) stats.noCoords++; if (!e.image) stats.noImage++;
    out.set(e.id, e);
  }
  if (stats.received && stats.noDate === stats.received) throw new Error(`${stats.received} registros sin fecha reconocible: revisa "map" en sources.json. Campos: ${stats.fields}`);
  return { events: [...out.values()], stats };
}
