import { norm } from "../core/util.js";
const open = () => new Promise((ok, ko) => {
  const r = indexedDB.open("laagenda-db", 3);
  r.onupgradeneeded = () => { const db = r.result; for (const [n, k] of [["events", "id"], ["meta", "key"], ["favorites", "id"]]) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: k }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
export async function getAll() { const db = await open(); return req(db.transaction("events").objectStore("events").getAll()); }
export async function getMeta(k) { const db = await open(); return (await req(db.transaction("meta").objectStore("meta").get(k)))?.value ?? null; }
export async function setMeta(k, value) { const db = await open(); const tx = db.transaction("meta", "readwrite"); tx.objectStore("meta").put({ key: k, value }); return new Promise(ok => tx.oncomplete = ok); }
export async function clearAll() {
  const db = await open(), tx = db.transaction(["events", "meta"], "readwrite");
  tx.objectStore("events").clear(); tx.objectStore("meta").clear();
  return new Promise((ok, ko) => { tx.oncomplete = ok; tx.onerror = () => ko(tx.error); });
}
// Sincroniza: borra otras provincias y eventos anteriores al mes en curso; para las fuentes que han respondido
// elimina lo que ya no existe y inserta/actualiza el resto. Las fuentes que fallan conservan sus datos guardados.
export async function applySync({ province, okSources = new Set(), events = [], cutoff }) {
  const db = await open();
  return new Promise((ok, ko) => {
    const tx = db.transaction("events", "readwrite"), s = tx.objectStore("events"), g = s.getAll();
    g.onsuccess = () => {
      const keep = new Set(events.map(e => e.id));
      for (const e of g.result) {
        const old = new Date(e.endDate || e.startDate) < cutoff;
        if (norm(e.province) !== norm(province) || old || (okSources.has(e.source) && !keep.has(e.id))) s.delete(e.id);
      }
      events.forEach(e => s.put(e));
    };
    tx.oncomplete = ok; tx.onabort = tx.onerror = () => ko(tx.error);
  });
}
export async function favAll() { const db = await open(); return req(db.transaction("favorites").objectStore("favorites").getAll()); }
export async function favPut(e) { const db = await open(), tx = db.transaction("favorites", "readwrite"); tx.objectStore("favorites").put(e); return new Promise(ok => tx.oncomplete = ok); }
export async function favDel(id) { const db = await open(), tx = db.transaction("favorites", "readwrite"); tx.objectStore("favorites").delete(id); return new Promise(ok => tx.oncomplete = ok); }
