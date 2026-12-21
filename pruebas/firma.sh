#!/usr/bin/env bash
# 02-crear-firma.sh: usa la llave de mi-llave/ o crea una nueva.
source "$(dirname "$0")/util.sh"
preparar() { local d="$T/$1"; mkdir -p "$d/scripts" "$d/trabajo" "$d/mi-llave"; cp "$RAIZ/scripts/02-crear-firma.sh" "$d/scripts/"; cp "$RAIZ/config.env" "$d/"; }
correr() {  # caso, lo que se teclea (con \n)
  # shellcheck disable=SC2059
  printf "$2" | KN_WORKDIR="$T/$1/trabajo" bash "$T/$1/scripts/02-crear-firma.sh" > "$T/$1/log" 2>&1
}
final() { echo "$T/$1/trabajo/uc_keystore/uc-release-key.keystore"; }
misma() { [[ -n "$(cert_llave "$2" clave123)" && "$(cert_llave "$(final "$1")" clave123)" == "$(cert_llave "$2" clave123)" ]]; }
alias_uc() { LC_ALL=C keytool -list -keystore "$(final "$1")" -storepass clave123 2>/dev/null | grep -q '^uc,'; }

preparar a; llave "$T/a/mi-llave/k.keystore" uc clave123
ok "alias uc: la acepta" correr a 'clave123\n'
ok "alias uc: misma firma" misma a "$T/a/mi-llave/k.keystore"
preparar b; llave "$T/b/mi-llave/k.keystore" key0 clave123
ok "alias key0: la acepta" correr b 'clave123\n'
ok "alias key0: misma firma" misma b "$T/b/mi-llave/k.keystore"
ok "alias key0: queda como uc" alias_uc b
preparar c; llave "$T/c/mi-llave/k.keystore" uc clave123
rechaza() { ! correr "$1" "$2"; }
ok "3 contrasenas malas: sale con error" rechaza c 'mala1\nmala2\nmala3\n'
ok "3 contrasenas malas: no deja llave" test ! -e "$(final c)"
preparar c2; llave "$T/c2/mi-llave/k.keystore" uc clave123
ok "1 mala y luego la buena: la acepta" correr c2 'mala\nclave123\n'
preparar d; llave "$T/d/mi-llave/1.keystore" uc clave123; llave "$T/d/mi-llave/2.keystore" uc clave123
ok "2 llaves en mi-llave: se detiene" rechaza d 'clave123\n'
preparar e; rmdir "$T/e/mi-llave"
ok "sin mi-llave: crea una nueva" correr e 'nueva123\nnueva123\n'
ok "sin mi-llave: la nueva abre con su contrasena" test -n "$(cert_llave "$(final e)" nueva123)"
fin
