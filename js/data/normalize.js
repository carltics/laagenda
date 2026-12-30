// Formato común de evento. Cada fuente (assets/data/sources.json) declara en "map" qué campos
// (o rutas con puntos, p. ej. "address.area.locality") contienen cada dato; se prueba cada candidato en orden.
import { esc, safeUrl, norm } from "../core/util.js";
const EMPTY = v => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
export function pick(raw, cands) {
  for (const p of [].concat(cands || [])) { const v = raw[p] !== undefined ? raw[p] : get(raw, p); if (!EMPTY(v)) return v; }
  return null;
}
export function text(v) {
  if (v == null) return "";
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (typeof v === "object") return "";
  let s = String(v);
  if (/[<&]/.test(s)) s = new DOMParser().parseFromString(s.replace(/<br\s*\/?>|<\/p>/gi, "\n"), "text/html").documentElement.textContent;
  return s.replace(/[ \t\u00a0]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
}
export function parseDate(v) {
  if (v == null || v === "") return null;
  let s = String(v).trim(), d, m;
  if (typeof v === "number" || /^\d{10,13}$/.test(s)) { const n = +s; d = new Date(n < 1e11 ? n * 1000 : n); return isNaN(d) ? null : d; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/))) d = new Date(+m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0));
  else d = new Date(s.replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2").replace(/\.\d+$/, ""));
  return isNaN(d) ? null : d;
}
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
const inSpain = (la, lo) => la != null && lo != null && la > 26 && la < 45 && lo > -19.5 && lo < 5.5;
function coords(v) {
  if (v == null) return [null, null];
  if (Array.isArray(v)) return [num(v[0]), num(v[1])];
  if (typeof v === "object") return [num(v.lat ?? v.latitude), num(v.lon ?? v.lng ?? v.longitude)];
  const p = String(v).split(","); return [num(p[0]), num(p[1])];
}
const flag = v => v === true || /^(1|true|s[ií]|gratis|gratuito)$/i.test(String(v ?? "").trim());
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "LINK", "META", "SVG"]);
const KEEP = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "A", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "SPAN", "DIV", "TABLE", "TBODY", "TR", "TD", "TH"]);
// Descripción: se conserva el HTML permitido (negritas, párrafos, listas, enlaces) y se elimina todo lo peligroso.
export function cleanHtml(v) {
  if (v == null || typeof v === "object") return "";
  let s = String(v).trim(); if (!s) return "";
  if (!/<[a-z!\/][^>]*>/i.test(s)) {
    if (/&[a-z#0-9]+;/i.test(s)) s = new DOMParser().parseFromString(s, "text/html").documentElement.textContent;
    return esc(s).replace(/\n/g, "<br>");
  }
  const doc = new DOMParser().parseFromString(s, "text/html");
  const walk = n => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) continue;
      if (c.nodeType !== 1 || DROP.has(c.tagName.toUpperCase())) { c.remove(); continue; }
      walk(c);
      if (!KEEP.has(c.tagName.toUpperCase())) { c.replaceWith(...c.childNodes); continue; }
      for (const a of [...c.attributes]) if (!(c.tagName === "A" && a.name === "href")) c.removeAttribute(a.name);
      if (c.tagName === "A") { const h = safeUrl(c.getAttribute("href")); if (h) { c.setAttribute("href", h); c.setAttribute("target", "_blank"); c.setAttribute("rel", "noopener noreferrer"); } else c.removeAttribute("href"); }
    }
  };
  walk(doc.body); return doc.body.innerHTML.trim();
}
function imgUrl(v, descRaw) {
  if (Array.isArray(v)) v = v[0];
  if (v && typeof v === "object") v = v.url ?? v.imageUrl ?? v.src ?? v.href;
  if (!v && descRaw) v = (String(descRaw).match(/<img[^>]+src=["']([^"']+)/i) || [])[1];
  if (!v) return null;
  let u = text(String(v)).trim(); if (u.startsWith("//")) u = "https:" + u;
  u = u.replace(/^http:\/\//i, "https://"); return safeUrl(u);
}
const ACC = { programacion: "Programación", musica: "Música", linea: "Línea", exposicion: "Exposición", titeres: "Títeres", poesia: "Poesía", ninos: "Niños", tradicion: "Tradición", animacion: "Animación", cinematografia: "Cinematografía", fotografia: "Fotografía", gastronomia: "Gastronomía", participacion: "Participación", formacion: "Formación", educacion: "Educación", accion: "Acción", colaboracion: "Colaboración", tecnologia: "Tecnología", economia: "Economía", geografia: "Geografía", espanol: "Español", ocio: "Ocio", itinerarios: "Itinerarios", historia: "Historia" };
const LOW = new Set(["de", "del", "la", "las", "el", "los", "en", "y", "e", "a", "para", "por", "con"]);
// "https://…/kos/actividades/ProgramacionDestacadaAgendaCultura" → "Programación Destacada Agenda Cultura"
export function prettyCategory(v) {
  let s = String(v || "").trim(); if (!s) return s;
  const url = /^https?:\/\/|\//.test(s);
  if (url) s = s.replace(/[#\/]+$/, "").split(/[\/#]/).pop();
  if (!url && (/\s/.test(s) || !/[a-záéíóúñ][A-ZÁÉÍÓÚÑ]/.test(s))) return s;
  return s.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 $2").replace(/[_-]+/g, " ").split(/\s+/).map((w, i) => {
    const k = norm(w); if (i && LOW.has(k)) return k;
    return ACC[k] || (w[0].toUpperCase() + w.slice(1).replace(/([^aeiou])cion$/i, "$1ción").replace(/sion$/i, "sión"));
  }).join(" ");
}
const smartCase = s => (s && s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4,}/.test(s) ? s.toLowerCase().replace(/(^|[\s\-(\/])([a-záéíóúñ])/g, (m, a, b) => a + b.toUpperCase()) : s);
const ymd = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
// Si el campo declarado no existe en la fuente, se intenta localizarlo por el nombre de las claves.
const NOPUB = "(?!.*(public|modific|alta|actualiz|creaci|update|creat))";
const GUESS = {
  locality: /munic|locali|poblac|ciudad|concello/i, province: /provinc|territor/i, venue: /lugar|espacio|recinto|^sala|place|venue/i, district: /distrit|barrio/i,
  image: /imag|foto|cartel/i, category: /categ|tem[aá]tic/i, latitude: /^lat/i, longitude: /^(lon|lng)/i,
  startDate: [new RegExp("^" + NOPUB + "(.*fecha.*(inici|ini|desde)|inicio|start|dtstart|fecha|date)", "i"), new RegExp("^" + NOPUB + ".*(fecha|date|inici|desde|cuando|when|dia)", "i")],
  endDate: [new RegExp("^" + NOPUB + "(.*fecha.*(fin|hasta)|fin|end|dtend|hasta)", "i")]
};
function guess(raw, res, ok) {
  for (const re of [].concat(res)) for (const k of Object.keys(raw)) if (re.test(k)) { const v = raw[k]; if (((typeof v === "string" && v.trim()) || typeof v === "number") && (!ok || ok(v))) return v; }
  return null;
}
// Aplana objetos anidados: cada campo es accesible por su ruta ("address.area.locality") y por su nombre corto ("locality").
function flatten(o, out = {}, pre = "", depth = 0) {
  for (const [k, v] of Object.entries(o || {})) {
    const key = pre + k;
    if (v && typeof v === "object" && depth < 3) { out[key] = v; flatten(Array.isArray(v) ? (typeof v[0] === "object" ? v[0] : {}) : v, out, key + ".", depth + 1); }
    else out[key] = v;
    if (pre && !(k in out)) out[k] = v;
  }
  return out;
}
// Rangos tipo "2026-12-27\n - 2027-01-06": primera fecha = inicio, última = fin.
const dparse = (v, last) => { const m = String(v ?? "").match(/\d{4}-\d{2}-\d{2}/g); return parseDate(m && m.length > 1 ? m[last ? m.length - 1 : 0] : v); };
export function mapRecord(raw, src) {
  raw = flatten(raw);
  const m = src.map || {}, df = src.defaults || {}, P = k => pick(raw, m[k]) ?? (GUESS[k] ? guess(raw, GUESS[k], /Date$/.test(k) ? parseDate : null) : null);
  const sv = P("startDate"), start = dparse(sv); if (!start) return null;
  const end = dparse(P("endDate") ?? sv, true);
  const t = text(P("startTime")), tm = t.match(/(\d{1,2})[:.hH](\d{2})/), okT = tm && !(+tm[1] === 0 && +tm[2] <= 1);
  if (okT && !start.getHours() && !start.getMinutes()) start.setHours(+tm[1], +tm[2]); // la hora separada pasa a la fecha: permite ordenar por hora
  const hasTime = !!(start.getHours() || start.getMinutes());
  let la = num(P("latitude")), lo = num(P("longitude"));
  if (la == null || lo == null) [la, lo] = coords(P("coords"));
  if (!inSpain(la, lo)) la = lo = null;
  const title = text(P("title")) || "Actividad", descRaw = P("description"), venue = text(P("venue"));
  const rawId = P("id") ?? `${title}|${text(P("locality"))}`;
  const price = text(P("price")), free = flag(P("free")) || /^(gratis|gratuito|entrada libre)/i.test(price);
  const pv = text(P("province"));
  return {
    id: `${src.id}:${rawId}:${start.toISOString()}:${venue}`, source: src.id, title,
    description: cleanHtml(descRaw), descText: text(descRaw), image: imgUrl(P("image"), descRaw),
    startDate: start.toISOString(), endDate: end && end >= start ? end.toISOString() : null, hasTime,
    startTime: hasTime ? (okT ? `${tm[1].padStart(2, "0")}:${tm[2]}` : start.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })) : "",
    province: (src.provinceCodes && src.provinceCodes[pv]) || pv || df.province || "", locality: smartCase(text(P("locality"))) || df.locality || "",
    district: prettyCategory(text(P("district"))), venue, address: text(P("address")), latitude: la, longitude: lo,
    category: prettyCategory(text(P("category"))) || "Otros", price: free && !price ? "Gratis" : price, free,
    eventUrl: safeUrl(P("eventUrl")), updatedAt: new Date().toISOString()
  };
}
