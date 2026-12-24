#!/usr/bin/env bash
# servidor/errores.py: el informe que se le manda a Claude cuando la compilacion se detiene.
# Los registros copian el formato de ninja, gn, lld y patches.py de verdad.
source "$(dirname "$0")/util.sh"
U="$T/trabajo/uca"; mkdir -p "$U/patches/KiwiNext" "$U/patches/Base" "$T/trabajo/uc_keystore"
printf 'Secreta77' > "$T/trabajo/uc_keystore/keystore_pass"
echo 'chromium_version=159.0.8154.112' > "$U/.build_config"
printf 'Base/uno.patch\n#Base/apagado.patch\nKiwiNext/proxy.patch\n' > "$U/patches/series"
printf -- '--- a/chrome/browser/net/x.cc\n+++ b/chrome/browser/net/x.cc\n@@ -1 +1 @@\n-a\n+b\n' | tee "$U/patches/Base/uno.patch" "$U/patches/Base/apagado.patch" > "$U/patches/KiwiNext/proxy.patch"
printf -- '--- a/chrome/y.cc\n+++ b/chrome/y.cc\n@@ -1 +1 @@\n-  delegate->MostrarDialogo(1);\n+\n' >> "$U/patches/Base/uno.patch"
I="$T/informe"
informe() { python3 "$RAIZ/servidor/errores.py" --registro "$T/reg" --uca "$U" --salida "$I" > "$T/pantalla" 2>&1; }
hace() { rm -f "$I"; cat > "$T/reg"; ok "$1" informe; }
antes() { local a b; a="$(grep -nF -- "$1" "$I" | head -1 | cut -d: -f1)"; b="$(grep -nF -- "$2" "$I" | head -1 | cut -d: -f1)"; (( a > 0 && b > a )); }

hace "errores de C++, de la union final y de Java" <<'FIN'
Registro de esta corrida: /root/r (ayer)
[9/9] CXX obj/viejo.o
FAILED: obj/viejo.o 
/bin/clang++ -c viejo.cc
../../chrome/viejo.cc:1:1: error: esto ya se corrigio
Registro de esta corrida: /root/r (hoy)
== 4/4 Compilacion (1 h con 32 nucleos, 3 a 12 h en una PC)
[1200/92010] CXX obj/chrome/browser/net/x.o
FAILED: obj/chrome/browser/net/x.o 
../../third_party/llvm-build/Release+Asserts/bin/clang++ -c ../../chrome/browser/net/x.cc
In file included from ../../chrome/browser/net/z.cc:7:
../../chrome/browser/net/x.cc:120:14: error: no member named 'Poner' in 'Proxy'
  120 |   p.Poner(x);
      |     ^
1 error generated.
[1201/92010] CXX obj/ok.o
[1202/92010] CXX obj/chrome/browser/net/w.o
FAILED: [code=1] obj/chrome/browser/net/w.o 
../../third_party/llvm-build/Release+Asserts/bin/clang++ -c ../../chrome/browser/net/w.cc
../../chrome/browser/net/x.cc:120:14: error: no member named 'Poner' in 'Proxy'
[91000/92010] SOLINK ./libchrome.so
FAILED: libchrome.so libchrome.so.TOC 
python3 ../../build/toolchain/gcc_solink_wrapper.py
ld.lld: error: undefined symbol: enterprise::Delegado::MostrarDialogo(int)
>>> referenced by q.cc:5 (../../chrome/q.cc:5)
[91001/92010] ACTION //chrome/android:chrome_java__compile_java
FAILED: obj/chrome/android/chrome_java.javac.jar 
python3 ../../build/android/gyp/compile_java.py --key-passwd=Secreta77
../../chrome/android/java/src/A.java:88: error: cannot find symbol Secreta77
ninja: build stopped: cannot make progress due to previous errors.

[ERROR] La compilacion se detuvo.
FIN
ok "dice en que parte y cuanto llevaba" tiene "$I" 'paso 91001 de 92010'
ok "cuenta los pasos que fallaron" tiene "$I" 'Fallaron 4 pasos'
ok "junta el mismo error repetido" tiene "$I" '(en 2 pasos)'
ok "da el archivo, la linea y el mensaje" tiene "$I" "chrome/browser/net/x.cc:120: no member named 'Poner'"
ok "dice que parche nuestro lo toca" tiene "$I" 'x.cc: KiwiNext/proxy.patch (nuestro)'
ok "el nuestro va antes que el de la base" antes 'KiwiNext/proxy.patch (nuestro)' 'Base/uno.patch (base de Android)'
ok "no nombra parches apagados" no_tiene "$I" 'apagado'
ok "distingue la union final" tiene "$I" 'Union final de las librerias'
ok "busca que parche nombra el simbolo que falta" tiene "$I" 'nombra MostrarDialogo: Base/uno.patch'
ok "distingue Java" tiene "$I" 'Java (interfaz de Android)'
ok "no mezcla la corrida anterior" no_tiene "$I" 'ya se corrigio'
ok "no lleva la contrasena de la llave" no_tiene "$I" 'Secreta77'
ok "el resumen sale en la pantalla" tiene "$T/pantalla" 'RESUMEN: 3 errores distintos'

hace "un parche que no entra" <<'FIN'
Registro de esta corrida: r
== 2/4 Descarga de Chromium + parches + gn gen (10 min a 3 h, segun tu internet)
INFO: Applying patches from patches
patching file chrome/browser/net/x.cc
Hunk #1 FAILED at 1.
1 out of 1 hunk FAILED -- saving rejects to file chrome/browser/net/x.cc.rej
Traceback (most recent call last):
subprocess.CalledProcessError: Command '['/usr/bin/patch', '-p1', '-i', '/root/kiwi-next-work/uca/patches/KiwiNext/proxy.patch', '-d', 'src']' returned non-zero exit status 1.

[ERROR] La compilacion se detuvo.
FIN
ok "un parche que no entra: dice la parte" tiene "$I" 'Parte: Poner los parches'
ok "un parche que no entra: dice cual" tiene "$I" 'El parche que no entro: KiwiNext/proxy.patch'

hace "un error de gn" <<'FIN'
Registro de esta corrida: r
INFO: Applying patches from patches
ERROR at //chrome/BUILD.gn:10:3: Undefined identifier
  cosa = nada
         ^---

[ERROR] La compilacion se detuvo.
FIN
ok "gn: dice la parte" tiene "$I" 'Parte: Configurar la compilacion (gn gen)'
ok "gn: da el mensaje" tiene "$I" 'ERROR at //chrome/BUILD.gn:10:3'

hace "el disco lleno" <<'FIN'
Registro de esta corrida: r
[10/92010] CXX obj/x.o
FAILED: obj/x.o 
/bin/clang++ -c x
fatal error: error in backend: IO failure on output stream: No space left on device
ninja: build stopped: subcommand failed.

[ERROR] La compilacion se detuvo.
FIN
ok "disco lleno: avisa que es del servidor" tiene "$I" 'El disco del servidor se lleno'

hace "a medias y sin errores" <<'FIN'
Registro de esta corrida: r
== 4/4 Compilacion
[10/92010] CXX obj/x.o
FIN
ok "a medias: dice que sigue" tiene "$I" 'LA COMPILACION SIGUE'
rm "$T/reg"
sin_registro() { ! informe; }
ok "sin registro: no inventa un informe" sin_registro
fin
