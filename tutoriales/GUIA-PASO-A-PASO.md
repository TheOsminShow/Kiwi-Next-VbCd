# Guía paso a paso: compilar Kiwi NXT en un servidor rentado

Para alguien que nunca ha programado. No vas a escribir código: vas a hacer doble clic en 4 archivos y a llenar una página web.

**Resultado:** 2 APK del mismo navegador (`-smalldownload` y `-smallinstall`); instalas uno en tu Galaxy Note 9.

¿Prefieres no pagar y puedes esperar unas 15 horas? Usa [`GUIA-GITHUB-GRATIS.md`](GUIA-GITHUB-GRATIS.md): compila gratis en GitHub, solo con el navegador.

## Antes de empezar

| Necesitas | Detalle |
|---|---|
| PC con Windows 10 u 11 | Con Mac también se puede: ver el final de esta guía |
| Tarjeta o PayPal | Unos **2 a 4 €** en total (el servidor cuesta cerca de 1 € por hora) |
| Tu tiempo | Unos **40 minutos** repartidos en el día |
| Espera | **1.5 a 3 horas** en las que el servidor trabaja solo (estimado: en UpCloud, con 32 núcleos, fueron 69 minutos más la preparación) |
| Tu Note 9 | Con **Android 10**: Ajustes > Acerca del teléfono > Información de software |

Palabras que vas a ver:

- **Servidor:** una computadora muy potente en internet que rentas por horas.
- **IP:** la "dirección" del servidor, unos números como `5.75.123.45`.
- **Llave SSH:** un archivo en tu PC que le demuestra al servidor que eres tú. Reemplaza la contraseña.
- **Llave de firma:** otro archivo que "firma" tu Kiwi NXT. Sin él no podrás instalar actualizaciones encima.

## Fase 1. Preparar tu PC (5 minutos)

1. Consigue el proyecto, de una de estas dos formas:
   - Desde tu GitHub: abre `github.com/TheOsminShow/kiwi-next-vbcd` > botón verde **Code** > **Download ZIP**.
   - O usa el `kiwi-next-vbcd.zip` que te dio Claude.
2. Clic derecho en el zip > **Extraer todo** > Extraer. Abre la carpeta que queda (`kiwi-next-vbcd` o `kiwi-next-vbcd-main`) y luego la carpeta `windows`.
3. Doble clic en **`0-crear-llave-ssh.bat`**.
   - Si Windows avisa "Windows protegió tu PC": **Más información** > **Ejecutar de todas formas**.
   - Si pregunta "¿Desea ejecutar este archivo?": **Ejecutar**.
4. Debes ver: `LISTO. Tu llave publica YA ESTA COPIADA` y una línea que empieza con `ssh-ed25519`.
5. Deja esa ventana abierta y sigue a la Fase 2.

## Fase 2. Rentar el servidor en Hetzner (15 a 20 minutos la primera vez)

1. Entra a **hetzner.com** > **Cloud** > **Sign up**. Confirma tu correo y agrega tu forma de pago. Hetzner puede pedir verificar tu identidad: a veces tarda horas.
2. En la **Cloud Console** crea un proyecto (nombre: `kiwi-next`) y entra a él. Toca **Add Server** (o "Create Server").
3. Llena así:
   - **Location:** cualquiera donde aparezca CCX53 (Alemania o Finlandia suelen tenerlo).
   - **Image:** **Ubuntu 24.04**.
   - **Type:** pestaña **Dedicated vCPU**, arquitectura **x86 (AMD)**, tipo **CCX53** (32 vCPU, 128 GB, 600 GB). **No elijas CAX**: son ARM y no sirven.
   - **Networking:** deja marcado **Public IPv4**.
   - **SSH keys:** **Add SSH key** > pega con **Ctrl+V** > nombre `mi-pc` > **Add SSH key**.
4. Lo demás déjalo como está. Revisa el **precio por hora** en el resumen y toca **Create & Buy now**.
5. En 1 minuto aparece tu servidor con su **IPv4**. Cópiala (tiene un botón para copiar).

> Desde que lo creas, Hetzner cobra por hora. Al final lo vas a **borrar** (Fase 5).

