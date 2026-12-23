#!/usr/bin/env bash
# Que las extensiones no desaparezcan. Compila tal cual, sin el resto de Chromium:
#   - la funcion que borra carpetas de extensiones .zip a los 30 segundos de abrir
#     (la original de Chromium, como control, y la del parche de Kiwi)
#   - la decision del instalador de las extensiones incluidas
# y las corre sobre carpetas de verdad, con el perfil detras de un enlace como en
# Android (/data/user/0 apunta a /data/data).
source "$(dirname "$0")/util.sh"
# shellcheck source=../config.env
source "$RAIZ/config.env"
CHROMIUM="${UCA_TAG%-*}"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
PARCHES="$RAIZ/patches/KiwiNext"

# --- El archivo original de esta version de Chromium y el mismo con el parche ---
GC=chrome/browser/extensions/extension_garbage_collector.cc
ORIGINAL="$CACHE_PRUEBAS/$CHROMIUM/$GC"
if [[ ! -s "$ORIGINAL" ]]; then
  mkdir -p "$(dirname "$ORIGINAL")"
  curl -fsSL --retry 3 -o "$ORIGINAL.tmp" "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM/$GC" || { echo "No pude bajar $GC"; exit 1; }
  mv "$ORIGINAL.tmp" "$ORIGINAL"
fi
mkdir -p "$T/src/$(dirname "$GC")"; cp "$ORIGINAL" "$T/src/$GC"
ok "el parche entra en Chromium $CHROMIUM" patch -p1 -s -d "$T/src" -i "$PARCHES/kiwi-no-borrar-extensiones-zip.patch"

# sacar ARCHIVO NOMBRE...: el texto exacto de esas funciones, constantes, enums o structs
sacar() {
  python3 -I - "$@" <<'P'
import re, sys
texto = open(sys.argv[1], encoding='utf-8').read()
for n in sys.argv[2:]:
    m = re.search(r'^(?:[A-Za-z][^\n;]*\b' + n + r'\(.*?^\}$|constexpr [^\n]*\b' + n + r'(?:\[\])? =.*?;$'
                  r'|enum class ' + n + r' [^\n]*;$|struct ' + n + r' \{.*?^\};$)', texto, re.S | re.M)
    if not m:
        sys.exit('No encuentro ' + n)
    print(m[0] + '\n')
P
}
compilar() { g++ -std=c++20 -Wall -Wextra -Werror -I "$DATOS" -o "$1" "$1.cc" 2>"$1.log" || { cat "$1.log"; return 1; }; }

# --- 1. La limpieza de carpetas ---
limpiador() {  # nombre, archivo, funciones...
  local n="$1" f="$2"; shift 2
  { echo '#include "base-minima.h"'; echo '#include <iostream>'; sacar "$f" "$@" || exit 1
    cat <<'M'
// Uso: programa CARPETA_DE_EXTENSIONES [RUTA_INSTALADA...]
int main(int argc, char** argv) {
  ExtensionPathsMultimap instaladas;
  for (int i = 2; i < argc; ++i) instaladas.insert({std::to_string(i), base::FilePath(argv[i])});
  std::vector<std::string> carpetas;
  for (const auto& e : std::filesystem::directory_iterator(argv[1])) carpetas.push_back(e.path());
  for (const auto& c : carpetas) CheckUnpackedExtensionDirectory(base::FilePath(c), instaladas);
}
M
  } > "$T/$n.cc"
  compilar "$T/$n"
}
ok "compila la limpieza original de Chromium" limpiador original "$ORIGINAL" CheckUnpackedExtensionDirectory
ok "compila la limpieza con el parche" limpiador kiwi "$T/src/$GC" kUnpackedInstallGracePeriod IsSameOrInside CheckUnpackedExtensionDirectory

# preparar: el perfil como en Android. $POR_ENLACE es la ruta que usa el navegador y $REAL la
# que guarda al instalar (realpath).
preparar() {
  local d="$T/caso$((++CASO))"; mkdir -p "$d/data/data/app/UnpackedExtensions" "$d/data/user"
  ln -s "$d/data/data" "$d/data/user/0"
  POR_ENLACE="$d/data/user/0/app/UnpackedExtensions"; REAL="$(realpath "$POR_ENLACE")"
}
extension() {  # carpeta, [subcarpeta]: instalada hace un dia
  mkdir -p "$REAL/$1/${2:-}"; echo '{}' > "$REAL/$1/${2:+$2/}manifest.json"; touch -d '1 day ago' "$REAL/$1"
}
esta() { [[ -f "$REAL/$1/manifest.json" ]]; }
no_esta() { [[ ! -e "$REAL/$1" ]]; }
CASO=0

# El error, con el codigo original: si esto dejara de fallar, Chromium lo arreglo y el parche sobra.
preparar; extension a_1; "$T/original" "$POR_ENLACE" "$REAL/a_1"
ok "control: Chromium original borra una extension .zip instalada (perfil por enlace)" no_esta a_1
preparar; extension a_1 uBlock0.chromium; "$T/original" "$REAL" "$REAL/a_1/uBlock0.chromium"
ok "control: Chromium original borra un .zip con el manifest en una subcarpeta" no_esta a_1
preparar; extension a_1; "$T/original" "$REAL" "$REAL/a_1"
ok "control: Chromium original respeta la extension si no hay enlace" esta a_1

