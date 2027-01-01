// Piezas simuladas de Chromium para otra-app.sh. Lo que va en la marca "// [[...]]" es
// kiwi_external_download.cc de verdad, desde "namespace kiwi" hasta el final.
#include <cstdio>
#include <functional>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <utility>
#include <vector>
#define DCHECK_CURRENTLY_ON(x)
#define TRAFFIC_ANNOTATION_WITHOUT_PROTO(x) 0
#define DEFINE_JNI(x)
using JNIEnv = int;
struct GURL {
  std::string s;
  GURL() = default; GURL(const char* x) : s(x) {} GURL(std::string x) : s(x) {}
  bool SchemeIs(std::string_view e) const { return s.starts_with(std::string(e) + ":"); }
  bool SchemeIsHTTPOrHTTPS() const { return SchemeIs("http") || SchemeIs("https"); }
  bool SchemeIsCryptographic() const { return SchemeIs("https") || SchemeIs("wss"); }
  GURL GetWithoutRef() const { return s.substr(0, s.find('#')); }
  GURL GetAsReferrer() const { return *this; }
  const std::string& spec() const { return s; }
  bool operator<(const GURL& o) const { return s < o.s; }
};
namespace url {
constexpr char kHttpScheme[] = "http", kHttpsScheme[] = "https";
struct SchemeHostPort { std::string e; const std::string& scheme() const { return e; } };
struct Origin {
  std::string e; bool op = false;
  std::string scheme() const { return op ? "" : e; }
  SchemeHostPort GetTupleOrPrecursorTupleIfOpaque() const { return {e}; }
};
}  // namespace url
namespace ui {
using PageTransition = int;
enum { PAGE_TRANSITION_FORWARD_BACK = 1, PAGE_TRANSITION_FROM_API = 2, PAGE_TRANSITION_FROM_ADDRESS_BAR = 4 };
bool PageTransitionIsWebTriggerable(int) { return true; }
}  // namespace ui
namespace base {
template <class T> struct NoDestructor { T t; T& operator*() { return t; } };
template <class T> struct WeakPtr { T* p = nullptr; T* get() const { return p; } };
template <class T> using OnceCallback = std::function<T>;
enum class CompareCase { INSENSITIVE_ASCII };
bool EndsWith(const std::u16string& a, const std::u16string& b, CompareCase) { return a.ends_with(b); }
std::string UTF16ToUTF8(const std::u16string& x) { return std::string(x.begin(), x.end()); }
template <class F, class H> auto BindOnce(F f, H h) { return [f, h](auto&&... x) { f(h, x...); }; }
template <class F> F BindPostTaskToCurrentDefault(F f) { return f; }
namespace android { JNIEnv* AttachCurrentThread() { return nullptr; } std::function<void(bool)> ToJniCallback(JNIEnv*, std::function<void(bool)> f) { return f; } }
struct DictValue { std::string modo; DictValue Clone() const { return *this; } };
}  // namespace base
namespace net {
enum class ReferrerPolicy { X };
struct HttpRequestHeaders { static constexpr char kGetMethod[] = "GET"; };
std::u16string GetSuggestedFilename(const GURL&, const std::string&, const std::string&, const std::string& n, const std::string&, const std::string&) { return std::u16string(n.begin(), n.end()); }
struct SiteForCookies { bool IsFirstParty(const GURL&) const { return true; } };
struct IsolationInfo { enum class RequestType { kMainFrame }; RequestType request_type() const { return RequestType::kMainFrame; } SiteForCookies site_for_cookies() const { return {}; } int network_isolation_key() const { return 0; } };
struct CookieInclusion { bool IsInclude() const { return true; } };
struct Cookie { std::string Name() const { return "sesion"; } std::string Value() const { return "1"; } };
struct CookieWithAccessResult { Cookie cookie; struct { CookieInclusion status; } access_result; };
using CookieAccessResultList = std::vector<CookieWithAccessResult>;
struct CookieOptions { void set_include_httponly() {} void set_same_site_cookie_context(int) {} };
namespace cookie_util { template <class... A> int ComputeSameSiteContextForRequest(A...) { return 0; } }
struct SchemefulSite { explicit SchemefulSite(const GURL&) {} };
struct CookiePartitionKey { template <class... A> static std::optional<CookiePartitionKey> FromNetworkIsolationKey(A...) { return {}; } };
struct CookiePartitionKeyCollection { CookiePartitionKeyCollection() = default; explicit CookiePartitionKeyCollection(CookiePartitionKey) {} };
}  // namespace net
struct PrefService { base::DictValue d; const base::DictValue& GetDict(const char*) { return d; } };
namespace proxy_config::prefs { constexpr char kProxy[] = "proxy"; }
struct ProxyPrefs { enum ProxyMode { MODE_DIRECT, MODE_AUTO_DETECT, MODE_PAC_SCRIPT, MODE_FIXED_SERVERS, MODE_SYSTEM }; };
struct ProxyConfigDictionary {
  std::string m; explicit ProxyConfigDictionary(base::DictValue d) : m(d.modo) {}
  bool GetMode(ProxyPrefs::ProxyMode* o) const {
    const char* n[] = {"direct", "auto_detect", "pac_script", "fixed_servers", "system"};
    for (int i = 0; i < 5; i++) if (m == n[i]) { *o = ProxyPrefs::ProxyMode(i); return true; }
    return false;
  }
};
struct Galletas { template <class C> void GetCookieList(const GURL&, net::CookieOptions, net::CookiePartitionKeyCollection, C c) { c(net::CookieAccessResultList{{}}, net::CookieAccessResultList{}); } Galletas* GetCookieManagerForBrowserProcess() { return this; } };
struct Profile { PrefService p; bool incognito = false; Galletas g; PrefService* GetPrefs() { return &p; } bool IsOffTheRecord() { return incognito; } Galletas* GetDefaultStoragePartition() { return &g; } };
namespace download {
enum class DownloadSource { UNKNOWN, NAVIGATION, CONTEXT_MENU, TOOLBAR_MENU, EXTENSION_API, EXTENSION_INSTALLER, INTERNAL_API, OFFLINE_PAGE, RETRY, RETRY_FROM_BUBBLE };
struct SaveInfo { std::u16string suggested_name; };
struct DownloadCreateInfo {
  std::vector<GURL> url_chain; GURL referrer_url, tab_url; net::ReferrerPolicy referrer_policy{};
  std::optional<url::Origin> request_initiator; std::optional<net::IsolationInfo> isolation_info = net::IsolationInfo{};
  std::string method = "GET", mime_type = "application/zip", content_disposition; bool transient = false, has_user_gesture = true;
  std::optional<int> transition_type; DownloadSource download_source = DownloadSource::NAVIGATION; std::unique_ptr<SaveInfo> save_info;
  const GURL& url() const { return url_chain.back(); }
};
struct DownloadUrlParameters { GURL u; void set_referrer(GURL) {} void set_referrer_policy(net::ReferrerPolicy) {} void set_initiator(std::optional<url::Origin>) {} void set_suggested_name(std::u16string) {} void set_download_source(DownloadSource) {} };
}  // namespace download
int veces_aqui = 0;
namespace content {
struct DownloadManager { void DownloadUrl(std::unique_ptr<download::DownloadUrlParameters>) { veces_aqui++; } DownloadManager* GetDownloadManager() { return this; } };
struct WebContents { DownloadManager d; struct { std::string ua_string_override; } u; auto GetUserAgentOverride() { return u; } base::WeakPtr<WebContents> GetWeakPtr() { return {this}; } DownloadManager* GetBrowserContext() { return &d; } };
struct DownloadRequestUtils { static std::unique_ptr<download::DownloadUrlParameters> CreateDownloadForWebContentsMainFrame(WebContents*, GURL u, int) { return std::make_unique<download::DownloadUrlParameters>(u); } };
}  // namespace content
struct DownloadController { static void CloseTabIfEmpty(content::WebContents*, void*) {} };
namespace embedder_support { std::string GetUserAgent() { return "UA"; } }
// Java: canSend y send reciben si hay proxy. Las versiones viejas del parche no lo mandan.
bool con_cookies = false, acepta = true; std::string ultimo_proxy, ultima_cookie; int enviados = 0; std::function<void(bool)> responder;
std::string proxy_de() { return "no lo dice"; }
std::string proxy_de(bool b) { return b ? "si" : "no"; }
template <class... P> bool Java_KiwiExternalDownload_canSend(JNIEnv*, std::string, std::string, P... p) { ultimo_proxy = proxy_de(p...); return acepta; }
bool Java_KiwiExternalDownload_sendsCookies(JNIEnv*) { return con_cookies; }
void Java_KiwiExternalDownload_send(JNIEnv*, std::string, std::string, std::string, std::string, std::string c, std::u16string, std::function<void(bool)> f) { enviados++; ultima_cookie = c; ultimo_proxy = "no lo dice"; responder = f; }
void Java_KiwiExternalDownload_send(JNIEnv*, std::string, std::string, std::string, std::string, std::string c, std::u16string, bool p, std::function<void(bool)> f) { enviados++; ultima_cookie = c; ultimo_proxy += p ? "+si" : "+no"; responder = f; }
// [[CODIGO]]

