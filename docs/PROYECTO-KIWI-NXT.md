# Proyecto Kiwi NXT: documento base

> Resumen del proyecto en un solo archivo: qué es, qué está hecho, qué se decidió y qué sigue.
> Es una foto de esa fecha. Si algo no coincide con el código, `docs/INFORME.md` o `docs/KIWI-PARIDAD.md`, valen ellos.
> Fecha de cierre de esta versión: 29 de diciembre de 2026.
> Si necesitas el detalle fino de algo, cada tema apunta al documento largo del repo donde está completo.

Este documento junta en un solo lugar lo que está repartido en `docs/INFORME.md` (unas 40 secciones de historial), `docs/PLAN-DEVKIT.md`, `docs/KIWI-PARIDAD.md` y `extensiones/README.md`. Sirve como punto de partida: con leer esto se entiende qué es Kiwi NXT, qué ya está hecho, qué se decidió y qué sigue.

---

## 1. Qué es Kiwi NXT

Un navegador Android personal, hecho sobre ungoogled-chromium-android y llevado a Chromium 159.0.8154.112. La idea es tener un Kiwi al día: que corra extensiones MV2 y MV3, que sea ligero en RAM y que se compile gratis en GitHub Actions. Teléfono de prueba: Galaxy Note 9 (SM-N960U1, Snapdragon 845, 6 GB).

- Repositorio: `TheOsminShow/kiwi-next-vbcd`.
- Paquete Android: `org.kiwinext.browser`.
- Base: `ungoogled-chromium-android 158.0.8127.88-1`, y encima una capa "Kiwi NXT" con los cambios propios como parches.
- Desde el 24 de diciembre de 2026 el código está pasado a Chromium 159.0.8154.112, sin esperar a la base (`docs/PLAN-CHROMIUM-159.md`). La `v159.0.8154.112-r3`, del 27 de diciembre, es la primera versión estable con la 159.

**El veredicto que arrancó todo (INFORME, sección 1):**

1. El código público de Kiwi Next está en Chromium 105 (agosto 2022). Los APK de 124, 132 y 137 se compilaron con código que nunca se publicó.
2. `ungoogled-chromium` no compila para Android (son parches para escritorio). Su hermano `ungoogled-chromium-android` sí, y ya va en 158.0.8127.88.
3. Chromium 158 ya trae extensiones para Android (modo "desktop Android"). Es el mismo motor que usaba Kiwi, 3 años más nuevo. De Kiwi se portan sus comportamientos como parches.
4. Manifest V2 sigue vivo dentro de Chromium 158: solo está apagado por una función. Un parche de 4 archivos lo reactiva, y ese parche ya entra en la base Android.
5. Ruta elegida: base ungoogled-chromium-android + capa Kiwi NXT. Compilar pide una PC Linux potente o un servidor rentado; la sesión en la nube no alcanza para eso, pero sí para preparar, parchar, verificar y probar extensiones.

---

## 2. Cómo está armado el repositorio

- `patches/KiwiNext/*.patch`: los cambios propios al navegador, un parche por función. El script `scripts/01-preparar.sh` los mete por orden alfabético en `patches/series`.
- `patches/KiwiNext/helium/` y `patches/KiwiNext/upstream-fixes/`: los que vienen de Helium o amplían uno suyo, en sus mismas carpetas. Entran después de los sueltos, en el orden de `patches/KiwiNext/series`. Qué se pasó, qué no y por qué: `docs/PARCHES-HELIUM.md`.
- `scripts/`: preparar el árbol, compilar, firmar, publicar y, muy importante, `06-probar-version.sh`, que baja solo los archivos de Chromium que tocan los parches y confirma en segundos si todos entran limpios.
- `extensiones/`: las extensiones propias que viajan dentro del navegador. El DevKit vive en `extensiones/kiwi-devkit/`.
- `scripts/07-extensiones-incluidas.py`: empaca las extensiones incluidas y regenera el parche con sus datos.
- `pruebas/`: las pruebas automáticas (se corren con `pruebas/correr.sh`).
- `docs/` y `tutoriales/`: informe, planes, paridad y guías de compilación.