preparar; extension a_1; extension b_2; extension c_3; "$T/kiwi" "$POR_ENLACE" "$REAL/a_1" "$REAL/b_2" "$REAL/c_3"
ok "las 3 extensiones instaladas se quedan (perfil por enlace)" test "$(find "$REAL" -name manifest.json | wc -l)" = 3
preparar; extension a_1 uBlock0.chromium; "$T/kiwi" "$POR_ENLACE" "$REAL/a_1/uBlock0.chromium"
ok "un .zip con el manifest en una subcarpeta se queda" esta a_1/uBlock0.chromium
preparar; extension a_1; "$T/kiwi" "$REAL" "$REAL/a_1"
ok "sin enlace tambien se queda" esta a_1
preparar; extension a_1; "$T/kiwi" "$REAL" "$POR_ENLACE/a_1"
ok "se queda aunque la ruta guardada sea la del enlace" esta a_1
preparar; extension a_1; extension vieja; "$T/kiwi" "$POR_ENLACE" "$REAL/a_1"
ok "la carpeta de una extension quitada si se borra" no_esta vieja
ok "y la instalada que estaba al lado se queda" esta a_1
preparar; extension a_1; extension a_12; "$T/kiwi" "$POR_ENLACE" "$REAL/a_12"
ok "un nombre parecido no salva a una carpeta sobrante" no_esta a_1
preparar; mkdir -p "$REAL/nueva"; echo '{}' > "$REAL/nueva/manifest.json"; "$T/kiwi" "$POR_ENLACE"
ok "un .zip que se esta instalando no se borra" esta nueva
preparar; extension suelta; "$T/kiwi" "$POR_ENLACE" "$REAL/ya-no-existe"
ok "una instalada sin carpeta no estorba la limpieza" no_esta suelta

# --- 2. La decision del instalador de las incluidas ---
sed -n '/^+++ b\/chrome\/browser\/extensions\/kiwi_extensiones_incluidas\.cc$/,$p' "$PARCHES/kiwi-extensiones-incluidas.patch" \
  | sed '1,2d; s/^+//' > "$T/instalador.cc.txt"
{ echo '#include <iostream>'; echo '#include <string>'; sacar "$T/instalador.cc.txt" Accion Decidir || exit 1
  cat <<'M'
// Uso: programa instalada puesta_por_kiwi version_nueva quitada mismo_nombre (0 o 1)
int main(int argc, char** argv) {
  if (argc != 6) return 2;
  auto si = [&](int i) { return std::string(argv[i]) == "1"; };
  const Accion a = Decidir(si(1), si(2), si(3), si(4), si(5));
  std::cout << (a == Accion::kNada ? "nada" : a == Accion::kInstalar ? "instalar" : "actualizar");
}
M
} > "$T/decidir.cc"
ok "compila la decision del instalador" compilar "$T/decidir"
decide() { [[ "$("$T/decidir" "${@:2}")" == "$1" ]]; }   # esperado, instalada puesta nueva quitada mismo_nombre
ok "primera vez: se instala"                                    decide instalar   0 0 1 0 0
ok "instalada y al dia: nada"                                   decide nada       1 1 0 0 0
ok "instalada y el navegador trae una mas nueva: se actualiza"  decide actualizar 1 1 1 0 0
ok "la instalo el usuario: no se le toca"                       decide nada       1 0 1 0 0
ok "se perdio (el error de los APK anteriores): vuelve"         decide instalar   0 1 1 0 0
ok "la quito el usuario: no vuelve"                             decide nada       0 0 1 1 0
ok "el usuario tiene otra con el mismo nombre: no se duplica"   decide nada       0 0 1 0 1
fallas=0
for i in 0 1; do for p in 0 1; do for v in 0 1; do for q in 0 1; do for m in 0 1; do
  r="$("$T/decidir" $i $p $v $q $m)"
  [[ $q$i == 10 && "$r" != nada ]] && fallas=$((fallas+1))        # quitada nunca vuelve
  [[ $i == 1 && "$r" == instalar ]] && fallas=$((fallas+1))       # instalada nunca se duplica
  [[ $i$q$m == 000 && "$r" != instalar ]] && fallas=$((fallas+1)) # perdida siempre vuelve
done; done; done; done; done
ok "las 32 combinaciones cumplen las 3 reglas" test "$fallas" = 0

