# Plan: Kiwi NXT Proxy 0.0.5, Tienda 0.2.5 y DevKit 0.2.5

Osmin lo pidió el 29 de diciembre de 2026, con dos investigaciones sobre cómo llegar a un proxy en redes que bloquean puertos, VPN o proxies (universidades, gobiernos, operadores). Este documento dice qué se hace, en qué orden, y qué se dejó fuera y por qué.

## Orden del trabajo

| Paso | Qué se hace | Cómo se comprueba | Estado |
|---|---|---|---|
| 1 | Este plan, con la comprobación de lógica de abajo | Leyendo el código de Chromium 159 y probando en un Chromium 159 | Hecho |
| 2 | Interruptor de tema claro y oscuro en las 3 extensiones, y las versiones nuevas | `pruebas/devkit/tema.js`, `tema-cambio.js` y `tienda.js` | Hecho |
| 3 | **Mi red** dice qué bloquea la red y qué sirve en ese caso | `pruebas/devkit/red-bloqueada.js`, con redes de mentira que bloquean de cada forma | Hecho |
| 4 | Opciones contra bloqueos y ruido en la conexión | `pruebas/devkit/disfraz.js` | Hecho |
| 5 | **Guías** y asistente para hacer un VPS | `pruebas/devkit/vps.js`, y `vps-real.js`, con Xray, Caddy y mihomo de verdad | Hecho |
| 6 | Todas las pruebas, parche de las incluidas, zips y documentos | `pruebas/correr.sh`, `scripts/06-probar-version.sh` | Hecho. Falta compilar y probar en un teléfono |

Osmin pidió que Tienda y DevKit pasaran a la 0.2.5 solo al tener el interruptor, y que Kiwi NXT Proxy pasara a la 0.0.5 solo cuando estuviera todo lo demás. Por eso van en 2 commits. Qué salió de cada paso: INFORME 10.86.

## Paso 2: el tema

- Un interruptor con un sol y una luna en la cabecera de las 3 extensiones.
- Si no se toca, cada extensión sigue al navegador o al teléfono, y cambia sola cuando ellos cambian.
- Si se toca, manda lo que eligió la persona. Si vuelve a quedar igual que el teléfono, la extensión lo sigue otra vez.
- El selector Sistema, Claro y Oscuro se queda en los ajustes, para quien quiera fijar uno.
- En la Tienda, la barra que sale en las tiendas usa el mismo tema.

## Paso 3: qué bloquea la red

**Mi red** revisa por partes, desde la conexión real y sin necesitar un servidor:

1. Si hay internet, o la red pide iniciar sesión.
2. Si el reloj del teléfono está bien. REALITY y los certificados lo necesitan.
3. Si la red abre las conexiones seguras con su propio certificado.
4. Si el DNS contesta la verdad.
5. Si un sitio se bloquea por su nombre o por su dirección IP.
6. Qué puertos pasan, y si el 443 solo deja pasar conexiones cifradas.
7. Si la red reconoce y corta un proxy HTTP.
8. Si pasa UDP, que es lo que usan Hysteria2 y TUIC.
9. A qué empresas de VPS se llega, y si la red corta las descargas a los pocos KB, como pasa en Rusia.

Al final dice qué tipo de bloqueo es y qué sirve, qué quizá sirve y qué no serviría ahí, con el porqué.

## Paso 4: opciones y ruido

- **Buscar un camino:** prueba un servidor con varios tipos y puertos, y guarda el que pase.
- **Caminos cifrados:** preferir o exigir que la primera conexión vaya cifrada.
- **Datos de los proveedores:** qué puertos y tipos acepta cada uno, y dónde pone el país y la sesión. IPRoyal los pone en la contraseña.
- **Ruido en la conexión:** visitas de relleno por el proxy, con tamaños y tiempos al azar. Viene apagado, tiene un límite de MB por día y solo trabaja mientras se navega.

## Paso 5: guías y VPS

Guías cortas dentro de la extensión, y un asistente que hace el guion que se pega al crear el servidor. Así no hace falta saber usar una terminal. Hay dos clases:

| | Sin app: HTTPS con Caddy | Con app: VLESS + REALITY |
|---|---|---|
| Qué se instala en el teléfono | Nada | v2rayNG o FlClash |
| Qué ve la red | Una web segura en el 443 | Una visita a un sitio conocido en el 443 |
| Dominio | El propio, o uno gratis hecho con la IP | No hace falta |
| Para qué redes | Universidades, trabajos, operadores | También donde el gobierno revisa el contenido |

## Comprobación de lógica

Lo que se puede y lo que no, y por qué.

| Idea | ¿Va? | Por qué |
|---|---|---|
| Decir qué bloquea la red | Sí | El navegador da el error exacto de cada conexión, y con eso se distinguen los casos |
| Entrar por un servidor HTTPS propio y salir por el proxy comprado | Sí | Kiwi NXT ya sabe encadenarlos (INFORME 10.85) |
| Hablar VLESS, REALITY, Hysteria2 o Shadowsocks desde la extensión | No | Una extensión no puede abrir conexiones propias: solo elige entre HTTP, HTTPS, SOCKS4 y SOCKS5. Eso lo hace una app, y la extensión se conecta a ella |
| Disfrazar un proxy HTTP o SOCKS5 comprado, sin nada más | No | La red ve el saludo del proxy. Hay que llegar a él por dentro de otra cosa |
| Cambiar el puerto de un proxy comprado | Solo si el proveedor lo ofrece | El puerto lo abre el servidor, no el teléfono |
| Que el servidor de entrada sea una app del teléfono (127.0.0.1) | No | Chromium solo acepta HTTPS como primer salto. Con la app en modo VPN no hace falta |
| Ruido con visitas de relleno | Sí | Tapa los tamaños y los horarios de lo que visitas |
| Ruido agregando cabeceras o datos raros a los pedidos | No | Nadie más los manda: te harían más fácil de reconocer |
| Que el ruido pase un bloqueo | No | No cambia el puerto, la dirección ni el saludo. Se dice claro en la pantalla |
| Rentar o preparar el VPS sin la persona | No | Se paga con su cuenta. La extensión deja todo listo para pegar |
| Usar QUIC para disfrazar | No | El navegador no lo usa con estos proxies |

## Lo que se cuida

- La revisión visita sitios sin el proxy, así que ellos y la red ven la IP real. Se avisa antes, y la lista de sitios se puede cambiar.
- Nada se manda a nadie: los resultados se quedan en el teléfono.
- Las llaves y contraseñas del VPS se hacen en el teléfono.
- El servidor nunca queda abierto a cualquiera: pide usuario y contraseña, y no deja entrar a su red interna.
