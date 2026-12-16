#!/usr/bin/env bash
# Ruta gratis: deja TU fork de ungoogled-chromium-android listo para compilar
# Kiwi Next con GitHub Actions (el flujo "release build" que ya trae la base).
#
# Funciona en GitHub Codespaces (navegador) o en cualquier Linux con git y Java.
# Uso:
#   ./scripts/05-preparar-fork-github.sh /ruta/a/tu/fork
#
# Que hace:
#   1. Crea la rama "kiwi-next" en tu fork desde el tag fijado en config.env
#   2. Le agrega los parches y el flag de Kiwi Next
#   3. Crea tu llave de firma (o reusa la que ya tengas) y deja listos los 2 secretos
#   4. Hace commit y sube la rama a tu fork
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=../config.env
source "$ROOT/config.env"

FORK="${1:-}"
BRANCH="kiwi-next"
FIRMA_DIR="${KN_FIRMA_DIR:-$HOME/kiwi-next-firma}"
JKS="$FIRMA_DIR/kiwi-next-release.jks"
ALIAS="key0"   # alias que espera build/release.sh de la base

if [[ -z "$FORK" || ! -d "$FORK/.git" ]]; then
  echo "Uso: $0 /ruta/a/tu/fork   (la carpeta donde clonaste tu fork)"
  exit 1
fi
if [[ ! -f "$FORK/.github/workflows/build-hosted.yml" || ! -f "$FORK/build.sh" ]]; then
  echo "$FORK no parece un fork de ungoogled-chromium-android (falta build-hosted.yml o build.sh)."
  exit 1
fi
for t in git keytool base64; do
  command -v "$t" >/dev/null 2>&1 || { echo "Falta $t. En Ubuntu/Codespaces: sudo apt-get install -y git openjdk-17-jdk-headless"; exit 1; }
done

cd "$FORK"
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "Tu fork tiene cambios sin guardar. Guardalos o descartalos antes de seguir."
  exit 1
fi
if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
  echo "Ya existe la rama $BRANCH en esta copia. Si quieres rehacerla:"
  echo "  git -C \"$FORK\" checkout - && git -C \"$FORK\" branch -D $BRANCH"
  exit 1
fi

echo "== 1/5 Rama $BRANCH desde el tag $UCA_TAG"
git fetch -q --no-tags "$UCA_REPO" "refs/tags/$UCA_TAG:refs/tags/$UCA_TAG"
git checkout -q -b "$BRANCH" "$UCA_TAG"

echo "== 2/5 Capa Kiwi Next"
mkdir -p patches/KiwiNext
shopt -s nullglob
for p in "$ROOT"/patches/KiwiNext/*.patch; do
  name="$(basename "$p")"
  cp "$p" "patches/KiwiNext/$name"
  grep -qxF "KiwiNext/$name" patches/series || echo "KiwiNext/$name" >> patches/series
  echo "   + KiwiNext/$name"
done
if ! grep -q '^chrome_public_manifest_package' android_flags.release.gn; then
  sed "s#@KN_PACKAGE@#$KN_PACKAGE#g" "$ROOT/flags/kiwi-next.gn" >> android_flags.release.gn
fi
echo "   paquete: $KN_PACKAGE"
# Aqui NO se quita la WebView: el flujo de GitHub de la base la espera al firmar.

echo "== 3/5 Llave de firma"
mkdir -p "$FIRMA_DIR"
chmod 700 "$FIRMA_DIR"
if [[ -f "$JKS" ]]; then
  echo "   Reuso tu llave: $JKS"
else
  PASS="${KN_FIRMA_PASS:-}"
  if [[ -z "$PASS" ]]; then
    read -rsp "   Contrasena nueva para la llave (minimo 6 caracteres): " PASS; echo
    read -rsp "   Repitela: " PASS2; echo
    [[ "$PASS" == "$PASS2" ]] || { echo "No coinciden."; exit 1; }
  fi
  (( ${#PASS} >= 6 )) || { echo "Muy corta."; exit 1; }
  keytool -genkeypair -keystore "$JKS" -alias "$ALIAS" \
    -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Kiwi Next personal, O=Personal" >/dev/null 2>&1
  echo "   Llave creada: $JKS"
fi
base64 -w0 "$JKS" > "$FIRMA_DIR/KEYSTORE_B64.txt"
chmod 600 "$FIRMA_DIR"/*

echo "== 4/5 Commit"
git config user.email >/dev/null || git config user.email "kiwi-next@localhost"
git config user.name  >/dev/null || git config user.name  "Kiwi Next"
git add patches/KiwiNext patches/series android_flags.release.gn
git commit -q -m "Kiwi Next: parches y paquete propio sobre $UCA_TAG"
git log --oneline -1

echo "== 5/5 Subiendo la rama $BRANCH a tu fork"
git push -u origin "$BRANCH"

cat <<EOF

Listo. Faltan 3 cosas en la pagina de tu fork en GitHub:

1. Settings > Secrets and variables > Actions > New repository secret
     KEYSTORE_B64   = todo el contenido de $FIRMA_DIR/KEYSTORE_B64.txt
     KEYSTORE_PASS  = la contrasena de la llave
2. Pestana Actions > activa los workflows si lo pide > "release build" > Run workflow
     Use workflow from: $BRANCH | architecture: arm64 | chromium source: github
3. Cuando termine (1 a 2 dias), baja el artefacto "release-arm64": trae ChromePublic_arm64.apk

RESPALDA AHORA la carpeta $FIRMA_DIR fuera de esta maquina.
Sin esa llave no podras instalar actualizaciones encima de tu Kiwi Next.
EOF