**Compilación gratis:** corre en GitHub Actions. El límite de tiempo de GitHub obliga a continuar compilaciones (`continuar_run`): solo se recompila lo que cambió. También se probó en un servidor rentado (UpCloud) con la misma llave. Se entregan 2 APK del mismo navegador, con la misma firma: `-smalldownload` (unos 190 MB, se baja más rápido, pero ya instalado ocupa más) y `-smallinstall` (unos 365 MB, tarda más en bajar, pero ya instalado ocupa menos; en la 158 trae además el código de realidad virtual de Chromium, unos 20 MB; la 159 ya no lo lleva). Se publican en Releases.

Detalle completo: `docs/INFORME.md`, secciones 10.2 a 10.7, 10.18, 10.27 a 10.34 y 10.38.

---

## 3. Estado actual (lo que ya está en `main`)

Al 2 de enero de 2027:

- **Publicado como estable:** la `v159.0.8154.112-r8`, del 2 de enero de 2027 (hora UTC), hecha con el código `ef61a91`. Es la que GitHub marca como última versión. Su APK trae las 5 extensiones incluidas iguales a las de ese código, y su ficha resume todo lo corregido desde la r6 (INFORME 10.114). No hay constancia de que se probara en un teléfono. Antes salieron la r7, del mismo día (`78db406`), la r6, del 1 de enero (`b34aedf`), la r5, del 31 de diciembre (`95fe22c`), la r4, del 30 de diciembre (`792410e`), y la r3, del 27 (`146f3f7`).
- **Lo que anunció Osmin en la r5:** la siguiente actualización será solo para corregir errores, sin funciones nuevas.
- **Qué trae la r3:**
  - Las 7 etapas de `docs/PLAN-LIGERO-Y-EXTRAS.md`: interfaz limpia opcional, menú desde abajo, panel lateral, negro puro, protección contra el rastreo, reproductor con gestos, sonido con la pantalla apagada, descargas con otra app, modo Ligero o Completo, borrar datos al salir y enlaces limpios (INFORME 10.61 a 10.68). Lo que se ve viene apagado: arranca con la interfaz clásica de Kiwi.
  - Los 2 arreglos de la interfaz limpia (INFORME 10.71).
  - El arreglo de los cierres de la r2 (INFORME 10.72).
  - La app sin nada de la cuenta de Google y con página de inicio propia (INFORME 10.73).
- **Prueba de la r3:** en Android 10 emulado, con el APK publicado, ya no se cierra al abrir y reabrir con la página de inicio a la vista, que era la falla de la r2 (INFORME 10.74). Falta la lista completa en teléfonos reales.
- **Lo que anunció Osmin en la r3:** las próximas semanas son de mantenimiento, con parches para fallas graves o críticas de Chromium 159 y de Android. La siguiente actualización sería el paso a Chromium 160.
- **El README y sus imágenes** ya hablan de la r3 como versión estable, en español y en inglés (INFORME 10.69 y 10.74).
- **Commits fijos:** `config.env` anota el commit exacto de la base y de ungoogled-chromium. Si su etiqueta se mueve a otro código, no se compila (INFORME 10.75).
- **Si se compila en un servidor rentado y falla:** `windows/4-bajar-errores.bat` baja `kiwi-next-errores.txt`, y el arreglo sigue desde lo ya compilado (INFORME 10.56).

