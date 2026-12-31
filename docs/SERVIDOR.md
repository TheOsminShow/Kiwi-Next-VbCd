# Compilar Kiwi NXT sin PC Linux propia

## Las dos rutas

| | A. GitHub Actions | B. Servidor rentado (32 núcleos) |
|---|---|---|
| Costo | **0** (Actions es gratis en repos públicos) | Unos 2 a 4 € por compilación (cerca de 1 €/h) |
| Tiempo hasta el APK | Unas 15 h, sin tocar nada (medido: 14 h 41 min) | 1.5 a 2.5 h (medido en UpCloud: 69 min más la preparación) |
| Máquina | 4 vCPU, 16 GB, en tramos de 4.5 h encadenados | 32 vCPU, 64 a 128 GB |
| Lo que necesitas | Cuenta de GitHub, un navegador y **este repo en público** | Tarjeta o PayPal, y una terminal con `ssh` (PowerShell de Windows sirve) |
| Archivos | `.github/workflows/compilar.yml` + `scripts/05-llave-para-github.sh` | `scripts/00` a `03` (los mismos de una PC) |

Recomendación: **empieza por A**. Si falla o lo quieres el mismo día, usa B.

## Ruta A: GitHub Actions (gratis)

Paso a paso para principiantes: [`GUIA-GITHUB-GRATIS.md`](../tutoriales/GUIA-GITHUB-GRATIS.md). Ya no hace falta hacer fork de la base: el flujo vive en este repo.

Resumen técnico:

1. `revisar` (1 min): falla de inmediato si el repo es privado, si `KEYSTORE_B64` / `KEYSTORE_PASS` no abren una llave o si `config.env` no tiene los commits de la base (`scripts/13-anotar-base.sh`). Solo lee la base: no corre nada de ella. Después `parches` prueba si los parches entran, en otro trabajo que no recibe la llave.
2. `preparar` (unos 20 min): clona ungoogled-chromium-android `UCA_TAG`, le agrega la capa Kiwi NXT con `scripts/01-preparar.sh` (sin WebView), baja Chromium desde `github.com/chromium/chromium`, aplica todos los parches y corre `gn gen`. Guarda el árbol como artefacto `build-tree-arm64`.
3. `tramo-01` a `tramo-10`: cada uno recupera el árbol, compila con `ninja` hasta 4.5 h y lo vuelve a guardar. Usa los scripts `hosted-*.sh` de la base sin cambios.
4. El tramo que termina arma los 2 APK (`-smallinstall` con `build/release.sh` de la base, `-smalldownload` desde el bundle con `scripts/09-empacar-apks.sh`), con la llave de prueba de Chromium. Los tramos no reciben tu llave, porque ahí corren programas de la base. Después `firmar`, un trabajo aparte que no corre nada de ellos, les pone tu firma (el alias de la llave se detecta solo) y sube el artefacto `KiwiNXT-arm64` con los 2 (30 días).
   Si no han pasado 320 de los 350 minutos del trabajo, guarda también el árbol terminado (`kn-guardar-final.sh`), para que un cambio chico no repita el último tramo.
5. Si se acaban los 10 tramos: **Run workflow** con `continuar_run` = número del run anterior (el árbol guardado dura 3 días).

Notas:
- El repo público deja ver los parches, los registros y bajar el APK a cualquiera con cuenta de GitHub. La llave queda privada en Secrets, y solo la reciben `revisar` y `firmar`.
- Sin tu llave sí se puede compilar una base sin anotar. Ese run lleva el trabajo `Base sin comprobar`, y `continuar_run` con tu llave no acepta su árbol.
- Una llave del servidor (`uc-release-key.keystore`, alias `uc`) sirve aquí: `bash scripts/05-llave-para-github.sh RUTA/uc-release-key.keystore`. Al revés no es automático: `02-crear-firma.sh` no reusa una llave sin su `keystore.gn`.
- Verificado: la r2 compiló completa en 3 tramos (`docs/INFORME.md` 10.34).

## Ruta B: servidor rentado por horas

**Si es tu primera vez, usa [`GUIA-PASO-A-PASO.md`](../tutoriales/GUIA-PASO-A-PASO.md)** (Hetzner) **o [`GUIA-OVHCLOUD.md`](../tutoriales/GUIA-OVHCLOUD.md)** (OVHcloud: modelo `c3-64` o `b3-64`, Ubuntu 24.04, cobro por hora; entra como `ubuntu` y el `.bat` habilita root solo): hace lo mismo con 5 archivos de doble clic en Windows. Lo de abajo es la versión manual.

1. Crea un servidor: **Ubuntu 24.04**, **x86**, tipo **CCX53** (o cualquiera con 16+ vCPU, 64+ GB de RAM y 300+ GB de disco), con tu llave SSH.
   Opcional: si el proveedor tiene un campo de script de inicio, pon ahí `servidor/preparar-servidor.sh` (en UpCloud basta su dirección en `raw.githubusercontent.com`; ver [`GUIA-UPCLOUD.md`](../tutoriales/GUIA-UPCLOUD.md)). En el primer arranque actualiza Ubuntu, instala todo, revisa que no falte nada y reinicia una vez. `compilar-todo.sh` espera a que termine y, si falló, lo repite una vez.
2. Desde la carpeta del proyecto en tu PC, sube lo necesario y arranca (cambia `IP` por la de tu servidor):
   ```bash
   ssh root@IP "rm -rf /root/kiwi-next && mkdir -p /root/kiwi-next" && scp -r scripts servidor patches flags config.env root@IP:/root/kiwi-next/ && ssh -t root@IP "bash /root/kiwi-next/servidor/abrir-sesion.sh"
   ```
   `servidor/compilar-todo.sh` hace todo: programas, revisión, llave de firma (te pide contraseña), descarga y compilación. La base tiene que estar anotada en `config.env`: aquí la llave está en la misma máquina que compila. Corre dentro de `tmux`: si se corta tu conexión, sigue.
3. Para ver cómo va:
   ```bash
   ssh -t root@IP "bash /root/kiwi-next/servidor/ver.sh"
   ```
4. Al terminar, baja el APK y la llave:
   ```bash
   mkdir -p resultado && scp "root@IP:/root/*.apk" resultado/ && scp -r root@IP:/root/kiwi-next-work/uc_keystore resultado/
   ```

   Si se detuvo por un error, `python3 /root/kiwi-next/servidor/errores.py` deja el informe en `/root/kiwi-next-errores.txt`. Para seguir con un arreglo, repite el paso 2 con el proyecto nuevo: `scripts/kn-actualizar-arbol.sh` cambia en el código solo lo que cambió y `ninja` recompila lo necesario.

**Al terminar, BORRA el servidor** en la consola de Hetzner. Apagarlo no basta: se sigue cobrando.

Alternativa más barata y más complicada: una instancia "spot" de AWS (`c7a.8xlarge`, 32 vCPU) costaba entre 0.6 y 0.8 USD/h en 2026, pero AWS la puede cortar en cualquier momento.
