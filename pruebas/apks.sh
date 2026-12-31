#!/usr/bin/env bash
# shellcheck disable=SC2034,SC2016
# Los 2 APK con bundletool, aapt2 y apksigner reales sobre una app minima que lleva una
# libreria nativa: 09-empacar-apks.sh, el paso 6/6 del servidor, kn-firmar.sh y kn-poner-llave.sh.
source "$(dirname "$0")/util.sh"
buscar_android
[[ -n "$ANDROID_JAR" ]] || { echo "Falta android.jar (sudo apt install android-sdk-platform-23)"; exit 1; }
# shellcheck source=../config.env
source "$RAIZ/config.env"
CHROMIUM="$KN_CHROMIUM"

# --- Herramientas: bundletool trae su aapt2 ---
BT_VERSION=1.18.1
BT_SHA256=675786493983787ffa11550bdb7c0715679a44e1643f3ff980a529e9c822595c
JAR="$CACHE_PRUEBAS/bundletool-$BT_VERSION.jar"
if ! echo "$BT_SHA256  $JAR" | sha256sum -c --quiet 2>/dev/null; then
  mkdir -p "$CACHE_PRUEBAS"
  curl -fsSL --retry 3 -o "$JAR" "https://github.com/google/bundletool/releases/download/$BT_VERSION/bundletool-all-$BT_VERSION.jar" || exit 1
  echo "$BT_SHA256  $JAR" | sha256sum -c --quiet || { echo "bundletool no coincide con su SHA-256"; exit 1; }
fi
unzip -q -o "$JAR" linux/aapt2 -d "$T" && chmod +x "$T/linux/aapt2"
export AAPT2="$T/linux/aapt2" BUNDLETOOL="java -jar $JAR"

# --- La app: un bundle como el de Chromium y un APK con la libreria sin comprimir ---
A="$T/app"; mkdir -p "$A/mod/manifest" "$A/mod/lib/arm64-v8a"; cd "$A" || exit 1
manifiesto() { cat <<M
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="org.kiwinext.prueba" android:versionCode="1" android:versionName="$CHROMIUM">
  <uses-sdk android:minSdkVersion="29" android:targetSdkVersion="35"/>
  <application android:hasCode="false" android:label="Prueba"$1/>
</manifest>
M
}
python3 -I -c "import random; random.seed(1); w=[bytes(random.randrange(256) for _ in range(64)) for _ in range(400)]
open('mod/lib/arm64-v8a/libprueba.so','wb').write(b''.join(random.choice(w) for _ in range(20000)))"
mkdir a b
manifiesto '' > a/AndroidManifest.xml
"$AAPT2" link --proto-format -o proto.apk --manifest a/AndroidManifest.xml -I "$ANDROID_JAR" || exit 1
unzip -q -o proto.apk -d proto && cp proto/AndroidManifest.xml mod/manifest/ && cp proto/resources.pb mod/
(cd mod && zip -q -r ../base.zip .)
echo '{"optimizations":{"uncompressNativeLibraries":{"enabled":true,"alignment":"PAGE_ALIGNMENT_16K"}}}' > config.json
java -jar "$JAR" build-bundle --modules=base.zip --config=config.json --output=ChromePublic.aab >/dev/null || exit 1
manifiesto ' android:extractNativeLibs="false"' > b/AndroidManifest.xml
"$AAPT2" link -o ChromePublic.apk --manifest b/AndroidManifest.xml -I "$ANDROID_JAR" || exit 1
(cd mod && zip -q -0 ../ChromePublic.apk lib/arm64-v8a/libprueba.so)
llave uc.keystore uc clave123; llave key0.keystore key0 clave123; printf clave123 > pass; printf mala > passmala
CERT_UC="$(cert_llave uc.keystore clave123)"; CERT_KEY0="$(cert_llave key0.keystore clave123)"

