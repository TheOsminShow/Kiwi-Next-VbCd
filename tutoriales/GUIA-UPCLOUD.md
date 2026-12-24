# Guía paso a paso: compilar Kiwi NXT en UpCloud

La misma idea que las guías de Hetzner y OVHcloud: rentas por horas una computadora potente en UpCloud, la usas con 5 archivos de doble clic y la borras al terminar. No escribes código.

**Resultado:** 2 APK del mismo navegador (`-smalldownload` y `-smallinstall`), firmados con tu misma llave de GitHub si la subes (Fase 2), para instalar uno encima del que ya tienes.

## Antes de empezar

| Necesitas | Detalle |
|---|---|
| PC con Windows 10 u 11 | Con Mac también se puede: ver el final de la guía de OVHcloud |
| Cuenta de UpCloud verificada | Con tarjeta o PayPal. UpCloud es de **prepago**: primero recargas saldo |
| Costo | Unos **1.5 a 3 €** (el servidor cuesta cerca de 0.92 € por hora y se usa de 1.5 a 2.5 horas) |
| Tu tiempo | Unos **40 minutos** repartidos en el día |
| Espera | **1 a 2 horas** en las que el servidor trabaja solo. Medido el 21 de diciembre de 2026 con 32 núcleos: 8 minutos de descarga y parches y 62 de compilación, más 10 a 20 minutos del script de inicio |
| Tu llave de GitHub (recomendado) | El archivo `kiwi-next-llave.keystore` que guardaste en la Fase 2 de `GUIA-GITHUB-GRATIS.md`, y su contraseña |

Palabras que vas a ver:

- **Servidor:** la computadora que rentas. UpCloud le dice *Cloud Server*.
- **IP:** la "dirección" del servidor, unos números como `94.237.12.34`.
- **Llave SSH:** un archivo en tu PC que le demuestra al servidor que eres tú.
- **Llave de firma:** el archivo que "firma" tu Kiwi NXT. Si el APK lleva la misma llave que el de GitHub, se instala encima sin perder tus datos.

Los nombres de botones son los del panel de UpCloud en inglés. Si algo se llama distinto en tu panel, busca el más parecido.

## Fase 1. Preparar tu PC (5 minutos)

1. En `github.com/TheOsminShow/kiwi-next-vbcd` toca el botón verde **Code** > **Download ZIP**. Bájalo de nuevo aunque ya lo tengas: los archivos de Windows cambiaron.
2. Clic derecho en el zip > **Extraer todo** > **Extraer**. Abre la carpeta `kiwi-next-vbcd-main`.
3. Abre la carpeta `windows` y haz doble clic en **`0-crear-llave-ssh.bat`**.
   - Si Windows avisa "Windows protegió tu PC": **Más información** > **Ejecutar de todas formas**.
4. Debes ver `LISTO. Tu llave publica YA ESTA COPIADA` y una línea que empieza con `ssh-ed25519`. Deja esa ventana abierta.

## Fase 2. Usar tu misma llave de GitHub (2 minutos, recomendado)

Así el APK de UpCloud se instala **encima** del que compilas en GitHub, sin perder extensiones ni datos.

1. Dentro de `kiwi-next-vbcd-main` crea una carpeta nueva llamada exactamente **`mi-llave`** (junto a `windows`, `scripts`, etc.).
2. Copia ahí tu archivo **`kiwi-next-llave.keystore`** (el respaldo que bajaste del codespace). Que sea el único archivo de llave en esa carpeta.
3. Ten a la mano su contraseña: es la misma que guardaste en GitHub como `KEYSTORE_PASS`.

Si te saltas esta fase, el servidor crea una llave nueva. Ese APK funciona, pero para instalarlo encima del de GitHub tendrías que desinstalar y perder tus datos.

La carpeta `mi-llave` nunca se sube a GitHub (está en `.gitignore`). **No la compartas.**

## Fase 3. Saldo y llave SSH en UpCloud (5 minutos)

1. Entra a **hub.upcloud.com** con tu cuenta.
2. Recarga saldo: en **Billing**, agrega unos **15 €** con PayPal o tarjeta. Sobra para una compilación y lo que no uses queda para la próxima.
3. Agrega tu llave SSH: menú **Account** > **SSH keys** > **Add new**.
   - **Name:** `mi-pc`.
   - En la llave pega con **Ctrl+V** (ya la tienes copiada de la Fase 1) > guarda.

