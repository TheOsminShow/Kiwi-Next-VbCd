# Extensiones propias de Kiwi NXT

## Incluidas en el navegador

Kiwi NXT trae instaladas **Kiwi NXT DevKit**, **Kiwi NXT Tienda**, **Kiwi NXT Proxy**, **Tamper Dev** (MV3) y **uBlock Origin** (MV2, la versión completa). No hay que bajar nada.

| Extensión | Versión | ID fijo | De dónde sale |
|---|---|---|---|
| Kiwi NXT DevKit | 0.2.7 | `daeaildgcdpanmpafgjopdcddbljnclm` | carpeta `kiwi-devkit/` |
| Kiwi NXT Tienda | 0.2.7 | `hcjdabmnhcdmbbbhgpengebklglfamnc` | carpeta `kiwi-tienda/` |
| Kiwi NXT Proxy | 0.0.7 | `imdgcdkopomfgcdgjmdgfpdcigglmicp` | carpeta `kiwi-proxy/` |
| Tamper Dev | 2.1.0 | `daaabidocimgmoahfgmiekilfmenicke` | `tamper-dev-mv3.zip` (tu versión MV3) |
| uBlock Origin | 1.78.2 | `bncimfmgabhhplnbdohifclfceoimpjo` | `ublock-origin.zip` (`uBlock0_1.78.2.chromium.zip` de sus releases, con los 2 cambios de `cambios/`) |

**Tema claro y oscuro:** Kiwi NXT DevKit, Tienda y Proxy traen un interruptor arriba, con un sol y una luna. Si no lo tocas, siguen al navegador o al teléfono y cambian solas con ellos. Si lo tocas, manda lo que elegiste. Para que vuelvan a seguir al teléfono, elige **Sistema** en sus ajustes.

**Cómo se comporta:**
1. La primera vez que abres el navegador, las instala solas (unos segundos después de arrancar).
2. Si el navegador trae otra versión de ellas, las cambia por esa. Tus datos se conservan: el ID no cambia. Si pusiste una a mano encima, solo la cambia por una más nueva.
3. **Si quitas una, no vuelve.** Para recuperarla, instala su zip a mano con **+ .crx / .zip**: se sigue actualizando como antes. Si el archivo no es igual al que trae Kiwi NXT (por ejemplo, un DevKit más nuevo), sale una advertencia de que reemplaza a la incluida: sigue solo si confías en quien te lo dio.
4. **Si una se pierde sin que la quites, vuelve sola** la siguiente vez que abres el navegador, con sus ajustes y filtros. Los `.zip` van dentro del APK, así que no se pueden borrar por error.
5. **Si ya tenías una con el mismo nombre** (por ejemplo, uBlock Origin instalado desde su `.zip`), se queda la tuya y no se agrega otra.
6. Funcionan con el **Modo de desarrollador apagado**, igual que cualquier extensión que instales desde un `.zip` (como en Kiwi). Para volver a la regla de Chromium (extensiones .zip apagadas sin modo desarrollador): `chrome://flags/#kiwi-unpacked-require-developer-mode`.

