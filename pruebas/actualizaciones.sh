#!/usr/bin/env bash
# Que "Buscar actualizaciones" acierte. Saca del parche la clase que compara el APK
# instalado con las releases de GitHub, la compila con el VersionNumber de Chromium y la
# corre con releases de ejemplo que tienen la misma forma que las del proyecto.
source "$(dirname "$0")/util.sh"
# shellcheck source=../config.env
source "$RAIZ/config.env"
CHROMIUM="$KN_CHROMIUM"
command -v javac >/dev/null || { echo "Falta javac (sudo apt install default-jdk-headless)"; exit 1; }
PARCHE="$RAIZ/patches/KiwiNext/kiwi-buscar-actualizaciones.patch"
OMAHA=chrome/browser/omaha/android/java/src/org/chromium/chrome/browser/omaha

bajar() {  # archivo, direccion, otras direcciones por si la primera no contesta
  local archivo="$1" u; shift
  [[ -s "$archivo" ]] && return
  mkdir -p "$(dirname "$archivo")"
  for u in "$@"; do
    curl -fsSL --retry 3 -o "$archivo.tmp" "$u" && { mv "$archivo.tmp" "$archivo"; return; }
  done
  echo "No pude bajar $1"; exit 1
}
VN="$CACHE_PRUEBAS/$CHROMIUM/$OMAHA/VersionNumber.java"
JSON="$CACHE_PRUEBAS/json-20240303.jar"   # el org.json que Android ya trae
bajar "$VN" "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM/$OMAHA/VersionNumber.java"
# Las 2 primeras son Maven Central, que a veces rechaza a los runners de GitHub (error 429).
# La tercera es otra copia del mismo archivo. La huella de abajo vale para las 3.
R=org/json/json/20240303/json-20240303.jar
bajar "$JSON" "https://repo1.maven.org/maven2/$R" "https://repo.maven.apache.org/maven2/$R" \
  "https://maven-central.storage-download.googleapis.com/maven2/$R"
echo "3cf6cd6892e32e2b4c1c39e0f52f5248a2f5b37646fdfbb79a66b46b618414ed  $JSON" | sha256sum -c --quiet || { rm -f "$JSON"; exit 1; }

# La clase tal cual esta en el parche, y las 2 anotaciones de Chromium que usa.
S="$T/src"; P="$S/org/chromium"
mkdir -p "$P/build/annotations" "$P/chrome/browser/omaha"
cp "$VN" "$P/chrome/browser/omaha/"
python3 -I - "$PARCHE" "$OMAHA/KiwiReleases.java" > "$P/chrome/browser/omaha/KiwiReleases.java" <<'P'
import sys
dentro = False
for linea in open(sys.argv[1], encoding='utf-8'):
    if linea.startswith('--- '):
        dentro = False
    elif linea.startswith('+++ '):
        dentro = linea.split()[1] == 'b/' + sys.argv[2]
    elif dentro and linea.startswith('+'):
        print(linea[1:], end='')
P
for a in NullMarked Nullable; do
  echo "package org.chromium.build.annotations;
import java.lang.annotation.*;
@Target({ElementType.TYPE, ElementType.TYPE_USE}) public @interface $a {}" > "$P/build/annotations/$a.java"
done

cat > "$P/chrome/browser/omaha/Prueba.java" <<'J'
package org.chromium.chrome.browser.omaha;

import java.time.Instant;

/** Uso: Prueba RELEASES.json si|no VERSION INSTALADO TAMANO SHA256. Escribe la version nueva o "nada". */
public class Prueba {
    public static void main(String[] a) throws Exception {
        String json = java.nio.file.Files.readString(java.nio.file.Path.of(a[0]));
        String nueva = KiwiReleases.findUpdate(json, a[1].equals("si"), new KiwiReleases.InstalledApk() {
            @Override public String getVersion() { return a[2]; }
            @Override public long getInstallTime() { return Instant.parse(a[3]).toEpochMilli(); }
            @Override public long getSize() { return Long.parseLong(a[4]); }
            @Override public String getSha256() {
                if (a[5].equals("-")) throw new AssertionError("Calculo la huella sin necesidad");
                return a[5];
            }
        });
        System.out.println(nueva == null ? "nada" : nueva);
    }
}
J
ok "compila la clase del parche" javac -Xlint:-options -cp "$JSON" -d "$T/clases" -sourcepath "$S" "$P/chrome/browser/omaha/Prueba.java"