- **La r4 es el APK de la corrida 25** (`52734248623`), con los 5 puntos que siguen. En un Android 15 de prueba (redroid) abrió 120 veces sin cerrarse, y sus pantallas salen bien (INFORME 10.92). Está firmado con la llave de siempre (INFORME 10.91). La 24 (`52659334730`) trae solo los 3 primeros (INFORME 10.90).
- **En `main` desde el 29 de diciembre y en ese APK:** 14 parches por la revisión de los 471 de Helium, entre ellos el perfil de ruido Privacidad Kiwi, la zona horaria que ven los sitios, el aviso de la wifi que pide iniciar sesión y el ajuste avanzado para apagar ECH (INFORME 10.83 y 10.84).
- **También en `main` desde el 29 de diciembre y en ese APK:** la extensión incluida **Kiwi NXT Proxy 0.0.1** y 3 parches para los proxies: SOCKS5 con contraseña, entrar por un proxy HTTPS para salir por otro, y partir el pedido a los proxies HTTP (INFORME 10.85).
- **También en `main` desde el 30 de diciembre y en ese APK:** Kiwi NXT Proxy 0.0.5, que dice qué bloquea la red, agrega ruido y trae guías para un VPS de puente; y el interruptor de tema claro y oscuro en Kiwi NXT DevKit 0.2.5, Tienda 0.2.5 y Proxy (INFORME 10.86).
- **También en `main` desde el 30 de diciembre y en ese APK:** la pestaña **Consola** del DevKit, que hizo duchuAz en su fork, con 4 correcciones nuestras (INFORME 10.88).
- **También en `main` desde el 30 de diciembre y en ese APK:** 13 correcciones más de la Consola, el DevKit con el número **0.2.5b**, y **Seguir activo en segundo plano** en los ajustes avanzados del reproductor, apagado de fábrica (INFORME 10.89).
- **En la r5, además de lo de la r4:** los atajos de sitios famosos, como `!yt gatos`, y el ruido en WebGL y WebGPU para los 2 perfiles (INFORME 10.94).
- **Revisión de seguridad del 31 de diciembre:** se escaneó el código hasta `26d2dde`. No salió ninguna falla crítica ni alta, y sí medias y bajas (INFORME 10.95).
- **Primeras 7 correcciones de esa revisión, en `main` desde el 31 de diciembre ([PR 89](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/89)) y publicadas en la r6, sin probar en un teléfono:** Kiwi NXT Proxy 0.0.5.1, Kiwi NXT Tienda 0.2.6, Kiwi NXT DevKit 0.2.6, 3 arreglos en los scripts de GitHub y la llave de firma fuera de los trabajos que corren programas de la base (INFORME 10.96, 10.97 y 10.98). Las demás están en los puntos que siguen, menos 3 bajas que se dejaron a propósito.
- **En `main` desde el 1 de enero ([PR 92](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/92)), y publicados en la r7:** los 2 huecos de la segunda revisión, que son avisar cuando un `.zip` reemplaza a una extensión que ya tienes y rechazar las reglas mal escritas de `chrome://proxy` (INFORME 10.111). Y los 4 que salieron al revisar las 9 correcciones que faltaban: **Probar** en Kiwi NXT Proxy, **Copiar cURL** en el DevKit y los scripts que prueban un APK, bajan el de Capturas y continúan una compilación (INFORME 10.112).
- **En `main` desde el 1 de enero ([PR 90](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/90)), y publicado en la r7:** el ruido fuerte de los dibujos, la pantalla común de Privacidad Kiwi y **Ajustar el texto al hacer zoom** (INFORME 10.110). Kiwi NXT Proxy 0.0.6, con 2 fallas bajas (INFORME 10.99) y 2 medias (INFORME 10.108) corregidas, y Kiwi NXT DevKit 0.2.7, con las 4 del DevKit (INFORME 10.100). También las 4 de `chrome://proxy` (INFORME 10.101), las 3 de **Descargar con otra app** (INFORME 10.102), las 3 de borrar datos y pestañas al salir (INFORME 10.103), 6 de instalar y manejar extensiones (INFORME 10.104), 2 del ruido (INFORME 10.106) y las 4 de la interfaz y las actualizaciones (INFORME 10.107), en parches del navegador. Con ellas va otra media: las llamadas con un proxy puesto, con un interruptor en **Avanzado** (INFORME 10.108). Las 2 medias del script que prueba los APK también están corregidas (INFORME 10.109): esas no necesitan compilar.
- **En `main` desde el 2 de enero ([PR 93](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/93)), y publicado en la r8:** Kiwi NXT Proxy 0.0.7. Al volver a revisar las 31 fallas bajas, una del Proxy había quedado a medias, y ya está completa (INFORME 10.113).
- **uBlock Origin desde GitHub** (Kiwi NXT Tienda 0.2.7, INFORME 10.105, también en el PR 90): la Tienda baja la última estable, y las preliminares si se activan, con su advertencia. Falta probarlo en un teléfono.

Lo que trae:

