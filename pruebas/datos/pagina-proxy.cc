// Piezas simuladas de Chromium para pagina-proxy.sh. Las funciones de las marcas "// [[...]]" son
// las de verdad: el script las saca del Chromium de config.env, ya con los parches.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <functional>
#include <map>
#include <memory>
#include <optional>
#include <ranges>
#include <set>
#include <stdexcept>
#include <string>
#include <string_view>
#include <tuple>
#include <utility>
#include <variant>
#include <vector>

#define BUILDFLAG(x) x
#define ENABLE_BRACKETED_PROXY_URIS 1
#define ENABLE_QUIC_PROXY_SUPPORT 0
struct Nada { template <class T> Nada& operator<<(const T&) { return *this; } };
[[noreturn]] inline void Cierre(const char* que) { throw std::runtime_error(que); }
// En el navegador, un CHECK que falla lo cierra.
#define CHECK(c) if (!(c)) Cierre("CHECK: " #c); Nada()
#define DCHECK(c) CHECK(c)
#define DCHECK_EQ(a, b) CHECK((a) == (b))
#define DCHECK_CURRENTLY_ON(x)
#define NOTREACHED() Cierre("NOTREACHED")
#define LOG(x) Nada()

namespace base {
enum TrimPositions { TRIM_ALL };
enum WhitespaceHandling { KEEP_WHITESPACE, TRIM_WHITESPACE };
enum SplitResult { SPLIT_WANT_ALL, SPLIT_WANT_NONEMPTY };
inline std::string_view Recortar(std::string_view s, std::string_view que) {
  auto i = s.find_first_not_of(que);
  return i == s.npos ? s.substr(0, 0) : s.substr(i, s.find_last_not_of(que) - i + 1);
}
inline std::string_view TrimWhitespaceASCII(std::string_view s, TrimPositions) { return Recortar(s, " \t\r\n\f\v"); }
inline std::vector<std::string_view> SplitStringPiece(std::string_view s, std::string_view sep, WhitespaceHandling w, SplitResult r) {
  std::vector<std::string_view> v;
  for (size_t i = 0; i <= s.size();) {
    size_t f = std::min(s.find_first_of(sep, i), s.size());
    auto p = s.substr(i, f - i);
    if (w == TRIM_WHITESPACE) p = TrimWhitespaceASCII(p, TRIM_ALL);
    if (r == SPLIT_WANT_ALL || !p.empty()) v.push_back(p);
    i = f + 1;
  }
  return v;
}
inline bool EqualsCaseInsensitiveASCII(std::string_view a, std::string_view b) {
  return std::equal(a.begin(), a.end(), b.begin(), b.end(), [](char x, char y) { return tolower(x) == tolower(y); });
}
inline std::string NumberToString(int n) { return std::to_string(n); }
inline std::string StrCat(std::initializer_list<std::string_view> l) { std::string r; for (auto s : l) r += s; return r; }
inline std::string ToLowerASCII(std::string s) { std::transform(s.begin(), s.end(), s.begin(), tolower); return s; }
template <class... A> void StringAppendF(std::string* s, const char* f, A... a) { char b[300]; snprintf(b, sizeof b, f, a...); *s += b; }
// "*" vale por cualquier cosa y "?" por una letra o ninguna.
inline bool MatchPattern(std::string_view s, std::string_view p) {
  if (p.empty()) return s.empty();
  if (p[0] == '*') return MatchPattern(s, p.substr(1)) || (!s.empty() && MatchPattern(s.substr(1), p));
  if (p[0] == '?' && MatchPattern(s, p.substr(1))) return true;
  return !s.empty() && (p[0] == '?' || p[0] == s[0]) && MatchPattern(s.substr(1), p.substr(1));
}
class StringViewTokenizer {
 public:
  StringViewTokenizer(std::string_view s, std::string_view sep) : s_(s), sep_(sep) {}
  StringViewTokenizer(const char* a, const char* b, std::string_view sep) : s_(a, b - a), sep_(sep) {}
  bool GetNext() {
    size_t i = s_.find_first_not_of(sep_, pos_);
    if (i == s_.npos) return false;
    pos_ = std::min(s_.find_first_of(sep_, i), s_.size());
    t_ = s_.substr(i, pos_ - i);
    return true;
  }
  std::string_view token() const { return t_; }
  std::string_view token_piece() const { return t_; }
  const char* token_begin() const { return t_.data(); }
  const char* token_end() const { return t_.data() + t_.size(); }
 private:
  std::string_view s_; std::string sep_; std::string_view t_; size_t pos_ = 0;
};
using StringTokenizer = StringViewTokenizer;

class Value;
struct DictValue {
  std::map<std::string, std::shared_ptr<Value>> m;
  void Set(std::string_view k, Value v);
  void SetByDottedPath(std::string_view k, Value v);
  const Value* Find(std::string_view k) const { auto i = m.find(std::string(k)); return i == m.end() ? nullptr : i->second.get(); }
  const std::string* FindString(std::string_view k) const;
  std::optional<bool> FindBool(std::string_view k) const;
  const DictValue* FindDict(std::string_view k) const;
  DictValue Clone() const { return *this; }
};
class Value {
 public:
  template <class T> explicit Value(T x) { if constexpr (std::is_same_v<T, const char*>) v = std::string(x); else v = x; }
  bool is_string() const { return v.index() == 1; }
  bool is_bool() const { return v.index() == 0; }
  bool is_dict() const { return v.index() == 2; }
  const std::string& GetString() const { return std::get<1>(v); }
  bool GetBool() const { return std::get<0>(v); }
  const DictValue& GetDict() const { return std::get<2>(v); }
  std::variant<bool, std::string, DictValue> v;
};
inline void DictValue::Set(std::string_view k, Value x) { m[std::string(k)] = std::make_shared<Value>(x); }
inline void DictValue::SetByDottedPath(std::string_view k, Value x) { Set(k, x); }
inline const std::string* DictValue::FindString(std::string_view k) const { auto* x = Find(k); return x && x->is_string() ? &x->GetString() : nullptr; }
inline std::optional<bool> DictValue::FindBool(std::string_view k) const { auto* x = Find(k); return x && x->is_bool() ? std::optional(x->GetBool()) : std::nullopt; }
inline const DictValue* DictValue::FindDict(std::string_view k) const { auto* x = Find(k); return x && x->is_dict() ? &x->GetDict() : nullptr; }
using ListValue = std::vector<Value>;
}  // namespace base

