# Probar un APK o un parche sin arriesgar tu teléfono

Conecta un teléfono o abre un emulador, y corre esto con la ruta de tu APK:

```bash
./scripts/11-probar-apk.sh ruta/KiwiNXT-arm64-smalldownload.apk
```

Lo instala encima, lo abre, espera, lo cierra y lo reabre 2 veces. En cada vuelta revisa que siga vivo y busca cierres. Tarda unos 2 minutos, y más en un emulador lento. **Nunca desinstala la app ni borra sus datos.**

## 1. Qué herramienta usar

| Herramienta | Dónde corre | Para qué sirve aquí | Estado |
|---|---|---|---|
| Un teléfono con **Depuración USB** | Cualquiera | Todo. Es lo único que aprueba una versión estable | Lista en [PLAN-CHROMIUM-159.md](../docs/PLAN-CHROMIUM-159.md), sección 8 |
| Emulador oficial de Android | Windows, Linux y Mac | APK completos. Lento si imita otro procesador | Probado con Android 10 |
| [redroid](https://github.com/remote-android/redroid-doc) con Android 15 | Una máquina ARM64 de GitHub. Es el flujo **Capturas**, que lanzas con un botón: [CAPTURAS.md](CAPTURAS.md) | APK completos y capturas rápidas | Probado el 29 de diciembre de 2026. **Kiwi NXT abre** |
| [Tinydroid](https://github.com/zhinea/tinydroid) 0.11.4 | Windows y Linux de 64 bits | **Solo apps mínimas** con el código de un parche | Probado en Linux el 29 de diciembre de 2026. **Kiwi NXT no abre en él** |
| [zeroemu](https://github.com/zeroemu/zeroemu) 0.8.0 | Solo Mac con Apple Silicon | APK completos en Android 16, con páginas de memoria de 4 KB y de 16 KB | **Sin probar por nosotros** |

**No sirve: [winedroid](https://github.com/sohzm/winedroid).** Kiwi NXT no abre, porque todavía no corre código nativo, y nuestra app mínima sale en blanco. Otras que se miraron (AHL, apklayer, Waydroid y WSABuilds) están en [INFORME.md](../docs/INFORME.md), sección 10.78, con lo que pide cada una.

**redroid pide `binder` en el núcleo de Linux**, que Windows y Mac no traen. En GitHub usa solo la imagen de Android 15: con Android 11 Kiwi NXT se cierra al abrir, por ese Android y no por el APK (sección 10.79), y Android 16 no arranca (sección 10.80).

Tinydroid y zeroemu son proyectos ajenos y cambian rápido. Se bajan de sus páginas: no van en este repositorio ni en GitHub Actions. Tinydroid solo permite usos no comerciales (licencia PolyForm Noncommercial).

## 2. Leer el resultado

| Sale con | Qué significa |
|---|---|
| 0 | Se instaló, abrió 3 veces, siguió viva y no hubo cierres. Falta que mires las capturas |
| 1 | Algo falló. Dice en qué apertura y muestra el error |
| 2 | No se pudo probar: no hay equipo, hay varios sin elegir, el archivo no es un APK o su nombre de paquete no es válido |

Todo queda en `~/kiwi-next-pruebas/`, en una carpeta por prueba:

- `informe.txt`: herramienta, equipo, versión de Android, SHA-256 del APK y resultado.
- `1-pantalla.png`, `2-pantalla.png` y `3-pantalla.png`: una captura por apertura.
- `1-logcat.txt` y los demás: el registro del equipo. Puede traer nombres de tus apps y direcciones: léelo antes de compartirlo.
- `1-cierres.txt`: solo si hubo cierres.

Opciones útiles:

- `--espera 60`: deja la app abierta más tiempo en cada vuelta. Úsalo en emuladores lentos: si Kiwi NXT se cierra en sus primeros segundos, uBlock Origin puede quedar a medio instalar hasta la siguiente apertura.
- `--equipo emulator-5554`: elige uno cuando hay varios conectados.
- `--herramienta "Tinydroid 0.11.4"`: lo anota en el informe, porque adb no dice la versión del emulador.

Si el APK no se puede instalar encima (otra firma o una versión más nueva), el script se detiene y te lo dice. Desinstalar borra tus datos, así que esa decisión es tuya.

## 3. Tinydroid en Linux

Necesitas un procesador de 64 bits de Intel o AMD, y Ubuntu 22.04 o más nuevo. No lo corras con `sudo`.

1. Baja el programa y comprueba que sea el original. Tiene que decir `OK`:

   ```bash
   mkdir -p ~/tinydroid && cd ~/tinydroid
   curl -fLO https://github.com/zhinea/tinydroid/releases/download/v0.11.4/tinydroid-v0.11.4-linux-x86_64.tar.xz
   curl -fLO https://github.com/zhinea/tinydroid/releases/download/v0.11.4/SHA256SUMS
   sha256sum -c --ignore-missing SHA256SUMS
   tar -xJf tinydroid-v0.11.4-linux-x86_64.tar.xz && cd tinydroid-linux-x86_64
   ```

2. Ábrelo sin estadísticas. Deja esa terminal abierta, porque **ahí salen los cierres de las apps**:

   ```bash
   ./tinydroid --serve 8080 --net --adb --no-stats
   ```

3. La pantalla se ve en `http://localhost:8080`.
4. En otra terminal, `adb devices` tiene que mostrar `emulator-5554`. Si no sale, corre `adb connect localhost:5555`. Si ya sale, no lo corras: el mismo equipo aparecería dos veces.

## 4. Tinydroid en Windows

Estos pasos vienen de su guía. Nosotros solo lo corrimos en Linux.

1. Baja `tinydroid-v0.11.4.zip` y `SHA256SUMS` de sus [Releases](https://github.com/zhinea/tinydroid/releases).
2. En PowerShell, dentro de Descargas, compara este número con el de `SHA256SUMS`. Si no es igual, no lo abras:

   ```powershell
   Get-FileHash .\tinydroid-v0.11.4.zip -Algorithm SHA256
   ```

3. Descomprime todo en una carpeta y ábrelo desde ahí con `.\tinydroid-v0.11.4.exe --no-stats`. No está firmado, así que Windows puede avisar, y Defender también. Si prefieres no arriesgarte, no lo uses.
4. Arrastra el APK a la ventana, o usa `adb install -r app.apk`. En Windows, adb ya viene encendido.
5. Los cierres de las apps quedan en `storage\tinydroid.log`.

El script `11-probar-apk.sh` necesita bash y Python. En Windows no lo hemos probado.

## 5. Una app mínima con el código de un parche

Sirve para ver y tocar un parche de interfaz en minutos, sin compilar Chromium. En Tinydroid, adb solo puede tocar la pantalla y leer los botones de apps **debuggable**, y esta lo es. En un APK publicado, los toques los da una persona.

1. Saca del parche los archivos nuevos: su `.java` y sus dibujos (`res/drawable`). **No los cambies**: la prueba vale porque es el código real.
2. Agrega clases de relleno solo para lo que ese código pide de Chromium. Los controles del reproductor, por ejemplo, piden `NullMarked`, `Nullable`, `AccessibilityState` y `PictureInPicture`.
3. Escribe una `Activity` que muestre la vista y anote cada acción con `Log.i("MINI", ...)`.
4. En el manifiesto: `android:debuggable="true"` y `minSdkVersion` 29.
5. Ármala con `aapt2`, `javac --release 17`, `d8` y `apksigner`, con una llave de prueba. Nunca con la tuya.
6. Pruébala:

   ```bash
   adb install -r mini.apk
   adb shell am start -n paquete/.MiniActivity
   adb shell uiautomator dump /sdcard/v.xml && adb shell cat /sdcard/v.xml   # botones y dónde están
   adb shell input tap 360 640
   adb shell "input tap 600 1150; sleep 0.1; input tap 600 1150"             # doble toque: sin la pausa no cuenta
   adb exec-out screencap -p > pantalla.png
   adb logcat -d -s MINI
   ```

Esto prueba esa parte sola. No dice cómo se comporta dentro de Kiwi NXT.

## 6. zeroemu en una Mac con Apple Silicon

> **Sin probar por nosotros.** Estos pasos vienen de su guía. Si lo corres, anota el resultado en [INFORME.md](../docs/INFORME.md) y quita este aviso.

No corre en Windows, en Linux, en Mac con Intel ni en las Mac de GitHub Actions.

1. Instala las piezas de Android, con `sdkmanager` o desde Android Studio. Son unos 3.5 GB con una imagen, y más con las dos:

   ```bash
   sdkmanager "emulator" "platform-tools" \
     "system-images;android-36.1;google_apis_playstore;arm64-v8a" \
     "system-images;android-36.1;google_apis_playstore_ps16k;arm64-v8a"
   ```

2. Baja zeroemu y comprueba que sea el original. Tiene que decir `OK`:

   ```bash
   mkdir -p ~/zeroemu && cd ~/zeroemu
   curl -fLO https://github.com/zeroemu/zeroemu/releases/download/v0.8.0/zeroemu-0.8.0-aarch64-apple-darwin.tar.gz
   curl -fLO https://github.com/zeroemu/zeroemu/releases/download/v0.8.0/SHA256SUMS
   shasum -a 256 -c SHA256SUMS
   tar xzf zeroemu-0.8.0-aarch64-apple-darwin.tar.gz
   ./zeroemu doctor
   ```

3. Abre Android 16 con páginas de 4 KB y prueba el APK desde otra terminal, en la carpeta del proyecto:

   ```bash
   ./zeroemu --image android-36.1/google_apis_playstore --ephemeral
   ```

   ```bash
   ./scripts/11-probar-apk.sh ruta/KiwiNXT-arm64-smalldownload.apk --herramienta "zeroemu 0.8.0"
   ```

4. Ciérralo y repite con páginas de 16 KB:

   ```bash
   ./zeroemu --image android-36.1/google_apis_playstore_ps16k --ephemeral
   ```

`--ephemeral` empieza con un Android vacío y no guarda nada al salir. Kiwi NXT no pide los servicios de Google, así que no hace falta iniciar sesión.

## 7. Qué no demuestra cada uno

| | Tinydroid | zeroemu |
|---|---|---|
| Que Kiwi NXT abra | **No.** Mete todo en un solo proceso, y Chromium carga cada página en uno aparte | Falta probarlo. Su guía dice que Chrome funciona |
| Aislamiento de procesos | No | No: no aplica las reglas de SELinux |
| Memoria, batería y velocidad | No | No |
| VPN e IPv6 | No | No: el tráfico no pasa por las apps de VPN y no hay IPv6 |
| Cámara, sensores y Bluetooth | No | No |
| Otras versiones de Android | Solo imita Android 11 | Solo se prueba con Android 16 |

- **Que algo falle en Tinydroid no significa que el APK esté mal.** Repítelo en un Android completo.
- **Que algo pase en un emulador no lo hace estable.** Falta el teléfono real.
- La memoria se mide en un teléfono, con [MEDIR-MEMORIA.md](MEDIR-MEMORIA.md).

## 8. Si algo sale mal

| Qué pasa | Qué hacer |
|---|---|
| "No hay ningún equipo conectado" | Acepta el aviso en la pantalla del teléfono y revisa con `adb devices` |
| "El nombre de paquete no es válido" | No instales ese APK. Bájalo otra vez de un lugar de confianza y compara su SHA-256 |
| El equipo deja de contestar | A Tinydroid le pasó varias veces después de cerrar Kiwi NXT por adb. Ciérralo y ábrelo de nuevo. El script tiene límites de tiempo, así que no se queda esperando |
| La app se cierra en Tinydroid y el informe no dice por qué | Tinydroid no manda los cierres a adb. Mira su propio registro (secciones 3 y 4) |
| "Al frente quedó otra pantalla" | Casi siempre es un permiso o un aviso de Android. Mira la captura, ciérralo y repite |