**uBlock Origin se actualiza con cada Kiwi NXT nuevo.** Si no quieres esperar, [Kiwi NXT Tienda lo baja de GitHub](#ublock-origin-desde-github). El navegador no puede actualizar el código de uBlock Origin por su cuenta (va instalado desde un `.zip`, sin dirección de actualización), pero sus **listas de filtros sí se actualizan solas** en el teléfono, que es lo que importa para la protección. Para el código:
1. Cada lunes, el flujo **Actualizar uBlock Origin** (Actions) revisa si salió una versión estable nueva (las de prueba, como `1.77.5rc4`, no cuentan).
2. Si salió, baja `uBlock0_<versión>.chromium.zip` de [sus releases](https://github.com/gorhill/uBlock/releases), revisa que sea uBlock Origin MV2 con la versión correcta, regenera el parche y abre un pull request. Tú solo lo revisas y lo unes.
3. Compilas como siempre. Quien ya tenga Kiwi NXT recibe el uBlock Origin nuevo al instalar el APK encima, con sus filtros y ajustes.

Si GitHub no deja que Actions abra pull requests, el flujo deja la rama lista y el enlace para abrirlo con un toque (o activa **Settings** > **Actions** > **General** > **Allow GitHub Actions to create and approve pull requests**). También puedes correrlo a mano con una versión concreta, o en tu PC: `./scripts/08-actualizar-ublock.py` (y `--revisar` para solo preguntar). Al compilar, el primer trabajo avisa si ya hay un uBlock Origin más nuevo que el incluido.

**Para cambiar lo demás que viene incluido** (por ejemplo, una versión nueva de Tamper Dev):
1. Reemplaza `extensiones/tamper-dev-mv3.zip` por el nuevo (o cambia la carpeta `kiwi-devkit/`, `kiwi-tienda/` o `kiwi-proxy/`).
2. Corre `./scripts/07-extensiones-incluidas.py`. Regenera `patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch`.
3. Sube los dos cambios. Si se te olvida el paso 2, la compilación de GitHub se detiene en el primer trabajo ("Revisar") y te dice qué falta.

La lista y las llaves fijas están en `incluidas.json`. A Tamper Dev se le agregan su licencia (Apache 2.0, de Tamper Chrome de Google) y un aviso con el crédito (`licencias/`), y se le quitan los 3 archivos `es5` que solo cargan navegadores viejos: su zip baja de 542 KB a 304 KB.

**uBlock Origin** parte del zip que publica su autor (GPL-3.0, ya trae su `LICENSE.txt`). El zip se guarda sin tocar, y al armar el parche se le ponen la `key`, el permiso `dns` y los 2 cambios de la carpeta `cambios/`, adaptados de otro proyecto GPL-3.0 (el crédito está en [`CREDITS.md`](../CREDITS.md#créditos-y-licencias)):

| Cambio | Qué da |
|---|---|
| `ublock-rastreadores-disfrazados.patch` | Descubre a los rastreadores que se hacen pasar por parte del sitio, como ya hace uBlock en Firefox. Se apaga en los ajustes de uBlock |
| `ublock-mas-ligero.patch` | Esconde los anuncios con menos trabajo: el navegador le dice qué nombres nuevos aparecieron en la página |

- Los dos necesitan que el navegador les ayude (parches `proteccion-2` y `rendimiento-2`), y solo le contesta al uBlock Origin que viene incluido. En otro navegador, uBlock trabaja como siempre.
- Si una versión nueva de uBlock no acepta un cambio, `07-extensiones-incluidas.py` se detiene y dice cuál. Se corrige ese `.patch`, o se quita de la lista `cambios` de `incluidas.json`.
- Si solo cambia un `.patch` y no la versión, el navegador también reinstala la extensión. Tus filtros se conservan.
- Se prueba en un navegador de verdad con `./pruebas/correr.sh ublock-navegador`.

Lleva un aviso (`KIWI-NXT-NOTICE.txt`) que dice estos cambios y dónde está su código. Trae sus listas de fábrica, incluidas las de **malware** (*Online Malicious URL Blocklist* y la de riesgos, *Badware risks*), y las actualiza solo. Pesa unos 4 MB: es lo que más crece el APK. La lista de **phishing** (*Phishing URL Blocklist*) queda apagada como la deja uBlock, porque es grande y gasta memoria. Quien la quiera: panel de uBlock > ⚙ > **Listas de filtros** > **Malware y seguridad** > marcarla > **Aplicar cambios**. Para phishing también están AdGuard DNS, Quad9 y otros en Ajustes > Privacidad > **Usar DNS seguro** ([cuál elegir](../docs/DNS-SEGURO.md)).

## Kiwi NXT Tienda (`kiwi-tienda.zip`)

Pone un botón **Añadir a Kiwi NXT** en las tiendas de Chrome, Edge y Opera. El botón propio de cada tienda no sirve aquí: solo instala en su navegador. También revisa, cuando tú lo pides, si tus extensiones tienen versión nueva.

**Usar:**
1. Toca el icono de Kiwi NXT Tienda y elige una tienda, o entra por tu cuenta a la ficha de una extensión.
2. Abajo sale una barra con el nombre y la versión. Toca **Añadir a Kiwi NXT**.
3. Se baja la `.crx` oficial. Al terminar sale el aviso de Kiwi NXT con los permisos: confirma ahí.

**Buscar actualizaciones:**
1. Toca el icono de Kiwi NXT Tienda y luego **Buscar actualizaciones**.
2. Sale tu lista con la versión que tienes y la que hay en su tienda. Primero van las que se pueden actualizar.
3. Toca **Actualizar**: se abre su ficha. Ahí toca **Añadir a Kiwi NXT** y confirma.

El navegador no revisa nada por su cuenta. Al tocar el botón, a cada tienda se le pregunta solo por las extensiones que vinieron de ella, sin decirle qué versión tienes. Cada tienda usa sus propios ID, por eso no se compara una extensión de Chrome con la de Edge. Las que pusiste a mano (un `.zip`, por ejemplo) salen en la lista, pero hay que revisarlas donde las bajaste. Las cinco incluidas se actualizan con Kiwi NXT, y uBlock Origin también desde GitHub.

### uBlock Origin desde GitHub

1. Toca **Buscar actualizaciones**. uBlock Origin sale de primero, con la versión que tienes y la última estable de [su autor](https://github.com/gorhill/uBlock/releases).
2. Toca **Actualizar**. La Tienda baja el `.zip` oficial, revisa que sea el que publicó su autor, lo prepara y lo guarda en tus descargas.
3. Toca **Abrir Extensiones**, luego **+ .crx / .zip**, y elige ese archivo.
4. Sale una advertencia de que reemplaza a uBlock Origin. Con ese archivo es normal: confirma. Tus filtros y ajustes se conservan.

**Versiones preliminares:** marca **Ver versiones preliminares**. Son de prueba: pueden fallar o dejar pasar anuncios. Si tienes una y quitas la marca, la Tienda ofrece **volver a la estable**.

- **No uses el `.zip` de GitHub sin preparar:** entra como otra extensión, sin tus filtros y sin las 2 mejoras de Kiwi NXT. La Tienda se las pone, junto con la identidad del incluido.
- **Si una mejora no entra en la versión nueva**, lo dice antes de guardar el archivo y tú decides.
- **El navegador respeta la que pusiste:** solo la cambia cuando trae una más nueva.
- Las piezas están en `kiwi-tienda/ublock.json`. Lo genera `07-extensiones-incluidas.py` con lo mismo que lleva el incluido: no se edita a mano.

**Si una tienda numera las versiones de otra forma:** algunas usan la fecha. uBlock Origin 1.78.0 sale en Edge como 2026.1220.78.0, que siempre parece mayor.

| Qué pasa | Qué hace la Tienda |
|---|---|
| Edge dice aparte la versión de siempre | Compara con esa: "En Edge Add-ons está la 1.78.0, enlistada como 2026.1220.78.0" |
| No hay forma de saberla | Avisa que esa tienda parece numerar de otra forma y ofrece **Ver ficha** en vez de **Actualizar** |
| Es otra copia de una incluida, y la de Kiwi NXT es igual o más nueva | Dice que te basta con la que ya viene |

**Si la tienda no entrega la extensión** a este navegador, la barra lo dice. En Edge y Opera ofrece **Descargar desde crx4chrome**, que abre la búsqueda con el nombre ya escrito. Es un sitio externo que copia la tienda de Chrome y a veces trae versiones viejas: revisa la versión y el autor antes de instalar.

| Tienda | De dónde baja | Formato |
|---|---|---|
| Chrome Web Store | `clients2.google.com` (la dirección con la que se actualiza Chrome) | CRX3 |
| Edge Add-ons | `edge.microsoft.com` y el servidor de descargas de Microsoft, siempre por `https`: si no contesta así, la barra da error y no baja nada | CRX3 en lo que se probó |
| Opera Addons | `addons.opera.com` | CRX2, el formato viejo. Necesita el parche `kiwi-crx2`: no funciona en la r4 ni anteriores |

**Bueno saber:**
- **MV2 y MV3 entran las dos.** Pero la tienda de Chrome ya no entrega algunas MV2, como uBlock Origin. Kiwi NXT ya lo trae.
- **Lo que instales así no se actualiza solo.** Usa **Buscar actualizaciones** de vez en cuando.
- No todas las extensiones de escritorio funcionan en un teléfono.
- **La tienda de Edge** manda a los teléfonos a bajar la app de Edge. Para poder verla, la extensión pide esa página como si fuera una computadora. Solo ahí: en los demás sitios no cambia nada.
- No guarda datos tuyos. Solo pregunta a la tienda de la ficha que tengas abierta, o a las tiendas de tus extensiones y a GitHub cuando tocas **Buscar actualizaciones**. Solo recuerda el tema y si quieres ver preliminares. Para armar esa lista usa el permiso de ver las extensiones instaladas, y la lista no sale del teléfono.

**Pruebas** (`pruebas/devkit/tienda.js`, 48 comprobaciones con tiendas simuladas): las tres tiendas, cambiar de ficha sin recargar, tienda caída, extensión que no se entrega, crx4chrome, la barra en una página más ancha que el teléfono y buscar actualizaciones. A mano, contra las tiendas reales y en Chromium de escritorio: uBlock Origin desde Edge y Opera, y uBlock Origin Lite desde Chrome. **Buscar actualizaciones** también se probó contra las tres tiendas reales, con versiones viejas simuladas. Lo de uBlock Origin va aparte (`pruebas/devkit/tienda-ublock.js`, 26 comprobaciones).

## Kiwi NXT Proxy (`kiwi-proxy.zip`)

Usa tus proxies HTTP, HTTPS, SOCKS4 y SOCKS5, con usuario y contraseña, y los junta en perfiles. Viene apagada: no hace nada hasta que tocas **Conectar**.

**Usar:**
1. Toca el icono de Kiwi NXT Proxy, luego **Servidores y perfiles** y **Pegar lista**.
2. Pega tus proxies, uno por línea, como te los da tu proveedor: `ip:puerto@usuario:contraseña`, `ip:puerto:usuario:contraseña`, `usuario:contraseña@ip:puerto` o `socks5://...`. También acepta un archivo de Clash (solo sus proxies HTTP y SOCKS5).
3. Si no sabes el tipo, toca **Detectar el tipo** en el servidor. "HTTP/HTTPS" en la página de un proveedor casi siempre es de tipo **HTTP**. Si tiene usuario, primero prueba solo HTTPS, y te avisa antes de mandar tu contraseña sin cifrar para probar los demás.
4. Toca **Conectar**. Arriba sale la IP y el país con que te ven los sitios.

| Función | Qué hace |
|---|---|
| **Perfiles** | Varios servidores juntos, para todos los sitios, solo para algunos o para todos menos algunos |
| **Conexión inteligente** | Prueba todos los caminos, usa el más rápido que conecte y busca otro si se cae |
| **Otros puertos** | Si tu proveedor atiende en varios puertos, los prueba todos y usa los que tu red deja pasar |
| **Servidor de entrada, o puente** | Entras por un servidor HTTPS tuyo y sales por el proxy comprado. Tu red solo ve el tuyo |
| **País** y **Otra IP** | En proveedores que lo llevan en el usuario o en la contraseña (NaProxy, Novada, IPRoyal y parecidos), cambia el país o pide otra IP |
| **Mi red** | Dice qué bloquea tu red y qué te sirve ahí, sin necesitar un servidor. También revisa un servidor y le busca otro camino |
| **Guías** | Cómo tener tu propio VPS de puente sin saber Linux, y qué VPN usar si no quieres rentar nada |
| **Ruido en la conexión** | Visitas de relleno por el proxy, con tamaños y tiempos al azar. Viene apagado |

**Si el proxy se cae, no sales con tu IP.** Los sitios dejan de cargar hasta que vuelva o la apagues. Mientras está conectada, las llamadas de los sitios (WebRTC) tampoco muestran tu IP. Si tus llamadas no conectan, en **Ajustes > Privacidad y seguridad > Protección contra el rastreo > Avanzado** puedes apagar **Proteger las llamadas cuando hay un proxy**: entonces los sitios sí podrán ver tu IP de verdad.

**En Incógnito no va el proxy** si no le das permiso a la extensión: en `chrome://extensions`, en los detalles de Kiwi NXT Proxy, activa **Permitir en Incógnito**. Sin eso, esas pestañas salen con tu IP.

**Privacidad:** los servidores, sus contraseñas y las llaves de tu VPS se guardan solo en el teléfono, sin cifrar aparte, como los de cualquier extensión. Para saber tu IP abre `/cdn-cgi/trace` de Cloudflare a través del proxy, solo al conectar o probar. **Revisar mi red** visita varios sitios sin el proxy: esos sitios ven tu IP y tu red ve que los pediste. Con un proxy puesto, mientras dura la revisión esos sitios no abren en ninguna pestaña, para que otra página no los use y vea tu IP. Si la extensión está apagada pero el navegador usa otro proxy, mientras tanto no carga ninguna otra página. Para más cuidado, cierra las demás pestañas antes de revisar. La pantalla dice cuáles son antes de empezar, y el resultado no sale del teléfono.

### En redes que bloquean los proxies

**No es magia:** un proxy HTTP o SOCKS viaja sin disfraz, y eso no se puede arreglar solo desde el teléfono. Hay que llegar a él por dentro de otra cosa. "Smart Routing" de Proton tampoco lo hace: sirve para dar IP de un país con servidores en otro.

1. **Mi red > Revisar mi red.** Tarda cerca de medio minuto. Dice si el bloqueo es por DNS, por el nombre del sitio, por dirección IP, por puertos o porque reconocen el proxy, si pasa UDP y si cortan las descargas. Al final dice qué sirve, qué quizá sirve y qué no serviría en esa red.
2. **Mi red > Buscar un camino.** Prueba tu servidor en otros puertos y con otros tipos, y ofrece guardar el que pase. Si tiene usuario y lo usas solo cifrado, prueba solo HTTPS: con otro tipo, tu red podría leer su contraseña.
3. **La VPN que ya te funciona.** Enciéndela en el teléfono y deja conectado tu perfil. El navegador llega al proxy por dentro de la VPN, y los sitios ven la IP del proxy.
4. **Un VPS tuyo de puente.** Está abajo.
5. **Una app con VLESS + REALITY, Trojan o Hysteria2**, si tienes un servidor de esos. En **Más** se agrega con un toque: v2rayNG, FlClash, NekoBox, ByeDPI y Orbot.

En **Más > Contra bloqueos** eliges qué caminos usar: el más rápido, primero los cifrados, o solo los cifrados. Ahí también dice qué trae ya el navegador: DNS seguro y **Partir el inicio de las conexiones seguras** (Ajustes > Protección contra el rastreo).

En la red de un trabajo o una universidad, revisa qué permiten sus reglas.

### Tu VPS de puente, sin saber Linux

Un VPS es una computadora encendida siempre, en otra red, de unos 5 dólares al mes. La extensión escribe todos los comandos: tú pegas un guion al crearlo.

| | Puente HTTPS | VLESS + REALITY |
|---|---|---|
| Qué se instala en el teléfono | Nada | v2rayNG o FlClash |
| Qué ve tu red | Una página segura en el puerto 443 | Una visita a un sitio conocido, con su certificado |
| Dominio | El tuyo, o uno gratis hecho con la IP | No hace falta |
| Para qué redes | Universidades, trabajos, operadores | También donde revisan el contenido |
| Qué programa usa | Caddy con `forwardproxy` | Xray |

**El puente HTTPS para tu proxy comprado:** teléfono → tu VPS por el 443 → tu proxy HTTP o SOCKS5 → el sitio.

1. En **Guías > VPS de puente**, toca **Hacer el guion** y **Copiar el guion**.
2. Crea el VPS con Ubuntu 24.04 y pega el guion en la casilla **Startup Script**, **User Data** o **Cloud-init**. Si tu proveedor no la tiene, la guía dice cómo pegarlo en su consola web.
3. Espera unos 5 minutos, escribe la IP del VPS y toca **Comprobar**.
4. Toca **Agregar a Servidores**, elige tu proxy y toca **Pasar por el puente**.

El puente es HTTPS y no SOCKS5 por 2 razones: Chromium no acepta otro tipo como primer salto, y SOCKS5 viaja sin cifrar, así que tu red lo reconocería.

**Cómo queda el servidor:** solo abre SSH y los puertos que usa. Pide usuario y contraseña, y a quien no los tiene le enseña una página normal. No deja entrar a la red interna del proveedor. Lo que hizo queda en `/var/log/kiwi-vps.log`.

**Si hiciste un VPS de puente antes de la versión 0.0.6**, copia el guion otra vez y córrelo como root en ese VPS: trae un arreglo de seguridad. Si no tocas **Hacer otras claves**, lo que ya guardaste en Servidores sigue igual.

**Si hiciste un VPS con VLESS + REALITY que sale por tu proxy comprado** antes de la versión 0.0.5.2, copia el guion otra vez y córrelo en ese VPS: la extensión no puede cambiar un servidor que ya está hecho. Desde esa versión, las búsquedas de nombres que la app manda por UDP se le preguntan siempre a `1.1.1.1`, aunque en la app pongas otro DNS.

**Si prefieres hacerlo a mano con Caddy** (cambia el dominio, el usuario, la contraseña y el nombre secreto):

```bash
xcaddy build --with github.com/caddyserver/forwardproxy
```

```text
{
	order forward_proxy before file_server
}
:443, tu-dominio.com {
	forward_proxy {
		basic_auth usuario contraseña
		hide_ip
		hide_via
		probe_resistance un-nombre-secreto.test
	}
	file_server {
		root /var/www/html
	}
}
```

El `:443,` delante del dominio hace falta: sin él, Caddy contesta a todo con una página vacía y no hace de proxy. Agrégalo en la extensión como tipo **HTTPS**, puerto 443, con el nombre secreto en **Dominio secreto**. Ese nombre no puede terminar en `.localhost`, como en otras guías: Chromium nunca lo manda al proxy.

**Solo en Kiwi NXT:** SOCKS5 con contraseña y el puente necesitan los parches `kiwi-socks5-con-clave` y `kiwi-encadenar-proxies`, que llegan en la versión que siga a la `v159.0.8154.112-r3`. En otro Chromium la extensión funciona sin esas 2 cosas.

### Ruido en la conexión

Se enciende en **Más**. Después de abrir una página, baja partes al azar de sitios conocidos por el mismo proxy, para que sea más difícil saber qué visitas mirando la conexión desde fuera. Tiene 3 niveles, un tope por día (20 MB de fábrica) y la lista de sitios se puede cambiar. No trabaja si el proxy está apagado, con el ahorro de datos encendido ni mientras no navegas, y nunca sale con tu IP.

**No pasa bloqueos:** no cambia el puerto, la dirección ni el saludo del proxy. Es distinto del ruido de Protección contra el rastreo, que viene de Helium y cambia lo que los sitios miden de tu teléfono. Se pueden usar los dos.

**Pruebas:** `pruebas/devkit/proxy.js`, `proxy2.js`, `red-bloqueada.js`, `disfraz.js` y `vps.js`, con proxies y redes de mentira. `vps-real.js` usa Caddy, Xray y mihomo de verdad ([cómo correrla](../pruebas/README.md#el-vps-con-los-programas-de-verdad)).

## Kiwi NXT DevKit (`kiwi-devkit.zip`)

Herramientas de desarrollo para el teléfono, en lugar de las DevTools que Chromium para Android no trae. Usa `chrome.debugger` (la misma API de Tamper Dev), así que funciona en Kiwi NXT sin compilar nada.

<p align="center"><img src="../docs/capturas/guia-devkit.webp" alt="Menú rápido del DevKit y su pestaña Red" width="620"></p>

**Instalar:** ya viene en Kiwi NXT (ver arriba). En otro navegador, o si lo quitaste: baja `kiwi-devkit.zip` al teléfono > `chrome://extensions` > **+ .crx / .zip** > elige el zip. Si tenías "Kiwi NXT Velocidad de red", quítala: el DevKit la reemplaza.

**Usar:**
1. En la página que quieres revisar, toca el icono del DevKit.
2. **Menú rápido:** elige una velocidad (recarga la página sola) o toca **Abrir DevKit**.
3. **Pestaña del DevKit > Red** (como Network de DevTools): arriba, una barra con **Recargar la página**, **Limpiar lista**, el filtro, **Velocidad** y **Opciones**. Debajo, el resumen (peticiones, transferido, recursos, DOMContentLoaded, carga) y la lista de peticiones con estado, método, tipo, iniciador, tamaño, tiempo y una barra de cascada. En el teléfono los botones son iconos: deja el dedo encima y sale su nombre.
   - **Filtros:** por tipo (Fetch/XHR, Doc, CSS, JS, Img, Media, Socket, Wasm, Con error…) y por texto. Con `-` al inicio, excluye.
   - **Tocar una petición** abre su detalle: **Encabezados** (los reales, de petición y respuesta, más quién la pidió), **Cookies** (las que se mandaron y las que no, con el porqué; también las `HttpOnly`), **Carga** (parámetros de la URL, formulario o JSON enviado), **Respuesta** (texto con colores y { } Formatear, imágenes, o descargar) y **Tiempos** (DNS, conexión, TLS, espera, descarga, y los `Server-Timing`).
   - En el detalle, **URL** y **cURL** copian la petición (el cURL es para una terminal con bash: Linux, WSL o Git Bash; en el símbolo del sistema de Windows no sirve). Los **WebSocket** salen con sus mensajes.
   - En **Opciones** (el icono de los controles): ordenar por más pesadas o más lentas, **Conservar la lista** al recargar, **Sin caché** mientras el DevKit está abierto y **Guardar HAR** para abrirlo en DevTools de una PC. Sin la casilla **Incluir cookies, claves y valores de las direcciones**, el archivo no lleva cookies, datos enviados, encabezados privados ni los valores que van después de `?`. Las rutas sí van: si una lleva una clave, como en un enlace para recuperar la cuenta, bórrala antes de compartirlo.
4. **Pestaña del DevKit > Consola** (como Console de DevTools):
   - **Registros** de la página y de sus `iframe`: `console.log`, avisos, errores, excepciones y peticiones que fallan. Se filtran por nivel y por texto. Toca un objeto para ver lo que tiene dentro.
   - **Ejecutar JavaScript** en la página, abajo. Trae las teclas que cuestan en el teléfono, como `{ }` y `=>`, y recuerda lo que ya escribiste (flechas arriba y abajo, con teclado).
   - **Conservar** guarda los registros al cambiar de página. Se quedan los últimos 1000.
   - Se enciende al abrir su pestaña por primera vez, y trae lo que la página ya había escrito. Si no la abres, no gasta nada.
5. **Pestaña del DevKit > Aplicación** (como Application de DevTools):
   - **Cookies**, también las `HttpOnly` que la página no puede ver (llevan un candado). Cada una es una fila: tócala para ver el valor completo y sus datos. Se puede editar, copiar el valor, borrar, crear (con Secure, HttpOnly, SameSite y días), ver las de **todo el sitio** (subdominios incluidos), **Copiar todas** y buscar.
   - **Pasar sesión:** ver más abajo.
   - **Local Storage** y **Session Storage**: ver, editar, borrar, agregar, vaciar y **Copiar todo**.
   - **IndexedDB**: bases, tiendas (keyPath, índices, cantidad), registros de 50 en 50 con fechas y listas, borrar un registro, vaciar una tienda y borrar la base.
   - **Cache Storage**: cachés y sus entradas; **ver el contenido** guardado (texto con colores o imagen); borrar una entrada o la caché.
   - **Service workers**: alcance, script y estado; buscar actualización, desregistrar y **saltarlos** (pedir todo a la red).
   - **Almacenamiento**: uso y cuota con desglose, y **Borrar datos del sitio**.
   - **Manifiesto**: nombre, cómo se ve, iconos, colores y si se puede instalar como app (y por qué no, si no).
   - **Marcos**: la página y sus `iframe` (también los de otro sitio), con su origen y si son contexto seguro.
   - **Atrás/adelante**: prueba si Chromium guarda la página para volver al instante, y si no, por qué.
   - Lo que borra mucho pide **tocar dos veces**.
6. **Pestaña del DevKit > Fuentes** (como Sources de DevTools):
   - Archivos de la página agrupados por servidor: HTML, JS, CSS, imágenes, tipografías e `iframe`. Filtros por tipo y buscador.
   - **Scripts en línea y eval**, también los que no tienen archivo propio.
   - **Visor** con colores, números de línea y **Buscar en el archivo** (↑ ↓, sin importar mayúsculas).
   - **{ } Formatear:** reparte el código minificado en líneas con sangría. Solo cambia espacios y saltos de línea: el código hace exactamente lo mismo.
   - **Copiar** y **Descargar** lo que se ve (formateado o no). Imágenes con sus medidas y tipografías con una muestra.
   - Un `debugger;` en la página no la detiene.
7. **Pestaña del DevKit > Rendimiento** (como Performance de DevTools):
   - **Métricas:** LCP, INP, CLS, FCP y TTFB de cada navegación, también de las **navegaciones suaves** de una SPA (cambian la URL sin recargar). Verde, naranja o rojo con los umbrales de web.dev, y qué elemento fue el LCP y qué toque fue el INP.
   - **Interacciones:** cada toque o tecla con su tiempo repartido en espera, código y pintado, y el **script culpable** (por ejemplo `BUTTON#comprar.onclick · app.js · 300 ms`). Filtro "solo las lentas".
   - **Memoria:** memoria JS, nodos del DOM, listeners, hilo principal ocupado, layouts y estilos, con gráfico de los últimos 3 minutos.
   - **Grabar traza:** "Grabar" o "Grabar recarga". Guarda un `.json` que se abre en una PC con DevTools > Rendimiento > Cargar perfil, o en ui.perfetto.dev.
   - **Recargar y medir** mide desde el inicio. Si abres el panel tarde, avisa que los toques rápidos de antes no cuentan.
8. Mientras hay una velocidad activa o el DevKit está abierto, Chromium puede avisar que la extensión está depurando la página: es normal. En Kiwi NXT ese aviso no sale con el DevKit ni con Tamper Dev, pero sí con cualquier otra extensión que depure. Con **Sin modificación** y el DevKit cerrado, el aviso se quita solo.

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

**Probado** en Chromium 158.0.8127.88, 16 de 16 comprobaciones:

| Descarga de 100 KB | Sin modificación | 5G | 4G+ | 4G | 3G+ | 3G | 2G | Sin conexión |
|---|---|---|---|---|---|---|---|---|
| Tiempo | 4 ms | 35 ms | 65 ms | 267 ms | 665 ms | 2.46 s | 3.73 s | falla |

También probado: la insignia sigue después de recargar, la página de prueba carga en 2.98 s con 3G Lento y en 17 ms sin modificación, se lista el 404, y al cerrar el DevKit se suelta la página.

<p align="center"><img src="../docs/capturas/guia-peticion.webp" alt="Detalle de una petición: encabezados reales, tiempos y respuesta con formato" width="100%"></p>

**Detalle de peticiones probado** en Chromium 158.0.8127.88, 37 de 37 comprobaciones:
- Encabezados reales de petición y respuesta (incluido el `Cookie` con la `HttpOnly`), estado, iniciador y quién la pidió.
- Cookies enviadas y las que no, con el motivo (ruta, dominio, SameSite…). Carga: parámetros de la URL, formulario y JSON con acentos. Respuesta JSON con y sin formato, imágenes, y respuesta de un `iframe` de otro sitio.
- Tiempos con el desglose y los `Server-Timing` del servidor. Mensajes de un **WebSocket**, sin ejecutar su HTML.
- **Copiar cURL:** el comando se corrió de verdad y el servidor recibió exactamente la misma petición (método, cookies, encabezado propio y cuerpo). Desde la 0.2.6 se prueba también con caracteres de control, `!` y acentos: el comando los lleva escritos en octal y el servidor los recibe igual. En la 0.2.7, también con `[ ]` y `{ }` en la dirección y con cookies que curl leería como archivos. Con eso son 41 comprobaciones.
- **HAR 1.2** válido. Sin la casilla de claves, no lleva ninguna de las que puso la prueba en direcciones, encabezados, redirecciones, título y datos enviados. Filtros por tipo, `-texto` que excluye, ordenar por más lentas, **Sin caché** y **Conservar la lista**. Redirección 302→200 como dos renglones. En 412 px no se desborda; en 1280 px es una tabla con el detalle al lado.

**Consola probada** en Chromium 159.0.8154.112, 68 de 68 comprobaciones: cada nivel, formatos como `%s` y `%d`, objetos y listas de la página y de un `iframe` de otro sitio, promesas, excepciones, filtros, historial y 1050 registros seguidos. También `Map`, `Set`, listas de 50 000, una promesa que nunca termina, ráfagas de 4000 registros, filtrar, navegar con Conservar y volver a conectar (INFORME 10.89). Un `iframe` que se recarga, o que llama a `console.clear()`, no borra lo demás. Al cerrar el DevKit con una velocidad activa, la Consola se apaga y la velocidad sigue. La pestaña Consola la hizo [duchuAz](https://github.com/duchuAz/Kiwi-Next-VbCd).

### Pasar sesión a otro Kiwi NXT

En **Aplicación > Pasar sesión** puedes mover tu sesión (la cuenta ya abierta) de un teléfono a otro sin volver a escribir la contraseña. Las cookies salen en **texto plano**, tal como las da Chromium, en un formato estándar que entienden Cookie-Editor y otros editores.

<p align="center"><img src="../docs/capturas/guia-sesion.webp" alt="Pasar sesión: enviar las cookies en un formato estándar y recibirlas en el otro teléfono" width="620"></p>

- **Enviar:** junta **todas** las cookies del sitio (también las `HttpOnly`, que son las que de verdad abren la sesión y que la página no puede leer) y las muestra en el formato que elijas: **JSON** (como Cookie-Editor), **cadena de encabezado** (`nombre=valor; …`) o **Netscape** (`cookies.txt`). Las guardas en un archivo o las copias al portapapeles. Aviso claro: **equivale a tu contraseña**.
- **Recibir:** en el otro teléfono eliges el archivo o pegas el texto. Detecta solo el formato (JSON, Netscape o cadena de encabezado), muestra de qué dominios es y cuántas cookies trae, y al cargar la página se recarga con tu cuenta abierta. Hazlo en la misma página de la que son las cookies.
- **Solo el sitio abierto (desde la 0.2.7):** se cargan y se limpian nada más las cookies del sitio que tienes en la pestaña. Si el archivo trae de otros, te dice cuáles y no las toca. Para cargarlas, abre ese sitio y carga el archivo ahí.
- **Nada va comprimido ni cifrado:** es el mismo texto que usarías en cualquier editor de cookies. Un chat puede cambiar comillas o tabulaciones; si al pegar falla, usa el archivo.
- **Fiel (en JSON):** las cookies quedan con los mismos campos (Secure, HttpOnly, SameSite, dominio, ruta, partición, prioridad y `source scheme/port`). Netscape y la cadena de encabezado llevan menos datos (lo que define cada formato), pero bastan para entrar. La recarga final la dispara la propia página (mismo sitio), para que viajen también las cookies `SameSite=Strict`.
- Avisos honestos: algunos sitios atan la sesión al teléfono, la red o el navegador (bancos, a veces Google) y pueden cerrarla; los que guardan la cuenta en localStorage o IndexedDB (como WhatsApp Web) no se pasan solo con cookies; y si cierras sesión en el primer teléfono, el sitio la cancela en los dos.

También en **Cookies**, el botón **Copiar todas** da ese mismo JSON (con las `HttpOnly`), listo para pegar en otro editor.

**Pasar sesión probado** en Chromium 158.0.8127.88 con **dos navegadores** (dos teléfonos), 20 de 20 comprobaciones: el primero entra y exporta en los tres formatos (todos en texto plano, nada en base64); el segundo carga el JSON, el Netscape o la cadena de encabezado y queda dentro de la cuenta. En JSON las 6 cookies (incluida `__Host-csrf` `SameSite=Strict` y la particionada) llegan idénticas; textos rotos o vacíos avisan en vez de cargar a medias.

<p align="center"><img src="../docs/capturas/guia-aplicacion.webp" alt="Panel Aplicación: cookies, IndexedDB y almacenamiento" width="100%"></p>

**Aplicación probada** en Chromium 158.0.8127.88, 21 de 21 comprobaciones contra una página con datos de todo tipo:
- Cookies: la `HttpOnly` aparece; editar, borrar y crear se reflejan en la página.
- Local y Session Storage: editar, borrar y agregar se reflejan en la página.
- IndexedDB: muestra 2 tiendas con su número de registros y valores con fecha y lista; borrar un registro y vaciar una tienda funcionan.
- Cache Storage: lista 2 entradas y borra una.
- Service workers: desregistrar funciona.
- **Borrar datos del sitio** deja todo en cero, incluida la cookie HttpOnly.

**Secciones nuevas de Aplicación probadas** en Chromium 158.0.8127.88, 12 de 12 comprobaciones:
- **Manifiesto:** nombre, cómo se ve, iconos y colores; dice si se puede instalar y, si no, por qué.
- **Marcos:** lista la página principal y el `iframe` de otro sitio con su URL.
- **Cache Storage:** muestra el contenido guardado (CSS con colores, su tipo y tamaño).
- **Service workers:** "saltarlos" hace que la respuesta llegue de la red en vez del worker.
- **Atrás/adelante:** da un veredicto y deja la página en su lugar. **Copiar todo** y el buscador funcionan.

**Cómo lee el almacenamiento:** en la 158, el protocolo no deja a las extensiones usar `DOMStorage`, `IndexedDB` ni `ServiceWorker`. El DevKit los lee dentro de la página en un "mundo aislado": ve el mismo almacenamiento, pero no las variables de la página, y la página no lo ve a él. Solo cubre el marco principal: los `iframe` de otros sitios no aparecen.

<p align="center"><img src="../docs/capturas/guia-fuentes.webp" alt="Panel Fuentes: archivos de la página y visor con el código a colores" width="620"></p>

**Fuentes probado** en Chromium 158.0.8127.88, 29 de 29 comprobaciones:
- Lista los 8 archivos de la página de prueba (también el `iframe`), sus scripts en línea y el `eval`. Filtros y buscador funcionan.
- **Formatear no cambia el significado:** el árbol sintáctico queda igual en lodash, jQuery, Preact, Vue, Moment, D3 y Bootstrap (JS y CSS), y en casos difíciles: código sin punto y coma, plantillas con líneas vacías, regex con llaves. En HTML, el árbol DOM queda igual.
- D3 (274 KB): formatear, colorear y mostrar sus 9,220 líneas tarda 0.47 s en la PC de pruebas. En el Note 9 tardará más. Desde 1.5 MB se muestra sin colores.
- Un `<img onerror>` dentro del código se ve como texto: en el DevKit no se crea ni se ejecuta nada.
- HTML con `Cache-Control: no-store` (Chromium no lo guarda): el DevKit lo vuelve a pedir con las cookies de la página y avisa que puede no ser idéntico. Si el DevKit estaba abierto durante la carga, usa la respuesta original que vio Red.
- Al recargar con Fuentes abierto, el `debugger;` de la página no la detiene y la lista se actualiza sola.
- Al cerrar el DevKit con una velocidad activa, se apaga la lectura de scripts y la velocidad sigue.

Red (16 de 16) y Aplicación (21 de 21) se repitieron después: siguen pasando.

<p align="center"><img src="../docs/capturas/guia-rendimiento.webp" alt="Panel Rendimiento: métricas por navegación, interacciones y memoria" width="100%"></p>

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

Después de cambiar el código del DevKit: sube la versión en `kiwi-devkit/manifest.json` (`version` solo acepta números y tiene que subir siempre; `version_name` es la que se ve, y puede llevar letras) y corre `./scripts/07-extensiones-incluidas.py` (regenera el parche de las incluidas desde la carpeta). Para volver a crear el `.zip` que se carga a mano y probarlo en Chrome o en Kiwi:
```bash
cd extensiones/kiwi-devkit && rm -f ../kiwi-devkit.zip && zip -q -r -X ../kiwi-devkit.zip manifest.json *.js *.html *.css iconos
```

Con la Tienda y con Kiwi NXT Proxy se hace lo mismo. El navegador usa la carpeta, así que un `.zip` viejo no da error y es fácil olvidarlo:
```bash
cd extensiones/kiwi-tienda && rm -f ../kiwi-tienda.zip && zip -q -r -X ../kiwi-tienda.zip *.json *.js *.html *.css iconos
cd ../kiwi-proxy && rm -f ../kiwi-proxy.zip && zip -q -r -X ../kiwi-proxy.zip manifest.json *.js *.html *.css iconos
```
