#!/usr/bin/env bash
# "Seguir activo en segundo plano": baja el MediaSessionHelper.java de Chromium, le aplica el
# parche, lo compila con piezas simuladas de Android (datos/android-simulado.txt) y lo corre
# con un reloj propio: una cancion que termina, una pausa, la pantalla que se apaga, los
# botones de la notificacion, los 5 minutos y la opcion apagada.
source "$(dirname "$0")/util.sh"
# shellcheck source=../config.env
source "$RAIZ/config.env"
CHROMIUM="$KN_CHROMIUM"
command -v javac >/dev/null || { echo "Falta javac (sudo apt install default-jdk-headless)"; exit 1; }
PARCHE="$RAIZ/patches/KiwiNext/video-seguir-activo-en-segundo-plano.patch"
MEDIA=components/browser_ui/media/android/java/src/org/chromium/components/browser_ui/media
S="$T/src"; mkdir -p "$S/$MEDIA"

for a in MediaSessionHelper MediaNotificationInfo MediaNotificationListener MediaImageCallback; do
  guardado="$CACHE_PRUEBAS/$CHROMIUM/$MEDIA/$a.java"
  if [[ ! -s "$guardado" ]]; then
    mkdir -p "$(dirname "$guardado")"
    curl -fsSL --retry 3 -o "$guardado.tmp" \
      "https://raw.githubusercontent.com/chromium/chromium/$CHROMIUM/$MEDIA/$a.java" \
      || { echo "No pude bajar $a.java"; exit 1; }
    mv "$guardado.tmp" "$guardado"
  fi
  cp "$guardado" "$S/$MEDIA/"
done

# parte ARCHIVO: lo que el parche le cambia a ese archivo
parte() { awk -v a="$1" '/^--- /{si=($2=="a/" a)} si' "$PARCHE"; }
entra() { parte "$MEDIA/MediaSessionHelper.java" | patch -s -p1 -d "$S"; }
ok "el parche entra en MediaSessionHelper.java" entra

python3 -I - "$DATOS/android-simulado.txt" "$S/simulado" <<'P'
import os, re, sys
for clase, cuerpo in re.findall(r'^=== (\S+)\n(.*?)(?=^=== |\Z)', open(sys.argv[1], encoding='utf-8').read(), re.S | re.M):
    paquete, nombre = clase.rsplit('.', 1)
    carpeta = os.path.join(sys.argv[2], *paquete.split('.'))
    os.makedirs(carpeta, exist_ok=True)
    with open(os.path.join(carpeta, nombre + '.java'), 'w', encoding='utf-8') as f:
        f.write('package %s;\n%s' % (paquete, cuerpo))
P

cat > "$S/Prueba.java" <<'J'
package org.chromium.components.browser_ui.media;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.PowerManager;

import org.chromium.base.ApplicationStatus;
import org.chromium.base.CommandLine;
import org.chromium.base.ContextUtils;
import org.chromium.content_public.browser.MediaSession;
import org.chromium.content_public.browser.Visibility;
import org.chromium.content_public.browser.WebContents;

public class Prueba {
    static boolean sVisible;
    static int sMostradas;
    static MediaNotificationInfo sInfo;
    static MediaSession sSesion;
    static WebContents sPagina;
    static MediaSessionHelper sAyudante;

    static void ok(boolean pasa, String que) {
        System.out.println((pasa ? "PASA  " : "FALLA ") + que);
    }

