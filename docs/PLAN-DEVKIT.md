# Plan: Kiwi NXT DevKit + Tamper Dev incluidas en el navegador

Aprobado el 20 dic 2026. Objetivo: reemplazar en el teléfono las funciones de DevTools (F12) más útiles y fáciles de emular, y que el DevKit y Tamper Dev MV3 vengan instaladas en Kiwi NXT.

## Avance

| Fase | Entrega | Estado |
|---|---|---|
| 1 | DevKit: 8 perfiles de red, menú rápido, pestaña del DevKit con **Red** (resumen y lista de peticiones) | ✅ Hecha y probada en Chromium 158 (16/16) |
| 2 | **Aplicación:** cookies (también HttpOnly, editar/borrar/crear), localStorage, sessionStorage, IndexedDB, Cache Storage, service workers, uso de almacenamiento, borrar datos del sitio | ✅ Hecha y probada en Chromium 158 (21/21) |
| 3 | **Fuentes:** archivos de la página (HTML, JS, CSS, imágenes, tipografías), scripts en línea y eval, visor con colores, búsqueda y botón Formatear | ✅ Hecha y probada en Chromium 158 (29/29) |
| 4 | **Rendimiento:** LCP, CLS, INP, FCP y TTFB por navegación, incluidas las **suaves (SPA)**; interacciones lentas con el script culpable; memoria y nodos; grabar traza para abrir en una PC | ✅ Hecha y probada en Chromium 158 (18/18) |
| 5 | **Incluidas en el navegador:** DevKit y Tamper Dev MV3 preinstaladas, y extensiones .zip sin modo desarrollador | ✅ Parches listos y verificados (ver abajo). Falta compilar en GitHub y probar en el Note 9 |

## Lo comprobado en Chromium 158.0.8127.88 antes de empezar

| Pieza | Resultado | Cómo |
|---|---|---|
| Simular red | ✅ | `Network.emulateNetworkConditionsByRule` + `overrideNetworkState` |
| Cookies, también HttpOnly; crear y borrar | ✅ | `Network.getCookies / setCookie / deleteCookies` |
| Cache Storage, uso y borrar datos | ✅ | `CacheStorage`, `Storage` |
| localStorage, sessionStorage, IndexedDB, service workers | ⚠️ Esos dominios están **bloqueados para extensiones** (`'DOMStorage.enable' wasn't found`, igual `IndexedDB` y `ServiceWorker`) | Se leen dentro de la página con `Runtime.evaluate` (✅ funciona) |
| Archivos de la página | ✅ | `Page.getResourceTree / getResourceContent`, `Debugger` |
| Archivos con `Cache-Control: no-store` (comprobado en la fase 3) | ⚠️ `Page.getResourceContent` responde "Resource was not cached" | `Network.getResponseBody` si Red vio la carga; si no, `Network.loadNetworkResource` + `IO.read` (✅ funciona para extensiones y manda las cookies) |
| `debugger;` en la página (fase 3) | ✅ No la detiene | `Debugger.setSkipAllPauses` y, por si acaso, `Debugger.resume` al recibir `Debugger.paused` |
| Navegaciones suaves | ✅ Activas por defecto en la 158 | `PerformanceObserver` tipo `soft-navigation` |
| Métricas y traza | ✅ | `Performance.getMetrics`, `Tracing.start/end` |
| Métricas tras una navegación suave (fase 4) | ✅ Todas las entradas traen `navigationId`. Tras una navegación suave **no hay LCP**: Chromium da `interaction-contentful-paint` de la interacción que la causó | El DevKit usa esa entrada como LCP de la navegación suave y `soft-navigation.presentationTime` como su FCP |
| Medir desde la página (fase 4) | ✅ El mundo aislado ve todas las entradas, el elemento y los scripts de `long-animation-frame` | `Page.addScriptToEvaluateOnNewDocument` con `worldName` |
| Liberar memoria (fase 4) | ❌ `HeapProfiler` y `Memory` bloqueados para extensiones | Solo se muestra la memoria (`Performance.getMetrics`) |
| Traza desde una extensión (fase 4) | ⚠️ Solo trae el proceso de la página, sin `TracingStartedInBrowser`: el motor de DevTools no encuentra la página | El DevKit agrega ese evento; con él, el motor de DevTools lee la página, la navegación, FCP y LCP |

## Fase 5: cómo quedó

