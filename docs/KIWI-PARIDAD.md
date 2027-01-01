# Kiwi NXT frente al Kiwi Browser original

Qué tiene el Kiwi original (`kiwibrowser/src.next`, rama `kiwi`, Chromium 105) y en qué estado está en Kiwi NXT (Chromium 159). Fuente: diferencia entre la rama `kiwi` y su base de Chromium 105 (commit `7011172b`), en los archivos de interfaz, menú y ajustes.

**Estado:** ✅ ya está · 🔧 por portar · ⛔ no se porta · ❓ por verificar en el teléfono

> **🔧 por portar** se divide ahora en **🔧 2027** (se trabaja en la actualización 2027) y **🔧 Más adelante** (sin año fijo).

## Actualización 2027 (decidida el 22 dic 2026)

De las 18 funciones que quedaban por portar: **10 se añaden** (🔧 2027), **3 quedan para más adelante** y **5 se descartan** (⛔). Dos de esas 5 se retomaron después: instalar desde las tiendas, el 23 de diciembre, con una extensión propia (INFORME 10.46), y reacomodar el texto al hacer zoom, el 1 de enero (INFORME 10.110). Las 10 ya tienen su parche o ya venían en Chromium 158 o en la base (22 dic 2026, INFORME 10.41): se compilaron y se probaron en un Galaxy S10 el 23 de diciembre, y de ahí salieron las correcciones de INFORME 10.46. Falta el Note 9.