namespace url {
struct Component { int begin = 0, len = -1; Component() = default; Component(size_t b, size_t l) : begin(b), len(l) {}
  bool is_valid() const { return len >= 0; } bool is_empty() const { return len <= 0; } bool is_nonempty() const { return len > 0; } };
enum class ParserMode { kSpecialURL };
// usuario:contrasena@nombre:puerto
inline void ParseAuthority(std::string_view s, Component, ParserMode, Component* u, Component* p, Component* h, Component* port) {
  size_t a = s.rfind('@'), i = 0;
  if (a != s.npos) { *u = Component(0, a); *p = Component(); i = a + 1; }
  size_t c = s.rfind(':');
  if (c != s.npos && (c < i || s.substr(c).find(']') != s.npos)) c = s.npos;
  *h = Component(i, (c == s.npos ? s.size() : c) - i);
  if (c != s.npos) *port = Component(c + 1, s.size() - c - 1);
}
}  // namespace url

class GURL {
 public:
  GURL() = default;
  explicit GURL(std::string_view s) : s_(base::TrimWhitespaceASCII(s, base::TRIM_ALL)) {
    size_t c = s_.find(':');
    e_ = s_.substr(0, c == s_.npos ? 0 : c);
    std::transform(e_.begin(), e_.end(), e_.begin(), tolower);
    bool red = e_ == "http" || e_ == "https";
    v_ = !e_.empty() && isalpha(e_[0]) && e_.find_first_not_of("abcdefghijklmnopqrstuvwxyz0123456789+-.") == e_.npos &&
         (!red || s_.find_first_not_of('/', c + 1) != s_.npos);
  }
  bool is_valid() const { return v_; }
  bool SchemeIsHTTPOrHTTPS() const { return v_ && (e_ == "http" || e_ == "https"); }
  bool SchemeIs(std::string_view e) const { return v_ && e_ == e; }
  const std::string& spec() const { return s_; }
  const std::string& GetScheme() const { return e_; }
  bool IsStandard() const { return v_ && std::set<std::string>{"http", "https", "ws", "wss", "ftp", "file"}.contains(e_); }
  // Solo para direcciones sencillas, como https://nombre:puerto/ruta.
  std::string GetHost() const { auto r = s_.substr(s_.find("//") + 2); r = r.substr(0, r.find('/')); return base::ToLowerASCII(r.substr(0, r[0] == '[' ? r.find(']') + 1 : r.find(':'))); }
  int EffectiveIntPort() const { auto r = s_.substr(s_.find("//") + 2); r = r.substr(0, r.find('/')); auto c = r.rfind(':'); return c == r.npos || r.back() == ']' ? (e_ == "http" ? 80 : 443) : std::stoi(r.substr(c + 1)); }
 private:
  std::string s_, e_; bool v_ = false;
};

