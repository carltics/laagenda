import * as jcyl from "./jcyl.js";
import * as elotro from "./elotro.js";
import * as uva from "./uva.js";
export const SOURCES = [
  {id:"jcyl",name:"Junta de Castilla y León",enabled:true,fetch:jcyl.fetchEvents},
  {id:"elotro",name:"El Otro Valladolid (RSS)",enabled:false,fetch:elotro.fetchEvents},
  {id:"uva",name:"Universidad de Valladolid (RSS)",enabled:false,fetch:uva.fetchEvents}
];
export async function fetchFromSources(province,onStatus=()=>{}) {
  const results=[]; const diagnostics=[];
  for(const source of SOURCES.filter(s=>s.enabled)){
    onStatus(`Consultando ${source.name}…`);
    const started=performance.now();
    try {const events=await source.fetch(province);results.push(...events);diagnostics.push({source:source.name,ok:true,count:events.length,ms:Math.round(performance.now()-started)});}
    catch(error){diagnostics.push({source:source.name,ok:false,error:error.message,ms:Math.round(performance.now()-started)});}
  }
  return {events:results,diagnostics};
}
