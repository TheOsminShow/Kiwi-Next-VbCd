// Piezas simuladas para pruebas/llamadas.sh. Los ajustes tienen las mismas capas que los de Chromium: manda
// la extensión, después lo que eligió la persona y al final el valor de fábrica.
#include <iostream>
#include <map>
#include <optional>
#include <string>
#include <variant>

void dice(bool bien, const std::string& que) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }

namespace base {
struct DictValue {
  std::string mode;
  DictValue Clone() const { return *this; }
};
struct Value {
  std::variant<std::string, bool, DictValue> v;
  bool is_string() const { return std::holds_alternative<std::string>(v); }
  const std::string& GetString() const { return std::get<std::string>(v); }
};
}  // namespace base
namespace blink::mojom { enum class WebRtcIpHandlingPolicy { kDefault, kDefaultPublicAndPrivateInterfaces, kDefaultPublicInterfaceOnly, kDisableNonProxiedUdp }; }
namespace blink {
mojom::WebRtcIpHandlingPolicy ToWebRTCIPHandlingPolicy(const std::string& s) {
  if (s == "default_public_interface_only") return mojom::WebRtcIpHandlingPolicy::kDefaultPublicInterfaceOnly;
  if (s == "disable_non_proxied_udp") return mojom::WebRtcIpHandlingPolicy::kDisableNonProxiedUdp;
  return mojom::WebRtcIpHandlingPolicy::kDefault;
}
struct RendererPreferences { mojom::WebRtcIpHandlingPolicy webrtc_ip_handling_policy; };
}  // namespace blink
namespace prefs {
constexpr char kWebRTCIPHandlingPolicy[] = "webrtc.ip_handling_policy";
/* [[NOMBRE]] */
}  // namespace prefs
namespace proxy_config::prefs { constexpr char kProxy[] = "proxy"; }

struct PrefService {
  std::map<std::string, base::Value> fabrica, persona, extension;
  const base::Value* Busca(const std::map<std::string, base::Value>& m, const std::string& k) const { auto i = m.find(k); return i == m.end() ? nullptr : &i->second; }
  const base::Value& Vale(const std::string& k) const { for (auto* m : {&extension, &persona, &fabrica}) if (auto* v = Busca(*m, k)) return *v; std::cout << "FALLA  ajuste sin registrar: " << k << "\n"; std::exit(1); }
  bool GetBoolean(const std::string& k) const { return std::get<bool>(Vale(k).v); }
  const std::string& GetString(const std::string& k) const { return Vale(k).GetString(); }
  const base::DictValue& GetDict(const std::string& k) const { return std::get<base::DictValue>(Vale(k).v); }
  const base::Value* GetUserPrefValue(const std::string& k) const { return Busca(persona, k); }
  const base::Value* GetDefaultPrefValue(const std::string& k) const { return Busca(fabrica, k); }
  void RegisterBooleanPref(const std::string& k, bool v) { fabrica[k] = {v}; }
};
struct ProxyPrefs { enum ProxyMode { MODE_DIRECT, MODE_AUTO_DETECT, MODE_PAC_SCRIPT, MODE_FIXED_SERVERS, MODE_SYSTEM }; };
struct ProxyConfigDictionary {
  base::DictValue d;
  explicit ProxyConfigDictionary(base::DictValue x) : d(x) {}
  bool GetMode(ProxyPrefs::ProxyMode* out) const {
    static const std::map<std::string, ProxyPrefs::ProxyMode> m{{"direct", ProxyPrefs::MODE_DIRECT}, {"auto_detect", ProxyPrefs::MODE_AUTO_DETECT}, {"pac_script", ProxyPrefs::MODE_PAC_SCRIPT}, {"fixed_servers", ProxyPrefs::MODE_FIXED_SERVERS}, {"system", ProxyPrefs::MODE_SYSTEM}};
    auto i = m.find(d.mode); if (i == m.end()) return false; *out = i->second; return true;
  }
};
struct Profile { bool privacidad_kiwi = false; PrefService p; };
namespace helium_noise { bool IsKiwiNoiseProfileEnabled(Profile* p) { return p->privacidad_kiwi; } }

/* [[AYUDAS]] */

using Ve = blink::mojom::WebRtcIpHandlingPolicy;
Ve llamadas(Profile* profile) {
  const PrefService* pref_service = &profile->p;
  blink::RendererPreferences datos; auto* prefs = &datos;
/* [[CUERPO]] */
  return datos.webrtc_ip_handling_policy;
}

const std::string kInterruptor = "kiwi.calls.protect_with_proxy";
Profile nuevo() {
  Profile x; PrefService* registry = &x.p;
/* [[REGISTRO]] */
  (void)registry;
  x.p.fabrica["webrtc.ip_handling_policy"] = {std::string("default_public_interface_only")};
  x.p.fabrica["proxy"] = {base::DictValue{"system"}};
  return x;
}
int main() {
  const Ve kSolo = Ve::kDisableNonProxiedUdp, kFabrica = Ve::kDefaultPublicInterfaceOnly, kTodo = Ve::kDefault;
  auto proxy = [](const char* m) { return base::Value{base::DictValue{m}}; };
  auto texto = [](const char* m) { return base::Value{std::string(m)}; };
  const std::string P = "proxy", L = "webrtc.ip_handling_policy";

  Profile a = nuevo();
  dice(llamadas(&a) == kFabrica, "sin proxy, las llamadas siguen como siempre");
  a.p.persona[P] = proxy("direct"); dice(llamadas(&a) == kFabrica, "con \"sin proxy\" elegido, también");
  a.p.persona[L] = texto("default"); dice(llamadas(&a) == kTodo, "sin proxy manda lo que eligió la persona");

  for (const char* m : {"fixed_servers", "pac_script", "auto_detect", "algo_raro"}) {
    Profile b = nuevo(); b.p.persona[P] = proxy(m);
    dice(llamadas(&b) == kSolo, std::string("con un proxy de chrome://proxy (") + m + "), solo por servidores");
    Profile c = nuevo(); c.p.extension[P] = proxy(m);
    dice(llamadas(&c) == kSolo, std::string("con un proxy de una extensión (") + m + "), también");
  }
  Profile d = nuevo(); d.p.extension[P] = proxy("fixed_servers");
  d.p.persona[L] = texto("default"); dice(llamadas(&d) == kSolo, "aunque haya elegido Todo: solo el interruptor lo quita");
  d.p.extension[L] = texto("default"); dice(llamadas(&d) == kSolo, "ni otra extensión puede quitarlo");

  Profile e = nuevo(); e.p.extension[P] = proxy("fixed_servers"); e.p.extension[L] = texto("disable_non_proxied_udp"); e.p.persona[kInterruptor] = {false};
  dice(llamadas(&e) == kFabrica, "con el interruptor apagado las llamadas conectan, también con Kiwi NXT Proxy, que pide lo mismo");
  e.p.persona[L] = texto("default"); dice(llamadas(&e) == kTodo, "y vale lo elegido en \"Lo que ven las llamadas\"");
  e.p.persona[L] = texto("disable_non_proxied_udp"); dice(llamadas(&e) == kSolo, "también si eligió solo por servidores");
  e.p.persona.erase(L); e.privacidad_kiwi = true; dice(llamadas(&e) == kSolo, "Privacidad Kiwi las protege siempre");
  e.privacidad_kiwi = false; e.p.extension.erase(P); dice(llamadas(&e) == kSolo, "sin proxy, una extensión puede seguir pidiéndolo");
}
