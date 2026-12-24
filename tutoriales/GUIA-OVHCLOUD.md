# Guía paso a paso: compilar Kiwi NXT en OVHcloud

Es la misma idea que la guía de Hetzner: rentas por horas una computadora potente en OVHcloud, la usas con 4 archivos de doble clic y la borras al terminar. No escribes código.

**Resultado:** 2 APK del mismo navegador (`-smalldownload` y `-smallinstall`); instalas uno en tu Galaxy Note 9.

## Antes de empezar

| Necesitas | Detalle |
|---|---|
| PC con Windows 10 u 11 | Con Mac también se puede: ver el final de esta guía |
| Tarjeta o PayPal | OVHcloud pide un método de pago válido aunque uses su crédito de prueba |
| Costo | Unos **2 a 4 US$** más impuestos. **0** si OVHcloud te da crédito de prueba (ver Fase 2) |
| Tu tiempo | Unos **45 minutos** repartidos en el día |
| Espera | **1.5 a 4 horas** en las que el servidor trabaja solo (estimado: en UpCloud, con 32 núcleos, fueron 69 minutos más la preparación) |
| Tu Note 9 | Con **Android 10**: Ajustes > Acerca del teléfono > Información de software |

Palabras que vas a ver:

- **Instancia:** así le dice OVHcloud al servidor que rentas.
- **IP:** la "dirección" del servidor, unos números como `51.79.123.45`.
- **Llave SSH:** un archivo en tu PC que le demuestra al servidor que eres tú.
- **Llave de firma:** otro archivo que "firma" tu Kiwi NXT. Sin él no podrás instalar actualizaciones encima.
- **Cuota:** el máximo de núcleos y RAM que OVHcloud te deja usar. A las cuentas nuevas les pone un límite.

Los nombres de botones de esta guía son los del panel de OVHcloud en inglés. Si tu panel está en español, cambian un poco.

## Fase 1. Preparar tu PC (5 minutos)

1. En `github.com/TheOsminShow/kiwi-next-vbcd` toca el botón verde **Code** > **Download ZIP**.
2. Clic derecho en el zip > **Extraer todo** > **Extraer**. Abre la carpeta `kiwi-next-vbcd-main` y luego la carpeta `windows`.
3. Doble clic en **`0-crear-llave-ssh.bat`**.
   - Si Windows avisa "Windows protegió tu PC": **Más información** > **Ejecutar de todas formas**.
4. Debes ver `LISTO. Tu llave publica YA ESTA COPIADA` y una línea que empieza con `ssh-ed25519`.
5. Deja esa ventana abierta y sigue a la Fase 2.

## Fase 2. Cuenta, proyecto y cuota (15 a 30 minutos la primera vez)

1. Entra a **ovhcloud.com**, elige tu país o idioma, crea tu cuenta y agrega tu forma de pago. OVHcloud puede pedir verificar tu identidad: a veces tarda horas.
2. En el panel, abre **Public Cloud** y crea un proyecto (nombre: `kiwi-next`).
   - Si eres cliente nuevo de Public Cloud, OVHcloud puede activarte un **crédito de prueba** al crear el primer proyecto. Su documentación habla de 200 € válidos por 1 mes. Si te aparece, esta compilación te sale gratis. No pude confirmar si aplica en El Salvador.
3. Dentro del proyecto, en el menú izquierdo, abre **Settings** > **Quota & Regions**.
4. Busca la región que vas a usar (recomendada: **BHS**, Canadá) y mira cuántos **cores** (núcleos) y cuánta **RAM** te permite.
5. Con eso eliges tu modelo en la Fase 3:

| Tu cuota en esa región | Modelo | Qué trae | Precio aprox. | Compila en |
|---|---|---|---|---|
| 32 cores o más y 64 GB o más | **c3-64** | 32 vCores, 64 GB, 400 GB NVMe | cerca de 0.9 US$/h | 1.5 a 2.5 h |
| 16 a 31 cores y 64 GB o más | **b3-64** | 16 vCores, 64 GB, 400 GB NVMe | cerca de 0.5 US$/h | 2.5 a 4 h |
| Menos de 16 cores o menos de 64 GB | Ninguno alcanza | | | Ver "Si algo sale mal" |