namespace net {
struct HttpUtil {
  static bool IsLWS(char c) { return c == ' ' || c == '\t'; }
  static std::string_view TrimLWS(std::string_view s) { return base::Recortar(s, " \t"); }
};
class ProxyServer {
 public:
  enum Scheme { SCHEME_INVALID, SCHEME_HTTP, SCHEME_SOCKS4, SCHEME_SOCKS5, SCHEME_HTTPS, SCHEME_QUIC };
  ProxyServer() = default;
  static ProxyServer FromSchemeHostAndPort(Scheme e, std::string_view h, std::string_view p) {
    h = base::TrimWhitespaceASCII(h, base::TRIM_ALL);
    bool v6 = h.size() > 2 && h.front() == '[' && h.back() == ']';
    std::string bien = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-_,=";
    if (h.empty() || (v6 ? h.substr(1, h.size() - 2).find_first_not_of("0123456789abcdefABCDEF:.") : h.find_first_not_of(bien)) != h.npos) return {};
    if (p.find_first_not_of("0123456789") != p.npos || p.size() > 5) return {};
    int n = p.empty() ? (e == SCHEME_HTTP ? 80 : e == SCHEME_HTTPS ? 443 : 1080) : std::stoi(std::string(p));
    if (n > 65535) return {};
    ProxyServer s; s.e_ = e; s.h_ = std::string(h); s.p_ = n; return s;
  }
  bool is_valid() const { return e_ != SCHEME_INVALID; }
  Scheme scheme() const { return e_; }
  bool is_http() const { return e_ == SCHEME_HTTP; }
  bool is_https() const { return e_ == SCHEME_HTTPS; }
  bool is_quic() const { return e_ == SCHEME_QUIC; }
  std::string GetHost() const { return h_; }
  uint16_t GetPort() const { return p_; }
 private:
  Scheme e_ = SCHEME_INVALID; std::string h_; uint16_t p_ = 0;
};
bool ShouldAllowQuicForAllChains() { return false; }
class ProxyChain {
 public:
  ProxyChain() = default;
  explicit ProxyChain(ProxyServer s) : ProxyChain(std::vector<ProxyServer>{s}) {}
  explicit ProxyChain(std::vector<ProxyServer> l) : proxy_server_list_(l) { if (!IsValidInternal()) proxy_server_list_.reset(); }
  static ProxyChain Direct() { return ProxyChain(std::vector<ProxyServer>{}); }
  bool IsValid() const { return proxy_server_list_.has_value(); }
  size_t length() const { return IsValid() ? proxy_server_list_->size() : 0; }
  bool is_direct() const { return IsValid() && length() == 0; }
  bool is_single_proxy() const { return length() == 1; }
  bool is_multi_proxy() const { return length() > 1; }
  const std::vector<ProxyServer>& proxy_servers() const { return *proxy_server_list_; }
  const ProxyServer& GetProxyServer(size_t i) const { return proxy_server_list_->at(i); }
  const ProxyServer& First() const { return proxy_server_list_->at(0); }
 private:
  bool IsValidInternal() const;
  std::optional<std::vector<ProxyServer>> proxy_server_list_;
};
// [[net/base/proxy_chain.cc]]
std::string ProxyServerToProxyUri(const ProxyServer&);
ProxyChain MultiProxyUrisToProxyChain(std::string_view, ProxyServer::Scheme, bool = false);
ProxyServer PacResultElementToProxyServer(std::string_view);
ProxyChain ProxyUriToProxyChain(std::string_view, ProxyServer::Scheme, bool = false);
ProxyServer ProxyUriToProxyServer(std::string_view, ProxyServer::Scheme, bool = false);
ProxyServer ProxySchemeHostAndPortToProxyServer(ProxyServer::Scheme, std::string_view);
ProxyServer::Scheme GetSchemeFromUriScheme(std::string_view, bool = false);
// [[net/base/proxy_string_util.cc]]
class ProxyList {
 public:
  void Clear() { proxy_chains_.clear(); }
  bool IsEmpty() const { return proxy_chains_.empty(); }
  void AddProxyChain(ProxyChain);
  void SetFromPacString(const std::string&);
  std::string ToPacString() const;
  const std::vector<ProxyChain>& AllChains() const { return proxy_chains_; }
 private:
  std::vector<ProxyChain> proxy_chains_;
};
// [[net/proxy_resolution/proxy_list.cc]]
// Las reglas de los sitios que no usan el proxy. Las direcciones IP van simuladas.
enum class SchemeHostPortMatcherResult { kNoMatch, kInclude, kExclude };
using R = SchemeHostPortMatcherResult;
struct IPAddress {
  std::string t;
  bool AssignFromIPLiteral(std::string_view s) {
    t = s; auto puntos = std::count(t.begin(), t.end(), '.'), dobles = std::count(t.begin(), t.end(), ':');
    return dobles ? dobles > 1 && t.find_first_not_of("0123456789abcdefABCDEF:") == t.npos : puntos == 3 && t.find_first_not_of("0123456789.") == t.npos;
  }
};
struct IPEndPoint { IPAddress ip; int puerto; };
bool ParseCIDRBlock(std::string_view s, IPAddress* ip, size_t* n) { auto b = s.find('/'); auto r = s.substr(b + 1); if (r.empty() || r.size() > 3 || r.find_first_not_of("0123456789") != r.npos) return false; *n = std::stoi(std::string(r)); return ip->AssignFromIPLiteral(s.substr(0, b)); }
enum class ParseIntFormat { NON_NEGATIVE };
bool ParseInt32(std::string_view s, ParseIntFormat, int* n) { if (s.empty() || s.size() > 9 || s.find_first_not_of("0123456789") != s.npos) return false; *n = std::stoi(std::string(s)); return true; }
bool ParseHostAndPort(std::string_view s, std::string* h, int* p) {
  *p = -1; auto c = s.rfind(':'); if (c != s.npos && s.back() != ']') { if (!ParseInt32(s.substr(c + 1), {}, p)) return false; s = s.substr(0, c); }
  if (s.empty() || (s[0] == '[') != (s.back() == ']') || (s[0] != '[' && s.find(':') != s.npos)) return false;
  *h = s[0] == '[' ? s.substr(1, s.size() - 2) : s; return true;
}
struct SchemeHostPortMatcherRule {
  virtual ~SchemeHostPortMatcherRule() = default;
  static std::unique_ptr<SchemeHostPortMatcherRule> FromUntrimmedRawString(std::string_view);
  virtual R Evaluate(const GURL&) const = 0; virtual std::string ToString() const = 0; virtual bool IsHostnamePatternRule() const { return false; }
};
struct SchemeHostPortMatcherHostnamePatternRule : SchemeHostPortMatcherRule {
  SchemeHostPortMatcherHostnamePatternRule(const std::string& e, const std::string& h, int p) : optional_scheme_(base::ToLowerASCII(e)), hostname_pattern_(base::ToLowerASCII(h)), optional_port_(p) {}
  R Evaluate(const GURL&) const override; std::string ToString() const override; bool IsHostnamePatternRule() const override { return true; }
  std::string optional_scheme_, hostname_pattern_; int optional_port_;
};
struct ReglaIP : SchemeHostPortMatcherRule { std::string e, t; R Evaluate(const GURL&) const override { return R::kNoMatch; } std::string ToString() const override { return (e.empty() ? "" : e + "://") + t; } };
struct SchemeHostPortMatcherIPBlockRule : ReglaIP { SchemeHostPortMatcherIPBlockRule(std::string d, std::string s, IPAddress, size_t) { t = d; e = s; } };
struct SchemeHostPortMatcherIPHostRule : ReglaIP {
  SchemeHostPortMatcherIPHostRule(std::string s, IPEndPoint p) { e = s; h = p.ip.t.find(':') == std::string::npos ? p.ip.t : "[" + p.ip.t + "]"; t = h + (p.puerto ? ":" + std::to_string(p.puerto) : ""); }
  R Evaluate(const GURL& u) const override { return u.GetHost() == h && (e.empty() || e == u.GetScheme()) ? R::kInclude : R::kNoMatch; } std::string h;
};
struct BypassSimpleHostnamesRule : ReglaIP { BypassSimpleHostnamesRule() { t = "<local>"; } R Evaluate(const GURL& u) const override { return u.GetHost().find('.') == std::string::npos ? R::kInclude : R::kNoMatch; } };
struct SubtractImplicitBypassesRule : ReglaIP { SubtractImplicitBypassesRule() { t = "<-loopback>"; } };
// [[net/base/scheme_host_port_matcher_rule.cc]]
struct SchemeHostPortMatcher {
  static constexpr char kParseRuleListDelimiterList[] = ",;", kPrintRuleListDelimiter = ';';
  std::vector<std::shared_ptr<SchemeHostPortMatcherRule>> rules_;
  void AddAsLastRule(std::unique_ptr<SchemeHostPortMatcherRule> r) { rules_.push_back(std::move(r)); }
  R Evaluate(const GURL&) const; std::string ToString() const;
};
// [[net/base/scheme_host_port_matcher.cc]]
const char kBypassSimpleHostnames[] = "<local>", kSubtractImplicitBypasses[] = "<-loopback>";
class ProxyHostMatchingRules {
 public:
  const auto& rules() const { return matcher_.rules_; }
  bool Matches(const GURL&, bool) const; void ParseFromString(const std::string&); bool AddRuleFromString(std::string_view);
  std::string ToString() const { return matcher_.ToString(); } void Clear() { matcher_ = {}; }
  static bool MatchesImplicitRules(const GURL& u) { return u.GetHost() == "localhost"; }
 private:
  SchemeHostPortMatcher matcher_;
};
// [[net/proxy_resolution/proxy_host_matching_rules.cc]]
class ProxyConfig {
 public:
  struct ProxyRules {
    enum class Type { EMPTY, PROXY_LIST, PROXY_LIST_PER_SCHEME };
    void ParseFromString(std::string_view, bool = false, bool = false);
    std::string ToString() const;
    ProxyList* MapUrlSchemeToProxyListNoFallback(std::string_view);
    Type type = Type::EMPTY;
    ProxyHostMatchingRules bypass_rules; bool reverse_bypass = false;
    ProxyList single_proxies, proxies_for_http, proxies_for_https, proxies_for_ftp, fallback_proxies;
  };
  static ProxyConfig CreateAutoDetect() { ProxyConfig c; c.auto_ = true; return c; }
  static ProxyConfig CreateFromCustomPacURL(const GURL& u) { ProxyConfig c; c.pac_ = u; return c; }
  void set_pac_mandatory(bool b) { m_ = b; }
  bool pac_mandatory() const { return m_; }
  bool has_pac_url() const { return pac_.is_valid(); }
  const GURL& pac_url() const { return pac_; }
  bool auto_detect() const { return auto_; }
  ProxyRules& proxy_rules() { return r_; }
  const ProxyRules& proxy_rules() const { return r_; }
 private:
  GURL pac_; bool m_ = false, auto_ = false; ProxyRules r_;
};
// [[net/proxy_resolution/proxy_config.cc]]
}  // namespace net

