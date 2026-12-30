import { $, esc, fmt, hhmm } from "../core/util.js";
import { VERSION } from "../core/config.js";
import { getMeta } from "../data/storage.js";
import { sourcesFor } from "../sources/index.js";
let deferred = window.__bip || null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export function refreshInstall() {
  const can = !standalone() && (deferred || ios());
  document.querySelectorAll(".install-btn").forEach(b => b.classList.toggle("hidden", !can));
  $("installHint").classList.toggle("hidden", !!standalone());
}
addEventListener("laagenda-installable", () => { deferred = window.__bip; refreshInstall(); });
addEventListener("appinstalled", () => { deferred = null; refreshInstall(); });
export async function fillSettings(p) {
  const m = await getMeta("lastSync"), n = (await sourcesFor(p)).length;
  $("setProv").textContent = p;
  $("lastSync").textContent = !n ? "Esta provincia aún no tiene fuente de datos." : m?.at ? `Última actualización: ${fmt(new Date(m.at), { day: "numeric", month: "short" })} ${hhmm(new Date(m.at))}` : "Aún sin actualizar.";
  $("diagList").innerHTML = (m?.diag || []).map(d => d.ok
    ? `<li>✓ <b>${esc(d.name)}</b>: ${d.count} eventos <span class="muted">(${d.received} recibidos · ${d.noDate} sin fecha · ${d.past} anteriores a hoy · ${d.otherProvince} de otras provincias${d.noProvince ? ` · ${d.noProvince} sin provincia` : ""}${d.tooLong ? ` · ${d.tooLong} programas muy largos` : ""})</span><br><span class="muted">Sin localidad: ${d.noLocality} · sin coordenadas: ${d.noCoords} · sin imagen: ${d.noImage}<br>Campos: ${esc(d.fields || "")}</span></li>`
    : `<li class="ko">✗ <b>${esc(d.name)}</b>: ${esc(d.error)}</li>`).join("");
  refreshInstall();
}
export function initSettings({ onChangeProv, onRefresh }) {
  $("ver").textContent = VERSION;
  $("changeProv").onclick = onChangeProv; $("refreshNow").onclick = onRefresh;
  document.querySelectorAll(".install-btn").forEach(b => b.onclick = async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; window.__bip = null; refreshInstall(); }
    else if (ios()) alert("En Safari pulsa Compartir ▸ «Añadir a pantalla de inicio».");
  });
  $("eventDialog").addEventListener("click", e => { if (e.target === $("eventDialog") || e.target.closest("[data-close]")) $("eventDialog").close(); });
  refreshInstall();
}
