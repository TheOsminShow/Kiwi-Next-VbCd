# Kiwi NXT frente al Kiwi Browser original

Qué tiene el Kiwi original (`kiwibrowser/src.next`, rama `kiwi`, Chromium 105) y en qué estado está en Kiwi NXT (Chromium 158). Fuente: diferencia entre la rama `kiwi` y su base de Chromium 105 (commit `7011172b`), en los archivos de interfaz, menú y ajustes.

**Estado:** ✅ ya está · 🔧 por portar · ⛔ no se porta · ❓ por verificar en el teléfono

## 1. Extensiones (el corazón de Kiwi)

| Función de Kiwi | Estado en NXT | De dónde viene |
|---|---|---|
| Motor de extensiones de escritorio en Android | ✅ | Chromium 158 (modo "desktop Android") + base |
| Manifest V2 activo (uBlock Origin, Violentmonkey...) | ✅ | Parche MV2 de ungoogled-chromium |
| Memoria: aislamiento de sitios como Chrome | ✅ por probar en teléfonos | La base aislaba cada sitio en su proceso. Kiwi NXT (`kiwi-aislamiento-como-chrome`) vuelve a lo de Chrome en Android: se aíslan los sitios con contraseña o inicio de sesión. Estricto en `chrome://flags#enable-site-per-process` |
| Manifest V3 | ✅ | Chromium 158 |
| "Extensiones" en el menú principal | ✅ | Base (menú de extensiones, o abre `chrome://extensions`) |
| Instalar `.crx` desde `chrome://extensions` | ✅ por probar en teléfonos | Base (`load-crx`). La base dejaba apagadas las que piden permisos, hasta tocar "Re-enable". Kiwi NXT (`kiwi-instalar-zip-desde-boton`) las deja encendidas, igual que las `.zip` |
| Instalar `.zip`, también con `manifest.json` en una subcarpeta | ✅ | Kiwi NXT (`kiwi-instalar-zip-desde-boton`, `kiwi-zip-con-subcarpeta`) |
| Reiniciar una extensión si Android la cierra | ✅ | Kiwi NXT (`kiwi-reiniciar-extensiones`) |
| "Mostrar extensiones primero" en el menú | 🔧 Prioridad 2 | Kiwi: `AppMenuPropertiesDelegateImpl.java`, ajuste `show_extensions_first` |
| Instalar desde la Chrome Web Store con "Añadir a Chrome" | 🔧 Prioridad 3 | Kiwi: ajuste `cws_mobile_friendly`. La base trae el interruptor `extension-mime-request-handling` de ungoogled: falta dejarlo encendido por defecto |
| Extensiones (MV2 y MV3) que abren su ventana en una pestaña nueva | ✅ por probar en el Note 9 | Kiwi NXT (`kiwi-ventanas-de-extension-como-pestanas`): `chrome.windows.create` tipo popup y `window.open` desde páginas de extensión abren pestaña. Para volver a ventanas flotantes: `chrome://flags/#kiwi-extension-popup-windows` |
| Nombre propio en todo el navegador (sin "Chrome" ni "Chromium") | ✅ por probar en el Note 9 | `scripts/kn-marca-textos.py` en la compilación: textos de Chrome/Chromium a Kiwi NXT en los 81 idiomas, respetando créditos y Chrome Web Store |
| Avisos de versión nueva | ❌ no hay | La base desactivó su aviso (que mandaba a bajar el APK de ungoogled-chromium-android). Las versiones nuevas se bajan de Releases |
| Accesos propios en la pestaña nueva | ✅ por probar en el Note 9 | `kiwi-nxt-independiente`: Kiwi NXT (el repo), uBlock Origin, Extensiones y Kiwi NXT Flags |
| Menú (popup) de una extensión que no está fijada en la barra | ✅ por probar en el Note 9 | Chromium 158 lo descartaba en teléfonos: no hay espacio en la barra para sacar su botón. Kiwi NXT (`kiwi-popups-de-extensiones-sin-fijar`) lo abre anclado al botón de menú ⋮ |
| Ventana de una extensión del tamaño de la pantalla | ✅ por probar en teléfonos | Chromium 158 la medía como en PC (hasta 800×600) y se cortaba distinto en cada teléfono. Kiwi NXT (`kiwi-barra-y-ventanas-adaptables`) la limita al ancho y alto de la pantalla |
| `chrome://extensions` en teléfonos chicos | ✅ por probar en teléfonos | La barra de desarrollador tenía alto fijo y cortaba la segunda fila de botones, y en 360 dp el interruptor "Modo Desarrollador" quedaba fuera de la pantalla. Kiwi NXT (`kiwi-pagina-extensiones-adaptable`) deja crecer la barra y achica el título y la etiqueta en pantallas angostas |
| Extensiones instaladas desde un `.zip` que se quedan al reabrir | ✅ probado en Android 12 emulado, por probar en teléfonos | Chromium 158 borraba su carpeta a los 30 segundos de abrir, porque en Android compara mal las rutas. Kiwi NXT (`kiwi-no-borrar-extensiones-zip`) lo corrige, y las 3 incluidas vuelven solas si faltan |
| Iconos de extensiones fijadas sin aplastar la dirección | ✅ por probar en teléfonos | La base los ponía todos en la barra del teléfono. Kiwi NXT muestra los que caben dejando la dirección en 160 dp o más; los demás quedan en el menú de extensiones |

