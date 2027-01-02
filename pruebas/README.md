# Pruebas de Kiwi NXT

Revisan los scripts, los flujos de GitHub y el DevKit sin compilar Chromium. En cada pull request corren solas (**Revisar cambios** en Actions) y tardan unos minutos.

En tu PC con Linux:

```bash
./pruebas/correr.sh
```

Corren a la vez, menos `consola3`, `red` y `rendimiento` del DevKit: miden tiempos, así que van al final y de una en una. Tardan cerca de un minuto. Para correr solo algunas, pon sus nombres: `./pruebas/correr.sh publicar apks`.

| Prueba | Qué revisa |
|---|---|
| `publicar` | El flujo **Publicar en Releases**, con un GitHub simulado: firma, Chromium más nuevo que el de la base, runs vencidos o repetidos, 1 o 2 APK, APK de un servidor en un borrador, notas y etiqueta |
| `firma` | Que tu llave de `mi-llave/` se use con la misma firma, y qué pasa con contraseñas malas o 2 llaves |
| `base` | Que la base y ungoogled-chromium sean el commit anotado en `config.env`: si una etiqueta se movió a otro código, o si falta anotar alguno de los 2, no se prepara. Que `13-anotar-base.sh` los anote sin correr nada de lo que baja, con una versión de mentira que lo intenta. También que los parches de las subcarpetas entren en el orden de `patches/KiwiNext/series`. Usa repositorios de mentira |
| `apks` | Los 2 APK con `bundletool`, `aapt2` y `apksigner` de verdad, sobre una app mínima: en el servidor y en GitHub, donde un tramo los arma y otro trabajo pone tu llave |
| `servidor` | Que el servidor rentado espere al script de inicio, lo repita si falló y no arranque antes de reiniciarse. También el recorrido completo con programas de mentira: falla, recibe un arreglo, sigue y no confunde los APK de antes con los nuevos |
| `errores` | El informe que se manda cuando la compilación se detiene: en qué parte, qué falló, qué parche lo toca y que no lleve la contraseña de la llave |
| `arbol` | `kn-actualizar-arbol.sh`: cambia parches de la base, de Kiwi y flags sobre un árbol de mentira ya compilado, y lo compara con el mismo árbol hecho de cero |
| `tramo` | Que el árbol terminado se guarde si alcanza el tiempo, y que una compilación continuada pase del tramo 1. Que con tu llave no se use una base sin anotar, ni se continúe un árbol hecho con una, ni una corrida que no sea de Compilar. Que tu llave no entre en los trabajos que corren programas de la base |
| `ublock` | La propuesta semanal de uBlock Origin nuevo |
| `ublock-navegador` | uBlock Origin con los cambios de Kiwi NXT en un Chrome 138 de verdad: que bloquee y esconda como siempre, y que descubra a los rastreadores disfrazados |
| `extensiones` | Que las extensiones no desaparezcan: compila las funciones reales de los parches y las corre sobre carpetas con el enlace que usa Android, con el Chromium original como control |
| `pagina-proxy` | Que `chrome://proxy` no deje al navegador sin proxy sin decirlo: compila las funciones reales de Chromium y de los parches con piezas simuladas, y guarda y vuelve a leer listas, cadenas, direcciones PAC y reglas de sitios, buenas y malas. Con Playwright instalado, también abre la página |
| `otra-app` | Que **Descargar con otra app** no salte el proxy del navegador sin avisar, que las cookies solo vayan a la app aprobada y que lo que va sin cifrar se baje aquí: compila el código real del parche con piezas simuladas de Android y de Chromium |
| `al-salir` | Que **Borrar datos al salir** y **Cerrar todas las pestañas al salir** borren cada vez que empieza una sesión, aunque el proceso siga vivo, y nunca a media sesión: compila el código real de los 2 parches con piezas simuladas de Android y de Chromium |
| `llamadas` | Que con un proxy puesto las llamadas de los sitios solo pasen por servidores, que el interruptor de **Avanzado** lo quite y que Privacidad Kiwi las proteja siempre: compila el código real con piezas simuladas |
| `ruido` | Que el ruido del sitio al que vas no le llegue a la página que dejas, que la nueva nunca entre sin el suyo, y que las pestañas abiertas se enteren al apagar o encender el ruido: compila el código real con piezas simuladas |
| `dibujos` | Que el ruido fuerte de los dibujos actúe en Incógnito con Helium y siempre con Privacidad Kiwi, que no devuelva el original al repetir un dibujo, y que las pestañas normales con Helium queden idénticas a las de antes: arma y compila el código real de los parches con piezas simuladas |
| `pantalla` | Que con Privacidad Kiwi la pantalla sea la de un teléfono común, nunca menor que la real y la misma en JavaScript y en CSS: compila el código real con piezas simuladas |
| `interfaz` | Que buscar actualizaciones vaya por la red del navegador y falle cerrado sin proxy, que el reproductor con gestos no le diga a la página que la tocaron, y que el panel lateral y la píldora de lectura digan de quién es cada página. Compila el código real de los 4 parches con piezas simuladas |
| `instalar-extensiones` | Que una extensión de un archivo no entre sin decir qué puede hacer, que una ajena con la identidad de una incluida o de otra que ya tienes avise, que el aviso de depuración solo se esconda con el DevKit y Tamper Dev, que las ventanas de las extensiones se presenten como Chrome y que los botones de Almacenamiento hagan algo: compila el código real con piezas simuladas |
| `actualizaciones` | Que **Buscar actualizaciones** acierte: compila la clase del parche que compara el APK instalado con las releases y la corre con 16 casos (versión nueva, versiones de prueba, APK sin publicar, respuestas raras) |
| `probar-apk` | `11-probar-apk.sh` con un adb simulado: app que va bien, que se cierra (Java, nativa, sin responder o sin dejar registro), instalación rechazada, ningún equipo o varios, y un equipo trabado. También que nunca desinstale ni borre datos. También APK preparados, que esconden una orden en sus nombres o tapan el SHA-256 en la terminal |
| `capturas` | `12-capturas.py` con un adb simulado que hace de Android: toca el botón correcto, baja por las listas, quita los avisos, espera a que cargue, sigue si falta una pantalla, guarda el motivo si la app se cierra, pone la interfaz limpia, el tema oscuro y Negro puro, y deja el estilo como estaba. También `kn-sitio.sh`: la página de prueba abre como `cafe.example` con su certificado. Y `kn-bajar-apk.sh`: no baja el APK de un pull request |
| `reabrir` | `kn-reabrir.sh` con un adb y un docker simulados: la app nunca se cierra, se cierra una sola vez, se queda cerrándose por un archivo guardado (y dice cuál) o se cae solo la página. En un teléfono de verdad no corre, porque borra los datos |
| `segundo-plano` | **Seguir activo en segundo plano**: aplica el parche al archivo real de Chromium que maneja la notificación de reproducción, lo compila con piezas simuladas de Android y lo corre con un reloj propio: una canción que termina, una pausa, la pantalla que se apaga, los 5 minutos y la opción apagada. También que los textos y los números coincidan entre archivos |
| `devkit` | 642 comprobaciones del DevKit, Tamper Dev, Kiwi NXT Tienda y Kiwi NXT Proxy en un Chromium de verdad. La Tienda se prueba con tiendas simuladas, y Kiwi NXT Proxy con proxies de los 4 tipos y redes que bloquean de cada forma, en la misma máquina: no entran a los reales |

