#!/usr/bin/env bash
# Sube en una rama el uBlock Origin nuevo que dejo scripts/08-actualizar-ublock.py y
# abre el pull request. Si GitHub no deja que Actions abra pull requests, deja la
# rama lista y el enlace para abrirlo con un toque.
# Lo corre .github/workflows/actualizar-ublock.yml.
# Entradas: ACTUAL, NUEVA, RAMA_BASE, GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL.
set -euo pipefail

REPO="${GITHUB_REPOSITORY:?}"
SERVER="${GITHUB_SERVER_URL:-https://github.com}"
BASE="${RAMA_BASE:-main}"
RAMA="ublock-origin-${NUEVA:?}"
RESUMEN="${GITHUB_STEP_SUMMARY:-/dev/null}"

if git diff --quiet -- extensiones/ patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch; then
  echo "uBlock Origin $NUEVA ya estaba en el repositorio: nada que subir." | tee -a "$RESUMEN"
  exit 0
fi
if git ls-remote --exit-code --heads origin "$RAMA" > /dev/null 2>&1; then
  echo "Ya existe la rama $RAMA: su pull request ya se propuso antes. Revisa $SERVER/$REPO/pulls" | tee -a "$RESUMEN"
  exit 0
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git checkout -q -b "$RAMA"
git add extensiones/ patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch
git commit -q -m "uBlock Origin ${ACTUAL:-?} -> $NUEVA" \
  -m "Preparado por el flujo Actualizar uBlock Origin con scripts/08-actualizar-ublock.py."
git push -q origin "$RAMA"

CUERPO="$(cat <<TEXTO
Sale uBlock Origin **$NUEVA** (antes **${ACTUAL:-?}**): [notas de la version](https://github.com/gorhill/uBlock/releases/tag/$NUEVA).

Lo preparó el flujo **Actualizar uBlock Origin**:
1. Bajó \`uBlock0_$NUEVA.chromium.zip\` de los releases de uBlock Origin y revisó que sea uBlock Origin MV2 con la version correcta.
2. Lo dejó en \`extensiones/ublock-origin.zip\` y regeneró \`kiwi-extensiones-incluidas-datos.patch\` (con su misma \`key\`, el ID no cambia).

Al unirlo, compila como siempre. Si tienes un árbol guardado de menos de 3 días, \`continuar_run\` solo recompila el archivo de datos. Quien ya tenga Kiwi NXT recibe el uBlock Origin nuevo al instalar el APK encima; sus filtros y ajustes se conservan.
TEXTO
)"
if URL="$(gh api "repos/$REPO/pulls" -f title="uBlock Origin $NUEVA" -f head="$RAMA" -f base="$BASE" \
           -f body="$CUERPO" --jq .html_url 2> /tmp/error-pr.txt)"; then
  echo "Pull request abierto: $URL" | tee -a "$RESUMEN"
else
  ENLACE="$SERVER/$REPO/compare/$BASE...$RAMA?expand=1"
  echo "::notice title=uBlock Origin $NUEVA::La rama esta lista. Abre el pull request aqui: $ENLACE"
  {
    echo "La rama **$RAMA** con uBlock Origin $NUEVA está lista, pero GitHub no dejó que Actions abriera el pull request."
    echo
    echo "1. Ábrelo con un toque: $ENLACE"
    echo "2. Para que la próxima vez se abra solo: **Settings** > **Actions** > **General** > marca **Allow GitHub Actions to create and approve pull requests** > **Save**."
  } >> "$RESUMEN"
  cat /tmp/error-pr.txt >&2 || true
fi