- **Añadir (10):** mostrar extensiones primero · iconos propios del menú · modo noche directo en el menú · modo noche en grises/contraste · deslizar en los bordes para atrás/adelante · barra siempre visible · no borrar lo escrito en la barra · borrar datos desde el menú · cerrar todas las pestañas al salir · selector de pestañas clásico en lista (opcional, cuadrícula de Chromium por defecto). En el DevKit, además: modo oscuro propio e interfaz formal con tamaño por dispositivo.
- **Más adelante (3):** botón "mano" para alcanzar arriba · aceptar avisos de cookies solo · gestor de descargas externo (ADM), que ya está hecho desde el 26 de diciembre (INFORME 10.65).
- **Descartadas (3):** deslizar arriba para ver pestañas · preferir apps nativas · cerrar el navegador al cerrar la última pestaña.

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
| "Mostrar extensiones primero" en el menú | ✅ por probar en el Note 9 | Ajustes > Apariencia (`kiwi-menu-extensiones-primero`). Apagado por defecto |
| Instalar desde la Chrome Web Store con "Añadir a Chrome" | ✅ de otra forma, por probar en teléfonos | **Kiwi NXT Tienda** 0.2.6, extensión incluida: botón "Añadir a Kiwi NXT" en Chrome Web Store, Edge Add-ons y Opera Addons, que baja la `.crx` oficial. No toca el código interno de la tienda, que cambia con cada Chromium (por eso se había descartado) |
| Buscar versiones nuevas de las extensiones | ✅ por probar en teléfonos | **Kiwi NXT Tienda** 0.2.6: botón **Buscar actualizaciones**, que compara cada extensión con la tienda de donde vino. Solo a mano: ungoogled-chromium apaga la revisión automática y así se queda, por privacidad |
| Extensiones de proxy y VPN | ✅ por probar en teléfonos | Kiwi NXT (`kiwi-proxy-de-extensiones`): la base leía el proxy de otro lugar y lo que pedía la extensión no tenía efecto. En `chrome://proxy` sigue el tuyo, y avisa si una extensión lo controla. Desde INFORME 10.85, también SOCKS5 con contraseña y entrar por un proxy HTTPS para salir por otro. Desde INFORME 10.101, `chrome://proxy` avisa si algo no se entiende en vez de dejarte sin proxy |
| Usar proxies propios, con perfiles | ✅ por probar en teléfonos | **Kiwi NXT Proxy** 0.0.6, extensión incluida: HTTP, HTTPS, SOCKS4 y SOCKS5, listas de proveedores, conexión inteligente, qué bloquea la red, ruido en la conexión y guías para un VPS de puente ([cómo se usa](../extensiones/README.md)) |
| `.crx` en formato viejo (CRX2: Opera y paquetes antiguos) | ✅ por probar en teléfonos | Kiwi NXT (`kiwi-crx2`): comprueba su firma y las instala. Chromium 158 las rechazaba sin avisar; ahora, si algo no se puede instalar, sale un aviso con el motivo |
| Modo de desarrollador encendido de fábrica | ✅ por probar en teléfonos | Kiwi NXT (`kiwi-modo-desarrollador`). Quien ya lo haya cambiado conserva lo suyo |
| Extensiones (MV2 y MV3) que abren su ventana en una pestaña nueva | ✅ por probar en el Note 9 | Kiwi NXT (`kiwi-ventanas-de-extension-como-pestanas`): `chrome.windows.create` tipo popup y `window.open` desde páginas de extensión abren pestaña. Para volver a ventanas flotantes: `chrome://flags/#kiwi-extension-popup-windows` |
| Nombre propio en todo el navegador (sin "Chrome" ni "Chromium") | ✅ por probar en el Note 9 | `scripts/kn-marca-textos.py` en la compilación: textos de Chrome/Chromium a Kiwi NXT en los 81 idiomas, respetando créditos y Chrome Web Store. Desde el 23 dic 2026 cubre 12 archivos de textos en vez de 3. La tarjeta "Sugerencias de Chrome" se quita (`kiwi-sin-sugerencias`) |
| Avisos de versión nueva | ✅ por probar en el Note 9 | Kiwi NXT (`kiwi-buscar-actualizaciones`): Ajustes > Acerca de, a mano o cada 15 días, y opción de incluir las versiones de prueba. Avisa ahí y en el menú ⋮, y abre Releases. No descarga ni instala nada. La base había desactivado el suyo |
| Accesos propios en la pestaña nueva | ✅ por probar en el Note 9 | `kiwi-nxt-independiente`: Kiwi NXT (el repo), uBlock Origin, Extensiones y Kiwi NXT Flags |
| Menú (popup) de una extensión que no está fijada en la barra | ✅ por probar en el Note 9 | Chromium 158 lo descartaba en teléfonos: no hay espacio en la barra para sacar su botón. Kiwi NXT (`kiwi-popups-de-extensiones-sin-fijar`) lo abre anclado al botón de menú ⋮ |
| Extensiones sin fijar en la barra | ✅ en la r3, por probar en teléfonos | Chromium fija sola cada extensión que se instala. Kiwi NXT (`kiwi-sin-fijar-extensiones`) no fija ninguna en Android, ni deja fijarlas una por una: todas se abren desde el menú de extensiones. El icono de ese menú se muestra u oculta con su interruptor |
| Ventana de una extensión a la medida de la pantalla y de su contenido | ✅ por probar en teléfonos | Chromium 158 la mide como en PC. Las extensiones que se estiran salían en una tira angosta y las anchas, cortadas. Kiwi NXT (`kiwi-popups-de-extensiones-a-la-medida`) les da el ancho del teléfono, respeta el ancho propio de cada una y achica las que no caben |
| `chrome://extensions` en teléfonos chicos | ✅ por probar en teléfonos | La barra de desarrollador tenía alto fijo y cortaba la segunda fila de botones, y en 360 dp el interruptor "Modo Desarrollador" quedaba fuera de la pantalla. Kiwi NXT (`kiwi-pagina-extensiones-adaptable`) deja crecer la barra y achica el título y la etiqueta en pantallas angostas |
| Extensiones instaladas desde un `.zip` que se quedan al reabrir | ✅ probado en Android 12 emulado, por probar en teléfonos | Chromium 158 borraba su carpeta a los 30 segundos de abrir, porque en Android compara mal las rutas. Kiwi NXT (`kiwi-no-borrar-extensiones-zip`) lo corrige, y las incluidas vuelven solas si faltan |
| Iconos de extensiones fijadas sin aplastar la dirección | ✅ por probar en teléfonos | La base los ponía todos en la barra del teléfono. Kiwi NXT muestra los que caben dejando la dirección en 160 dp o más; los demás quedan en el menú de extensiones. Deja de hacer falta con `kiwi-sin-fijar-extensiones` |

