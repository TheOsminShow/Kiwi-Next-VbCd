# AGENTS.md: cómo trabajar en Kiwi NXT

Instrucciones para cualquier agente de código (Codex, Claude Code u otro) que trabaje en este repositorio. Kiwi NXT es un navegador para Android basado en Chromium, ungoogled-chromium y ungoogled-chromium-android, con extensiones de escritorio. El dueño del proyecto es Osmin. Él aprueba, fusiona, compila y publica.

## 1. Antes de tocar nada

Lee en este orden:

1. `docs/PROYECTO-KIWI-NXT.md`, sobre todo las secciones 3 (estado actual), 8 (qué sigue) y 9 (cómo trabajamos). Es la fuente del estado del proyecto: no lo copies aquí, léelo ahí.
2. `docs/PLAN-CHROMIUM-159.md`, mientras la 159 no esté publicada.
3. Lo que toque según la tarea: `docs/INFORME.md` (historial y decisiones, sección 10 en adelante), `docs/PLAN-DEVKIT.md`, `docs/KIWI-PARIDAD.md`, `extensiones/README.md`, `pruebas/README.md` o `tutoriales/`.

Si algo de este archivo choca con la sección 9 del documento base, manda la sección 9.

## 2. Reglas que Osmin ya decidió

- **Rama:** todo se hace en `claude/aportes`. Antes de empezar, ponla al día con `main`. No crees otras ramas de trabajo ni vuelvas a crear `claude/trusting-hawking-8zw2hp`.
- **Pull request:** solo cuando Osmin lo pide. Él los fusiona. Nunca subas directo a `main`.
- **Compilar y publicar:** pregunta siempre antes. No lances ni continúes corridas de GitHub Actions, no rentes servidores y no publiques en Releases sin su permiso explícito en esa misma conversación.
- **Ungoogled:** deja fuera lo que dependa demasiado de Google.
- **Licencias:** el proyecto es GPL-3.0. No copies código GPL-2.0 sin más (Vanadium, Palladium, Titanium). Si tomas algo de Kromite u otro proyecto compatible, anota el crédito y la licencia en el parche.
- **Nunca** subas la llave de firma (`*.keystore`, carpeta `mi-llave/`), contraseñas, tokens ni datos personales.
- **Textos** (documentos, mensajes de commit, descripciones de parches, comentarios para el usuario): en español sencillo, frases completas, sin guiones largos.

## 3. Dónde va cada cambio

- **Cambios al navegador:** como parches en `patches/KiwiNext/`, un parche por función, en formato `diff -u` y con una línea `description:` que diga qué hace y por qué. En el código, comentarios que empiecen con `Kiwi NXT:`.
- **Parches que vienen de Helium, o que amplían uno suyo:** en la misma carpeta que usa Helium, dentro de `patches/KiwiNext/` (`helium/core/`, `helium/core/noise/`, `helium/core/network/`, `helium/ui/`, `upstream-fixes/`). Los que son nuestros empiezan con `kiwi-`. Anótalos en `patches/KiwiNext/series`, en el orden en que entran, y en `docs/PARCHES-HELIUM.md`. No muevas los que ya están sueltos: su orden importa.
- **Parches de la base adaptados a una versión nueva de Chromium:** en `patches/adelanto/`.
- **Opciones de compilación:** en `flags/`.
- **Versiones de Chromium y de la base:** en `config.env`.
- Si cambias un parche listado en `patches/KiwiNext/anteriores/sin-nota.txt`, guarda la versión anterior en esa carpeta como `nombre.vN.patch`, para que las compilaciones a medias se puedan continuar.
- Si cambias `extensiones/kiwi-devkit/` o el zip de Tamper Dev, regenera su parche con `scripts/07-extensiones-incluidas.py`.
- Si cambias el logo, edita `marca/icono.py`.
- Respeta `.gitattributes`: los `.sh`, `.patch`, `.gn` y `config.env` van con saltos de línea LF. Los `.bat` se quedan en CRLF.

