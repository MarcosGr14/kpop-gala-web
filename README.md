<p align="center">
  <img src="kpop-gala-web/assets/bloomrank/icon-192.png" alt="Logo de BloomRank" width="112">
</p>

<h1 align="center">BloomRank</h1>

<p align="center">Una app para registrar lo que escuchas, seguir tus rankings y premiar lo mejor de cada temporada.</p>

## Qué es BloomRank

BloomRank convierte los resultados musicales de dos participantes en rankings de canciones, artistas, álbumes y B-Sides. Puedes comparar sus aportes, seguir la evolución de cada entrada semana a semana y guardar los ganadores de cada temporada.

La aplicación funciona en el navegador, guarda los datos en el dispositivo y se puede instalar como aplicación web progresiva (PWA).

## Qué puedes hacer

| Sección | Funciones |
| --- | --- |
| **Inicio** | Consulta posiciones, puntos acumulados, aportes de cada participante, mejor puesto histórico, semanas en ranking y movimientos. |
| **Registrar** | Busca una entrada en el catálogo y carga sus posiciones de Spotify e Instafest y sus reproducciones. Revisa el puntaje antes de guardar. |
| **Semanas** | Filtra el historial por semana o participante. Puedes eliminar registros y deshacer la eliminación durante unos segundos. |
| **Analytics** | Explora líderes, movimientos y perfiles con gráficas de posiciones, puntos semanales y acumulados. |
| **Catálogo** | Agrega o edita canciones, artistas, álbumes y B-Sides. Sube portadas y archiva entradas conservando su historial. |
| **Temporadas** | Crea, activa, cierra o reabre temporadas. Cada una conserva sus propios registros. Desde la segunda edición, los artistas se nominan y las canciones, álbumes y B-Sides pertenecen a su edición. |
| **Hall of Fame** | Guarda los ganadores de cada temporada. Al cerrarla, los líderes de los rankings sirven como selección inicial y puedes editar los premios manualmente. |
| **Datos** | Personaliza los nombres, emojis y fotos de los dos participantes. Exporta e importa copias de seguridad en JSON. |

## Cómo funciona la puntuación

Cada entrada se registra para un participante, una semana y una temporada. Las posiciones de **Spotify** e **Instafest** se ingresan en el formulario y puntúan por separado. El primer puesto aporta 15 puntos, el segundo 14 y así sucesivamente hasta el puesto 15, que aporta un punto. Una posición ausente o fuera de ese rango aporta cero. **Cada reproducción suma un punto**.

Por ejemplo, el puesto 3 en Spotify, el puesto 10 en Instafest y 12 reproducciones suman **31 puntos** (13 + 6 + 12). El ranking acumula los puntos de ambos participantes y muestra cuánto aportó cada uno.

## Nominaciones y finalistas

Desde la segunda temporada, **Catálogo → Artistas** muestra los candidatos. Elige su categoría y pulsa **Nominar** para incluirlos en el ranking. En el catálogo de la temporada también puedes marcar **Eliminar de esta temporada**. El filtro **Eliminados de esta temporada** permite reactivar a quien quieras reincorporar. Dar de baja a alguien conserva sus registros y puntos.

El **Hall of Fame** muestra la lista provisional por categoría. Al cerrar la temporada guarda todos los finalistas que decidiste mantener, ordenados por puntos. La siguiente edición empieza con sus propias canciones, álbumes y B-Sides y vuelve a abrir las nominaciones de artistas. Las ediciones anteriores conservan su historial y sus finalistas.

## Instalación y uso sin conexión

1. Abre BloomRank desde un sitio servido por HTTPS. En desarrollo también puedes usar `localhost` o `127.0.0.1`.
2. Deja que termine de cargar con conexión. En un navegador compatible, usa **Instalar aplicación** o **Añadir a pantalla de inicio**. El nombre de la opción depende del navegador.
3. Una vez preparada la caché, puedes abrir las ocho secciones, consultar el catálogo incluido y guardar registros sin conexión. Sin internet, la tipografía externa puede sustituirse por la del sistema.