# --- 09-empacar-apks.sh ---
salida() {  # codigo esperado, carpeta, opciones...
  local quiero="$1" d="$T/$2" rc=0; shift 2
  bash "$RAIZ/scripts/09-empacar-apks.sh" --src /no/existe --destino "$d" --nombre K "$@" > "$T/log" 2>&1 || rc=$?
  [[ $rc -eq $quiero ]]
}
firmado() { [[ -f "$1" && "$(cert_apk "$1")" == "$2" ]]; }
metodo() { unzip -v "$1" | awk '/libprueba/ {print $2}'; }
UC=(--ks uc.keystore --alias uc --passfile pass)
ok "09 los 2 APK" salida 0 dos "${UC[@]}" --apk ChromePublic.apk --aab ChromePublic.aab
ok "09 los 2 llevan la firma de la llave" eval 'firmado "$T/dos/K-smallinstall.apk" "$CERT_UC" && firmado "$T/dos/K-smalldownload.apk" "$CERT_UC"'
ok "09 smallinstall: libreria sin comprimir" test "$(metodo "$T/dos/K-smallinstall.apk")" = Stored
ok "09 smalldownload: libreria comprimida" test "$(metodo "$T/dos/K-smalldownload.apk")" = Defl:N
ok "09 solo el bundle, alias key0" salida 0 solo --ks key0.keystore --alias key0 --passfile pass --aab ChromePublic.aab
echo basura > roto.aab
ok "09 bundle roto: sale con 2" salida 2 roto "${UC[@]}" --apk ChromePublic.apk --aab roto.aab
ok "09 bundle roto: deja el otro" test -f "$T/roto/K-smallinstall.apk"
ok "09 contrasena mala: sale con 1" salida 1 mala --ks uc.keystore --alias uc --passfile passmala --apk ChromePublic.apk
ok "09 APK que no existe: sale con 1" salida 1 falta "${UC[@]}" --apk no.apk --aab ChromePublic.aab
ok "09 opcion sin valor: sale con 1" salida 1 vacia --ks