    /** Una pagina sonando, con la pantalla apagada y el telefono bloqueado. */
    static void suena(boolean opcion) {
        Handler.limpiar();
        PowerManager.pedidos = 0;
        PowerManager.ultimo = null;
        sVisible = false;
        sMostradas = 0;
        KeyguardManager.bloqueado = true;
        ApplicationStatus.visible = false;
        CommandLine.s.clear();
        if (opcion) CommandLine.s.add("kiwi-keep-active");
        ContextUtils.c = new Context();
        sPagina = new WebContents();
        sSesion = new MediaSession();
        sAyudante =
                new MediaSessionHelper(
                        sPagina,
                        new MediaSessionHelper.Delegate() {
                            @Override
                            public Intent createBringTabToFrontIntent() {
                                return null;
                            }

                            @Override
                            public org.chromium.components.favicon.LargeIconBridge
                                    getLargeIconBridge() {
                                return null;
                            }

                            @Override
                            public MediaNotificationInfo.Builder
                                    createMediaNotificationInfoBuilder() {
                                return new MediaNotificationInfo.Builder().setInstanceId(1).setId(1);
                            }

                            @Override
                            public void showMediaNotification(MediaNotificationInfo info) {
                                sVisible = true;
                                sMostradas++;
                                sInfo = info;
                            }

                            @Override
                            public void hideMediaNotification() {
                                sVisible = false;
                            }

                            @Override
                            public void activateAndroidMediaSession() {}
                        });
        sPagina.ob.mediaSessionCreated(sSesion);
        estado(true, false);
        if (!sVisible) throw new RuntimeException("no salio la notificacion");
    }

    static void estado(boolean controlable, boolean enPausa) {
        sSesion.o.mediaSessionStateChanged(controlable, enPausa);
    }

    /** Asi avisa Chromium cuando lo que sonaba se acaba. */
    static void termina() {
        estado(false, true);
    }

    static boolean espera() {
        return sVisible && PowerManager.despierto();
    }

    static boolean solto() {
        return !sVisible && !PowerManager.despierto();
    }

    public static void main(String[] args) {
        suena(false);
        termina();
        ok(!sVisible && PowerManager.pedidos == 0, "opcion apagada y bloqueado: se quita al instante, como en Chromium");
        suena(false);
        KeyguardManager.bloqueado = false;
        termina();
        boolean antes = sVisible;
        Handler.avanzar(501);
        ok(antes && !sVisible && PowerManager.pedidos == 0, "opcion apagada y sin bloquear: se quita a los 500 ms, como en Chromium");

        suena(true);
        termina();
        ok(espera(), "opcion encendida: termina la cancion y la pagina sigue despierta, con su notificacion");
        Handler.avanzar(20000);
        estado(true, false);
        ok(sVisible && !PowerManager.despierto() && sMostradas == 2, "la siguiente empieza a los 20 s: sigue la notificacion y se suelta el procesador");
        Handler.avanzar(600000);
        ok(sVisible, "la siguiente no se corta al cumplirse los 5 minutos de la anterior");
        termina();
        ok(espera() && PowerManager.pedidos == 2, "al terminar la segunda vuelve a esperar");
        Handler.avanzar(299999);
        antes = espera();
        Handler.avanzar(1);
        ok(antes && solto(), "si no empieza nada, a los 5 minutos se suelta todo");

        suena(true);
        estado(true, true);
        termina();
        ok(!sVisible && PowerManager.pedidos == 0, "si la persona pauso, no se espera nada");
        suena(true);
        ApplicationStatus.visible = true;
        KeyguardManager.bloqueado = false;
        termina();
        Handler.avanzar(501);
        ok(!sVisible && PowerManager.pedidos == 0, "con el navegador a la vista no hace falta: se quita a los 500 ms");
        suena(true);
        KeyguardManager.bloqueado = false;
        termina();
        sAyudante.getScreenStateObserverForTesting().onScreenOff(ContextUtils.c, null);
        ok(espera(), "si la pantalla se apaga durante la espera, sigue esperando");
        suena(true);
        termina();
        estado(false, false);
        estado(false, true);
        ok(espera() && PowerManager.pedidos == 1, "un sonido corto en medio no cancela ni alarga la espera");

        suena(true);
        termina();
        sInfo.listener.onPause(MediaNotificationListener.ACTION_SOURCE_MEDIA_NOTIFICATION);
        ok(solto(), "Pausa en la notificacion durante la espera: se suelta todo");
        suena(true);
        termina();
        sInfo.listener.onStop(MediaNotificationListener.ACTION_SOURCE_MEDIA_NOTIFICATION);
        ok(solto(), "cerrar la notificacion durante la espera: se suelta todo");
        suena(true);
        termina();
        sPagina.ob.onVisibilityChanged(Visibility.VISIBLE);
        ok(solto(), "volver a la pagina termina la espera");
        suena(true);
        termina();
        sSesion.o.mediaSessionDestroyed();
        ok(solto(), "cerrar la pestana termina la espera");
        suena(true);
        termina();
        sAyudante.destroy();
        Handler.avanzar(400000);
        ok(solto(), "destruir el ayudante tambien, y despues no falla nada");
        suena(true);
        sInfo.listener.onPause(MediaNotificationListener.ACTION_SOURCE_MEDIA_NOTIFICATION);
        ok(sSesion.suspendido == 1 && PowerManager.pedidos == 0, "Pausa mientras suena funciona como siempre");
        System.out.println("TERMINO");
    }
}
J
compila() { find "$S" -name '*.java' -print0 | xargs -0 javac -nowarn -d "$T/clases" 2> "$T/javac.txt"; }
if compila; then ok "compila" true; else ok "compila" false; cat "$T/javac.txt"; fi
java -cp "$T/clases" org.chromium.components.browser_ui.media.Prueba > "$T/salida.txt" 2>&1
while IFS= read -r linea; do
  case "$linea" in
    "PASA  "*) ok "${linea:6}" true ;;
    "FALLA "*) ok "${linea:6}" false ;;
    TERMINO) ;;
    *) echo "$linea" ;;
  esac
