// Piezas simuladas para pruebas/interfaz.sh: la red del perfil y el permiso de pantalla completa.
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <utility>

void dice(bool bien, const std::string& que) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }

// ---- La red ----
struct JNIEnv {};
struct Java { std::string* recibe; };
using jobject = Java*;
namespace base {
using TimeDelta = int;
constexpr int Seconds(int s) { return s; }
template <class F, class... A> auto BindOnce(F f, A&&... a) {
  auto t = std::make_shared<std::tuple<std::decay_t<A>...>>(std::forward<A>(a)...);
  return [f, t](auto&&... r) { std::apply([&](auto&... x) { f(std::move(x)..., std::forward<decltype(r)>(r)...); }, *t); };
}
struct Value { int v = 0; };
namespace android {
template <class T> using JavaRef = T;
template <class T> using ScopedJavaGlobalRef = T;
void RunStringCallbackAndroid(jobject c, const std::string& s) { *c->recibe = "[" + s + "]"; }
}  // namespace android
}  // namespace base
using GURL = std::string;
namespace net {
struct NetworkTrafficAnnotationTag {};
constexpr NetworkTrafficAnnotationTag DefineNetworkTrafficAnnotation(const char*, const char*) { return {}; }
constexpr int LOAD_DISABLE_CACHE = 2;
struct HttpRequestHeaders {
  static constexpr char kAccept[] = "Accept";
  std::map<std::string, std::string> h;
  void SetHeader(const char* k, const char* v) { h[k] = v; }
};
}  // namespace net
namespace network {
namespace mojom { enum class CredentialsMode { kInclude, kOmit }; }
struct ResourceRequest {
  GURL url; int load_flags = 0; net::HttpRequestHeaders headers;
  mojom::CredentialsMode credentials_mode = mojom::CredentialsMode::kInclude;
};
struct Red { std::string nombre; bool proxy_caido = false; };
std::string salio_por; std::unique_ptr<ResourceRequest> pedido;
struct SimpleURLLoader {
  static constexpr size_t kMaxBoundedStringDownloadSize = 5 << 20;
  std::unique_ptr<ResourceRequest> r;
  static std::unique_ptr<SimpleURLLoader> Create(std::unique_ptr<ResourceRequest> r, net::NetworkTrafficAnnotationTag) {
    auto l = std::make_unique<SimpleURLLoader>(); l->r = std::move(r); return l;
  }
  void SetTimeoutDuration(int) {}
  template <class F> void DownloadToString(Red* red, F f, size_t) {
    salio_por = red->nombre; pedido = std::move(r);
    f(red->proxy_caido ? std::optional<std::string>() : std::optional<std::string>("lista"));
  }
};
}  // namespace network
struct Particion { std::shared_ptr<network::Red> red; std::shared_ptr<network::Red> GetURLLoaderFactoryForBrowserProcess() { return red; } };
struct Profile {
  Particion p; Profile* normal = nullptr;
  Profile* GetOriginalProfile() { return normal ? normal : this; }
  Particion* GetDefaultStoragePartition() { return &p; }
};
struct ProfileManager { static inline Profile* actual = nullptr; static Profile* GetLastUsedProfileIfLoaded() { return actual; } };
#define DEFINE_JNI(x)
/* [[RED]] */
void red() {
#if HAY_RED
  JNIEnv env; std::string recibe; Java c{&recibe};
  Profile normal{{std::make_shared<network::Red>(network::Red{"con el proxy"})}};
  auto pide = [&](Profile* p) { ProfileManager::actual = p; recibe = network::salio_por = ""; JNI_KiwiUpdateChecker_Download(&env, "https://api.example/", &c); };
  pide(&normal);
  dice(network::salio_por == "con el proxy" && recibe == "[lista]", "la consulta sale por la red del navegador y trae la lista");
  dice(network::pedido->credentials_mode == network::mojom::CredentialsMode::kOmit, "sin cookies");
  dice(!network::pedido->headers.h.contains("User-Agent"), "y sin una marca que diga que es Kiwi NXT");
  Profile incognito{{std::make_shared<network::Red>(network::Red{"incógnito"})}, &normal};
  pide(&incognito);
  dice(network::salio_por == "con el proxy", "desde Incógnito usa la red de las pestañas normales");
  normal.p.red->proxy_caido = true; pide(&normal);
  dice(recibe == "[]", "con el proxy caído avisa que no pudo");
  pide(nullptr);
  dice(recibe == "[]" && network::salio_por.empty(), "sin perfil todavía, no pregunta por otro lado");
#else
  dice(false, "la consulta sale por la red del navegador");
#endif
}

// ---- El permiso de pantalla completa ----
namespace mojom::blink { enum class DelegatedCapability { kFullscreenRequest }; }
struct LocalDOMWindow {
  bool permiso = false, tocada = false;
  void ActivateDelegatedCapability(mojom::blink::DelegatedCapability) { permiso = true; }
  bool ConsumeFullscreenRequestToken() { return std::exchange(permiso, false); }
};
struct LocalFrame { LocalDOMWindow* w; LocalDOMWindow* DomWindow() { return w; } };
using String = std::string;
struct LocalFrameMojoHandler {
  struct JavaScriptExecuteRequestToEnterFullscreenCallback { std::function<void(base::Value)> f; void Run(base::Value v) { f(v); } };
  LocalFrame* frame_; std::function<void()> script; int mundo = 0;
  void JavaScriptExecuteRequestInIsolatedWorld(const String&, bool, int32_t world_id, JavaScriptExecuteRequestToEnterFullscreenCallback c) { mundo = world_id; script(); c.Run({1}); }
  void JavaScriptExecuteRequestToEnterFullscreen(const String& javascript, int32_t world_id, JavaScriptExecuteRequestToEnterFullscreenCallback callback);
};
/* [[PANTALLA]] */
void pantalla() {
#if HAY_PANTALLA
  LocalDOMWindow w; LocalFrame f{&w}; bool pudo = false, tocada = false; int respuestas = 0;
  LocalFrameMojoHandler m{&f, {}};
  auto corre = [&](std::function<void()> s) { m.script = s; m.JavaScriptExecuteRequestToEnterFullscreen("", 7, {[&](base::Value) { respuestas++; }}); };
  corre([&] { tocada = w.tocada; pudo = w.ConsumeFullscreenRequestToken(); });
  dice(pudo && m.mundo == 7, "el reproductor puede dejar el video solo en la pantalla");
  dice(!tocada && !w.tocada, "y la página no cree que la tocaron");
  corre([] {});
  dice(!w.permiso, "si no hizo falta, o la página lo impidió, no le queda el permiso");
  corre([&] { f.w = nullptr; });
  dice(!w.permiso, "ni si la página se va a la mitad");
  corre([] {});
  dice(respuestas == 4, "sin página contesta igual, sin cerrarse");
#else
  dice(false, "el reproductor tiene un permiso que solo sirve para la pantalla completa");
#endif
}
int main() { red(); pantalla(); }