## 2. Menú principal

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Nueva pestaña, incógnito, marcadores, historial, descargas, recientes | ✅ | Chromium 158 |
| Buscar en la página, Añadir a pantalla de inicio, Versión de escritorio | ✅ | Chromium 158 |
| Salir | ✅ | Base (Cromite `Add-exit-menu-item`) |
| Importar y exportar marcadores | ✅ | Base (`Add-bookmark-import-export-actions`) |
| Iconos propios de Kiwi en cada opción | 🔧 Prioridad 2 | Kiwi usa PNG; en NXT se harían en vector, como el logo |
| "Activar modo noche" directo en el menú | 🔧 Prioridad 4 | Kiwi: `night_mode_switcher_id` |
| Borrar datos desde el menú | 🔧 Prioridad 7 | Kiwi: `main_menu_clear_data` |
| Herramientas para desarrolladores | 🔧 en partes | **Kiwi NXT DevKit** 0.1.5 (`extensiones/kiwi-devkit.zip`): **Red ✅** (8 perfiles de velocidad, lista de peticiones y, al tocar una, su detalle como el F12: encabezados reales, cookies, carga, respuesta y tiempos, con Copiar cURL y Guardar HAR), **Aplicación ✅** (cookies con HttpOnly, **Pasar sesión** a otro teléfono, Local/Session Storage, IndexedDB, Cache Storage, service workers, manifiesto, marcos, atrás/adelante, borrar datos del sitio; las cookies salen en texto plano JSON, Netscape o cadena de encabezado) **Fuentes ✅** (archivos de la página, scripts en línea y eval, visor con colores, búsqueda y Formatear) y **Rendimiento ✅** (Web Vitals por navegación, también SPA; interacciones lentas; memoria; grabar traza), 160 comprobaciones en Chromium 158. **Incluido en el navegador** junto con Tamper Dev (parche `kiwi-extensiones-incluidas`, falta compilarlo). El código de DevTools de Kiwi en `src.next` está incompleto (faltan `AppMenuBridge`, `FixDevToolsWindow` y `devtools-frontend`) |
| Bloqueador de anuncios integrado (interruptor) | ✅ distinto | uBlock Origin MV2 viene instalado (`kiwi-extensiones-incluidas`). Se apaga desde su panel y no rompe con cada versión de Chromium |
| Protección contra sitios peligrosos (Safe Browsing) | ✅ sin Google | La base quita Safe Browsing de raíz. En su lugar: listas de malware de uBlock Origin (activas de fábrica) y 14 servicios en Ajustes > Privacidad > Usar DNS seguro, 4 de ellos contra anuncios y malware a la vez (`kiwi-quad9-en-dns-seguro`). Nada se manda a Google |
| Desactivar proxy / VPN de Kiwi | ⛔ | Era un servicio de Kiwi que ya no existe |