1. **Kiwi NXT DevKit**: la extensión propia de desarrollo, con tema oscuro (abajo tiene su sección). La r3 trae la 0.2.1.
2. **Parche `kiwi-sin-aviso-depuracion`**: en Android oculta por defecto el aviso "la extensión empezó a depurar este navegador". Ese aviso salía enorme arriba, estorbaba, y al descartarlo (swipe o Cancelar) cerraba la extensión que estaba depurando. Ahora no aparece. Para volver a verlo: `chrome://flags/#kiwi-mostrar-aviso-depuracion`. Desde INFORME 10.104 se oculta solo con el DevKit y Tamper Dev: con cualquier otra extensión vuelve a salir.
3. **El resto de la base ya puesta al día**: extensiones incluidas (DevKit, Kiwi NXT Tienda y Tamper Dev preinstaladas), extensiones .zip sin modo desarrollador, uBlock Origin incluido, DNS seguro (Quad9 y más), aislamiento de sitios como Chrome, `chrome://extensions` adaptado a pantallas chicas y grandes, rebranding a Kiwi NXT.

**Verificación:** `scripts/06-probar-version.sh` confirma que los parches de la base y de Kiwi entran en Chromium 159.0.8154.112. `pruebas/correr.sh`: 933 comprobaciones.

**Confirmado en un Galaxy S10 (23 dic 2026, primer APK con las 10 funciones):** el DevKit, Tamper Dev y el aviso de depuración oculto. De esa prueba salieron las correcciones de la sección 10.46 del INFORME.

**Lo que falta probar en teléfono real:**
- Todo lo de la 159, con la lista de `docs/PLAN-CHROMIUM-159.md`, sección 8.
- El proxy de las extensiones: con Kiwi NXT Proxy y con otra extensión de VPN o proxy, ver que cambie la IP visible. Las listas están en INFORME 10.85 y 10.86.
- El botón de la Kiwi NXT Tienda que busca actualizaciones, con una extensión de cada tienda.
- Pasar la sesión (cookies) entre dos Kiwi.
- Que las `.crx` ya no lleguen apagadas (ver sección 6: ya funcionó en el emulador).

---

## 4. El Kiwi NXT DevKit 0.2.7

Es una extensión MV3 propia que usa `chrome.debugger` para dar herramientas tipo F12 dentro del navegador Android, donde no hay DevTools cómodo. Se puede probar sin compilar el APK: se carga el `.zip` en Chrome de escritorio. ID fijo `daeaildgcdpanmpafgjopdcddbljnclm`.

Se renombró de 1.4.1 a **0.1.5** porque es preliminar: el usuario piensa seguir mejorándola. La 0.1.6 corrige que el documento de un `iframe` de otro sitio se quedara cargando en Red. La 0.1.7 solo cambia el número: es la que acompaña a las correcciones de INFORME 10.46. La 0.2.0 trae tema oscuro, interfaz formal y tamaños por pantalla (`docs/PLAN-DEVKIT-0.2.0.md`). La 0.2.1 reordena los paneles: todo empieza más arriba y con menos cajas (`docs/PLAN-DEVKIT-0.2.1.md`). La 0.2.5 trae el interruptor de tema claro y oscuro, y se numeró igual que la Tienda porque Osmin así lo pidió. La 0.2.5b trae la pestaña Consola, de duchuAz, corregida (INFORME 10.88 y 10.89). Unas horas se llamó 0.3.0, y Osmin pidió este número porque todavía no se había compilado. Chromium no acepta letras en la versión: por dentro es la 0.2.5.1, y así la recibe también quien ya tenga la 0.2.5. La 0.2.6 corrige **Copiar cURL** (INFORME 10.97) y lleva el mismo número que la Tienda. La 0.2.7 corrige 4 fallas bajas en Pasar sesión, Aplicación y Guardar HAR (INFORME 10.100).

**Paneles (todos probados en Chromium 158):**