int main() {
  auto ok = [](bool b, std::string q) { printf("%s %s\n", b ? "PASA " : "FALLA", q.c_str()); };
  Profile perfil; perfil.p.d.modo = "system"; content::WebContents pestana;
  using Info = download::DownloadCreateInfo; using Origen = std::optional<url::Origin>;
  auto info = [](std::vector<GURL> cadena, Origen quien, GURL tab = "https://pagina/") { Info i; i.url_chain = cadena; i.request_initiator = quien; i.tab_url = tab; return i; };
  auto sale = [&](const Info& i) { return kiwi::MaybeSendDownloadToOtherApp(&perfil, i, "", &pestana); };
  const url::Origin segura{"https"}, sin{"http"}, caja{"https", true}, caja_sin{"http", true};
  const GURL f = "https://a/f.apk", h = "http://a/f.apk";

  ok(sale(info({f}, segura)), "https pedido por una pagina https: va a la app");
  ok(sale(info({f}, {})), "https escrito en la barra: va a la app");
  ok(sale(info({"https://b/r", f}, segura)), "https con salto https: va a la app");
  ok(sale(info({f}, caja)), "https pedido por un marco aislado de una pagina https: va a la app");
  ok(!sale(info({h}, segura)), "http pedido por una pagina https: se queda");
  ok(!sale(info({h}, caja)), "http pedido por un marco aislado: se queda");
  ok(!sale(info({h}, {})), "http sin saber quien lo pide: se queda");
  ok(!sale(info({h}, sin, "http://pagina/")), "http pedido por una pagina http: se queda");
  ok(!sale(info({"http://b/r", f}, segura)), "https que paso por un salto http: se queda");
  ok(!sale(info({f}, sin)), "https pedido por una pagina http: se queda");
  ok(!sale(info({f}, caja_sin)), "https pedido por un marco aislado de una pagina http: se queda");
  ok(!sale(info({f}, {}, "http://pagina/")), "https desde una pestana http, sin saber quien lo pide: se queda");
  for (auto origen : {download::DownloadSource::CONTEXT_MENU, download::DownloadSource::TOOLBAR_MENU}) { auto i = info({h}, {}); i.download_source = origen; ok(!sale(i), "http desde un menu: se queda"); }

  for (auto [modo, hay] : std::vector<std::pair<std::string, std::string>>{{"system", "no"}, {"direct", "no"}, {"fixed_servers", "si"}, {"pac_script", "si"}, {"auto_detect", "si"}, {"", "si"}, {"raro", "si"}}) {
    perfil.p.d.modo = modo; sale(info({f}, segura));
    ok(ultimo_proxy == hay + "+" + hay, "proxy en modo '" + modo + "', se lo dice a la pantalla las 2 veces: " + ultimo_proxy);
  }
  con_cookies = true; sale(info({f}, segura)); ok(ultima_cookie == "sesion=1" && ultimo_proxy == "si+si", "con cookies tambien dice que hay proxy: " + ultimo_proxy);
  // Si la persona elige bajarlo aqui, la descarga que empieza de nuevo no vuelve a salir.
  veces_aqui = 0; responder(true); int antes = enviados; auto otra = info({f}, segura); otra.download_source = download::DownloadSource::CONTEXT_MENU;
  ok(veces_aqui == 1 && !sale(otra) && enviados == antes, "'Descargar aqui' la baja aqui una sola vez");
  ok(sale(otra), "y la siguiente vuelve a preguntar");
  perfil.incognito = true; ok(!sale(info({f}, segura)), "incognito: se queda"); perfil.incognito = false;
  auto sola = info({f}, segura); sola.has_user_gesture = false; ok(!sale(sola), "una pagina que baja sola: se queda");
}
