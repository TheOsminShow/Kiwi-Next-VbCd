# Extensiones propias de Kiwi Browser NXT

## Kiwi NXT Velocidad de red (`kiwi-velocidad-de-red.zip`)

Simula redes lentas en la pestaña actual, como el *throttling* de DevTools: **2G, 3G lento, 3G rápido, 4G, LTE** o **sin conexión**. Usa `chrome.debugger`, la misma API que Tamper Dev, así que funciona en Kiwi Browser NXT sin compilar nada.

**Instalar (2 minutos):**
1. Baja `kiwi-velocidad-de-red.zip` al teléfono.
2. En Kiwi Browser NXT abre `chrome://extensions` > **+ .crx / .zip** > elige el zip.

**Usar:**
1. Abre la página que quieres probar.
2. Toca el icono del velocímetro > elige la velocidad. Por defecto recarga la página para medir la carga completa.
3. Sale una insignia con la velocidad activa (por ejemplo `3G-`). Mientras está activa, Chromium muestra un aviso de que la extensión está depurando la pestaña: es normal.
4. Para volver a la normalidad: **Sin límite**.

**Perfiles** (de WebPageTest, `connectivity.ini`):

| Perfil | Bajada / subida | Latencia |
|---|---|---|
| 2G | 280 / 256 Kbps | 800 ms |
| 3G lento | 400 / 400 Kbps | 400 ms |
| 3G rápido | 1.6 Mbps / 768 Kbps | 150 ms |
| 4G | 9 / 9 Mbps | 170 ms |
| LTE | 12 / 12 Mbps | 70 ms |

**Probado** en Chromium 158.0.8127.88 (la misma versión de Kiwi Browser NXT), con un archivo de 100 KB:

| Perfil | Sin límite | 2G | 3G lento | 3G rápido | 4G | LTE | Sin conexión |
|---|---|---|---|---|---|---|---|
| Tiempo | 4 ms | 3720 ms | 2460 ms | 665 ms | 265 ms | 146 ms | falla, `navigator.onLine = false` |

Si cambias el código, vuelve a crear el zip desde esta carpeta:
```bash
cd extensiones/kiwi-velocidad-de-red && rm -f ../kiwi-velocidad-de-red.zip && zip -q -r -X ../kiwi-velocidad-de-red.zip manifest.json background.js perfiles.js popup.html popup.css popup.js iconos
```