| Panel | Qué hace |
|---|---|
| Red | Lista de peticiones con filtros y waterfall, y detalle por petición: encabezados y cookies reales, carga enviada, respuesta, tiempos, y mensajes de WebSocket/EventSource. Exporta a cURL y HAR. |
| Consola | Registros, errores y excepciones de la página y de sus `iframe`, con filtros y objetos que se despliegan. Ejecuta JavaScript en la página. Se enciende solo al abrir su pestaña. Probada en Chromium 159. |
| Aplicación | Cookies (incluidas HttpOnly: editar, borrar, crear, copiar todas), localStorage, sessionStorage, IndexedDB, Cache Storage (ver contenido), service workers (saltarlos), uso de almacenamiento, borrar datos del sitio, manifiesto, caché atrás/adelante. |
| Fuentes | Archivos de la página (HTML, JS, CSS, imágenes, tipografías), scripts en línea y eval, visor con colores, búsqueda y botón Formatear. |
| Rendimiento | LCP, CLS, INP, FCP y TTFB por navegación, también las suaves (SPA); interacciones lentas con el script culpable; memoria y nodos; grabar una traza para abrirla en una PC. |
| Velocidad | 8 perfiles de red para simular conexiones lentas. |
| Pasar sesión | Exporta e importa cookies para mover una sesión a otro teléfono (abajo). |

**Formato de cookies:** estándar, texto plano como en Chromium. Tres formatos: **JSON** (el recomendado y por defecto), cadena de encabezado y Netscape (cookies.txt). Nada de blobs encriptados ni comprimidos. El JSON sigue la forma de Cookie-Editor, así importa bien en otros editores.

Detalle completo: `docs/PLAN-DEVKIT.md` (tabla de capacidades CDP) y `docs/INFORME.md` 10.11 a 10.15 y 10.39.

---

## 5. Hechos técnicos clave que aprendimos (para no repetir el sondeo)

Verificados en Chromium 158.0.8127.88. Están en `docs/PLAN-DEVKIT.md`, aquí van los que más cuestan de redescubrir:

- **Cookies fieles al ponerlas:** `Network.setCookie` con una `url` https fuerza `secure:true`. Para restaurar una cookie no-Secure que venía de https, hay que usar una `url` http y mandar `sourceScheme: 'Secure'` por separado (comprobado caso por caso, A-F).
- **SameSite=Strict entre sitios:** una recarga o una navegación disparada por la extensión cuenta como "entre sitios" y tira las cookies Strict. La navegación final tiene que dispararla un script dentro de la página (mismo sitio, con `location.replace` o `location.reload`) para que las Strict viajen. Así entró bien el login en la prueba.
- **Dominios bloqueados para extensiones:** `DOMStorage`, `IndexedDB`, `ServiceWorker`, `HeapProfiler` y `Memory` por CDP están bloqueados para extensiones. localStorage/sessionStorage/IndexedDB se leen dentro de la página con `Runtime.evaluate`.
- **Peticiones de iframes de otro sitio:** llegan con `Target.setAutoAttach` en modo flatten y `Network.enable` por sesión; los eventos traen `sessionId`.
- **El aviso de depuración en Android:** nace en `chrome/browser/extensions/api/debugger/debugger_api.cc`, en `ExtensionDevToolsClientHost::Attach()`. En Android llama a `CreateWarningMessage()`. Ese aviso es solo UI (la conexión ya está hecha); descartarlo desconecta la extensión. Por eso se oculta, solo con el DevKit y Tamper Dev (`KiwiHidesDebuggingNotice`).

---

## 6. Resuelto: las `.crx` llegaban apagadas

Al probar APK en un Android 12 emulado (22 dic): las extensiones .zip y las incluidas ya no se borran, pero una `.crx` con permisos que piden aviso se instala **desactivada** (disable_reasons 2) hasta que la persona enciende el interruptor y toca "Re-enable".

- **Causa:** `StartFileLoad` en el parche `load-crx.patch` de la base usa `CrxInstaller::CreateSilent` sin permitir la instalación silenciosa, y sin eso Chromium no concede los permisos.
- **Arreglo (probado cambiando el binario en el emulador):** `installer->set_allow_silent_install(true);` antes de `InstallCrx`, en `patches/KiwiNext/kiwi-instalar-zip-desde-boton.patch`.
- **Estado: resuelto.** La línea está en el parche (INFORME 10.38). Con el primer APK de las 10 funciones, en un Android 10 emulado, una `.crx` de la tienda de Chrome con permisos (Dark Reader) mostró el aviso, se instaló y funcionó sin tocar nada más.
- **Regla que sigue vigente:** preguntar al usuario antes de lanzar una compilación.

