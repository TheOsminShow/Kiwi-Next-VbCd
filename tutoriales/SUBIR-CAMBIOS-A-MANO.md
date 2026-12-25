# Subir cambios a mano, sin Claude Code

Esta guía es para cuando Claude te escribe un cambio en el chat y tú lo subes al repositorio. No necesitas instalar nada: todo se hace en la web de GitHub. Para los cambios grandes hay una opción con terminal en el navegador (sección 6).

Tiempo: unos 5 minutos por cambio.

## 1. Antes de empezar

1. Abre el repositorio en GitHub con tu cuenta.
2. Arriba a la izquierda, en el selector de ramas, elige **claude/aportes**. Todo se sube a esa rama, nunca directo a `main`.
3. Revisa que la rama esté al día con `main`. Si GitHub dice que va atrás, pídele a Claude los pasos para unirla antes de subir algo.

## 2. Cambiar un archivo que ya existe

1. Con la rama **claude/aportes** elegida, entra a la carpeta y abre el archivo.
2. Toca el lápiz (**Edit this file**).
3. Borra todo el contenido y pega el que te dio Claude. Usa el botón **Copiar** del bloque de código del chat, no lo selecciones a mano, porque los parches no aceptan espacios cambiados.
4. Revisa que el archivo termine en una línea vacía. Los parches y los scripts la necesitan.
5. Toca **Commit changes**.
6. Escribe el mensaje que te dio Claude, deja marcada la opción de subir directo a **claude/aportes** y confirma.

## 3. Crear un archivo nuevo

1. Entra a la carpeta donde va el archivo.
2. Toca **Add file** y luego **Create new file**.
3. Escribe el nombre exacto que te dio Claude. Si escribes una barra `/`, GitHub crea la carpeta.
4. Pega el contenido y haz el commit como en la sección 2.

## 4. Subir varios archivos juntos

1. Entra a la carpeta donde van.
2. Toca **Add file** y luego **Upload files**.
3. Arrastra los archivos. En Chrome también puedes arrastrar una carpeta completa.
4. Escribe el mensaje y haz el commit en **claude/aportes**.

Si editaste los archivos en tu PC, usa un editor que guarde los saltos de línea como **LF**, por ejemplo Notepad++ o VS Code. Un `.sh` guardado con saltos de Windows falla con un error que menciona `$'\r'`.

## 5. Borrar o mover un archivo

- **Borrar:** abre el archivo, toca los tres puntos de arriba a la derecha y elige **Delete file**.
- **Mover o renombrar:** abre el lápiz y cambia el nombre o la ruta en el cuadro de arriba.

## 6. Cambios grandes: terminal en el navegador

La web de GitHub no puede aplicar un archivo `.diff`. Para eso, o para correr las pruebas tú mismo, usa un Codespace, que es una terminal dentro del navegador. Tu cuenta gratuita trae horas de uso cada mes.

1. En el repositorio, con la rama **claude/aportes** elegida, toca **Code**, luego **Codespaces** y **Create codespace on claude/aportes**.
2. Arrastra el `.diff` que te dio Claude al panel de archivos de la izquierda.
3. En la terminal de abajo, escribe:

```
git apply --check cambio.diff
git apply cambio.diff
rm cambio.diff
```

   Si el primero da error, no sigas y mándale el error a Claude.

4. Corre las revisiones que pide la sección 9 del documento base:

```
shellcheck scripts/*.sh pruebas/*.sh
python3 pruebas/enlaces.py
bash pruebas/correr.sh
```

   `scripts/06-probar-version.sh` no corre aquí, porque necesita el código completo de Chromium. Esa prueba la hace la compilación.

5. Sube el cambio:

```
git add -A
git commit -m "el mensaje que te dio Claude"
git push
```

6. Al terminar, detén el Codespace en github.com/codespaces para no gastar horas.

## 7. Revisar antes de compilar

1. En la página principal de la rama, toca el número de **commits**.
2. Abre el último. GitHub muestra en verde lo que se agregó y en rojo lo que se quitó.
3. Compara con lo que Claude te dijo que cambiaba. Si aparece otro archivo o un cambio que no esperabas, avísale antes de compilar.

## 8. Si algo sale mal

- **Volver un archivo como estaba:** en el historial del archivo (botón **History**), abre la versión anterior, copia su contenido y pégalo con el lápiz.
- **Deshacer un commit completo:** en un Codespace, `git revert` seguido del código del commit, y después `git push`.

## 9. Reglas que siguen valiendo

- Todo va a **claude/aportes**. Los pull request los abres tú cuando quieras.
- Nunca subas la llave de firma, contraseñas ni datos personales.
- Cambios chicos, de uno o dos archivos a la vez. Si la compilación falla, se encuentra rápido qué fue.