# --- Paso 6/6 de servidor/compilar-todo.sh ---
H="$T/servidor"; W="$H/trabajo"; O="$W/uca/src/out/Default/apks"
mkdir -p "$H/casa" "$O" "$W/uca/apk_out" "$W/uc_keystore" "$H/p/servidor"
cp uc.keystore "$W/uc_keystore/uc-release-key.keystore"; cp pass "$W/uc_keystore/keystore_pass"
cp "$RAIZ/config.env" "$H/p/"; ln -s "$RAIZ/scripts" "$H/p/scripts"
{ sed '/^if (( EUID != 0 ))/,$d' "$RAIZ/servidor/compilar-todo.sh"; sed -n '/^paso "6\/6/,$p' "$RAIZ/servidor/compilar-todo.sh"; } > "$H/p/servidor/compilar-todo.sh"
final() { HOME="$H/casa" KN_WORKDIR="$W" bash "$H/p/servidor/compilar-todo.sh" > "$H/log" 2>&1; }
limpio() { rm -f "$H"/casa/*.apk "${O:?}"/* "${W:?}"/uca/apk_out/*; }
CH="$H/casa/$KN_APK-$KN_ARCH-smalldownload.apk"; IN="$H/casa/$KN_APK-$KN_ARCH-smallinstall.apk"
limpio; cp ChromePublic.apk ChromePublic.aab "$O/"
ok "6/6 los 2 APK" eval 'final && [[ -f "$CH" && -f "$IN" ]]'
limpio; cp ChromePublic.apk "$O/"; cp roto.aab "$O/ChromePublic.aab"; cp "$T/dos/K-smalldownload.apk" "$W/uca/apk_out/ChromePublic.apk"
ok "6/6 bundle roto: usa el universal de la base" eval 'final && [[ -f "$CH" && -f "$IN" ]]'
limpio; cp ChromePublic.apk "$O/"; cp roto.aab "$O/ChromePublic.aab"
ok "6/6 solo sale uno: lo deja y avisa" eval 'final && [[ ! -f "$CH" && -f "$IN" ]] && grep -q Aviso "$H/log"'
limpio
ok "6/6 no sale ninguno: error" eval '! final && grep -q "no pude armar ningun APK" "$H/log"'

# --- kn-firmar.sh con el release.sh real de la base ---
B="$CACHE_PRUEBAS/base-$UCA_TAG"; mkdir -p "$B"
bajar() { [[ -s "$2" ]] || curl -fsSL --retry 3 "$1" -o "$2" || { rm -f "$2"; echo "No pude bajar $1"; exit 1; }; }
UCA="https://raw.githubusercontent.com/ungoogled-software/ungoogled-chromium-android/$UCA_TAG"
bajar "$UCA/build/release.sh" "$B/release.sh"
bajar "$UCA/.build_config" "$B/build_config"
bajar "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM/build/android/chromium-debug.keystore" "$B/debug.keystore"
github() {  # con-bundle (si/no), variables...
  G="$T/github"; rm -rf "$G"; mkdir -p "$G/ugc/build" "$G/ugc/src/out/Default/apks" "$G/ugc/src/build/android" "$G/ws" "$G/tmp"
  cp "$B/release.sh" "$G/ugc/build/"; chmod +x "$G/ugc/build/release.sh"; cp "$B/build_config" "$G/ugc/.build_config"
  cp "$B/debug.keystore" "$G/ugc/src/build/android/chromium-debug.keystore"
  "$APKSIGNER" sign --ks "$B/debug.keystore" --ks-pass pass:chromium --in ChromePublic.apk --out "$G/ugc/src/out/Default/apks/ChromePublic.apk"
  [[ "$1" == si ]] && cp ChromePublic.aab "$G/ugc/src/out/Default/apks/"
  shift
  env UGC_WORK="$G/ugc" GITHUB_WORKSPACE="$G/ws" RUNNER_TEMP="$G/tmp" "$@" bash "$RAIZ/.github/scripts/kn-firmar.sh" arm64 > "$G/log" 2>&1
}
R="$T/github/ws/resultado"
KEY=(KEYSTORE_B64="$(base64 -w0 key0.keystore)" KEYSTORE_PASS=clave123)
CERT_DEBUG=32a2fc74d731105859e5a85df16d95f102d85b22099b8064c5d8915c61dad1e0
de_prueba() { firmado "$R/$KN_APK-arm64-SIN-LLAVE-smallinstall.apk" "$CERT_DEBUG" && firmado "$R/$KN_APK-arm64-SIN-LLAVE-smalldownload.apk" "$CERT_DEBUG"; }
ok "tramo sin llave" github si SIN_LLAVE=true
ok "tramo sin llave: los 2 con la de prueba de Chromium" de_prueba
ok "tramo: aunque le llegue tu llave, no la usa" eval 'github si "${KEY[@]}" && de_prueba'

# --- kn-poner-llave.sh, el trabajo "firmar": recibe lo que dejo el tramo ---
F="$T/firmar/ws/resultado"
poner() { rm -rf "$T/firmar"; mkdir -p "$T/firmar/ws"; env GITHUB_WORKSPACE="$T/firmar/ws" "$@" bash "$RAIZ/.github/scripts/kn-poner-llave.sh" arm64 "$R" > "$T/firmar/log" 2>&1; }
ok "firmar con tu llave" poner "${KEY[@]}"
ok "firmar: los 2 llevan tu llave" eval 'firmado "$F/$KN_APK-arm64-smallinstall.apk" "$CERT_KEY0" && firmado "$F/$KN_APK-arm64-smalldownload.apk" "$CERT_KEY0"'
ok "firmar: no cambia como va guardada la libreria" eval '[[ "$(metodo "$F/$KN_APK-arm64-smallinstall.apk") $(metodo "$F/$KN_APK-arm64-smalldownload.apk")" == "Stored Defl:N" ]]'
ok "firmar: sha256.txt cuadra y nombra los 2" eval '(cd "$F" && sha256sum --quiet -c sha256.txt && [[ $(wc -l < sha256.txt) -eq 2 ]])'
ok "firmar: LEEME.txt dice tu llave y su certificado" eval 'tiene "$F/LEEME.txt" "tu llave (alias key0)" && tiene "$F/LEEME.txt" "SHA-256: $CERT_KEY0" && no_tiene "$F/LEEME.txt" SIN-LLAVE'
ok "firmar con contrasena mala: se detiene sin APK" eval '! poner KEYSTORE_B64="$(base64 -w0 key0.keystore)" KEYSTORE_PASS=mala && ! ls "$F"/*.apk'
ok "firmar sin los secretos: se detiene sin APK" eval '! poner KEYSTORE_B64= KEYSTORE_PASS= && ! ls "$F"/*.apk'
ok "tramo sin bundle: no se pierde el run" github no
ok "tramo sin bundle: avisa y deja 1 APK" eval 'grep -q "^::warning" "$G/log" && [[ $(ls "$R"/*.apk | wc -l) -eq 1 ]]'
ok "firmar sin bundle: avisa y firma el que hay" eval 'poner "${KEY[@]}" && grep -q "^::warning" "$T/firmar/log" && [[ $(ls "$F"/*.apk | wc -l) -eq 1 ]] && firmado "$F/$KN_APK-arm64-smallinstall.apk" "$CERT_KEY0"'
fin