## Fase 4. Crear el servidor (5 minutos)

1. En el menú **Servers**, toca **Deploy server**.
2. Llena así:
   - **Location:** cualquiera donde aparezca el plan del paso siguiente. Para El Salvador, una de Estados Unidos (por ejemplo **New York** o **San Jose**) va bien, pero cualquiera sirve.
   - **Plan:** pestaña **High CPU** > el de **32 CPU cores y 64 GB** de memoria (trae de 300 a 400 GB de disco).
   - **Storage:** deja el disco que trae el plan. Debe ser de **300 GB o más**.
   - **Operating system:** **Ubuntu Server 24.04 LTS**.
   - **Login method:** **SSH keys** > marca **`mi-pc`**.
   - **Hostname:** `kiwi-next.local` (o cualquier nombre).
   - **Initialization script** (recomendado): en el cuadro grande pega esta sola línea:

     ```
     https://raw.githubusercontent.com/TheOsminShow/kiwi-next-vbcd/main/servidor/preparar-servidor.sh
     ```

     Con eso, en su primer arranque el servidor actualiza Ubuntu, instala todo lo que usa la compilación (también lo de Chromium), revisa que no falte nada y se reinicia una vez. Tarda de 10 a 20 minutos y no tienes que esperarlo: si abres el `.bat` antes, la pantalla te avisa y espera sola. Si tocas **Add as saved script**, la próxima vez solo lo eliges en **Load a saved script**.
3. Lo demás déjalo como está. Revisa el precio por hora del resumen y toca **Deploy**.
4. En **Servers**, espera a que tu servidor diga **Started** (1 o 2 minutos). Toca su nombre y copia su **IPv4 público**.

> Desde que lo creas, UpCloud cobra por hora, **también si lo apagas**. Al final lo vas a **borrar** (Fase 7).

## Fase 5. Subir y compilar (5 minutos tuyos + 1 a 2 horas de espera)

1. En la carpeta `windows`, doble clic en **`1-subir-y-compilar.bat`**.
2. Pega la IP (clic derecho dentro de la ventana negra) y presiona **Enter**.
3. Verás `Conectado.`, `Subiendo el proyecto` y, si hiciste la Fase 2, `Subiendo tu llave de firma de la carpeta mi-llave...`.
4. En el paso **3/6** el servidor te pide una contraseña. Mientras escribes **no se ve nada**: es normal.
   - **Con tu llave (Fase 2):** dice `Encontre tu llave: kiwi-next-llave.keystore`. Escribe **su** contraseña (la de GitHub). Debe terminar en `Lista tu llave ... se instala encima de los que compilas en GitHub`.
   - **Sin tu llave:** inventa una contraseña nueva (mínimo 6 letras o números, sin comillas), escríbela 2 veces y **anótala en papel**.

Si pusiste el script de inicio y el servidor todavía se está preparando, antes del paso 1/6 verás `0/6 Espero al script de inicio` y lo que va haciendo. No cierres la ventana: sigue sola cuando termina.

Cuando veas **`4/6 Ya puedes cerrar esta ventana`**, ciérrala con la **X**. El servidor sigue solo.

Para mirar cómo va: doble clic en **`2-ver-progreso.bat`** y Enter (recuerda la IP).

- Verás líneas como `[12000/48000] CXX obj/...`: el primer número sube hasta alcanzar el segundo.
- Para salir, cierra la ventana con la **X**. **No presiones Ctrl+C**: eso detiene la compilación.

## Fase 6. Bajar tu APK (5 minutos)

1. Cuando `2-ver-progreso.bat` muestre **`LISTO. Kiwi NXT esta compilado`**, cierra esa ventana.
2. Doble clic en **`3-bajar-apk-y-llave.bat`** > Enter.
3. Se abre la carpeta **`resultado`** con los 2 APK y `uc_keystore` (la llave que usó el servidor). **No compartas la llave.** Son 2 APK del mismo navegador, con la misma firma: `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB) se baja más rápido, pero ya instalado ocupa más porque Android descomprime sus librerías; `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB) tarda más en bajar, pero ya instalado ocupa menos. Instala uno.
4. Copia la carpeta `resultado` **completa** a Google Drive o a una USB.