# --- 3. Lo mismo a lo largo de varios arranques, con las funciones que leen y guardan estado.json ---
{ echo '#include <iostream>'; echo '#include "base-minima.h"'
  cat <<'M'
struct ExtensionIncluida { std::string id, version, nombre; };
base::DictValue g_estado;  // el estado.json
base::DictValue LeerEstado(const base::FilePath&) { return g_estado; }
void GuardarEstado(const base::FilePath&, const base::DictValue& e) { g_estado = e; }
std::string ZipBase64DeExtensionIncluida(const std::string&) { return "x"; }
namespace base {
bool Base64Decode(const std::string& a, std::string* b) { *b = a; return true; }
bool CreateDirectory(const FilePath&) { return true; }
bool WriteFile(const FilePath&, const std::string&) { return true; }
}
struct Nada { template <class T> Nada& operator<<(const T&) { return *this; } };
#define LOG(nivel) Nada()
Nada& operator<<(Nada& n, const base::FilePath&) { return n; }
M
  sacar "$T/instalador.cc.txt" kQuitadas Revision Pendiente Accion Decidir PrepararEnDisco RecordarInstalada RecordarQuitada || exit 1
  cat <<'M'
// Uso: programa PASO...  Al final dice la version instalada, o "falta".
//   abre=VERSION    abre un navegador que trae esa version
//   pierde          la carpeta desaparece      quita     la quita el usuario
//   pone=VERSION    la instala el usuario      viejo=V   estado.json de un APK anterior
//   otra / sin-otra el usuario tiene (o ya no) otra extension con el mismo nombre
int main(int argc, char** argv) {
  const base::FilePath carpeta("/perfil");
  std::string instalada; bool otra = false;
  for (int i = 1; i < argc; ++i) {
    const std::string paso = argv[i], v = paso.substr(paso.find('=') + 1);
    if (paso.starts_with("abre=")) {
      Revision r; r.incluida = {"id", v, "uBlock Origin"};
      r.instalada = !instalada.empty(); r.version_instalada = instalada; r.mismo_nombre = otra && !r.instalada;
      for (const Pendiente& p : PrepararEnDisco(carpeta, {r})) { instalada = p.version; RecordarInstalada(carpeta, p); }
    } else if (paso == "pierde") { instalada.clear();
    } else if (paso == "quita") { instalada.clear(); RecordarQuitada(carpeta, "id");
    } else if (paso.starts_with("pone=")) { instalada = v;
    } else if (paso.starts_with("viejo=")) { g_estado.Set("id", v);
    } else if (paso == "otra") { otra = true;
    } else if (paso == "sin-otra") { otra = false; if (instalada.empty()) RecordarQuitada(carpeta, "id");
    } else { return 2; }
  }
  std::cout << (instalada.empty() ? "falta" : instalada);
}
M
} > "$T/vida.cc"
ok "compila el instalador completo" compilar "$T/vida"
queda() { [[ "$("$T/vida" "${@:2}")" == "$1" ]]; }  # version que debe quedar, pasos...
ok "primera vez y al reabrir: sigue ahi"                   queda 1.0   abre=1.0 abre=1.0 abre=1.0
ok "quien la perdio con un APK anterior la recupera"       queda 1.1   viejo=1.0 abre=1.1
ok "si se pierde otra vez, vuelve otra vez"                queda 1.1   abre=1.1 pierde abre=1.1 pierde abre=1.1
ok "la quita el usuario: no vuelve al reabrir"             queda falta abre=1.0 quita abre=1.0 abre=1.0
ok "la quita el usuario: no vuelve ni con version nueva"   queda falta abre=1.0 quita abre=1.1 abre=1.2
ok "la quita y la vuelve a poner: recibe la version nueva" queda 1.1   abre=1.0 quita pone=1.0 abre=1.1
ok "la quita, la vuelve a poner y se pierde: vuelve"       queda 1.0   abre=1.0 quita pone=1.0 abre=1.0 pierde abre=1.0
ok "navegador con una version nueva: se actualiza"         queda 1.10  abre=1.9 abre=1.10
ok "una mas nueva que la del navegador no se baja"         queda 2.0   abre=1.0 pone=2.0 abre=1.1
ok "el DevKit cambio de 1.3.1 a 0.1.5: se cambia"           queda 0.1.5 abre=1.3.1 abre=0.1.5 abre=0.1.5
ok "y despues sigue subiendo"                              queda 0.1.6 abre=1.3.1 abre=0.1.5 abre=0.1.6
ok "puso a mano la 0.1.5 sobre la 1.3.1: recibe la 0.1.6"  queda 0.1.6 abre=1.3.1 pone=0.1.5 abre=0.1.6
ok "puso a mano una mas nueva: no se baja al reabrir"      queda 0.2.0 abre=1.3.1 abre=0.1.5 pone=0.2.0 abre=0.1.5 abre=0.1.6
ok "la quito con el numero viejo: no vuelve con el nuevo"  queda falta abre=1.3.1 quita abre=0.1.5
ok "la 1.3.1 la puso el usuario: no se toca"               queda 1.3.1 pone=1.3.1 abre=0.1.5
ok "la puso el usuario desde el principio: no se toca"     queda 0.9   pone=0.9 abre=1.0
ok "el usuario tiene otra igual: no se agrega"             queda falta otra abre=1.0 abre=1.1
ok "quita esa otra: la incluida no aparece en su lugar"    queda falta otra abre=1.0 sin-otra abre=1.0
fin