Los precios son aproximados y cambian por región. El precio real aparece en el resumen antes de crear la instancia.

## Fase 3. Crear la instancia (5 minutos)

1. En tu proyecto, toca **Create an instance**.
2. Llena así:
   - **Name:** `kiwi-next`.
   - **Location:** la región que revisaste (BHS u otra donde exista tu modelo). **No elijas una "Local Zone".**
   - **Model:** `c3-64` o `b3-64`, según la tabla de la Fase 2.
   - **Image:** **Ubuntu 24.04**.
   - **SSH key:** **Create a new SSH Key** > nombre `mi-pc` > en la llave pega con **Ctrl+V** (ya la tienes copiada de la Fase 1) > **Validate the key**.
3. Sigue llenando:
   - **Backup:** déjalo apagado.
   - **Network:** no crees red privada. En la conexión pública elige **Basic Public IP**. No elijas "Floating IP": se cobra aparte.
   - **Billing:** **Hourly** (por hora). **No elijas Monthly**: cobra el mes completo y no se puede cambiar después.
4. Revisa el **precio por hora** en el resumen de la derecha y toca **Launch my instance**.
5. Abre **Instances** en el menú izquierdo. Cuando el estado diga **Enabled** (unos minutos), toca el nombre de tu instancia y copia su **IPv4**.

> Desde que la creas, OVHcloud cobra por hora. Al final la vas a **borrar** (Fase 6).

## Fase 4. Subir y compilar (5 minutos tuyos + 1.5 a 4 horas de espera)

1. En la carpeta `windows`, doble clic en **`1-subir-y-compilar.bat`**.
2. Pega la IP (clic derecho dentro de la ventana negra) y presiona **Enter**.
3. La primera vez vas a ver `Please login as the user "ubuntu"` y luego `No pude entrar como root. Pruebo con el usuario ubuntu`. **Es normal en OVHcloud:** el archivo lo arregla solo en unos 15 segundos.
4. Luego verás `Conectado.`, `Subiendo el proyecto` y la pantalla del servidor.
5. En el paso **3/6** inventa una contraseña para la **llave de firma**:
   - Mínimo 6 letras o números, sin comillas.
   - Mientras escribes **no se ve nada**: es normal. Te la pide 2 veces.
   - **Anótala en papel.**

Cuando veas **`4/6 Ya puedes cerrar esta ventana`**, ciérrala con la **X**. El servidor sigue solo.

Para mirar cómo va: doble clic en **`2-ver-progreso.bat`** y Enter (recuerda la IP).

- Verás líneas como `[12000/48000] CXX obj/...`: el primer número sube hasta alcanzar el segundo.
- Para salir, cierra la ventana con la **X**. **No presiones Ctrl+C**: eso detiene la compilación.

## Fase 5. Bajar tu APK y tu llave (5 minutos)

1. Cuando `2-ver-progreso.bat` muestre **`LISTO. Kiwi NXT esta compilado`**, cierra esa ventana.
2. Doble clic en **`3-bajar-apk-y-llave.bat`** > Enter.
3. Se abre la carpeta **`resultado`** con:
   - `KiwiNXT-arm64-smalldownload.apk` y `KiwiNXT-arm64-smallinstall.apk`: tu navegador, en 2 versiones. `KiwiNXT-arm64-smalldownload.apk` (unos 190 MB) se baja más rápido, pero ya instalado ocupa más porque Android descomprime sus librerías; `KiwiNXT-arm64-smallinstall.apk` (unos 365 MB) tarda más en bajar, pero ya instalado ocupa menos. Instala uno.
   - `uc_keystore`: tu llave de firma. **No la compartas.**
4. Copia la carpeta `resultado` **completa** a Google Drive o a una USB.

## Fase 6. BORRAR la instancia (2 minutos, no te lo saltes)

1. En tu proyecto, abre **Instances**.
2. En tu instancia, toca los **3 puntos** (`...`) > **Delete** y confirma.
3. Revisa que la lista de instancias quede **vacía**. **Apagarla no basta**: OVHcloud sigue cobrando mientras exista.
4. El proyecto vacío puede quedarse: no cobra nada.

