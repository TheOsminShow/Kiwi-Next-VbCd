# Compilar Kiwi Next sin PC Linux propia

## Las dos rutas

| | A. GitHub Actions | B. Servidor rentado (Hetzner CCX53) |
|---|---|---|
| Costo | **0** (Actions es gratis en repos públicos) | Unos 5 a 8 € por compilación (cerca de 1 €/h con IVA, precio tras el aumento de junio 2026) |
| Tiempo hasta el APK | 1 a 2 días, sin tocar nada | 4 a 6 h |
| Máquina | 4 vCPU, 16 GB, en tramos de 4.5 h encadenados | 32 vCPU, 128 GB |
| Lo que necesitas | Cuenta de GitHub y un navegador | Tarjeta o PayPal, y una terminal con `ssh` (PowerShell de Windows sirve) |
| Script | `scripts/05-preparar-fork-github.sh` | `scripts/00` a `03` (los mismos de una PC) |

Recomendación: **empieza por A**. Si falla o lo quieres el mismo día, usa B.

Sin verificar: la base trae el flujo de A y es el que se dispara cuando publican un tag, pero no pude ver su historial para confirmar que la 158 terminó bien ahí.

## Ruta A: GitHub Actions (gratis)

### Ahora (unos 20 minutos)

1. En GitHub abre `ungoogled-software/ungoogled-chromium-android` y toca **Fork**. Déjalo **público**: solo así Actions es gratis.
2. En tu fork: **Code > Codespaces > Create codespace on master**. Se abre un VS Code en el navegador.
3. Arrastra `kiwi-next-vbcd.zip` al explorador de archivos del codespace y en la terminal corre:
   ```bash
   mv kiwi-next-vbcd.zip /workspaces/ && cd /workspaces && unzip -q kiwi-next-vbcd.zip && bash ./kiwi-next-vbcd/scripts/05-preparar-fork-github.sh /workspaces/ungoogled-chromium-android
   ```
   Te pide una contraseña para la llave de firma. Crea la rama `kiwi-next` y la sube a tu fork.
4. Abre la llave en texto con `code ~/kiwi-next-firma/KEYSTORE_B64.txt`, selecciona todo y cópialo.
   - Pégalo en tu fork: **Settings > Secrets and variables > Actions > New repository secret**, nombre `KEYSTORE_B64`.
   - Crea otro secreto `KEYSTORE_PASS` con la contraseña.
   - Guarda ese mismo texto y la contraseña en un lugar privado (gestor de contraseñas). **Ese es tu respaldo de la llave.**
5. Pestaña **Actions** > activa los workflows si lo pide > **release build** > **Run workflow**:
   `Use workflow from: kiwi-next`, `architecture: arm64`, `chromium source: github`. Deja lo demás vacío.

### Después

1. Puedes cerrar todo. Borra el codespace (github.com/codespaces) cuando ya tengas el respaldo del paso 4.
2. El run avanza solo por `prep`, `part-01`, `part-02`... Cada tramo dura hasta 4.5 h.
3. Al terminar, abre el run y baja el artefacto **release-arm64** (pide estar con tu sesión de GitHub; se borra a los 14 días). Trae `ChromePublic_arm64.apk`.
4. Pásalo al Note 9 e instálalo (Android te pedirá permitir "fuentes desconocidas"). Ignora `SystemWebView_arm64.apk`.
5. Si `part-08` termina sin APK: **Run workflow** otra vez con el mismo branch y en **run id** el número del run anterior. Sigue donde quedó.

Notas:
- El fork público deja ver tus parches y bajar el APK a cualquiera con cuenta de GitHub. La llave queda privada en Secrets.
- En esta ruta sí se compila la WebView: el flujo de la base la espera al firmar.
- La llave de la ruta A (alias `key0`) es distinta de la de `02-crear-firma.sh` (alias `uc`). Elige una ruta y quédate con ella, o las actualizaciones no instalarán encima.

## Ruta B: servidor rentado por horas

**Si es tu primera vez, usa [`GUIA-PASO-A-PASO.md`](../GUIA-PASO-A-PASO.md)**: hace lo mismo con 4 archivos de doble clic en Windows. Lo de abajo es la versión manual.

1. Crea un servidor: **Ubuntu 24.04**, **x86**, tipo **CCX53** (o cualquiera con 16+ vCPU, 64+ GB de RAM y 300+ GB de disco), con tu llave SSH.
2. Desde la carpeta del proyecto en tu PC, sube lo necesario y arranca (cambia `IP` por la de tu servidor):
   ```bash
   ssh root@IP "rm -rf /root/kiwi-next && mkdir -p /root/kiwi-next" && scp -r scripts servidor patches flags config.env root@IP:/root/kiwi-next/ && ssh -t root@IP "bash /root/kiwi-next/servidor/abrir-sesion.sh"
   ```
   `servidor/compilar-todo.sh` hace todo: programas, revisión, llave de firma (te pide contraseña), descarga y compilación. Corre dentro de `tmux`: si se corta tu conexión, sigue.
3. Para ver cómo va:
   ```bash
   ssh -t root@IP "bash /root/kiwi-next/servidor/ver.sh"
   ```
4. Al terminar, baja el APK y la llave:
   ```bash
   mkdir -p resultado && scp "root@IP:/root/KiwiNext-*.apk" resultado/ && scp -r root@IP:/root/kiwi-next-work/uc_keystore resultado/
   ```

**Al terminar, BORRA el servidor** en la consola de Hetzner. Apagarlo no basta: se sigue cobrando.

Alternativa más barata y más complicada: una instancia "spot" de AWS (`c7a.8xlarge`, 32 vCPU) costaba entre 0.6 y 0.8 USD/h en 2026, pero AWS la puede cortar en cualquier momento.
