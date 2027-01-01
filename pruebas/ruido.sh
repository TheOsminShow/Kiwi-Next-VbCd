#!/usr/bin/env bash
# El ruido contra el rastreo: que las pestañas abiertas se enteren cuando se enciende, y que el ruido del
# sitio al que vas no le llegue a la página que dejas. Saca de los parches el código de verdad y lo
# compila con piezas simuladas de Chromium (datos/ruido.cc).
# PARCHES=carpeta prueba otra versión: con la de antes de INFORME 10.106 tiene que fallar.
source "$(dirname "$0")/util.sh"
PARCHES="${PARCHES:-$RAIZ/patches/KiwiNext}"
command -v g++ >/dev/null || { echo "Falta g++ (sudo apt install g++)"; exit 1; }
python3 -I - "$PARCHES" "$DATOS/ruido.cc" > "$T/ruido.cc" <<'P' || exit 1
import os, re, sys
parches, datos = sys.argv[1:]
def parche(nombre):  # {archivo: su código con el parche puesto}
    f = f'{parches}/{nombre}'
    texto = open(f, encoding='utf-8').read() if os.path.exists(f) else ''
    return {k.split('/')[-1]: '\n'.join(l[1:] for l in v.split('\n') if l[:1] in ('+', ' ')) for k, v in
            re.findall(r'^\+\+\+ b/(\S+)\n(.*?)(?=^--- |\Z)', texto, re.S | re.M)}
def busca(patron, *textos):
    for t in textos:
        m = re.search(patron, t or '', re.S | re.M)
        if m:
            return m.group(1)
    return None
base = parche('proteccion-1-ruido-contra-huellas.patch')
destino = parche('helium/core/noise/kiwi-ruido-solo-al-destino.patch')
encender = parche('helium/core/noise/kiwi-perfil-al-volver-a-encender.patch')
host, host0 = destino.get('render_frame_host_impl.cc', ''), base['render_frame_host_impl.cc']
pagina, pagina0 = destino.get('page.h', ''), base['page.h']
cambios = {
    # La versión de antes no tiene el segundo dato del aviso.
    'FIRMA': ', bool for_next_document' if destino else '',
    'ANTES': busca(r'^(    (?://[^\n]*\n    )*(?:if \(auto& broadcast = render_view_host|frame_tree\(\)->root\(\)->render_manager).*?)^  \}$', host, host0),
    'ES_NUEVA': busca(r'^(  const bool has_new_noise_tokens =.*?;)$', host) or '',
    'DESPUES': busca(r'^(  if \(has_new_noise_tokens\) \{.*?^  \}$)', host) or '',
    'VISTA': busca(r'^(  if \(for_next_document\) \{.*?^  \}$)', destino.get('web_view_impl.cc')) or '  page_->SetHeliumNoiseTokens(flat_map_tokens);',
    'PAGINA': busca(r'^(  void SetNextHeliumNoiseTokens.*?)^  const HeliumNoiseTokenMap& Get', pagina) or '',
    'ESPERA': busca(r'^(  std::optional<HeliumNoiseTokenMap> next_noise_tokens_;)$', pagina) or '',
    'DOCUMENTO': busca(r'^((?:  if \(frame_->IsMainFrame\(\)[^\n]*\n.*?^  \}\n)?  frame_->DomWindow\(\)->SetHeliumNoiseTokens\(.*?;)$', destino.get('document_loader.cc'), base['document_loader.cc']),
    'VIGILA': busca(r'^(  if \(HostContentSettingsMap\* settings_map =.*?^  \}$)', encender.get('pref_watcher.cc')) or '',
    'CAMBIO': busca(r'^(  if \(content_type_set\.Contains.*?^  \}$)', encender.get('pref_watcher.cc')) or '',
    'PESTANA': busca(r'GetMutableRendererPrefs\(\);\n(.*?)^\}$', encender.get('prefs_tab_helper.cc')) or
        '  renderer_preferences_util::UpdateFromSystemSettings(prefs, profile_);\n  GetWebContents().SyncRendererPrefs();\n',
}
for k, v in cambios.items():
    if v is None:
        sys.exit('No encuentro en los parches: ' + k)
print(re.sub(r'/\* \[\[(\w+)\]\] \*/', lambda m: cambios[m.group(1)], open(datos, encoding='utf-8').read()))
P
ok "compila el código de los parches" g++ -std=c++20 -Wall -Wextra -Wno-unused -Wno-parentheses -o "$T/ruido" "$T/ruido.cc"
"$T/ruido" > "$T/salida.txt" || true
cat "$T/salida.txt"
BIEN=$((BIEN + $(grep -c '^PASA' "$T/salida.txt"))); MAL=$((MAL + $(grep -c '^FALLA' "$T/salida.txt")))
fin