## Fase 7. BORRAR el servidor (2 minutos, no te lo saltes)

1. En **Servers**, toca tu servidor.
2. Si está encendido, apágalo: **Shut down** (o **Stop**) y espera a que diga **Stopped**.
3. Toca **Delete** y, cuando pregunte por el almacenamiento, elige borrar también el **storage** (el disco). Confirma.
4. Revisa que en **Servers** y en **Storage** no quede nada tuyo. **Apagarlo no basta**: UpCloud sigue cobrando mientras exista.

## Fase 8. Instalar en el teléfono (5 minutos)

1. Pasa **uno** de los 2 APK al teléfono (el `-smalldownload` es más liviano para pasar): por cable USB a la carpeta **Download**, o por Google Drive.
2. Abre **Mis archivos** > **Descargas** > toca ese APK.
3. Si usaste tu llave (Fase 2), se instala **encima** de tu Kiwi NXT y conservas todo. Si dice "App no instalada", la llave no coincide: ver "Si algo sale mal".

Para revisar las extensiones incluidas, sigue la Fase 7 de `GUIA-PASO-A-PASO.md`: es igual.

## Fase 9. Publicar en Releases (10 minutos, opcional)

Para que cualquiera pueda bajar el APK que compilaste aquí. Hazlo cuando ya lo probaste en tu teléfono. Un formulario de GitHub Actions no recibe archivos, así que primero los dejas en un **borrador** de release, que solo ves tú, y Actions los toma de ahí.

> **Sube solo los 2 APK. Nunca la carpeta `resultado` completa ni un ZIP de ella:** adentro está tu llave (`uc_keystore`) con su contraseña.

1. En tu repositorio, entra a **Releases** > **Draft a new release**.
2. En la etiqueta (**Choose a tag** o **Select tag**) escribe `upcloud` y elige crearla. Es provisional: el flujo pone la definitiva.
3. Arrastra al cuadro de archivos **`KiwiNXT-arm64-smalldownload.apk`** y **`KiwiNXT-arm64-smallinstall.apk`**, sin cambiarles el nombre. Espera a que terminen de subir: son unos 550 MB entre los dos.
4. Toca **Save draft**. **No toques Publish release.**
5. Ve a **Actions** > **Publicar en Releases** > **Run workflow**:
   - **run:** escribe `upcloud`.
   - **notas:** qué cambió, en 2 casillas: primero en inglés y luego en español (opcional).
   - **commit:** déjalo vacío si compilaste con lo último de `main`. Si después uniste cambios del navegador, pon el commit que compilaste.
   - **prueba:** márcalo si es una versión para probar.
6. Toca **Run workflow**. En unos minutos aparece la release con su etiqueta (`-r5`, `-r6`...), y el borrador se borra solo.

Antes de publicar revisa que los 2 APK sean de Kiwi NXT y de la misma versión, que hayan subido completos, que no estén publicados ya y que lleven tu llave y la firma de la release anterior. Si algo no cuadra, no publica nada, el borrador se queda y el **Resumen** del run dice por qué.

Si compilaste lo mismo en GitHub y en UpCloud, publica solo uno: dos releases del mismo código harían que el navegador avise de una versión nueva que no trae nada nuevo.

## Si la compilación se detiene

No tienes que empezar de cero. El servidor guarda lo que ya compiló.

1. En la carpeta `windows`, doble clic en **`4-bajar-errores.bat`** > Enter.
2. Se abre la carpeta `resultado` con **`kiwi-next-errores.txt`**. Mándaselo a Claude. Dice en qué parte se detuvo (descarga, parches, C++, Java, unión final o APK), cuánto llevaba, el mensaje de cada error y qué parche toca ese archivo. No lleva tu llave ni su contraseña.
3. Cuando esté el arreglo, baja otra vez el ZIP del proyecto (**Code** > **Download ZIP**) y extráelo en una carpeta nueva.
4. Abre el **`1-subir-y-compilar.bat`** de esa carpeta nueva y pega la IP. No hace falta copiar `mi-llave`: el servidor ya la tiene.
5. El servidor cambia solo lo que cambió en el proyecto y sigue desde lo compilado. Si un cambio no se puede poner encima, te avisa y empieza de cero.

