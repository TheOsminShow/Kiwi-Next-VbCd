# Extensiones propias de Kiwi NXT

## Incluidas en el navegador

Kiwi NXT trae instaladas **Kiwi NXT DevKit**, **Tamper Dev** (MV3) y **uBlock Origin** (MV2, la versión completa). No hay que bajar nada.

| Extensión | Versión | ID fijo | De dónde sale |
|---|---|---|---|
| Kiwi NXT DevKit | 1.3.1 | `daeaildgcdpanmpafgjopdcddbljnclm` | carpeta `kiwi-devkit/` |
| Tamper Dev | 2.1.0 | `daaabidocimgmoahfgmiekilfmenicke` | `tamper-dev-mv3.zip` (tu versión MV3) |
| uBlock Origin | 1.78.0 | `bncimfmgabhhplnbdohifclfceoimpjo` | `ublock-origin.zip` (`uBlock0_1.78.0.chromium.zip` de sus releases, sin cambios) |

**Cómo se comporta:**
1. La primera vez que abres el navegador, las instala solas (unos segundos después de arrancar).
2. Si una versión nueva del navegador trae una versión nueva de ellas, las actualiza. Tus datos se conservan: el ID no cambia.
3. **Si quitas una, no vuelve.** Para recuperarla, instala su zip a mano con **+ .crx / .zip**: se sigue actualizando como antes.
4. **Si una se pierde sin que la quites, vuelve sola** la siguiente vez que abres el navegador, con sus ajustes y filtros. Los `.zip` van dentro del APK, así que no se pueden borrar por error.
5. **Si ya tenías una con el mismo nombre** (por ejemplo, uBlock Origin instalado desde su `.zip`), se queda la tuya y no se agrega otra.
6. Funcionan con el **Modo de desarrollador apagado**, igual que cualquier extensión que instales desde un `.zip` (como en Kiwi). Para volver a la regla de Chromium (extensiones .zip apagadas sin modo desarrollador): `chrome://flags/#kiwi-unpacked-require-developer-mode`.

