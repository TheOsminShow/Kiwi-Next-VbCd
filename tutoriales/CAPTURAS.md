# Sacar capturas de Kiwi NXT sin teléfono

Entra a [**Actions > Capturas**](../../../actions/workflows/capturas.yml), toca **Run workflow** y luego el botón verde. En unos 13 minutos tienes las capturas de una versión, tomadas en un Android 15 completo: normal, con la interfaz limpia, con el tema oscuro y con Negro puro.

El botón aparece cuando el flujo ya está en la rama `main`. No compila, no publica y no usa tus llaves.

## 1. Qué elegir

Todo puede quedarse como está. Si quieres cambiar algo:

| Campo | Qué poner |
|---|---|
| **Que APK** | Vacío: la última versión estable. `v159.0.8154.112-r2`: esa versión. `22`: el APK de la compilación 22 de **Compilar Kiwi NXT**, aunque no la hayas publicado |
| **Idioma** | `es-419` (Latinoamérica), `es` (España) o `en-US` |
| **Pantallas extra** | Lo que tocarías desde el menú. Cada paso va separado con `>`, y cada pantalla con `;` |
| **Con estilos** | Marca la casilla para tomar esas pantallas extra también con la interfaz limpia, el tema oscuro y Negro puro. Agrega unos 6 minutos |
| **Buscar un cierre** | Vacío: toma las capturas. `20`: no toma capturas, y en unos 20 minutos abre y cierra la app unas 120 veces para encontrar un cierre que solo sale a veces |

Ejemplo de pantallas extra:

```text
Ajustes > Apariencia; Ajustes > Rendimiento y batería; Descargas
```

No importan las tildes ni las mayúsculas. Escribe el texto como sale en la app, en el idioma que elegiste. Estos sirven en cualquier idioma: **Ajustes**, **Apariencia**, **Tema**, **Rendimiento y batería**, **Estilo de la interfaz** y **Negro puro**.

**Para una función nueva:** escribe el camino para llegar a ella y marca la casilla. Sale en los 5 aspectos: normal, limpia, limpia oscura, limpia con Negro puro y oscura.

## 2. Bajar las capturas

1. Abre la corrida cuando termine.
2. Baja hasta **Artifacts** y toca `capturas-es-419` (o el idioma que elegiste).
3. Descomprime el ZIP. `todas.webp` las trae juntas. Se guardan 14 días.

Siempre salen estas:

| Aspecto | Empieza con | Pantallas |
|---|---|---|
| Normal | (nada) | Página de prueba, página de inicio, menú, extensiones, administrar extensiones, pestañas y ajustes completos |
| Interfaz limpia | `limpia-` | Página, nombre del sitio al leer, página de inicio, menú desde abajo y panel de pestañas |
| Limpia con tema oscuro | `limpia-oscura-` | Página y página de inicio |
| Limpia con Negro puro | `limpia-negra-` | Página y página de inicio |
| Tema oscuro | `oscuro-` | Página y página de inicio |

**Para el README:** corre el flujo una vez en `es-419` y otra en `en-US`. Lo demás está en [`marca/README.md`](../marca/README.md#cambiar-las-imágenes-del-repositorio).

## 3. Si algo sale mal

| Qué ves | Qué significa |
|---|---|
| Falla **Instalar, abrir y reabrir** | Kiwi NXT se cerró. Ese APK tiene un problema: el ZIP trae el registro |
| Falla **Tomar las capturas** | Faltó alguna pantalla. `capturas.txt` dice cuál, y `falta-….webp` muestra lo que había. Las demás sí salieron |
| `capturas.txt` dice **la app se cerro al abrir** | Ese APK tiene un problema: no lo publiques. Debajo sale el motivo, y `cierre.txt` trae lo que anotó Android. Con 3 cierres seguidos ya no intenta las demás pantallas |
| Dice **Android se reinicio o dejo de funcionar** | Se cayó el Android de la prueba, y no se sabe si por tu APK. Vuelve a lanzarlo. Si se repite con el mismo APK, sospecha de él |
| Falla **Buscar cierres al reabrir** | Kiwi NXT se cerró en alguna vuelta. `reaperturas.txt` dice en cuál, con el motivo, y si es por algo guardado, qué archivo es. `cierre-….txt` trae lo que anotó Android |
| La barra dice `localhost:8099` en vez de `cafe.example` | La página de prueba no se pudo abrir con su nombre. Las capturas sirven para revisar, pero no para el README. Vuelve a lanzarlo |
| Falla **Arrancar Android 15** | Fue la máquina de GitHub, no tu APK. Vuelve a lanzarlo |

## 4. Desde tu PC

Con un emulador abierto, o un teléfono que no sea el de diario, y Kiwi NXT ya instalado:

```bash
python3 scripts/12-capturas.py ~/capturas --rutas "Ajustes > Apariencia"
```

Ahí la página de fondo es `https://example.com/`, que es muy corta para la captura del nombre del sitio al leer. Con `--sitio` eliges otra.

Cierra y abre la app varias veces, y deja algunas pestañas abiertas. Cambia el estilo de la interfaz y el tema con toques, y al final los regresa. Si tu estilo dice **A tu gusto**, no lo toca. `--help` dice las demás opciones.

## 5. Qué no demuestra

Sirve para ver pantallas y saber si un APK abre. **No aprueba** memoria, batería, velocidad ni aislamiento de procesos: ese Android no tiene tarjeta gráfica y corre con SELinux apagado. Una versión solo se llama estable después de probarla en un teléfono real.

El registro de la corrida lleva las mismas imágenes en texto, para que un agente que trabaja en la nube pueda verlas. Lo explica `.github/scripts/kn-juntar-capturas.sh`.