# release ETIQUETA FECHA PRUEBA TAMANO SHA -> una release con un APK
release() {
  printf '{"tag_name":"%s","draft":%s,"prerelease":%s,"published_at":"%s","assets":[{"name":"otro.txt","size":5,"digest":null},{"name":"a.apk","size":%s,"digest":"sha256:%s"}]}' \
    "$1" "${6:-false}" "$3" "$2" "$4" "$5"
}
lista() { local IFS=,; echo "[$*]"; }
R3="$(release v158.0.8127.88-r3 2026-12-21T21:47:11Z true 300 aaa3)"
R4="$(release v158.0.8127.88-r4 2026-12-22T01:14:53Z false 400 aaa4)"
R5="$(release v158.0.8127.88-r5 2027-01-10T00:00:00Z false 500 aaa5)"
R6P="$(release v158.0.8127.88-r6 2027-01-12T00:00:00Z true 600 aaa6)"
R10="$(release v158.0.8127.88-r10 2027-02-01T00:00:00Z false 1000 aa10)"
N1="$(release v159.0.8154.58-r1 2027-02-10T00:00:00Z false 900 bbb1)"
BORRADOR="$(release v160.0.1.1-r1 2027-03-01T00:00:00Z false 700 ccc1 true)"
RARA="$(release prueba-vieja 2027-03-01T00:00:00Z false 800 ddd1)"

da() {  # esperado, releases, pruebas si|no, version, instalado, tamano, sha
  local esperado="$1" salida; shift
  echo "$1" > "$T/releases.json"; shift
  salida="$(java -cp "$T/clases:$JSON" org.chromium.chrome.browser.omaha.Prueba "$T/releases.json" "$@" 2>&1)"
  [[ "$salida" == "$esperado" ]] || { echo "$salida"; return 1; }
}
V=158.0.8127.88
HOY=2026-12-22T02:00:00Z
ok "la r4 instalada y la r4 publicada: al dia"        da nada "$(lista "$R4" "$R3")" no $V $HOY 400 aaa4
ok "la r4 instalada y sale la r5: avisa"              da "$V (r5)" "$(lista "$R5" "$R4" "$R3")" no $V $HOY 400 aaa4
ok "la r3 de prueba instalada: ofrece la r4 normal"   da "$V (r4)" "$(lista "$R4" "$R3")" no $V $HOY 300 aaa3
ok "la r10 va despues de la r5, no antes"             da "$V (r10)" "$(lista "$R5" "$R10" "$R4")" no $V $HOY 500 aaa5
ok "Chromium nuevo con r1: avisa"                     da "159.0.8154.58 (r1)" "$(lista "$N1" "$R10")" no $V $HOY 1000 aa10
ok "sale una de prueba y no la pidio: no avisa"       da nada "$(lista "$R6P" "$R5")" no $V $HOY 500 aaa5
ok "sale una de prueba y si la pidio: avisa"          da "$V (r6, pre-release)" "$(lista "$R6P" "$R5")" si $V $HOY 500 aaa5
ok "pidio las de prueba y hay una normal mas nueva"   da "$V (r10)" "$(lista "$R10" "$R6P" "$R5")" si $V $HOY 600 aaa6
ok "tiene la de prueba y deja de pedirlas: no baja"   da nada "$(lista "$R6P" "$R5")" no $V $HOY 600 aaa6
ok "borradores y etiquetas raras no cuentan"          da nada "$(lista "$BORRADOR" "$RARA" "$R4")" si $V $HOY 400 aaa4
ok "APK sin publicar, release posterior: avisa"       da "$V (r5)" "$(lista "$R5" "$R4")" no $V $HOY 123 -
ok "APK sin publicar, instalado despues: al dia"      da nada "$(lista "$R4")" no $V $HOY 123 -
ok "APK sin publicar con Chromium mas nuevo: al dia"  da nada "$(lista "$R5")" no 159.0.8154.58 $HOY 123 -
ok "mismo tamano pero otro archivo: no se confunde"   da nada "$(lista "$R4")" no $V $HOY 400 zzzz
ok "un proyecto sin releases: al dia"                 da nada "[]" si $V $HOY 400 -
no_es_json() { da nada '{"message":"Not Found"}' no $V $HOY 400 - | grep -q JSONException; }
ok "una respuesta que no es la lista: error, no 'al dia'" no_es_json
ok "el parche no lleva un repositorio fijo" tiene "$PARCHE" "https://api.github.com/repos/@KN_REPO@/releases"

fin