## Fase 3. Subir y compilar (5 minutos tuyos + 1.5 a 3 horas de espera)

1. En la carpeta `windows`, doble clic en **`1-subir-y-compilar.bat`**.
2. Pega la IP (clic derecho dentro de la ventana negra) y presiona **Enter**.
3. Verás `Conectado.`, luego `Subiendo el proyecto` y luego la pantalla del servidor. Los pasos 1/6 y 2/6 tardan 3 minutos.
4. En el paso **3/6** te pide inventar una contraseña para la **llave de firma**:
   - Mínimo 6 letras o números, sin comillas.
   - Mientras escribes **no se ve nada**: es normal. Presiona Enter. Te la pide 2 veces.
   - **Anótala en papel.**
5. Cuando veas **`4/6 Ya puedes cerrar esta ventana`**, ciérrala con la **X**. El servidor sigue solo.

Para mirar cómo va: doble clic en **`2-ver-progreso.bat`**, Enter (recuerda la IP).

- Verás líneas como `[12000/48000] CXX obj/...`: el primer número sube hasta alcanzar el segundo.
- Para salir, cierra la ventana con la **X**. **No presiones Ctrl+C**: eso detiene la compilación.

## Fase 4. Bajar tu APK y tu llave (5 minutos)

1. Cuando `2-ver-progreso.bat` muestre **`LISTO. Kiwi NXT esta compilado`**, cierra esa ventana.
2. Doble clic en **`3-bajar-apk-y-llave.bat`** > Enter.
3. Se abre la carpeta **`resultado`** con:
   - `KiwiNXT-arm64-smalldownload.apk` y `KiwiNXT-arm64-smallinstall.apk`: tu navegador, en 2 versiones. `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB) se baja más rápido, pero ya instalado ocupa más porque Android descomprime sus librerías; `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB) tarda más en bajar, pero ya instalado ocupa menos. Instala uno.
   - `uc_keystore`: tu llave de firma. **No la compartas.**
4. Copia la carpeta `resultado` **completa** a Google Drive o a una USB. Sin `uc_keystore` no podrás actualizar Kiwi NXT sin borrar tus extensiones.

## Fase 5. BORRAR el servidor (2 minutos, no te lo saltes)

1. En la Cloud Console de Hetzner abre tu servidor.
2. Pestaña o menú **Delete** > confirma escribiendo el nombre si lo pide.
3. Revisa que la lista de servidores quede **vacía**. **Apagarlo no basta**: se sigue cobrando hasta que lo borras.

## Fase 6. Instalar en el Note 9 (5 minutos)

1. Pasa **uno** de los 2 APK al teléfono (el `-smalldownload` es más liviano para pasar): por cable USB a la carpeta **Download**, o súbelo a Google Drive y descárgalo en el teléfono.
2. Abre **Mis archivos** > **Descargas** > toca ese APK.
3. Si dice que no puede instalar apps de esta fuente: **Ajustes** > activa **Permitir de esta fuente** > vuelve > **Instalar**.
4. Abre **Kiwi NXT** desde tus apps.

## Fase 7. Revisar las extensiones incluidas (2 minutos)

1. Abre Kiwi NXT y espera unos segundos.
2. Abre `chrome://extensions`: deben estar **Kiwi NXT DevKit**, **Kiwi NXT Tienda**, **Kiwi NXT Proxy**, **Tamper Dev** y **uBlock Origin**.
3. Si uBlock Origin aparece sin el aviso "ya no es compatible", **MV2 funciona**.
4. **Comprueba que se quedan:** deja abierto el navegador 1 minuto, ciérralo desde recientes y vuelve a abrirlo. Deben seguir las 5. En los APK hasta la r3 desaparecían (sección 10.36 de [`docs/INFORME.md`](../docs/INFORME.md)).
5. Opcional: en Ajustes > Privacidad y seguridad > **Usar DNS seguro** elige **AdGuard DNS (Ads + Malware)**, que bloquea anuncios y malware, u [otro de la lista](../docs/DNS-SEGURO.md).

## Si algo sale mal

