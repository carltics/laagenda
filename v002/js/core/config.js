export const VERSION = "2.0.0";
export const KEYS = { settings: "laagenda-settings-v2", favs: "laagenda-favorites" };
export const loadJSON = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p + " HTTP " + r.status); return r.json(); };
