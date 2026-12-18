import { normalizeEvent } from "../normalize.js";
const API = "https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/eventos-de-la-agenda-cultural-categorizados-y-geolocalizados/records";
export async function fetchEvents(province) {
  const records = [];
  const pageSize = 100;
  for (let offset=0; offset<1000; offset+=pageSize) {
    const url = `${API}?limit=${pageSize}&offset=${offset}`;
    const response = await fetch(url, {headers:{Accept:"application/json"}});
    if (!response.ok) throw new Error(`JCyL HTTP ${response.status}`);
    const data = await response.json();
    const batch = data.results || data.records || [];
    records.push(...batch);
    if (batch.length < pageSize) break;
  }
  return records.map(r=>normalizeEvent(r,"jcyl")).filter(e=>{
    const p=(e.province||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const wanted=province.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    return p===wanted && e.startDate && new Date(e.startDate)>=new Date(new Date().getFullYear(),new Date().getMonth(),1);
  });
}