## Dónde se guardan tus datos

Los registros, el catálogo personalizado, las temporadas y la configuración se guardan en `localStorage`. Las imágenes que agregas se almacenan en IndexedDB. Tus datos pertenecen al perfil del navegador y al origen de la app, incluidos el dominio y el puerto.

Para cambiar de dispositivo, navegador o dirección, exporta un respaldo en **Datos** e impórtalo en el nuevo entorno. La restauración crea una copia de seguridad previa y admite respaldos compatibles de KPop Gala, el nombre anterior de BloomRank. Los registros antiguos sin temporada se leen como parte de 2026.

## Tecnologías

- **HTML y CSS** para las ocho pantallas, el diseño adaptable y los componentes compartidos.
- **JavaScript Vanilla** para la puntuación, los rankings, la gestión de temporadas y la interfaz.
- **SVG** para las gráficas de Analytics.
- **localStorage e IndexedDB** para persistencia local.
- **Web App Manifest, Service Worker y Cache Storage** para instalación y uso sin conexión.

## Ejecutar el proyecto

Desde la raíz del repositorio, inicia un servidor estático:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory kpop-gala-web
```

Abre [BloomRank en local](http://127.0.0.1:8000/). Si ya tienes datos de la app en otra dirección local, usa el mismo origen o trasládalos con un respaldo.

El sitio se puede publicar sirviendo la carpeta `kpop-gala-web/` en un alojamiento estático con HTTPS. El manifiesto y el service worker usan rutas relativas, compatibles con una publicación en un subdirectorio.

### Pruebas y mantenimiento

Ejecuta `node tests/run.cjs` desde la raíz para comprobar puntuación, navegación, compatibilidad y persistencia. Las pruebas requieren Node.js. La web se sirve directamente desde los archivos del proyecto.

Al publicar cambios en las pantallas, scripts, estilos o imágenes, actualiza el inventario precargado si agregaste o quitaste archivos y sube la versión de caché en [sw.js](kpop-gala-web/sw.js). Si hay una versión instalada abierta en varias pestañas o ventanas, ciérralas y vuelve a abrir BloomRank para activar la actualización preparada por el navegador.

## Sincronización privada en Cloudflare Pages

En un despliegue con sincronización habilitada, abre **Datos → Sincronización privada** y usa la misma clave en ambos dispositivos. Conecta primero el dispositivo con tu historial completo. Si tienes un respaldo JSON, puedes restaurarlo ahí antes de la primera conexión. Conecta después el segundo dispositivo para descargar el historial. La descarga inicial sustituye los datos locales de ese dispositivo previa confirmación y guardado de un respaldo local.

Los registros se guardan primero en el dispositivo. BloomRank sincroniza mientras está abierta con conexión y combina cambios hechos en registros distintos. Si ambos dispositivos cambian el mismo registro, **Datos** permite elegir qué versión conservar. Las demás secciones se comparan por separado. Las portadas personalizadas permanecen en IndexedDB y se pueden trasladar con el respaldo JSON. La sincronización admite hasta 1,5 MB de datos por solicitud.

### Configuración de una vista previa

1. Crea una base D1 vacía para la vista previa y aplica [la migración inicial](migrations/0001_sync.sql).
2. En el entorno **Preview** de Pages, añade la vinculación D1 `BLOOMRANK_DB` y un secreto `BLOOMRANK_SYNC_KEY` de 64 caracteres hexadecimales aleatorios. Usa una clave distinta para producción.
3. Despliega una rama de vista previa con raíz del repositorio y directorio de salida `kpop-gala-web`. La función `/api/sync` se carga desde `functions/` en la raíz.
4. Prueba con datos de ejemplo y perfiles de navegador separados. Para producción, configura una base y una clave independientes, conservando la URL habitual de la aplicación.

El sitio sigue funcionando en modo local cuando la sincronización se deja sin configurar.

---

Proyecto desarrollado y mantenido por [MarcosGr14](https://github.com/MarcosGr14).
