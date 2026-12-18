# LaAgenda PWA — primera versión de trabajo

## Puesta en marcha
Sube el contenido de esta carpeta a un repositorio GitHub Pages y abre la URL por HTTPS. También puedes probarlo con un servidor local (por ejemplo, VS Code Live Server); los módulos ES y Service Worker requieren HTTP/HTTPS, no `file://`.

## Estado inicial de conectores
- `jcyl.js`: consulta la API OpenDataSoft de la agenda cultural de Castilla y León. La prueba real de CORS debe hacerse desde el dominio donde se publique.
- `elotro.js`: conector RSS preparado para probar el feed HTTPS de El Otro Valladolid. Desactivado inicialmente.
- `uva.js`: plantilla pendiente de configurar con la URL RSS concreta que genere la página de suscripciones UVa. Desactivado; no se inventa el endpoint.

Para activar o desactivar fuentes, modifica `enabled` en `js/sources/index.js`.

## Modelo común
Todos los conectores deben devolver objetos con el esquema definido en `js/normalize.js`. Añade un archivo `js/sources/nombre.js` por fuente e impórtalo en `js/sources/index.js`.

## Limitaciones conocidas de esta versión
- La vista de mapa es todavía un marcador visual; falta integrar Leaflet y los mosaicos de OpenStreetMap.
- La fuente JCyL usa mapeo genérico inicial. Habrá que ajustar los nombres exactos de campos al inspeccionar la respuesta real de la API.
- Los filtros de provincia/localidad no descargan otras provincias: la descarga queda limitada a la provincia configurada.
- La actualización se inicia al abrir la app y no bloquea la primera renderización. Los navegadores móviles no garantizan ejecución cuando la PWA está cerrada.
- Se muestran eventos desde el primer día del mes actual; no se navega a meses anteriores.
- Para evitar perder eventos si una fuente falla, el comportamiento de sincronización deberá mejorarse: esta versión reemplaza los eventos de esa provincia cuando recibe resultados. Conviene no activar nuevas fuentes hasta validar su respuesta.
