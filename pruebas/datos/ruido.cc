// Piezas simuladas para pruebas/ruido.sh. Las vistas de una pestaña son las que recorre
// RenderFrameHostManager::ExecutePageBroadcastMethod() en Chromium 159: los sustitutos, la que está
// por entrar y la actual. Una página guardada para el botón Atrás no está entre ellas.
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <vector>

void dice(bool bien, const std::string& que) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }

// ---- El ruido de cada sitio ----
using HeliumNoiseTokenMap = std::map<int, std::string>;
namespace blink { using HeliumNoiseTokenMap = ::HeliumNoiseTokenMap; }
enum class CommitReason { kRegular, kInitialization, kJavascriptUrl };
struct Page {
  void SetHeliumNoiseTokens(const HeliumNoiseTokenMap& noise_tokens) { noise_tokens_ = noise_tokens; }
/* [[PAGINA]] */
  const HeliumNoiseTokenMap& GetHeliumNoiseTokens() const { return noise_tokens_; }
  HeliumNoiseTokenMap noise_tokens_;
/* [[ESPERA]] */
};
struct Aviso {
  Page* page_;
  explicit operator bool() const { return true; }
  const Aviso* operator->() const { return this; }
  void UpdateHeliumNoiseTokens(const HeliumNoiseTokenMap& flat_map_tokens/* [[FIRMA]] */) const {
/* [[VISTA]] */
  }
};
struct RenderViewHostImpl {
  Page page;
  Aviso aviso{&page};
  const Aviso& GetAssociatedPageBroadcast() { return aviso; }
};
struct Ventana {
  HeliumNoiseTokenMap suyo;
  void SetHeliumNoiseTokens(const HeliumNoiseTokenMap& t) { suyo = t; }
};
struct Marco {
  Page* pagina; bool principal; Ventana ventana;
  bool IsMainFrame() const { return principal; }
  Page* GetPage() { return pagina; }
  Ventana* DomWindow() { return &ventana; }
};
// Un documento nuevo en esa vista. Devuelve el ruido que le tocó.
std::string documento(RenderViewHostImpl& vista, bool principal, CommitReason commit_reason_ = CommitReason::kRegular) {
  Marco marco{&vista.page, principal, {}}; Marco* frame_ = &marco;
/* [[DOCUMENTO]] */
  return marco.ventana.suyo.empty() ? "sin ruido" : marco.ventana.suyo.at(0);
}
struct PageImpl { HeliumNoiseTokenMap t; const HeliumNoiseTokenMap& noise_tokens() const { return t; } };
struct NavigationRequest {
  HeliumNoiseTokenMap t; bool propia = false, activacion = false;
  const HeliumNoiseTokenMap& noise_tokens() { return t; }
  bool is_synchronous_renderer_commit() const { return propia; }
  bool IsPageActivation() const { return activacion; }
};
struct RenderFrameHostManager;
struct FrameTreeNode { RenderFrameHostManager* m; RenderFrameHostManager* render_manager() { return m; } };
struct FrameTree { FrameTreeNode* n; FrameTreeNode* root() { return n; } };
struct RenderFrameHostImpl {
  RenderViewHostImpl* vista; FrameTree* arbol; PageImpl pagina;
  RenderViewHostImpl* render_view_host() const { return vista; }
  FrameTree* frame_tree() { return arbol; }
  bool is_main_frame() const { return true; }
  PageImpl& GetPage() { return pagina; }
  void CommitNavigation(NavigationRequest* navigation_request);
  void DidCommit(NavigationRequest* navigation_request, bool is_same_document_navigation, std::function<void()> entra);
};
struct RenderFrameHostManager {
  RenderFrameHostImpl* actual = nullptr; RenderFrameHostImpl* entrante = nullptr;
  std::vector<RenderViewHostImpl*> sustitutos;
  RenderFrameHostImpl* speculative_frame_host() const { return entrante; }
  void ExecutePageBroadcastMethod(const std::function<void(RenderViewHostImpl*)>& f) {
    for (auto* v : sustitutos) f(v);
    if (entrante) f(entrante->vista);
    f(actual->vista);
  }
};
void RenderFrameHostImpl::CommitNavigation(NavigationRequest* navigation_request) {
  const blink::HeliumNoiseTokenMap& noise_tokens = navigation_request->noise_tokens();
/* [[ANTES]] */
}
void RenderFrameHostImpl::DidCommit(NavigationRequest* navigation_request, bool is_same_document_navigation, std::function<void()> entra) {
  if (!is_same_document_navigation && !navigation_request->is_synchronous_renderer_commit()) pagina.t = navigation_request->t;
  FrameTreeNode* frame_tree_node = arbol->root();
/* [[ES_NUEVA]] */
  entra();
/* [[DESPUES]] */
}
struct Pestana {
  RenderFrameHostManager m; FrameTreeNode nodo{&m}; FrameTree arbol{&nodo};
  RenderFrameHostImpl marco(RenderViewHostImpl& v) { return {&v, &arbol, {}}; }
};
HeliumNoiseTokenMap de(const char* sitio) { return {{0, sitio}}; }