El servidor no se detiene en el primer error: sigue con los demás archivos y junta hasta 200, para corregirlos en una sola vuelta. Mientras esperas el arreglo **sigue cobrando** (cerca de 1 € por hora). Si vas a tardar más de 2 horas, conviene borrarlo: compilar de nuevo cuesta casi lo mismo.

## Si algo sale mal

| Ves esto | Qué hacer |
|---|---|
| El plan de 32 núcleos sale en gris o UpCloud dice que superas un límite | Las cuentas nuevas pueden tener un tope de núcleos. Escribe a soporte desde el panel y pide 32 núcleos y 64 GB para "compilar un programa durante unas horas". Mientras, usa un plan con **16 núcleos y 64 GB** si aparece (tarda unas 2 h más), o la ruta gratis de GitHub |
| No te deja crear el servidor por saldo | Recarga más saldo en **Billing** (Fase 3) |
| `Permission denied (publickey)` | El servidor se creó sin tu llave SSH. Bórralo y crea otro marcando `mi-pc` en **Login method** |
| `Permission denied (publickey)` en un servidor donde antes sí entrabas | Se borró o se reemplazó tu llave privada (`C:\Users\TU_USUARIO\.ssh\id_ed25519`), por ejemplo pegándole el texto de la pública. Ese servidor ya no acepta otra. Abre `0-crear-llave-ssh.bat`: lo detecta, guarda la vieja aparte y crea una nueva. Agrega la nueva en tu proveedor, borra el servidor y crea otro con ella. **La llave privada nunca se edita ni se comparte** |
| `Connection timed out` o `No pude entrar` | IP mal escrita, el servidor aún no está en **Started** o se está reiniciando al terminar el script de inicio. Espera 1 minuto y reintenta |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | Pasa con un servidor nuevo que repite IP. Abre "Símbolo del sistema", escribe `ssh-keygen -R LA_IP` y Enter |
| `Esa contrasena no abre la llave` | Es la contraseña de tu llave de GitHub (`KEYSTORE_PASS`). Tienes 3 intentos; si se acaban, vuelve a abrir `1-subir-y-compilar.bat` |
| `En mi-llave hay 2 llaves` | Deja en `mi-llave` solo `kiwi-next-llave.keystore` y vuelve a abrir `1-subir-y-compilar.bat` |
| El teléfono dice "App no instalada" | El APK lleva otra llave. Revisa que en el paso 3/6 haya salido `Encontre tu llave`. Si no, desinstala Kiwi NXT antes (pierdes tus datos) o compila otra vez con la Fase 2 |
| `npm: command not found` y luego `Removing src` (vuelve a descargar todo) | Pasaba con los archivos del proyecto de antes del 21 de diciembre de 2026. Sin cerrar nada, abre otro "Símbolo del sistema" y escribe `ssh root@LA_IP "apt-get install -y -qq nodejs npm rsync && npm --version"`. Si sale un número, listo: el siguiente reintento pasa solo (espera unos 2 minutos entre intentos) |
| `El servidor se va a reiniciar en menos de 1 minuto` | El script de inicio acaba de terminar. Espera 2 minutos y vuelve a abrir `1-subir-y-compilar.bat` |
| `La preparacion del servidor fallo otra vez` | El script de inicio tuvo un problema y el `.bat` ya lo repitió una vez. Copia las últimas líneas de la pantalla y mándaselas a Claude. Para ver en qué va sin compilar: `ssh root@LA_IP "cat /root/kiwi-servidor/estado.txt"` (dice `preparando`, `listo` o `error`) |
| **Publicar en Releases** dice `Otra llave` o `Firma distinta` | El APK salió con una llave nueva porque faltó la Fase 2. Sirve para tu teléfono, pero no se puede publicar: hay que compilar otra vez con tu llave en `mi-llave` |
| **Publicar en Releases** dice `Archivos de mas` | El borrador trae algo que no es un APK. Ábrelo con el lápiz, borra ese archivo, **Save draft** y corre el flujo otra vez |
| `[ERROR]` en la pantalla del servidor | Sigue la sección **Si la compilación se detiene**, arriba |

Mientras esperas ayuda, el servidor sigue cobrando. Si vas a tardar más de 2 horas, bórralo.

Los datos de UpCloud de esta guía (planes, precios y botones) salen de su documentación pública y pueden cambiar. Si algo no coincide con tu panel, avisa para corregir la guía.