## 2. Menú principal

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Nueva pestaña, incógnito, marcadores, historial, descargas, recientes | ✅ | Chromium 158 |
| Buscar en la página, Añadir a pantalla de inicio, Versión de escritorio | ✅ | Chromium 158 |
| Salir | ✅ | Base (Cromite `Add-exit-menu-item`) |
| Importar y exportar marcadores | ✅ | Base (`Add-bookmark-import-export-actions`) |
| Iconos propios de Kiwi en cada opción | ✅ por probar en el Note 9 | Iconos propios en vector (`kiwi-menu-iconos`), sin dos opciones distintas con el mismo dibujo; Configuración lleva una tuerca. Salen de `marca/iconos_menu.py`. La fila de arriba del menú (adelante, estrella, recargar...) sigue con los de Chromium |
| "Activar modo noche" directo en el menú | ✅ por probar en teléfonos | Un solo "Tema oscuro" con casilla, el mismo ajuste que Configuración > Tema (`kiwi-menu-modo-noche`). Oscurecer los sitios sin tema propio se elige aparte, en Tema |
| Borrar datos desde el menú | ✅ por probar en el Note 9 | "Borrar datos de navegación" en el menú ⋮ borra **todo, desde siempre**: historial, cookies y datos de sitios, caché, pestañas, formularios y permisos (`kiwi-borrar-todo`). Pide confirmar y deja elegir menos tiempo. Conserva marcadores, contraseñas y descargas |
| Herramientas para desarrolladores | 🔧 en partes | **Kiwi NXT DevKit** 0.2.7 (`extensiones/kiwi-devkit.zip`): **Red ✅** (8 perfiles de velocidad, lista de peticiones y, al tocar una, su detalle como el F12: encabezados reales, cookies, carga, respuesta y tiempos, con Copiar cURL y Guardar HAR), **Consola ✅** (registros, errores y JavaScript en la página), **Aplicación ✅** (cookies con HttpOnly, **Pasar sesión** a otro teléfono, Local/Session Storage, IndexedDB, Cache Storage, service workers, manifiesto, marcos, atrás/adelante, borrar datos del sitio; las cookies salen en texto plano JSON, Netscape o cadena de encabezado) **Fuentes ✅** (archivos de la página, scripts en línea y eval, visor con colores, búsqueda y Formatear) y **Rendimiento ✅** (Web Vitals por navegación, también SPA; interacciones lentas; memoria; grabar traza), 160 comprobaciones en Chromium 158. **Incluido en el navegador** junto con Tamper Dev (parche `kiwi-extensiones-incluidas`), y los dos funcionan en el Galaxy S10. El código de DevTools de Kiwi en `src.next` está incompleto (faltan `AppMenuBridge`, `FixDevToolsWindow` y `devtools-frontend`) |
| Bloqueador de anuncios integrado (interruptor) | ✅ distinto | uBlock Origin MV2 viene instalado (`kiwi-extensiones-incluidas`). Se apaga desde su panel y no rompe con cada versión de Chromium |
| Protección contra sitios peligrosos (Safe Browsing) | ✅ sin Google | La base quita Safe Browsing de raíz. En su lugar: listas de malware de uBlock Origin (activas de fábrica) y 14 servicios en Ajustes > Privacidad > Usar DNS seguro, 4 de ellos contra anuncios y malware a la vez (`kiwi-quad9-en-dns-seguro`). Nada se manda a Google |
| Desactivar proxy / VPN de Kiwi | ⛔ | Era un servicio de Kiwi que ya no existe |