## 3. Barra, gestos y pantalla

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Barra de direcciones abajo | ✅ | Chromium 158: Ajustes > Barra de direcciones ❓ confirmar en el Note 9 |
| Deslizar en los bordes para atrás/adelante | 🔧 Prioridad 5 | Kiwi: `side_swipe_mode_enabled`, `NavigationHandler.java` |
| Deslizar hacia arriba en la barra para ver pestañas | 🔧 Prioridad 5 | Kiwi: `up_swipe` |
| Botón "mano" para alcanzar arriba (barra abajo) | 🔧 Prioridad 5 | Kiwi: `overscroll_button` |
| Barra siempre visible al desplazar | 🔧 Prioridad 6 | Kiwi: `keep_toolbar_visible` |
| No borrar lo escrito al tocar la barra | 🔧 Prioridad 6 | Kiwi: `keep_address_bar_content` |
| Reacomodar texto al hacer zoom | 🔧 Prioridad 6 | Kiwi: `text_rewrap` |
| Selector de pestañas clásico / lista | 🔧 Prioridad 8 | Kiwi: `TabSwitcherSettings.java`; Chromium 158 cambió mucho esa pantalla |

## 4. Modo noche y apariencia

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Tema oscuro de la app | ✅ | Chromium 158: Ajustes > Tema |
| Oscurecer páginas web | ✅ parcial | Chromium 158: `chrome://flags/#darken-websites-checkbox-in-themes-setting` |
| Modo noche en escala de grises y con contraste ajustable | 🔧 Prioridad 4 | Kiwi: `nightmode_preferences.xml`, `WebContentsDarkModeController.java` |

## 5. Privacidad y descargas

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Bloquear cookies de terceros | ✅ | Base (Vanadium) |
| Borrar datos al salir | ✅ | Base (interruptor `clear-data-on-exit`) |
| Quitar AMP | ✅ parcial | Base (Cromite) ❓ confirmar si redirige a la página original |
| Proteger pestañas de incógnito (sin capturas) | ✅ | Chromium 158 |
| Aceptar avisos de cookies solo | 🔧 Prioridad 7 | Kiwi: `accept_cookie_consent` |
| Cerrar todas las pestañas al salir | 🔧 Prioridad 7 | Kiwi: `close_tabs_on_exit` |
| Cerrar el navegador al cerrar la última pestaña | 🔧 Prioridad 7 | Kiwi |
| Preferir apps nativas (Maps, YouTube...) | 🔧 Prioridad 6 | Kiwi: `open_in_external_app` |
| Gestor de descargas externo (ADM) | 🔧 Prioridad 6 | Kiwi: `enable_external_download_manager` |
| Traducir | ❓ | ungoogled-chromium lo maneja con un interruptor; confirmar si funciona |

## 6. No se porta

| Función de Kiwi | Motivo |
|---|---|
| Buscador `kiwisearchservices` | Servicio de Kiwi que ya no existe y va contra la idea "ungoogled" |
| Bloqueador de anuncios dentro de Blink | uBlock Origin MV2 hace lo mismo y no rompe cada versión |
| Modo Lite / ahorro de datos | Dependía de servidores de Google |

## Cómo se porta cada función

1. Un parche por función en `patches/KiwiNext/`, con el código de Kiwi como guía y reescrito para Chromium 158 (el menú y los ajustes de 158 ya no usan los mismos archivos que 105).
2. `./scripts/06-probar-version.sh` confirma en segundos que todos los parches entran.
3. Se compila con `continuar_run` sobre la compilación anterior: solo se recompila lo que cambia (estimado: 1 a 2 horas si el cambio es en Java).
4. Se prueba en el Note 9 y se marca aquí como ✅.