| Ves esto | Qué hacer |
|---|---|
| `No encuentro el programa ssh` | Windows: Configuración > Aplicaciones > Características opcionales > Agregar > **Cliente OpenSSH** |
| `Permission denied (publickey)` | Creaste el servidor sin tu llave SSH. Bórralo y crea otro pegando la llave (Fase 2, paso 3) |
| `Permission denied (publickey)` en un servidor donde antes sí entrabas | Se borró o se reemplazó tu llave privada (`C:\Users\TU_USUARIO\.ssh\id_ed25519`), por ejemplo pegándole el texto de la pública. Ese servidor ya no acepta otra. Abre `0-crear-llave-ssh.bat`: lo detecta, guarda la vieja aparte y crea una nueva. Agrega la nueva en tu proveedor, borra el servidor y crea otro con ella. **La llave privada nunca se edita ni se comparte** |
| `Connection timed out` o `No pude entrar` | IP mal escrita o el servidor aún está arrancando. Espera 1 minuto y reintenta |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | Pasa con un servidor nuevo que repite IP. Abre "Símbolo del sistema", escribe `ssh-keygen -R LA_IP` y Enter |
| `npm: command not found` y luego `Removing src` (vuelve a descargar todo) | Pasaba con los archivos del proyecto de antes del 21 de diciembre de 2026. Sin cerrar nada, abre otro "Símbolo del sistema" y escribe `ssh root@LA_IP "apt-get install -y -qq nodejs npm rsync && npm --version"`. Si sale un número, listo: el siguiente reintento pasa solo (espera unos 2 minutos entre intentos) |
| `[ERROR]` en la pantalla del servidor | Abre `4-bajar-errores.bat` y mándale a Claude `kiwi-next-errores.txt`. Con el arreglo, baja otra vez el ZIP del proyecto y abre su `1-subir-y-compilar.bat`: sigue desde lo ya compilado. Los pasos están en [`GUIA-UPCLOUD.md`](GUIA-UPCLOUD.md), sección **Si la compilación se detiene** |
| Hetzner no te deja crear CCX53 | Usa **CCX43** (16 vCPU, 64 GB, 360 GB): tarda unas 2 h más |
| Hetzner no acepta tu cuenta | Usa [`GUIA-OVHCLOUD.md`](GUIA-OVHCLOUD.md) o [`GUIA-UPCLOUD.md`](GUIA-UPCLOUD.md). Sirve cualquier proveedor con **Ubuntu 24.04, x86, 16+ vCPU, 64+ GB de RAM, 300+ GB de disco y acceso por SSH como `root` o como `ubuntu`** (el `.bat` habilita root solo) |

Mientras esperas ayuda, el servidor sigue cobrando. Si vas a tardar más de un día, bórralo: volver a empezar cuesta otros 2 a 4 €.

## Con Mac (en vez de los .bat)

Abre la app **Terminal** y usa estos comandos. Cambia `IP` por la de tu servidor y ejecuta los comandos desde la carpeta `kiwi-next-vbcd`.

Crear la llave SSH (solo la primera vez) y copiarla:

```bash
[ -f ~/.ssh/id_ed25519 ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519; pbcopy < ~/.ssh/id_ed25519.pub
```

Subir y compilar:

```bash
ssh root@IP "rm -rf /root/kiwi-next && mkdir -p /root/kiwi-next" && scp -r scripts servidor patches flags config.env root@IP:/root/kiwi-next/ && ssh -t root@IP "bash /root/kiwi-next/servidor/abrir-sesion.sh"
```

Ver el progreso:

```bash
ssh -t root@IP "bash /root/kiwi-next/servidor/ver.sh"
```

Bajar el APK y la llave:

```bash
mkdir -p resultado && scp "root@IP:/root/*.apk" resultado/ && scp -r root@IP:/root/kiwi-next-work/uc_keystore resultado/
```

## Qué pasa por dentro (por si te da curiosidad)

1. El servidor instala sus herramientas y revisa que alcance.
2. Crea tu llave de firma.
3. Baja ungoogled-chromium-android 158 y le agrega la capa Kiwi NXT (nombre, botón para `.zip`, reinicio de extensiones).
4. Baja Chromium (unos 50 GB), le aplica todos los parches y lo compila para `arm64`.
5. Firma el APK con tu llave. Todo queda anotado en `/root/kiwi-next-registro.txt`.