## 3. Barra, gestos y pantalla

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Barra de direcciones abajo | ✅ | Chromium 158: Ajustes > Barra de direcciones ❓ confirmar en el Note 9 |
| Página de inicio propia | ✅ por probar en teléfonos | En cada pestaña nueva: logo, buscador, accesos directos y una fila con Marcadores, Historial, Descargas y Extensiones (`kiwi-pagina-de-inicio`) |
| Interfaz limpia: solo el nombre del sitio y botones abajo | ✅ por probar en teléfonos | Kiwi no la tenía. Ajustes > Apariencia (`kiwi-interfaz-limpia`). Apagada por defecto, solo en teléfonos |
| Elegir los botones de la barra inferior | ✅ por probar en teléfonos | Kiwi no lo tenía. Ajustes > Apariencia > **Botones de la barra inferior** (`kiwi-personalizar-barra`). Aparece al encender la interfaz limpia |
| Nombre del sitio al leer | ✅ por probar en teléfonos | Kiwi no lo tenía. Una pastilla abajo cuando las barras se esconden (`kiwi-pildora-al-leer`). Apagado por defecto |
| Tema negro puro | ✅ por probar en teléfonos | Ajustes > Apariencia > Tema (`kiwi-tema-negro`). Apagado por defecto, solo con el tema oscuro |
| Panel lateral de pestañas | ✅ por probar en teléfonos | Kiwi no lo tenía. Ajustes > Apariencia (`kiwi-tira-lateral-de-pestanas`), a la izquierda o a la derecha. Desactivado por defecto |
| Menú desde abajo | ✅ por probar en teléfonos | Kiwi no lo tenía. Ajustes > Apariencia (`ui-menu-desde-abajo`). Apagado por defecto, solo en teléfonos |
| Deslizar la barra de abajo para cambiar de pestaña | ✅ por probar en teléfonos | Kiwi no lo tenía. Está en Botones de la barra inferior (`ui-deslizar-barra-de-abajo`). Apagado por defecto |
| Estilo de la interfaz: Clásico o Limpio | ✅ por probar en teléfonos | Enciende o apaga juntas las opciones de la interfaz limpia (`ui-todo-limpio-de-un-toque`). **Clásico** por defecto |
| Deslizar en los bordes para atrás/adelante | ✅ por probar en el Note 9 | Chromium 158 ya trae el gesto en teléfonos con botones de navegación (con gestos, los bordes son de Android). `kiwi-bordes-atras-adelante` agrega el interruptor en Ajustes > Apariencia, encendido por defecto |
| Deslizar hacia arriba en la barra para ver pestañas | ⛔ descartada | Descartada para 2027: basta con el botón de pestañas. Kiwi: `up_swipe` |
| Botón "mano" para alcanzar arriba (barra abajo) | 🔧 Más adelante | Sin año fijo. Kiwi: `overscroll_button` |
| Barra siempre visible al desplazar | ✅ por probar en el Note 9 | Ajustes > Apariencia (`kiwi-barra-siempre-visible`). Apagado por defecto; con videos en pantalla completa se oculta igual |
| No borrar lo escrito al tocar la barra | ✅ por probar en el Note 9 | Ajustes > Apariencia (`kiwi-direccion-sin-borrar`). Apagado por defecto. La dirección de la página se queda seleccionada |
| Reacomodar texto al hacer zoom | ✅ por probar en teléfonos | Ajustes > Accesibilidad > **Ajustar el texto al hacer zoom** (`helium/ui/kiwi-texto-al-zoom`). Apagado por defecto. Actúa al soltar los dedos, conserva el lugar de la lectura y deja quietas las barras fijas. Kiwi: `text_rewrap` |
| Selector de pestañas clásico / lista | ✅ por probar en el Note 9 | Ajustes > Apariencia > **Cómo mostrar las pestañas** (`kiwi-pestanas-en-lista`): cuadrícula de Chromium (**de fábrica**), lista clásica de títulos o buzón de carpetas (tarjetas encimadas con el título y un trozo de la página). Al salir con otra opción, pregunta si reiniciar. Por dentro, un grupo de pestañas sigue en cuadrícula |