struct ProxyPrefs { enum ProxyMode { MODE_DIRECT, MODE_AUTO_DETECT, MODE_PAC_SCRIPT, MODE_FIXED_SERVERS, MODE_SYSTEM }; };
std::string ProxyModeToString(int m) { const char* n[] = {"direct", "auto_detect", "pac_script", "fixed_servers", "system"}; return n[m]; }
const char kProxyMode[] = "mode", kProxyPacUrl[] = "pac_url", kProxyPacMandatory[] = "pac_mandatory", kProxyServer[] = "server",
           kProxyBypassList[] = "bypass_list", kProxyReverseBypass[] = "reverse_bypass";
struct ProxyConfigDictionary {
  static base::DictValue CreateDirect();
  static base::DictValue CreateAutoDetect();
  static base::DictValue CreatePacScript(const std::string&, bool);
  static base::DictValue CreateFixedServers(const std::string&, const std::string&, bool);
  static base::DictValue CreateSystem();
  static base::DictValue CreateDictionary(ProxyPrefs::ProxyMode, const std::string&, bool, const std::string&, const std::string&, bool);
};
// [[components/proxy_config/proxy_config_dictionary.cc]]

namespace proxy_config::prefs { const char kProxy[] = "proxy"; }
struct PrefService { base::DictValue d; int veces = 0; void SetDict(const char*, base::DictValue x) { d = x; veces++; } void CommitPendingWrite() {} };
struct WebUI { std::string error; void CallJavascriptFunctionUnsafe(const char* f, base::Value v) { if (std::string(f).find("onApplyError") != std::string::npos) error = v.GetString(); } };
class ProxyConfigMessageHandler {
 public:
  PrefService pref; PrefService* pref_service_ = &pref; WebUI ui; base::DictValue visto;
  WebUI* web_ui() { return &ui; }
  void OnEnableNotifyUIWithState(const base::ListValue&) {  // como lo lee PrefConfigToNetConfig, con cadenas
    net::ProxyConfig c;
    if (auto* s = pref.d.FindString("server")) c.proxy_rules().ParseFromString(*s, true);
    visto = {}; encodeConfig(c, visto);
  }
  void OnApply(const base::ListValue&); void OnClear(const base::ListValue&); void apply(const net::ProxyConfig&);
  void RejectBox(const char*); void encodeConfig(const net::ProxyConfig&, base::DictValue&);
};
// [[chrome/browser/ui/webui/proxy_config_ui.cc]]

