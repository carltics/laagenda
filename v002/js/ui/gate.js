import { $, norm, esc } from "../core/util.js";
let cfg;
function draw() {
  const q = norm($("provSearch").value), list = cfg.provinces.filter(p => norm(p).includes(q));
  const ok = list.filter(p => cfg.avail.has(norm(p))), soon = list.filter(p => !cfg.avail.has(norm(p)));
  const btn = (p, dis) => `<button class="prov-btn${p === cfg.current ? " current" : ""}" data-p="${esc(p)}" ${dis ? "disabled" : ""}>${esc(p)}${dis ? "<small>Próximamente</small>" : ""}</button>`;
  $("provList").innerHTML = (ok.length ? "<h3>Con agenda disponible</h3>" + ok.map(p => btn(p)).join("") : "") + (soon.length ? "<h3>Próximamente</h3>" + soon.map(p => btn(p, true)).join("") : "") || '<p class="muted">Sin resultados.</p>';
}
export function openGate(c) {
  cfg = c; $("provSearch").value = ""; draw();
  $("gateHint").textContent = c.current ? `Ahora tienes ${c.current}. Al cambiar, se borrarán sus eventos guardados.` : "Descargaremos solo los eventos de esa provincia. Podrás cambiarla en Ajustes.";
  $("gateCancel").classList.toggle("hidden", !c.onCancel); $("gate").classList.remove("hidden");
}
export const closeGate = () => $("gate").classList.add("hidden");
$("provSearch").addEventListener("input", () => cfg && draw());
$("provList").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b && !b.disabled) cfg.onPick(b.dataset.p); });
$("gateCancel").addEventListener("click", () => cfg?.onCancel?.());