done < "$T/salida.txt"
ok "los casos corren hasta el final" tiene "$T/salida.txt" TERMINO

# Lo que tiene que coincidir entre archivos que no se ven unos a otros.
agrega() { parte "$1" | grep '^+' > "$T/parte.txt"; tiene "$T/parte.txt" "$2"; }
JAVA=chrome/android/java/src/org/chromium/chrome/browser/media
HOST=content/browser/renderer_host/render_process_host_impl.cc
PAGINA=third_party/blink/renderer/platform/scheduler/main_thread/page_scheduler_impl.cc
cinco() {
  agrega "$MEDIA/MediaSessionHelper.java" "KIWI_KEEP_ACTIVE_MILLIS = 5 * 60 * 1000;" \
    && agrega "$HOST" "base::Minutes(5)" && agrega "$PAGINA" "kKiwiKeepActiveTime = base::Minutes(5);"
}
ok "los 5 minutos son los mismos en los 3 lugares" cinco
mismo() {
  agrega third_party/blink/common/switches.cc 'kKiwiKeepActive[] = "kiwi-keep-active";' \
    && agrega "$MEDIA/MediaSessionHelper.java" '"kiwi-keep-active"' \
    && agrega "$JAVA/KiwiBackgroundAudio.java" '"kiwi-keep-active"'
}
ok "el nombre del interruptor es el mismo en C++ y en Java" mismo
ok "el interruptor llega a los procesos de las paginas" agrega "$HOST" "blink::switches::kKiwiKeepActive,"
apagada() {  # los encendidos de fabrica estan en KiwiPreferences: esta no debe aparecer ahi
  local p
  for p in "$RAIZ"/patches/KiwiNext/*.patch; do
    awk '/^\+\+\+ /{si=($2 ~ /KiwiPreferences\.java$/)} si && /^\+/' "$p"
  done | { ! grep -q KIWI_KEEP_ACTIVE; }
}
ok "viene apagada de fabrica" apagada
textos() {
  python3 -I - "$PARCHE" <<'P'
import hashlib, re, sys
lineas = [l[1:].rstrip('\n') for l in open(sys.argv[1], encoding='utf-8') if l.startswith('+') and not l.startswith('+++')]
t = '\n'.join(lineas)
textos = re.findall(r'<message name="IDS_KIWI_\w+" desc="[^"]*">\n\s*(.*?)\n\s*</message>', t)
ids = re.findall(r'<translation id="(\d+)">', t)
buenos = [str(int(hashlib.md5(x.encode()).hexdigest()[:16], 16) & 0x7fffffffffffffff) for x in textos]
sys.exit(not (len(buenos) == 3 and sorted(ids) == sorted(buenos * 2)))
P
}
ok "los 3 textos tienen su traduccion en es y es-419, con el numero que calcula Chromium" textos

fin