int main() {
  using D = base::DictValue;
  auto lista = [](std::string t) { D r; r.Set("type", base::Value("list")); r.Set("single_proxies", base::Value(t)); r.Set("bypass_rules", base::Value("")); D c; c.Set("rules", base::Value(r)); return c; };
  auto cada = [](std::string h, std::string s, std::string f, std::string o) { D r; r.Set("type", base::Value("list_per_scheme")); r.Set("proxies_for_http", base::Value(h)); r.Set("proxies_for_https", base::Value(s));
    r.Set("proxies_for_ftp", base::Value(f)); r.Set("fallback_proxies", base::Value(o)); r.Set("bypass_rules", base::Value("")); D c; c.Set("rules", base::Value(r)); return c; };
  auto pac = [](std::string u) { D c; c.Set("pac_url", base::Value(u)); c.Set("pac_mandatory", base::Value(true)); c.Set("rules", base::Value(D())); return c; };
  // Antes de cada caso hay un proxy puesto. Devuelve lo guardado, o la casilla rechazada si no se toco nada.
  ProxyConfigMessageHandler h;
  auto aplicar = [&](D c) -> std::string {
    h = {}; h.pref_service_ = &h.pref; h.pref.d = ProxyConfigDictionary::CreateFixedServers("socks5://previo:1", "", false); h.pref.veces = 0;
    try { h.OnApply({base::Value(c)}); } catch (std::exception& e) { return std::string("SE CIERRA ") + e.what(); }
    if (!h.pref.veces) return "rechaza " + h.ui.error;
    auto* s = h.pref.d.FindString("server"); auto* p = h.pref.d.FindString("pac_url");
    return *h.pref.d.FindString("mode") + (s ? " " + *s : "") + (p ? " " + *p : "");
  };
  auto ver = [&](const char* casilla) { auto* s = h.visto.FindString(std::string("config.rules.") + casilla); return s ? *s : std::string("(nada)"); };
  auto ok = [](bool b, std::string q) { printf("%s %s\n", b ? "PASA " : "FALLA", q.c_str()); };
  auto es = [&](D c, std::string espero, std::string q) { auto r = aplicar(c); ok(r == espero, q + ": " + r); };

  const std::string cadena = "[https://in.example:443 socks5://out.example:1080]";
  es(lista(cadena), "fixed_servers " + cadena, "una cadena se guarda completa");
  ok(ver("single_proxies") == cadena, "y la pagina la ensena completa, sin cerrarse: " + ver("single_proxies"));
  es(lista("[https://a:443 https://b:443 http://c:3128];PROXY d:8080"), "fixed_servers [https://a:443 https://b:443 http://c:3128];http://d:8080", "una cadena de 3 con otro proxy detras");
  es(lista("[https://a:443 socks4://b:1080]"), "rechaza single-proxies", "una cadena que Chromium no permite");
  es(cada(cadena, cadena, cadena, cadena), "fixed_servers http=" + cadena + ";https=" + cadena + ";ftp=" + cadena + ";socks=" + cadena, "cadenas en las 4 casillas");
  ok(ver("proxies_for_http") == cadena && ver("proxies_for_https") == cadena && ver("proxies_for_ftp") == cadena && ver("fallback_proxies") == cadena, "y se ensenan en las 4");

  for (std::string u : {"proxy.example.com/proxy.pac", "", "https://", "proxy.example.com:8080/p.pac", "ftp://a/p.pac", "file:///p.pac"}) es(pac(u), "rechaza pac-url", "PAC que no sirve, '" + u + "'");
  for (std::string u : {"https://a.example/p.pac", "http://a.example/p.pac", "data:text/plain,x"}) es(pac(u), "pac_script " + u, "PAC que sirve");

  for (std::string t : {"1.2.3.4:8080", "SOCKS5 1.2.3.4:abc", "socks9://1.2.3.4:1080", "socks5://ana:clave@1.2.3.4:1080", "1.2.3.4:1080:ana:clave", "PROXY a:1, b:2", "socks5://a,b:1080", "PROXY a=b:1", "PROXY a:1\nPROXY b:2",
       "[https://a:443\nsocks5://b:1080]", "PROXY a:1; b:2", "socks5://", "[]", "", "  ", ";", "hola"}) es(lista(t), "rechaza single-proxies", "lista que no sirve, '" + t + "'");
  es(lista("socks5://1.2.3.4:1080"), "fixed_servers socks5://1.2.3.4:1080", "acepta socks5://");
  ok(ver("single_proxies") == "SOCKS5 1.2.3.4:1080", "y se ensena como " + ver("single_proxies"));
  es(lista("http://a:3128 ;\n https://b:443;socks4://c:1;SOCKS5 [::1]:9;PROXY e:80;"), "fixed_servers http://a:3128;https://b:443;socks4://c:1;socks5://[::1]:9;http://e:80", "acepta las 2 formas mezcladas, e IPv6");
  es(lista("DIRECT"), "direct", "DIRECT escrito a proposito");
  es(lista("PROXY a:1;DIRECT"), "fixed_servers http://a:1", "con DIRECT detras de un proxy manda el proxy");

  es(cada("PROXY a:1", "b:2", "", ""), "rechaza https-proxies", "casilla HTTPS que no sirve");
  es(cada("x", "", "", ""), "rechaza http-proxies", "casilla HTTP que no sirve");
  es(cada("PROXY a:1", "", "x", ""), "rechaza ftp-proxies", "casilla FTP que no sirve");
  es(cada("PROXY a:1", "", "", ";"), "rechaza fallback-proxies", "casilla Fallback que no sirve");
  es(cada("", "", "", ""), "rechaza http-proxies", "las 4 casillas vacias");
  es(cada("PROXY a:1", "", "", "PROXY f:3128"), "fixed_servers http=http://a:1;socks=http://f:3128", "un proxy HTTP en Fallback se guarda con su tipo");
  ok(ver("fallback_proxies") == "PROXY f:3128", "y al leerlo sigue siendo HTTP: " + ver("fallback_proxies"));
  es(cada("", "", "", "SOCKS f:1;SOCKS5 g:2;HTTPS i:3"), "fixed_servers socks=socks4://f:1;socks=socks5://g:2;socks=https://i:3", "los demas tipos en Fallback");
  ok(ver("fallback_proxies") == "SOCKS f:1;SOCKS5 g:2;HTTPS i:3", "y se leen igual: " + ver("fallback_proxies"));
  // Lo que se ensena se puede volver a aplicar sin que cambie nada.
  for (std::string t : {cadena, std::string("PROXY a:1;SOCKS5 b:2;SOCKS c:3;HTTPS d:4")}) { auto uno = aplicar(lista(t)); auto dos = aplicar(lista(ver("single_proxies"))); ok(uno == dos && uno.starts_with("fixed"), "aplicar 2 veces da lo mismo: " + dos); }
  // Las reglas de los sitios que no usan el proxy. Al revés, son los únicos que lo usan: si una se pierde, ese sitio ve la IP.
  auto reglas = [&](std::string t, bool al_reves) { D c = lista("PROXY a:1"), r = *c.FindDict("rules"); r.Set("bypass_rules", base::Value(t)); r.Set("reverse_bypass", base::Value(al_reves)); c.Set("rules", base::Value(r)); return c; };
  auto sale = [&](std::string u) {  // como lo lee el navegador de lo guardado
    net::ProxyHostMatchingRules g; if (auto* s = h.pref.d.FindString("bypass_list")) g.ParseFromString(*s);
    return std::string(g.Matches(GURL(u), h.pref.d.FindBool("reverse_bypass").value_or(false)) ? "directo" : "proxy");
  };
  const std::string con_proxy = "fixed_servers http://a:1";
  for (std::string t : {"https://banco.com/", "banco.com/cuenta", "https//banco.com", "banco.com:443x", "banco.com:", "banco.com:443:80", "banco .com", "banco.com otro.com", "ana@banco.com", "ba\u00f1co.com", "htps://banco.com", "socks5://banco.com",
       "banco.com.", "2001:db8::1", "[::1", "[banco.com]", ":443", "10.0.0.0/8x", "htps://1.2.3.4", "otro.com, https://banco.com/", "otro.com\nbanco.com/"})
    for (bool al_reves : {true, false}) es(reglas(t, al_reves), "rechaza bypass-rules", std::string("regla que no sirve") + (al_reves ? ", al reves" : "") + ", '" + t + "'");
  for (std::string t : {"", "  ", ";", "\n"}) { es(reglas(t, true), "rechaza bypass-rules", "al reves y sin reglas nada usaria el proxy, '" + t + "'"); es(reglas(t, false), con_proxy, "sin reglas, '" + t + "'"); ok(sale("https://banco.com/") == "proxy", "y todo usa el proxy"); }
  for (std::string t : {"banco.com", "BANCO.com", "https://banco.com", "HTTPS://banco.com:443", "banco.com:443", "*.banco.com,banco.com", ".banco.com;banco.com;", "otro.com\nbanco.com", "otro.com\r\n banco.com \r\n", "10.0.0.0/8 ; banco.*", "<local>, b?nco.com", "fe80::/10, [::1]:80, 1.2.3.4, banco.com"})
    for (bool al_reves : {true, false}) {
      es(reglas(t, al_reves), con_proxy, std::string("regla buena") + (al_reves ? ", al reves" : "") + ", '" + t + "'");
      const std::string b = sale("https://banco.com/cuenta"), o = sale("https://nada.com/"); ok(al_reves ? b == "proxy" && o == "directo" : b == "directo" && o == "proxy", "y se cumple: banco.com " + b + ", los demas " + o);
      auto* s = h.pref.d.FindString("bypass_list"); const std::string antes = s ? *s : ""; aplicar(reglas(antes, al_reves)); s = h.pref.d.FindString("bypass_list"); ok(s && *s == antes, "y volver a aplicar lo que se ensena no cambia nada");
    }
  D directo; D r; r.Set("type", base::Value("direct")); directo.Set("rules", base::Value(r)); es(directo, "direct", "Direct elegido en la pagina");
}
