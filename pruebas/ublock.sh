#!/usr/bin/env bash
# kn-proponer-ublock.sh: propone el uBlock Origin nuevo en una rama y abre el pull request.
source "$(dirname "$0")/util.sh"
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=prueba GIT_AUTHOR_EMAIL=p@p GIT_COMMITTER_NAME=prueba GIT_COMMITTER_EMAIL=p@p
mkdir -p "$T/bin"
cat > "$T/bin/gh" <<'G'
#!/usr/bin/env bash
echo "LLAMADA $*" >> "$GH_LOG"
[[ -n "${GH_FALLA:-}" ]] && { echo 'HTTP 403: GitHub Actions is not permitted to create or approve pull requests.' >&2; exit 1; }
echo "https://github.com/dueno/repo/pull/99"
G
chmod +x "$T/bin/gh"
nuevo() {  # caso: repo con su remoto y el uBlock viejo
  local d="$T/$1"; git init -q --bare "$d.git"; git init -q -b main "$d"; cd "$d" || exit 1
  git remote add origin "$d.git"; mkdir -p extensiones patches/KiwiNext .github/scripts
  echo v1 > extensiones/ublock-origin.zip; echo d1 > patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch
  cp "$RAIZ/.github/scripts/kn-proponer-ublock.sh" .github/scripts/
  git add -A && git commit -q -m base && git push -q origin main 2>/dev/null
}
cambia() { echo v2 > extensiones/ublock-origin.zip; echo d2 > patches/KiwiNext/kiwi-extensiones-incluidas-datos.patch; }
correr() { PATH="$T/bin:$PATH" GH_LOG="$PWD.gh" GITHUB_STEP_SUMMARY="$PWD.md" GITHUB_REPOSITORY=dueno/repo ACTUAL=1.77.4 NUEVA=1.78.0 RAMA_BASE=main "$@" bash .github/scripts/kn-proponer-ublock.sh; }
rama() { git ls-remote --heads origin | grep -q 'refs/heads/ublock-origin-1.78.0$'; }
veces() { local n=0; [[ -f "$PWD.gh" ]] && n="$(grep -c '^LLAMADA ' "$PWD.gh")"; [[ "$n" == "$1" ]]; }

nuevo normal; cambia
ok "version nueva: sale bien" correr env
ok "version nueva: sube la rama" rama
ok "version nueva: abre el pull request" veces 1
git checkout -q main; cambia
ok "la rama ya existe: sale bien" correr env
ok "la rama ya existe: no abre otro" veces 1
nuevo sinpermiso; cambia
correr env GH_FALLA=1 >/dev/null 2>&1
ok "Actions sin permiso: deja el enlace para abrirlo" tiene "$PWD.md" 'compare/main...ublock-origin-1.78.0?expand=1'
nuevo igual
ok "sin cambios: sale bien" correr env
ok "sin cambios: no abre nada" veces 0
cd "$RAIZ" || exit 1
fin
