# Extensiones propias de Kiwi Browser NXT

## Kiwi NXT DevKit (`kiwi-devkit.zip`)

Herramientas de desarrollo para el teléfono, en lugar de las DevTools que Chromium para Android no trae. Usa `chrome.debugger` (la misma API de Tamper Dev), así que funciona en Kiwi Browser NXT sin compilar nada.

![Menú rápido y pestaña del DevKit](kiwi-devkit-vista.png)

**Instalar (2 minutos):** baja `kiwi-devkit.zip` al teléfono > `chrome://extensions` > **+ .crx / .zip** > elige el zip. Si tenías "Kiwi NXT Velocidad de red", quítala: el DevKit la reemplaza.

**Usar:**
1. En la página que quieres revisar, toca el icono del DevKit.
2. **Menú rápido:** elige una velocidad (recarga la página sola) o toca **Abrir DevKit**.
3. **Pestaña del DevKit > Red:** velocidad, **Recargar la página**, resumen (peticiones, transferido, DOMContentLoaded, carga) y lista de peticiones con estado, tipo, tamaño y tiempo. Se puede filtrar por nombre.
4. Mientras hay una velocidad activa o el DevKit está abierto, Chromium avisa que la extensión está depurando la página: es normal. Con **Sin modificación** y el DevKit cerrado, el aviso se quita solo.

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

**Probado** en Chromium 158.0.8127.88 (la misma versión de Kiwi Browser NXT), 16 de 16 comprobaciones:

| Descarga de 100 KB | Sin modificación | 5G | 4G+ | 4G | 3G+ | 3G | 2G | Sin conexión |
|---|---|---|---|---|---|---|---|---|
| Tiempo | 4 ms | 35 ms | 65 ms | 267 ms | 665 ms | 2.46 s | 3.73 s | falla |

También probado: la insignia sigue después de recargar, la página de prueba carga en 2.98 s con 3G Lento y en 17 ms sin modificación, se lista el 404, y al cerrar el DevKit se suelta la página.

**Próximas fases:** Aplicación (cookies y almacenamiento), Fuentes y Rendimiento (con navegaciones suaves). Ver `docs/PLAN-DEVKIT.md`.

Para volver a crear el zip después de cambiar el código:
```bash
cd extensiones/kiwi-devkit && rm -f ../kiwi-devkit.zip && zip -q -r -X ../kiwi-devkit.zip manifest.json *.js *.html *.css iconos
```
