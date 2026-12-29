import { $, norm, esc } from "../core/util.js";
let cfg;
function draw() {
  const q = norm($("provSearch").value), list = cfg.provinces.filter(p => norm(p).includes(q)), regions = new Map(), soon = [];
  for (const p of list) { const r = cfg.avail.get(norm(p)); if (r) (regions.get(r) || regions.set(r, []).get(r)).push(p); else soon.push(p); }
  const btn = (p, dis) => `<button class="prov-btn${p === cfg.current ? " current" : ""}" data-p="${esc(p)}" ${dis ? "disabled" : ""}>${esc(p)}</button>`;
  $("provList").innerHTML = [...regions].sort((a, b) => a[0].localeCompare(b[0], "es")).map(([r, ps]) => `<h3>${esc(r)}</h3>` + ps.map(p => btn(p)).join("")).join("")
    + (soon.length ? "<h3>Próximamente</h3>" + soon.map(p => btn(p, true)).join("") : "") || '<p class="muted">Sin resultados.</p>';
}
export function openGate(c) {
  cfg = c; $("provSearch").value = ""; draw();
  $("gateHint").textContent = c.current ? `Ahora: ${c.current}. Al cambiar se borrarán sus eventos guardados.` : "Descargaremos solo los eventos de tu provincia.";
  $("gateCancel").classList.toggle("hidden", !c.onCancel); $("gate").classList.remove("hidden");
}
export const closeGate = () => $("gate").classList.add("hidden");
$("provSearch").addEventListener("input", () => cfg && draw());
$("provList").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b && !b.disabled) cfg.onPick(b.dataset.p); });
$("gateCancel").addEventListener("click", () => cfg?.onCancel?.());
