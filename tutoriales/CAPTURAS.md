# Sacar capturas de Kiwi NXT sin teléfono

Entra a [**Actions > Capturas**](../../../actions/workflows/capturas.yml), toca **Run workflow** y luego el botón verde. En unos 7 minutos tienes las capturas de una versión, tomadas en un Android 15 completo.

El botón aparece cuando el flujo ya está en la rama `main`. No compila, no publica y no usa tus llaves.

## 1. Qué elegir

Todo puede quedarse como está. Si quieres cambiar algo:

| Campo | Qué poner |
|---|---|
| **Que APK** | Vacío: la última versión estable. `v159.0.8154.112-r2`: esa versión. `22`: el APK de la compilación 22 de **Compilar Kiwi NXT**, aunque no la hayas publicado |
| **Idioma** | `es-419` (Latinoamérica), `es` (España) o `en-US` |
| **Pantallas extra** | Lo que tocarías desde el menú. Cada paso va separado con `>`, y cada pantalla con `;` |

Ejemplo de pantallas extra:

```text
Ajustes > Apariencia; Ajustes > Rendimiento y batería; Descargas
```

No importan las tildes ni las mayúsculas. Escribe el texto como sale en la app, en el idioma que elegiste. Estos 4 sirven en cualquier idioma: **Ajustes**, **Apariencia**, **Tema** y **Rendimiento y batería**.

## 2. Bajar las capturas

1. Abre la corrida cuando termine.
2. Baja hasta **Artifacts** y toca `capturas-es-419` (o el idioma que elegiste).
3. Descomprime el ZIP. `todas.webp` las trae juntas. Se guardan 14 días.

Siempre salen estas: página de prueba, página de inicio, menú, extensiones, administrar extensiones, pestañas, ajustes completos y tema oscuro.

## 3. Si algo sale mal

| Qué ves | Qué significa |
|---|---|
| Falla **Instalar, abrir y reabrir** | Kiwi NXT se cerró. Ese APK tiene un problema: el ZIP trae el registro |
| Falla **Tomar las capturas** | Faltó alguna pantalla. `capturas.txt` dice cuál, y `falta-….webp` muestra lo que había. Las demás sí salieron |
| Falla **Arrancar Android 15** | Fue la máquina de GitHub, no tu APK. Vuelve a lanzarlo |

## 4. Desde tu PC

Con un emulador abierto, o un teléfono que no sea el de diario, y Kiwi NXT ya instalado:

```bash
python3 scripts/12-capturas.py ~/capturas --rutas "Ajustes > Apariencia"
```

Cierra y abre la app varias veces, y deja algunas pestañas abiertas. `--help` dice las demás opciones.

## 5. Qué no demuestra

Sirve para ver pantallas y saber si un APK abre. **No aprueba** memoria, batería, velocidad ni aislamiento de procesos: ese Android no tiene tarjeta gráfica y corre con SELinux apagado. Una versión solo se llama estable después de probarla en un teléfono real.

El registro de la corrida lleva las mismas imágenes en texto, para que un agente que trabaja en la nube pueda verlas. Lo explica `.github/scripts/kn-juntar-capturas.sh`.