## Fase 7. Instalar en el Note 9 (5 minutos)

1. Pasa **uno** de los 2 APK al teléfono (el `-smalldownload` es más liviano para pasar): por cable USB a la carpeta **Download**, o súbelo a Google Drive y descárgalo en el teléfono.
2. Abre **Mis archivos** > **Descargas** > toca ese APK.
3. Si dice que no puede instalar apps de esta fuente: **Ajustes** > activa **Permitir de esta fuente** > vuelve > **Instalar**.

Para revisar las extensiones incluidas (uBlock Origin es MV2), sigue la Fase 7 de `GUIA-PASO-A-PASO.md`: es igual.

## Si algo sale mal

| Ves esto | Qué hacer |
|---|---|
| El modelo sale en gris o dice que superas tu cuota | Usa **b3-64** si tu cuota llega a 16 cores. Si no: en **Quota & Regions** toca **Contact support** y pide 32 cores y 64 GB para "compilar un programa durante 1 día". O usa la ruta gratis de GitHub (`GUIA-GITHUB-GRATIS.md`) |
| `No encuentro el programa ssh` | Windows: Configuración > Aplicaciones > Características opcionales > Agregar > **Cliente OpenSSH** |
| `Permission denied (publickey)` también con ubuntu | Creaste la instancia sin tu llave SSH. Bórrala y crea otra pegando la llave (Fase 3, paso 2) |
| `Permission denied (publickey)` en un servidor donde antes sí entrabas | Se borró o se reemplazó tu llave privada (`C:\Users\TU_USUARIO\.ssh\id_ed25519`), por ejemplo pegándole el texto de la pública. Ese servidor ya no acepta otra. Abre `0-crear-llave-ssh.bat`: lo detecta, guarda la vieja aparte y crea una nueva. Agrega la nueva en tu proveedor, borra el servidor y crea otro con ella. **La llave privada nunca se edita ni se comparte** |
| `Connection timed out` o `No pude entrar` | IP mal escrita o la instancia aún no está en **Enabled**. Espera 1 minuto y reintenta |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | Pasa con un servidor nuevo que repite IP. Abre "Símbolo del sistema", escribe `ssh-keygen -R LA_IP` y Enter |
| `npm: command not found` y luego `Removing src` (vuelve a descargar todo) | Pasaba con los archivos del proyecto de antes del 21 de diciembre de 2026. Sin cerrar nada, abre otro "Símbolo del sistema" y escribe `ssh root@LA_IP "apt-get install -y -qq nodejs npm rsync && npm --version"`. Si sale un número, listo: el siguiente reintento pasa solo (espera unos 2 minutos entre intentos) |
| `[ERROR]` en la pantalla del servidor | Abre `4-bajar-errores.bat` y mándale a Claude `kiwi-next-errores.txt`. Con el arreglo, baja otra vez el ZIP del proyecto y abre su `1-subir-y-compilar.bat`: sigue desde lo ya compilado. Los pasos están en [`GUIA-UPCLOUD.md`](GUIA-UPCLOUD.md), sección **Si la compilación se detiene** |

Mientras esperas ayuda, la instancia sigue cobrando. Si vas a tardar más de un día, bórrala.

## Con Mac (en vez de los .bat)

Abre la app **Terminal**. Cambia `IP` por la de tu instancia y ejecuta los comandos desde la carpeta `kiwi-next-vbcd`.

Crear la llave SSH (solo la primera vez) y copiarla:

```bash
[ -f ~/.ssh/id_ed25519 ] || ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519; pbcopy < ~/.ssh/id_ed25519.pub
```

Habilitar root (OVHcloud entra con el usuario `ubuntu`):

```bash
ssh ubuntu@IP "sudo mkdir -p /root/.ssh /etc/ssh/sshd_config.d && sudo cp ~/.ssh/authorized_keys /root/.ssh/authorized_keys && sudo chmod 700 /root/.ssh && sudo chmod 600 /root/.ssh/authorized_keys && echo 'PermitRootLogin prohibit-password' | sudo tee /etc/ssh/sshd_config.d/00-kiwi-next-root.conf >/dev/null && sudo systemctl restart ssh"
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