## 4. Antes de subir un cambio

Corre lo que toque y di en tu respuesta qué corriste y qué no:

```bash
shellcheck scripts/*.sh pruebas/*.sh
python3 pruebas/enlaces.py
./scripts/06-probar-version.sh
./pruebas/correr.sh            # o solo las que toquen, por ejemplo: ./pruebas/correr.sh publicar apks
```

- `06-probar-version.sh` baja solo los archivos de Chromium que tocan los parches y confirma si todos entran limpios. Si no tienes internet para correrlo, dilo claramente: no des un parche por bueno sin esa prueba.
- Lo que piden las pruebas está en `pruebas/README.md`.
- Ninguna prueba compila Chromium completo. Esa comprobación solo la da una compilación, y esa la lanza Osmin.

## 5. Probar un APK o un parche

Sigue este orden. Los pasos están en `tutoriales/PROBAR-APK.md`.

1. **Parche sin compilar:** `scripts/06-probar-version.sh` y las pruebas de `pruebas/` que toquen.
2. **Parche de interfaz en Java:** además, su código real, sin cambios, en una app mínima "debuggable". Sirve en Tinydroid y se maneja por adb.
3. **APK ya compilado:** `scripts/11-probar-apk.sh` en el Android emulado de siempre. En Tinydroid no: Kiwi NXT no abre ahí (INFORME 10.77). Si sale una versión nueva de Tinydroid, se puede repetir esa prueba. winedroid tampoco sirve, ni para la app mínima. Antes de probar otra herramienta, lee INFORME 10.78: ahí está lo que pide cada una. Para ir más rápido y sacar capturas está el flujo **Capturas** (`tutoriales/CAPTURAS.md`), que usa redroid con Android 15. Lo lanza Osmin: no lo lances tú sin su permiso. Las imágenes también quedan en el registro de la corrida, en texto: `.github/scripts/kn-juntar-capturas.sh` dice cómo sacarlas.
4. **Si hay una Mac con Apple Silicon:** el mismo script en zeroemu con Android 16, con páginas de 4 KB y de 16 KB. Todavía nadie lo ha corrido.
5. **Antes de llamar estable a una versión:** teléfono real, con la lista de `docs/PLAN-CHROMIUM-159.md`, sección 8.

- Ni Tinydroid, ni zeroemu, ni redroid sirven para aprobar memoria, batería, velocidad ni aislamiento de procesos.
- En cada informe anota la herramienta, su versión, la versión de Android y el SHA-256 del APK. El script deja todo eso en `informe.txt`; la herramienta y su versión van con `--herramienta`.
- No metas Tinydroid ni zeroemu en el repositorio ni en GitHub Actions, y no copies código de Tinydroid: su licencia (PolyForm Noncommercial) no es compatible con la GPL-3.0.
- No cambies el APK ni uses opciones como `--no-sandbox` para darlo por bueno. Si lo haces para entender una falla, dilo aparte.
- No desinstales la app ni borres sus datos en un teléfono sin que Osmin lo pida.

## 6. Cuando una compilación falla

1. Lee el registro del tramo que falló (GitHub Actions) o `kiwi-next-errores.txt` (servidor rentado, `windows/4-bajar-errores.bat`).
2. Busca la causa y corrige en `claude/aportes`, con el cambio más chico posible.
3. Explica a Osmin qué falló, qué cambiaste y cómo continuar. En GitHub se continúa con **Run workflow** en `claude/aportes` y el número de la corrida en `continuar_run`. El avance guardado dura 3 días. No la continúes tú.

## 7. Al terminar

- Anota en `docs/INFORME.md` (sección 10, con fecha) qué se hizo, qué falló y qué se aprendió.
- Si cambió el estado del proyecto, pon al día las secciones 3 y 8 de `docs/PROYECTO-KIWI-NXT.md`.
- Mensajes de commit en español, cortos y que digan qué cambia.
- Resume a Osmin el resultado en pocas líneas: qué quedó, qué falta y qué necesita de él.
