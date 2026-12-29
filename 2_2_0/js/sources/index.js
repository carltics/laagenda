import { loadJSON } from "../core/config.js";
import { norm } from "../core/util.js";
import { fetchSource } from "./connectors.js";
let cache;
export const loadSources = () => (cache ??= loadJSON("./assets/data/sources.json"));
export const sourcesFor = async p => (await loadSources()).filter(s => s.enabled !== false && s.provinces.some(x => norm(x) === norm(p)));
export async function availableProvinces() { const m = new Map(); for (const s of await loadSources()) if (s.enabled !== false) s.provinces.forEach(p => m.set(norm(p), s.region || s.name)); return m; }
export { fetchSource };
