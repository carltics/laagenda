import { favAll, favPut, favDel } from "./storage.js";
// Favoritos: copia completa del evento; no depende de provincia ni de la limpieza mensual. Solo se borran a mano.
export const ids = new Set();
export async function loadFavs() {
  const a = await favAll(); ids.clear(); a.forEach(e => ids.add(e.id));
  return a.sort((x, y) => (x.startDate < y.startDate ? -1 : x.startDate > y.startDate ? 1 : 0));
}
export async function toggleFav(e) {
  if (ids.has(e.id)) { await favDel(e.id); ids.delete(e.id); } else { await favPut(e); ids.add(e.id); }
  dispatchEvent(new Event("laagenda-favs")); return ids.has(e.id);
}
