import { normalizeEvent } from "../normalize.js";
// El feed documentado originalmente es HTTP. Probamos HTTPS para evitar contenido mixto en GitHub Pages.
const FEED = "https://elotrovalladolid.es/events.xml";
export async function fetchEvents(province) {
  const response = await fetch(FEED, {headers:{Accept:"application/rss+xml, application/xml, text/xml"}});
  if (!response.ok) throw new Error(`El Otro Valladolid HTTP ${response.status}`);
  const xml = new DOMParser().parseFromString(await response.text(),"text/xml");
  if (xml.querySelector("parsererror")) throw new Error("RSS no válido");
  return [...xml.querySelectorAll("item")].map(item=>{
    const raw={title:item.querySelector("title")?.textContent,description:item.querySelector("description")?.textContent,link:item.querySelector("link")?.textContent,date:item.querySelector("pubDate")?.textContent};
    return normalizeEvent(raw,"elotro",{province:"Valladolid",locality:"Valladolid"});
  }).filter(e=>e.startDate);
}