void navegar(bool misma_vista, bool destino_sin_ruido) {
  std::string donde = misma_vista ? " (comparten vista)" : "";
  if (destino_sin_ruido) donde += " (destino sin ruido)";
  RenderViewHostImpl va, vb, marcos; RenderViewHostImpl& destino = misma_vista ? va : vb;
  va.page.SetHeliumNoiseTokens(de("A")); marcos.page.SetHeliumNoiseTokens(de("A"));
  Pestana p; auto a = p.marco(va), b = p.marco(destino);
  p.m.actual = &a; p.m.entrante = &b; p.m.sustitutos = {&marcos};
  NavigationRequest r{destino_sin_ruido ? HeliumNoiseTokenMap{} : de("B")};
  std::string espera = destino_sin_ruido ? "sin ruido" : "B";
  b.CommitNavigation(&r);
  dice(documento(va, false) == "A", "la página que dejas sigue con su ruido mientras entra la otra" + donde);
  dice(documento(marcos, false) == "A", "y sus marcos de otros sitios también" + donde);
  dice(documento(va, true, CommitReason::kJavascriptUrl) == "A", "ni con un documento hecho por ella misma" + donde);
  std::string nueva = documento(destino, true);
  dice(nueva == espera, "la página nueva entra con el ruido de su sitio" + donde);
  b.DidCommit(&r, false, [&] { p.m.actual = &b; p.m.entrante = nullptr; });
  dice(documento(destino, false) == espera, "los marcos de la página nueva también" + donde);
  dice(documento(marcos, false) == espera, "y los que están en otra vista, desde que entró" + donde);
  // Con una vista para cada una, la vieja puede quedar guardada para el botón Atrás.
  if (!misma_vista) dice(documento(va, false) == "A", "al volver con Atrás, la página vieja conserva su ruido" + donde);
}
void ruido() {
  for (bool misma : {false, true}) for (bool sin : {false, true}) navegar(misma, sin);
  // Mientras B avisa que entró, ya viene C. Su ruido no se debe perder.
  RenderViewHostImpl vb, vc; Pestana p; auto b = p.marco(vb), c = p.marco(vc);
  NavigationRequest rb{de("B")}, rc{de("C")};
  p.m.actual = &b; b.CommitNavigation(&rb); documento(vb, true);
  p.m.entrante = &c; p.m.sustitutos = {&vc}; c.CommitNavigation(&rc);
  b.DidCommit(&rb, false, [] {});
  dice(documento(vb, false) == "B", "con otra página en camino, la actual sigue con el suyo");
  dice(documento(vc, true) == "C", "y la que viene no pierde el suyo");
  // Lo que no trae ruido nuevo no toca el de nadie.
  for (int caso = 0; caso < 3; caso++) {
    RenderViewHostImpl v, otra; v.page.SetHeliumNoiseTokens(de("A")); otra.page.SetHeliumNoiseTokens(de("A"));
    Pestana q; auto a = q.marco(v); a.pagina.t = de("A"); q.m.actual = &a; q.m.sustitutos = {&otra};
    NavigationRequest r{{}, caso == 1, caso == 2}; a.DidCommit(&r, caso == 0, [] {});
    dice(documento(otra, false) == "A" && documento(v, false) == "A", std::string("no cambia nada: ") + (caso == 0 ? "ir a otra parte de la misma página" : caso == 1 ? "la página vacía de una ventana nueva" : "volver a una página guardada"));
  }
}

