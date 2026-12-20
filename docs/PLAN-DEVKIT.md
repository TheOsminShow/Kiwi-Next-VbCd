# Plan: Kiwi NXT DevKit + Tamper Dev incluidas en el navegador

Aprobado el 20 dic 2026. Objetivo: reemplazar en el teléfono las funciones de DevTools (F12) más útiles y fáciles de emular, y que el DevKit y Tamper Dev MV3 vengan instaladas en Kiwi Browser NXT.

## Avance

| Fase | Entrega | Estado |
|---|---|---|
| 1 | DevKit: 8 perfiles de red, menú rápido, pestaña del DevKit con **Red** (resumen y lista de peticiones) | ✅ Hecha y probada en Chromium 158 (16/16) |
| 2 | **Aplicación:** cookies (también HttpOnly, editar/borrar/crear), localStorage, sessionStorage, IndexedDB, Cache Storage, service workers, uso de almacenamiento, borrar datos del sitio | ✅ Hecha y probada en Chromium 158 (21/21) |
| 3 | **Fuentes:** archivos de la página (HTML, JS, CSS, imágenes, tipografías), scripts en línea y eval, visor con colores, búsqueda y botón Formatear | ✅ Hecha y probada en Chromium 158 (29/29) |
| 4 | **Rendimiento:** LCP, CLS, INP, FCP y TTFB por navegación, incluidas las **suaves (SPA)**; interacciones lentas con el script culpable; memoria y nodos; grabar traza para abrir en una PC | ✅ Hecha y probada en Chromium 158 (18/18) |
| 5 | **Incluidas en el navegador:** DevKit y Tamper Dev MV3 preinstaladas (parche C++/GN + compilación) | Siguiente |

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

## Fase 5: cómo se incluirán en el navegador

1. **Archivos de las extensiones:** van como texto (base64) en un parche de `patches/KiwiNext/`. Al compilar, una acción de GN los convierte en `.zip` dentro del APK (`android_assets`, sin comprimir). Un script los regenera desde `extensiones/`.
2. **Instalador** (C++ nuevo en `chrome/browser/extensions/`): al abrir el navegador, instala las dos con `ZipFileInstaller` si faltan o si traen una versión nueva. Si el usuario quita una, la respeta y no la vuelve a poner.
3. **ID fijo:** `key` en cada `manifest.json`, para conservar datos entre versiones.
4. **Modo desarrollador:** en la 158, `ExtensionManagement::IsAllowedByUnpackedDeveloperModePolicy` desactiva las extensiones instaladas por .zip si el modo desarrollador está apagado. Recomendado: que todas las instaladas por .zip/.crx funcionen sin él, como en Kiwi.
5. **Licencia:** Tamper Dev viene de Tamper Chrome de Google (Apache 2.0): se incluye con su licencia y crédito.

Alternativas descartadas: extensiones de componente (no se ven ni se pueden fijar como las demás, y su carga desde el pak en Android es incierta) y CRX externos (requieren firmar CRX y el proveedor externo en Android no es seguro).

## Fuera de alcance

- Gráfico de llamas completo del panel Rendimiento: la traza grabada se abre en DevTools de una PC.
- Panel Elementos (árbol DOM editable).
