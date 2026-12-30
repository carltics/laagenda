# la Agenda · PWA de eventos por provincia
Repositorio: `carltics/laagenda` → publicar en GitHub Pages (Settings ▸ Pages ▸ rama `main`, carpeta `/root`): `https://carltics.github.io/laagenda/`.

## Funcionamiento
1. Al abrir por primera vez solo se muestra el selector de provincia. Se puede cambiar en **Ajustes** (borra los datos de la anterior).
2. Se descargan los eventos de la provincia en segundo plano (no bloquea la navegación) y se guardan en IndexedDB. En cada apertura se actualizan: se eliminan eventos anteriores al mes en curso, los que ya no existen en la fuente y se modifican los cambiados. Si una fuente falla, se conservan sus datos guardados.
3. Menú inferior: Listado, Mapa (un marcador por centro con sus eventos), Favoritos (se conservan hasta borrarlos, sin importar fecha o provincia) y Configuración (provincia, instalación, estado de fuentes). Filtros en la cabecera (texto, fechas, localidad si hay más de una, tipo, gratuitos). Detalle: imagen, título, descripción (HTML saneado), «Añadir a mi agenda» (.ics), «Cómo llegar», «Más información».
4. Instalable (botón «Instalar» en Chrome/Edge/Android; iOS: Compartir ▸ Añadir a pantalla de inicio).

## Estructura
`assets/icons` iconos · `assets/data/provinces.json` provincias · `assets/data/sources.json` fuentes · `js/core` · `js/data` (normalización, IndexedDB, filtros, sincronización) · `js/sources` (conectores ods/json/rss/csv) · `js/ui` (selector, lista, mapa, detalle, ajustes).

## Añadir una provincia o fuente
Añade un objeto a `assets/data/sources.json` con `type` (`ods`, `json`, `rss`, `csv`), `url`, `provinces` y `map` (nombre o ruta con puntos de cada campo; se prueban los candidatos en orden). Ajustes ▸ «Estado de las fuentes» muestra recibidos/descartados y errores para afinar el mapeo. Las fuentes deben enviar cabeceras CORS.

## Pendiente de validar con datos reales
Euskadi y JCyL tienen el mapeo de campos por candidatos; confírmalos en «Estado de las fuentes».

## Fuentes incluidas (v2.2)
Castilla y León (OpenDataSoft), Madrid (JSON), País Vasco (JSON paginado), Galicia (RSS), Gijón/Asturias (JSON) y Andalucía (JSON, estructura por verificar). Solo se conservan eventos desde hoy (incluido); los anteriores se eliminan en cada actualización, salvo los favoritos.

## Fuentes que bloquean CORS
La acción `.github/workflows/update-data.yml` descarga cada 6 h las fuentes de Galicia y Andalucía a `data/` (misma web), que la app usa como alternativa. Actívala en Actions ▸ «Actualizar datos de fuentes» ▸ Run workflow.