**uBlock Origin se actualiza solo en el repositorio.** El navegador no puede actualizar el código de uBlock Origin por su cuenta (va instalado desde un `.zip`, sin dirección de actualización), pero sus **listas de filtros sí se actualizan solas** en el teléfono, que es lo que importa para la protección. Para el código:
1. Cada lunes, el flujo **Actualizar uBlock Origin** (Actions) revisa si salió una versión estable nueva (las de prueba, como `1.77.5rc4`, no cuentan).
2. Si salió, baja `uBlock0_<versión>.chromium.zip` de [sus releases](https://github.com/gorhill/uBlock/releases), revisa que sea uBlock Origin MV2 con la versión correcta, regenera el parche y abre un pull request. Tú solo lo revisas y lo unes.
3. Compilas como siempre. Quien ya tenga Kiwi NXT recibe el uBlock Origin nuevo al instalar el APK encima, con sus filtros y ajustes.

Si GitHub no deja que Actions abra pull requests, el flujo deja la rama lista y el enlace para abrirlo con un toque (o activa **Settings** > **Actions** > **General** > **Allow GitHub Actions to create and approve pull requests**). También puedes correrlo a mano con una versión concreta, o en tu PC: `./scripts/08-actualizar-ublock.py` (y `--revisar` para solo preguntar). Al compilar, el primer trabajo avisa si ya hay un uBlock Origin más nuevo que el incluido.

**Para cambiar lo demás que viene incluido** (por ejemplo, una versión nueva de Tamper Dev):
1. Reemplaza `extensiones/tamper-dev-mv3.zip` por el nuevo (o cambia la carpeta `kiwi-devkit/`).
2. Corre `./scripts/07-extensiones-incluidas.py`. Regenera `patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch`.
3. Sube los dos cambios. Si se te olvida el paso 2, la compilación de GitHub se detiene en el primer trabajo ("Revisar") y te dice qué falta.

La lista y las llaves fijas están en `incluidas.json`. A Tamper Dev se le agregan su licencia (Apache 2.0, de Tamper Chrome de Google) y un aviso con el crédito (`licencias/`), y se le quitan los 3 archivos `es5` que solo cargan navegadores viejos: su zip baja de 542 KB a 304 KB.

**uBlock Origin** va tal como lo publica su autor (GPL-3.0, ya trae su `LICENSE.txt`). Solo se le agrega la `key` al manifest y un aviso (`KIWI-NXT-NOTICE.txt`) que dice ese cambio y dónde está su código. Trae sus listas de fábrica, incluidas las de **malware** (*Online Malicious URL Blocklist* y la de riesgos, *Badware risks*), y las actualiza solo. Pesa unos 4 MB: es lo que más crece el APK. La lista de **phishing** (*Phishing URL Blocklist*) queda apagada como la deja uBlock, porque es grande y gasta memoria. Quien la quiera: panel de uBlock > ⚙ > **Listas de filtros** > **Malware y seguridad** > marcarla > **Aplicar cambios**. Para phishing también están AdGuard DNS, Quad9 y otros en Ajustes > Privacidad > **Usar DNS seguro** ([cuál elegir](../docs/DNS-SEGURO.md)).

## Kiwi NXT DevKit (`kiwi-devkit.zip`)

Herramientas de desarrollo para el teléfono, en lugar de las DevTools que Chromium para Android no trae. Usa `chrome.debugger` (la misma API de Tamper Dev), así que funciona en Kiwi NXT sin compilar nada.

![Menú rápido y pestaña del DevKit](kiwi-devkit-vista.png)

**Instalar:** ya viene en Kiwi NXT (ver arriba). En otro navegador, o si lo quitaste: baja `kiwi-devkit.zip` al teléfono > `chrome://extensions` > **+ .crx / .zip** > elige el zip. Si tenías "Kiwi NXT Velocidad de red", quítala: el DevKit la reemplaza.

**Usar:**
1. En la página que quieres revisar, toca el icono del DevKit.
2. **Menú rápido:** elige una velocidad (recarga la página sola) o toca **Abrir DevKit**.
3. **Pestaña del DevKit > Red:** velocidad, **Recargar la página**, resumen (peticiones, transferido, DOMContentLoaded, carga) y lista de peticiones con estado, tipo, tamaño y tiempo. Se puede filtrar por nombre.
4. **Pestaña del DevKit > Aplicación** (como Application de DevTools):
   - **Cookies**, también las `HttpOnly` que la página no puede ver: editar, borrar, crear (con Secure, HttpOnly, SameSite y días) y borrar todas.
   - **Local Storage** y **Session Storage**: ver, editar, borrar, agregar y vaciar.
   - **IndexedDB**: bases, tiendas (keyPath, índices, cantidad), registros de 50 en 50 con fechas y listas, borrar un registro, vaciar una tienda y borrar la base.
   - **Cache Storage**: cachés y sus entradas; borrar una entrada o la caché.
   - **Service workers**: alcance, script y estado; buscar actualización y desregistrar.
   - **Almacenamiento**: uso y cuota con desglose, y **Borrar datos del sitio**.
   - Lo que borra mucho pide **tocar dos veces**.
5. **Pestaña del DevKit > Fuentes** (como Sources de DevTools):
   - Archivos de la página agrupados por servidor: HTML, JS, CSS, imágenes, tipografías e `iframe`. Filtros por tipo y buscador.
   - **Scripts en línea y eval**, también los que no tienen archivo propio.
   - **Visor** con colores, números de línea y **Buscar en el archivo** (↑ ↓, sin importar mayúsculas).
   - **{ } Formatear:** reparte el código minificado en líneas con sangría. Solo cambia espacios y saltos de línea: el código hace exactamente lo mismo.
   - **Copiar** y **Descargar** lo que se ve (formateado o no). Imágenes con sus medidas y tipografías con una muestra.
   - Un `debugger;` en la página no la detiene.
6. **Pestaña del DevKit > Rendimiento** (como Performance de DevTools):
   - **Métricas:** LCP, INP, CLS, FCP y TTFB de cada navegación, también de las **navegaciones suaves** de una SPA (cambian la URL sin recargar). Verde, naranja o rojo con los umbrales de web.dev, y qué elemento fue el LCP y qué toque fue el INP.
   - **Interacciones:** cada toque o tecla con su tiempo repartido en espera, código y pintado, y el **script culpable** (por ejemplo `BUTTON#comprar.onclick · app.js · 300 ms`). Filtro "solo las lentas".
   - **Memoria:** memoria JS, nodos del DOM, listeners, hilo principal ocupado, layouts y estilos, con gráfico de los últimos 3 minutos.
   - **Grabar traza:** "Grabar" o "Grabar recarga". Guarda un `.json` que se abre en una PC con DevTools > Rendimiento > Cargar perfil, o en ui.perfetto.dev.
   - **Recargar y medir** mide desde el inicio. Si abres el panel tarde, avisa que los toques rápidos de antes no cuentan.
7. Mientras hay una velocidad activa o el DevKit está abierto, Chromium avisa que la extensión está depurando la página: es normal. Con **Sin modificación** y el DevKit cerrado, el aviso se quita solo.

**Perfiles de red**

| Perfil | Bajada / subida | Latencia | Fuente |
|---|---|---|---|
| Sin modificación | velocidad real | n/a | n/a |
| 5G | 100 / 50 Mbps | 20 ms | Propuesta (no hay perfil estándar) |
| 4G Rápido (4G+) | 40 / 15 Mbps | 40 ms | Propuesta |
| 4G Lento (4G) | 9 / 9 Mbps | 170 ms | WebPageTest "4G" |
| 3G Rápido (HSPA+ 3.5G) | 1.6 Mbps / 768 Kbps | 150 ms | WebPageTest "3G Fast" |
| 3G Lento (UMTS) | 400 / 400 Kbps | 400 ms | WebPageTest "3G Slow" |
| 2G | 280 / 256 Kbps | 800 ms | WebPageTest "2G" |
| Modo avión / Sin conexión | 0 | n/a | n/a |

Para cambiar un perfil: `kiwi-devkit/perfiles.js`.

**Probado** en Chromium 158.0.8127.88 (la misma versión de Kiwi NXT), 16 de 16 comprobaciones:

| Descarga de 100 KB | Sin modificación | 5G | 4G+ | 4G | 3G+ | 3G | 2G | Sin conexión |
|---|---|---|---|---|---|---|---|---|
| Tiempo | 4 ms | 35 ms | 65 ms | 267 ms | 665 ms | 2.46 s | 3.73 s | falla |

También probado: la insignia sigue después de recargar, la página de prueba carga en 2.98 s con 3G Lento y en 17 ms sin modificación, se lista el 404, y al cerrar el DevKit se suelta la página.

![Panel Aplicación: cookies, IndexedDB y almacenamiento](kiwi-devkit-aplicacion.png)

**Aplicación probada** en Chromium 158.0.8127.88, 21 de 21 comprobaciones contra una página con datos de todo tipo:
- Cookies: la `HttpOnly` aparece; editar, borrar y crear se reflejan en la página.
- Local y Session Storage: editar, borrar y agregar se reflejan en la página.
- IndexedDB: muestra 2 tiendas con su número de registros y valores con fecha y lista; borrar un registro y vaciar una tienda funcionan.
- Cache Storage: lista 2 entradas y borra una.
- Service workers: desregistrar funciona.
- **Borrar datos del sitio** deja todo en cero, incluida la cookie HttpOnly.

Las 16 comprobaciones de la fase 1 se repitieron después: siguen pasando.

**Cómo lee el almacenamiento:** en la 158, el protocolo no deja a las extensiones usar `DOMStorage`, `IndexedDB` ni `ServiceWorker`. El DevKit los lee dentro de la página en un "mundo aislado": ve el mismo almacenamiento, pero no las variables de la página, y la página no lo ve a él. Solo cubre el marco principal: los `iframe` de otros sitios no aparecen.

![Panel Fuentes: archivos de la página y visor con código formateado](kiwi-devkit-fuentes.png)

**Fuentes probado** en Chromium 158.0.8127.88, 29 de 29 comprobaciones:
- Lista los 8 archivos de la página de prueba (también el `iframe`), sus scripts en línea y el `eval`. Filtros y buscador funcionan.
- **Formatear no cambia el significado:** el árbol sintáctico queda igual en lodash, jQuery, Preact, Vue, Moment, D3 y Bootstrap (JS y CSS), y en casos difíciles: código sin punto y coma, plantillas con líneas vacías, regex con llaves. En HTML, el árbol DOM queda igual.
- D3 (274 KB): formatear, colorear y mostrar sus 9,220 líneas tarda 0.47 s en la PC de pruebas. En el Note 9 tardará más. Desde 1.5 MB se muestra sin colores.
- Un `<img onerror>` dentro del código se ve como texto: en el DevKit no se crea ni se ejecuta nada.
- HTML con `Cache-Control: no-store` (Chromium no lo guarda): el DevKit lo vuelve a pedir con las cookies de la página y avisa que puede no ser idéntico. Si el DevKit estaba abierto durante la carga, usa la respuesta original que vio Red.
- Al recargar con Fuentes abierto, el `debugger;` de la página no la detiene y la lista se actualiza sola.
- Al cerrar el DevKit con una velocidad activa, se apaga la lectura de scripts y la velocidad sigue.

Red (16 de 16) y Aplicación (21 de 21) se repitieron después: siguen pasando.

![Panel Rendimiento: métricas por navegación, interacciones y memoria](kiwi-devkit-rendimiento.png)

**Rendimiento probado** en Chromium 158.0.8127.88 con una SPA de prueba, 18 de 18 comprobaciones:
- TTFB, FCP y LCP de la carga son **iguales** a los que mide la propia página (en una corrida: 12.3 / 56.0 / 452.0 ms). El LCP señala la imagen correcta.
- Navegación suave detectada sola (`/pagina2`, tipo push) con su FCP, LCP y CLS. Su CLS (0.199) es igual al que calcula la página, y no se mezcla con el de la carga (0).
- Toque lento: INP 304 ms (mejorable), repartido en espera 1 ms, código 301 ms y pintado 3 ms, con el script `BUTTON#lento.onclick`.
- "Recargar y medir" empieza a medir desde el inicio (a los 18 ms en una corrida) y guarda la carga anterior.
- Memoria: los nodos suben de 105 a 5,107 al agregar 5,000.
- Las 2 trazas se abrieron con el motor de trazas de DevTools: encuentra la página, el clic y en "Grabar recarga" la navegación con FCP y LCP.
- Al cerrar el DevKit con una velocidad activa, se quita el medidor de la página y se apaga Performance; la velocidad sigue.

Red (16 de 16), Aplicación (21 de 21) y Fuentes (29 de 29) se repitieron después: siguen pasando.

**Límites de Chromium 158 para extensiones:** no hay botón para liberar memoria (`HeapProfiler` y `Memory` están bloqueados) y la traza solo trae el proceso de la página (las capturas de pantalla y el proceso del navegador no entran). DevTools la abre igual: el DevKit le agrega el evento de inicio que falta.

**Fase 5 (incluidas en el navegador):** ver la sección del principio y `docs/PLAN-DEVKIT.md`.

Para volver a crear el zip después de cambiar el código:
```bash
cd extensiones/kiwi-devkit && rm -f ../kiwi-devkit.zip && zip -q -r -X ../kiwi-devkit.zip manifest.json *.js *.html *.css iconos
```