## 4. Modo noche y apariencia

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Tema oscuro de la app | ✅ | Chromium 158: Ajustes > Tema |
| Oscurecer páginas web | ✅ por probar en teléfonos | Ajustes > Apariencia > Tema > **Forzar tema oscuro para sitios**: apagado de fábrica y solo con el tema oscuro (`kiwi-modo-noche-grises`). Las excepciones por sitio están en Configuración de sitios |
| Modo noche en escala de grises y con contraste ajustable | ✅ por probar en el Note 9 | Ajustes > Apariencia > Tema > **Modo oscuro avanzado**: grises (interruptor), contraste (5 niveles) y brillo de las fotos (5 niveles), que se combinan (`kiwi-modo-noche-grises`). Al salir con cambios, pregunta si reiniciar para aplicarlos (`kiwi-aviso-reinicio`) |

## 5. Privacidad y descargas

| Función de Kiwi | Estado en NXT | Nota |
|---|---|---|
| Bloquear cookies de terceros | ✅ | Base (Vanadium) |
| Borrar datos al salir | ✅ por probar en teléfonos | Ajustes > Privacidad y seguridad (`salir-borra-los-datos`): se elige qué borrar. También borra al volver a abrir, por si Android cerró el navegador sin avisar. Las pestañas se quedan, pero con el historial elegido olvidan sus páginas anteriores (INFORME 10.103). Todo apagado por defecto. La base solo tenía una bandera de `chrome://flags` |
| Limpiar los enlaces que copias o compartes | ✅ por probar en teléfonos | Kiwi no lo tenía. Protección contra el rastreo (`sin-rastreo-al-compartir`). Apagado por defecto |
| Pedir a los sitios que no rastreen (Do Not Track) | ✅ por probar en teléfonos | Encendido de fábrica (`kiwi-privacidad-de-fabrica`); se apaga en Ajustes > Privacidad y seguridad |
| Sin cuenta de Google | ✅ por probar en teléfonos | Sin botón de cuenta, sin **Tú y Google** y sin invitaciones a iniciar sesión (`kiwi-sin-cuenta-de-google`). Las sugerencias de búsqueda y **Tocar para buscar** están en Ajustes > Privacidad y seguridad |
| Sin gestor de contraseñas de Google | ✅ por probar en teléfonos | Se quitó de Ajustes, de su buscador y del menú (`kiwi-privacidad-de-fabrica`): en esta base no guardaba nada. Otro gestor se elige en Configuración de Autocompletar |
| Quitar AMP | ✅ parcial | Base (Cromite) ❓ confirmar si redirige a la página original |
| Proteger pestañas de incógnito (sin capturas) | ✅ | Chromium 158. Para pedir huella al volver a ellas: Ajustes > Privacidad y seguridad, desde Android 11 |
| Aceptar avisos de cookies solo | 🔧 Más adelante | Sin año fijo; uBlock ya oculta muchos banners. Kiwi: `accept_cookie_consent` |
| Cerrar todas las pestañas al salir | ✅ por probar en el Note 9 | La base ya lo trae (de Cromite) en Ajustes > Privacidad y seguridad. `kiwi-cerrar-pestanas-al-salir` corrige que también borrara las pestañas al cambiar de tema, borra sus grupos en cada sesión (INFORME 10.103) y pone los textos en español |
| Cerrar el navegador al cerrar la última pestaña | ⛔ descartada | Descartada para 2027: preferencia menor. Kiwi |
| Preferir apps nativas (Maps, YouTube...) | ⛔ descartada | Descartada para 2027. Kiwi: `open_in_external_app` |
| Gestor de descargas externo (ADM) | ✅ por probar en teléfonos | Ajustes > Descargas > "Descargar con otra app" (`kiwi-usar-otra-app-para-descargar`). Apagado por defecto. Con un proxy en el navegador baja aquí, o pregunta si lo enciendes (INFORME 10.102). Kiwi: `enable_external_download_manager` |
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