---

## 7. Paridad con el Kiwi original y hoja de ruta 2027

`docs/KIWI-PARIDAD.md` compara, función por función, el Kiwi Browser original contra Kiwi NXT, y marca qué ya está (✅), qué no se porta y qué queda por portar. El 22 de diciembre de 2026 decidimos, una por una, el destino de las 18 funciones que faltaban.

**Añadir en 2027 (10):**
1. Mostrar las extensiones primero en el menú.
2. Iconos propios del menú (en vector).
3. Modo noche directo en el menú.
4. Modo noche en grises/contraste.
5. Deslizar en los bordes para atrás/adelante.
6. Barra de direcciones siempre visible.
7. No borrar lo escrito al tocar la barra.
8. Borrar datos desde el menú.
9. Cerrar todas las pestañas al salir.
10. Selector de pestañas clásico en lista (opcional por `chrome://flags`, con la cuadrícula de Chromium por defecto por si la lista falla).

**Estado:** las 10 llegaron a `main` el 23 de diciembre con el [PR 32](https://github.com/TheOsminShow/Kiwi-Next-VbCd/pull/32), se compilaron y se probaron en un Galaxy S10. De ahí salieron 9 correcciones (INFORME 10.46): un solo "Tema oscuro", tres formas de ver las pestañas, instalar desde las tiendas de Chrome, Edge y Opera, y más. El estado de cada función está en `docs/KIWI-PARIDAD.md`.

Además, en el DevKit: modo oscuro propio y tamaño por dispositivo (0.2.0) y paneles rediseñados (0.2.1).

**Más adelante, sin año fijo (3):** botón "mano" para alcanzar arriba; gestor de descargas externo (ADM); aceptar avisos de cookies solo.

**Descartadas (3):** deslizar arriba para ver pestañas; preferir apps nativas; cerrar el navegador al cerrar la última pestaña.

**Cómo se porta cada función:**
1. Un parche por función en `patches/KiwiNext/`, con el código de Kiwi como guía y reescrito para Chromium 158.
2. `scripts/06-probar-version.sh` confirma que todos los parches entran.
3. Se compila con `continuar_run` sobre la compilación anterior (solo lo que cambió; estimado 1 a 2 horas si el cambio es en Java).
4. Se prueba en el Note 9 y se marca ✅ en la tabla.

---

## 8. Qué sigue

**Primero:** probar la r8 en un teléfono. Ya trae todo lo que se corrigió de la revisión de seguridad: 42 de 45 fallas (INFORME 10.96 a 10.110 y 10.113) y los 6 huecos pequeños de la segunda revisión (INFORME 10.111 y 10.112). Quedan 3 bajas que se dejaron a propósito. Hay que ver que el Proxy conecte, que la Tienda instale desde Edge, que el DevKit copie cURL, y los puntos 9 a 12.

1. Usar la r3 en el teléfono y pasar la lista de `docs/PLAN-CHROMIUM-159.md`, sección 8, y la de INFORME 10.73. Lo que falle se corrige en una versión de mantenimiento.
2. Vigilar los avisos de seguridad de Chromium 159 y de Android, y traer como parche los graves o críticos.
3. Cuando salga otra versión: el README ya enlaza a la última (`releases/latest`), así que solo cambia la sección Estado de los 2 README.
4. DevKit 0.2.1 y extensiones sin fijar (INFORME 10.59): probarlos en ese mismo APK, que ya los trae.
5. Interfaz limpia: probarla en un teléfono de verdad, con las listas de INFORME 10.63 y 10.64.
6. Subir a mano la imagen para compartir (`marca/kiwi-nxt-social.png`) en **Settings > General > Social preview**. La que está puesta es una anterior.
7. Probar en el teléfono las listas de INFORME 10.65 (etapa 4), 10.66 (protección), 10.67 (el reproductor con gestos) y 10.68 (modo ligero, borrar al salir e interfaz de un toque). Medir la memoria en Ligero y en Completo con `tutoriales/MEDIR-MEMORIA.md`.
8. Más adelante: Chromium 160 cuando sea estable, y las mejoras de seguridad y privacidad que quedaron para después en `docs/PLAN-CHROMIUM-159.md`.
9. Los 14 parches de INFORME 10.83 y 10.84: ya están en el APK de la corrida 25 (INFORME 10.91). Falta pasar la lista de `docs/PARCHES-HELIUM.md`, sección 7, y decidir lo que queda de su tabla "Los decide Osmin" (contenedores).
10. Kiwi NXT Proxy 0.0.5 y sus 3 parches (INFORME 10.85 y 10.86): ya están en el APK de la corrida 25. Falta pasar sus 2 listas en un teléfono, también con un VPS de puente de verdad, con los proxies de Osmin y en las redes que bloquean. Al publicar esa versión, agregar la extensión a los 2 README, que hoy hablan de 4 incluidas, y sacar su captura.
11. La Consola del DevKit 0.2.5b y **Seguir activo en segundo plano** (INFORME 10.88 y 10.89): ya están en el APK de la corrida 25. Falta probarlos en un teléfono. La Consola, con el teclado abierto. Lo otro, con una lista de canciones y otra de videos, con la pantalla apagada y con otra app abierta, y mirando la batería.
12. Los atajos con `!` y el ruido en los gráficos (INFORME 10.94): ya están en la r5. Falta pasar los puntos 12 y 13 de la lista de `docs/PARCHES-HELIUM.md`, sección 7.
13. Si hay una Mac con Apple Silicon: correr `scripts/11-probar-apk.sh` en zeroemu, con Android 16 en 4 KB y en 16 KB (`tutoriales/PROBAR-APK.md`). Tinydroid no abre Kiwi NXT y queda solo para apps mínimas (INFORME 10.77).

---

## 9. Cómo trabajamos

Reglas que el usuario ya decidió. Valen para cualquiera que siga el proyecto, sea otra sesión u otra app:

- **Rama:** todo se hace en `claude/aportes`. Antes de empezar, se pone al día con `main`. No se vuelve a crear `claude/trusting-hawking-8zw2hp`.
- **Pull request:** solo cuando el usuario lo pide. El usuario los fusiona.
- **Compilar y publicar:** preguntar siempre antes. Las compilaciones las lanza el usuario.
- **Ungoogled:** se prefiere dejar fuera lo que dependa demasiado de Google.
- **Antes de subir un cambio:** `shellcheck`, `python3 pruebas/enlaces.py`, `scripts/06-probar-version.sh` y la parte de `pruebas/correr.sh` que toque.
- **Probar un APK o un parche:** en el orden de `AGENTS.md`, sección 5. Para un APK ya compilado, `scripts/11-probar-apk.sh`. Una versión solo se llama estable después del teléfono real.
- **Textos:** en español sencillo y sin guiones largos.
- **Nunca** se suben la llave de firma, contraseñas ni datos personales.

---

## 10. Dónde está el detalle completo

Todo esto vive en el repositorio. Conviene leer el que toque antes de cambiar algo:

- `docs/INFORME.md`: el historial largo, sección 10 en adelante, con fechas y cada decisión.
- `docs/PLAN-DEVKIT.md`: el DevKit fase por fase y la tabla de capacidades CDP verificadas.
- `docs/KIWI-PARIDAD.md`: la comparación con Kiwi y la hoja de ruta 2027 completa.
- `docs/PLAN-LIGERO-Y-EXTRAS.md`: el plan para un navegador ligero de fábrica con extras opcionales (etapas 4 a 7).
- `extensiones/README.md`: las extensiones propias y cómo se incluyen.
- `tutoriales/`: cómo compilar (GitHub Actions y servidor rentado) y cómo probar un APK.

**Notas de memoria del repo** (contexto que no vive en el código; las sesiones con memoria del repo las pueden abrir):
- `proyecto-kiwi-nxt-punto-de-partida`: esta sesión como arranque del proyecto.
- `roadmap-2027`: la hoja de ruta decidida.
- `devkit-version-y-futuro`: 0.1.5 preliminar, planes y preferencia de JSON.
- `crx-llegan-apagadas`: el hallazgo y el arreglo pendiente de compilar.