`enlaces.py` revisa que los enlaces de los `.md` lleven a archivos que existen.

`ruido-graficos.html` es para el teléfono y no va en `correr.sh`. Lee el mismo dibujo por cada camino de WebGL y WebGPU, y dice **Bien** o **Mal** según el perfil del ruido que marques. Ábrela en Kiwi NXT como archivo. No envía nada.

## Qué necesitan

- Java, `apksigner` y un `android.jar`: el SDK de Android, o en Ubuntu `sudo apt install default-jdk-headless apksigner aapt android-sdk-platform-23`.
- Para `extensiones`, `pagina-proxy`, `otra-app`, `al-salir`, `ruido`, `dibujos`, `pantalla`, `llamadas`, `interfaz` e `instalar-extensiones`: `g++` (`sudo apt install g++`). `otra-app`, `al-salir` e `interfaz` también piden `javac` (`sudo apt install default-jdk-headless`).
- Para `devkit`: Node y un Chromium 158. `npx playwright install chromium` dentro de `pruebas/devkit` lo baja. Si ya tienes uno, pon su ruta en la variable `CHROMIUM`.
- Para `ublock-navegador`: Node, y un Chrome 138, el último que acepta extensiones MV2. Lo baja solo (170 MB). Si ya tienes uno, pon su ruta en `CHROMIUM_MV2`.
- Internet la primera vez, para `bundletool`, `org.json`, los scripts de la base y 11 archivos de Chromium. Quedan en `~/.cache/kiwi-next`.

Ninguna usa tu llave, tus secretos ni tu repositorio de GitHub: las llaves de prueba se crean al momento y se borran al final.

## El VPS, con los programas de verdad

`devkit/vps.js` revisa que el guion del VPS esté bien escrito, y si está `shellcheck` también lo usa. `devkit/vps-real.js` arranca Caddy, Xray y mihomo con la configuración que hace la extensión, y comprueba que lleguen, que no entren a la red interna y que un proxy comprado funcione detrás. No va en `correr.sh` porque hay que bajarlos aparte:

```bash
cd pruebas/devkit && CADDY=/ruta/caddy XRAY=/ruta/xray MIHOMO=/ruta/mihomo node vps-real.js
```

Caddy tiene que llevar `forwardproxy`. Conviene repetirla cuando salga un Xray nuevo: así se vio que desde noviembre de 2026 pide algo que mihomo no manda solo.

## Qué no cubren

- La compilación completa de Chromium y cómo se comporta el navegador en un teléfono. Para un APK ya compilado: [Probar un APK](../tutoriales/PROBAR-APK.md).
- Que `ninja` recompile bien después de `kn-actualizar-arbol.sh`: necesita un árbol de Chromium. Se prueba con compilaciones de verdad.
- uBlock Origin junto con nuestro motor: su prueba usa un Chrome sin parches y una imitación de lo que contesta el navegador.
