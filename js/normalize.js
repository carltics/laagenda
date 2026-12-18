// Formato común de eventos de LaAgenda. Los conectores traducen sus campos a esta estructura.
export function normalizeEvent(raw, source, defaults = {}) {
  const pick = (...keys) => {
    for (const key of keys) if (raw?.[key] !== undefined && raw?.[key] !== null && raw?.[key] !== "") return raw[key];
    return null;
  };
  const cleanDate = value => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };
  const title = pick("title","titulo","nombre","name","evento","denominacion") || "Actividad";
  const start = pick("startDate","fecha_inicio","fechaInicio","fecha","date","inicio","start");
  const locality = pick("locality","municipio","localidad","poblacion","town") || defaults.locality || "";
  const province = pick("province","provincia","nombre_provincia") || defaults.province || "";
  const lat = Number(pick("latitude","latitud","lat","geo_point_2d_lat"));
  const lon = Number(pick("longitude","longitud","lon","lng","geo_point_2d_lon"));
  const id = pick("id","uid","identificador","codigo") || `${title}-${start || ""}-${locality}`.toLowerCase().replace(/\s+/g,"-");
  return {
    id: `${source}:${id}`, source, sourceId: String(id), title: String(title),
    description: pick("description","descripcion","texto","observaciones","summary") || "",
    image: pick("image","imagen","image_url","url_imagen","foto") || null,
    startDate: cleanDate(start), endDate: cleanDate(pick("endDate","fecha_fin","fechaFin","fin","end")),
    startTime: pick("startTime","hora_inicio","horaInicio","hora") || null,
    endTime: pick("endTime","hora_fin","horaFin") || null,
    province: String(province), locality: String(locality),
    venue: pick("venue","lugar","espacio","equipamiento") || "",
    address: pick("address","direccion","dirección") || "",
    latitude: Number.isFinite(lat) && lat !== 0 ? lat : null,
    longitude: Number.isFinite(lon) && lon !== 0 ? lon : null,
    category: pick("category","categoria","tipo","tematica") || "Otros",
    price: pick("price","precio","coste","importe") || null,
    ticketUrl: pick("ticketUrl","url_entradas","entradas","compra") || null,
    eventUrl: pick("eventUrl","url","enlace","link","web") || null,
    organizer: pick("organizer","organizador","entidad") || "",
    updatedAt: new Date().toISOString()
  };
}