| Pieza | Cómo |
|---|---|
| Archivos de las extensiones | `scripts/07-extensiones-incluidas.py` las empaca y genera `kiwi-extensiones-incluidas-datos.patch`, que crea un `.cc` con cada `.zip` en base64 (trozos de 72 caracteres). **Cambio sobre el plan:** sin acción de GN ni `android_assets`; es más simple y no depende de cómo se arme el APK. Suma unos 0.5 MB al navegador. |
| Instalador | `kiwi-extensiones-incluidas.patch`: `chrome/browser/extensions/kiwi_extensiones_incluidas.cc`. Arranca desde `ChromeExtensionSystem::Shared::Init` y espera al evento `ready` (no frena el arranque). Usa la misma ruta que un `.zip` de chrome://extensions: `ZipFileInstaller` + `UnpackedInstaller`. |
| Quitar o actualizar | Guarda en `<perfil>/Kiwi Extensiones Incluidas/estado.json` qué versión instaló. También apunta las que quitó el usuario, y esas no las vuelve a poner. Si una falta y no está apuntada, se perdió: la instala otra vez. Solo actualiza las copias que instaló él. Las cambia por la versión que traiga el APK, aunque el número sea menor (INFORME 10.39). **Cambio del 21 dic:** antes tomaba por quitada a cualquiera que faltara (INFORME 10.36). |
| ID fijo | `key` en el manifest (`extensiones/incluidas.json`). DevKit `daeaildgcdpanmpafgjopdcddbljnclm`, Tamper Dev `daaabidocimgmoahfgmiekilfmenicke`. |
| Modo desarrollador | En `ExtensionManagement::IsAllowedByUnpackedDeveloperModePolicy`, en Android ya no apaga las extensiones .zip. Interruptor `chrome://flags/#kiwi-unpacked-require-developer-mode` para volver a la regla de Chromium. **Cambio sobre el plan:** la marca `INSTALLED_VIA_CDP` (que Chromium ya exenta) no sirve: Chromium borra esas extensiones en cada arranque (`CleanUpCdpInstalledExtensions`). |
| Licencia | Tamper Dev lleva `LICENSE` (Apache 2.0) y `NOTICE` con el crédito a Tamper Chrome de Google. |

**Verificado aquí:**
- Los 7 parches de Kiwi entran limpios en la cadena real de la 158 (`06-probar-version.sh`).
- El instalador y el archivo de datos compilan **sin errores ni avisos** con el clang de Chromium 158 (`llvmorg-24-init-14453`), `-Werror` y sus 3 plugins (`find-bad-constructs`, `raw-ptr-plugin`, `unsafe-buffers`), contra el `base` real de la 158. Se comprobó que los plugins sí detectan errores con un archivo trampa (4 de 4).
- El archivo de datos devuelve los dos zips byte por byte (clang y gcc).
- En Chromium 158 de escritorio, las extensiones tal como van incluidas tienen los ID fijos; el DevKit carga y Tamper Dev (sin los archivos es5) arranca y lista las peticiones de una página.

**Sin probar:** que compile el navegador completo (solo se puede en GitHub, días) y la instalación en el teléfono.

## 0.1.5 (preliminar): detalle de Red, pasar sesión y más de Aplicación

Sondeado y comprobado en Chromium 158.0.8127.88 (161 comprobaciones del DevKit en total):

| Capacidad | Estado | Cómo |
|---|---|---|
| Encabezados y cookies reales de cada petición | ✅ | `Network.requestWillBeSentExtraInfo` / `responseReceivedExtraInfo` (traen `associatedCookies` con `blockedReasons`, y `Set-Cookie` con `blockedCookies`) |
| Cuerpo de la respuesta y datos enviados | ✅ | `Network.getResponseBody`, `Network.getRequestPostData` |
| Peticiones de `iframe` de otro sitio | ✅ | `Target.setAutoAttach` con `flatten` + `Network.enable` por sesión; los eventos llegan con `sessionId` |
| Apagar caché y saltar el service worker | ✅ | `Network.setCacheDisabled`, `Network.setBypassServiceWorker` |
| WebSocket y EventSource | ✅ | `Network.webSocketFrameSent/Received`, `eventSourceMessageReceived` |
| Contenido guardado en Cache Storage | ✅ | `CacheStorage.requestCachedResponse` |
| Manifiesto e instalabilidad | ✅ | `Page.getAppManifest`, `Page.getInstallabilityErrors` |
| Caché atrás/adelante (bfcache) | ✅ | `Page.navigate` a `about:blank` + `navigateToHistoryEntry`; se lee `Page.backForwardCacheNotUsed` (`notRestoredExplanations`) |
| Poner cookies fieles | ✅ | `Network.setCookie`: **una `url` https fuerza `secure:true`**. Para una cookie no-Secure que venía de https se usa `url` http y se manda `sourceScheme: 'Secure'` aparte (verificado A-F) |
| Pasar `SameSite=Strict` entre sitios | ✅ | Una recarga o una navegación que inicia la extensión cuenta como "entre sitios" y las deja fuera; la navegación final la dispara un script **dentro de la página** (mismo sitio) |

## Fuera de alcance

- Gráfico de llamas completo del panel Rendimiento: la traza grabada se abre en DevTools de una PC.
- Panel Elementos (árbol DOM editable).