// ---- Las llamadas (WebRTC) ----
enum class ContentSettingsType { DEFAULT, HELIUM_NOISE, GEOLOCATION };
struct ContentSettingsTypeSet {
  ContentSettingsType t;
  bool Contains(ContentSettingsType x) const { return t == ContentSettingsType::DEFAULT || t == x; }
};
struct PrefWatcher;
struct HostContentSettingsMap { std::set<PrefWatcher*> oyen; };
struct Profile { bool ruido = true, privacidad = true; HostContentSettingsMap ajustes; };
struct HostContentSettingsMapFactory { static HostContentSettingsMap* GetForProfile(Profile* p) { return &p->ajustes; } };
struct RendererPreferences { bool webrtc_ip_handling_policy = false; };  // true: solo por servidores.
namespace renderer_preferences_util {
void UpdateFromSystemSettings(RendererPreferences* r, Profile* p) { r->webrtc_ip_handling_policy = p->ruido && p->privacidad; }
}
struct WebContents {
  RendererPreferences prefs; bool pagina = false; std::vector<bool> guardadas; int avisos = 0;
  RendererPreferences* GetMutableRendererPrefs() { return &prefs; }
  void SyncRendererPrefs() { pagina = prefs.webrtc_ip_handling_policy; avisos++; }
  WebContents& GetController() { return *this; }
  WebContents& GetBackForwardCache() { return *this; }
  void Flush() { guardadas.clear(); }
};
struct PrefsTabHelper {
  Profile* profile_; WebContents w;
  WebContents& GetWebContents() { return w; }
  explicit PrefsTabHelper(Profile* p) : profile_(p) { renderer_preferences_util::UpdateFromSystemSettings(&w.prefs, p); w.pagina = w.prefs.webrtc_ip_handling_policy; }
  void UpdateRendererPreferences() {
    RendererPreferences* prefs = GetWebContents().GetMutableRendererPrefs();
/* [[PESTANA]] */
  }
};
struct PrefWatcher {
  struct Observacion { PrefWatcher* yo; void Observe(HostContentSettingsMap* m) { m->oyen.insert(yo); } } content_settings_observation_{this};
  Profile* profile_; std::set<PrefsTabHelper*> tab_helpers_;
  explicit PrefWatcher(Profile* p) : profile_(p) {
/* [[VIGILA]] */
  }
  void UpdateRendererPreferences() { for (auto* h : tab_helpers_) h->UpdateRendererPreferences(); }
  void OnContentSettingChanged(ContentSettingsTypeSet content_type_set) {
/* [[CAMBIO]] */
  }
};
void llamadas() {
  using T = ContentSettingsType;
  Profile p; PrefWatcher vigia(&p);
  auto cambia = [&](T t) { for (auto* v : p.ajustes.oyen) v->OnContentSettingChanged({t}); };
  p.ruido = false; PrefsTabHelper t(&p); vigia.tab_helpers_ = {&t};
  dice(!t.w.pagina, "con el ruido apagado, la pestaña usa la regla normal");
  t.w.guardadas = {false};
  p.ruido = true; cambia(T::HELIUM_NOISE);
  dice(t.w.pagina, "al encender el ruido, la pestaña abierta pasa a solo servidores");
  dice(t.w.guardadas.empty(), "y no queda guardada una página con la regla vieja para el botón Atrás");
  t.w.guardadas = {true}; int antes = t.w.avisos;
  cambia(T::GEOLOCATION);
  dice(t.w.avisos == antes, "otro permiso no molesta a las pestañas");
  cambia(T::HELIUM_NOISE);
  dice(t.w.guardadas.size() == 1, "si la regla no cambia (una excepción de un sitio), las guardadas se quedan");
  p.ruido = false; cambia(T::HELIUM_NOISE);
  dice(!t.w.pagina, "al apagarlo, vuelve a la regla normal");
  p.ruido = true; cambia(T::DEFAULT);
  dice(t.w.pagina, "también cuando se restablecen todos los permisos");
  p.privacidad = false; t.w.guardadas = {true}; vigia.UpdateRendererPreferences();
  dice(!t.w.pagina && t.w.guardadas.empty(), "cambiar de perfil también llega a las pestañas y a las guardadas");
}
int main() { ruido(); llamadas(); }
