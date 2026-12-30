import { sourcesFor, fetchSource } from "../sources/index.js";
import { applySync, setMeta } from "./storage.js";
import { todayStart } from "../core/util.js";
let ctrl = null;
// Descarga en segundo plano: cada fuente se guarda en cuanto responde (onData) y no bloquea la interfaz.
export async function sync(province, { onData } = {}) {
  ctrl?.abort(); const mine = ctrl = new AbortController();
  const cutoff = todayStart(), srcs = await sourcesFor(province), diag = [];
  await applySync({ province, cutoff }); // limpieza inmediata: otras provincias y eventos antiguos
  await Promise.all(srcs.map(async s => {
    const t = performance.now(), base = { id: s.id, name: s.name };
    try {
      const { events, stats } = await fetchSource(s, { province, cutoff, signal: mine.signal });
      if (mine.signal.aborted) return;
      await applySync({ province, cutoff, events, okSources: new Set([s.id]) });
      diag.push({ ...base, ok: true, count: events.length, ...stats, ms: Math.round(performance.now() - t) });
      onData?.();
    } catch (e) { if (!mine.signal.aborted) diag.push({ ...base, ok: false, error: e instanceof TypeError ? "No se pudo conectar con la fuente (el servidor no permite acceso desde el navegador o no hay conexión)" : e.message, ms: Math.round(performance.now() - t) }); }
  }));
  if (mine.signal.aborted) return null;
  const result = { at: new Date().toISOString(), province, diag, sources: srcs.length };
  await setMeta("lastSync", result); return result;
}
