// Piezas simuladas para pruebas/al-salir.sh. La regla de qué entrada se borra es la de
// chrome/browser/browsing_data/navigation_entry_remover.cc de Chromium 159.
#include <cstdint>
#include <iostream>
#include <optional>
#include <set>
#include <string>
#include <vector>

struct JNIEnv {};
namespace base {
struct Time {
  int64_t ms = 0;
  static Time FromMillisecondsSinceUnixEpoch(int64_t v) { return {v + 1}; }  // 0 es "sin hora".
  bool is_null() const { return ms == 0; }
  auto operator<=>(const Time&) const = default;
};
}  // namespace base
using GURL = std::string;
namespace history {
using URLRows = std::vector<std::string>;
struct DeletionTimeRange {
  DeletionTimeRange(base::Time b, base::Time e) : begin(b), end(e) {}
  base::Time begin, end;
};
struct DeletionInfo {
  DeletionInfo(const DeletionTimeRange& r, bool, URLRows, std::set<GURL>,
               std::optional<std::set<GURL>> u) : range(r), urls(u) {}
  DeletionTimeRange range;
  std::optional<std::set<GURL>> urls;
};
}  // namespace history
struct Entrada { std::string url; base::Time hora; };
struct Pestana { std::vector<Entrada> paginas; size_t actual; };
struct Profile { std::vector<Pestana> pestanas; };
namespace browsing_data {
void RemoveNavigationEntries(Profile* p, const history::DeletionInfo& i) {
  for (Pestana& t : p->pestanas) {
    std::vector<Entrada> quedan;
    size_t actual = 0;
    for (size_t n = 0; n < t.paginas.size(); n++) {
      const Entrada& e = t.paginas[n];
      bool borra = i.range.begin <= e.hora && (e.hora < i.range.end || i.range.end.is_null()) &&
                   (!i.urls || i.urls->contains(e.url));
      if (n == t.actual) actual = quedan.size();
      if (n == t.actual || !borra) quedan.push_back(e);
    }
    t = {quedan, actual};
  }
}
}  // namespace browsing_data

// [[CODIGO]]

base::Time h(int64_t ms) { return base::Time::FromMillisecondsSinceUnixEpoch(ms); }
std::string ver(const Pestana& t) {
  std::string s;
  for (size_t n = 0; n < t.paginas.size(); n++)
    s += (n == t.actual ? "[" + t.paginas[n].url + "]" : t.paginas[n].url);
  return s;
}
void caso(const char* que, Pestana t, std::string espera) {
  Profile p{{t}};
  JNIEnv e;
  JNI_BrowsingDataBridge_DeleteNavigationEntriesBefore(&e, &p, 1000);
  bool bien = ver(p.pestanas[0]) == espera;
  std::cout << (bien ? "PASA  " : "FALLA ") << que << (bien ? "" : ": " + ver(p.pestanas[0])) << "\n";
}
int main() {
  caso("la pestaña olvida las páginas de atrás y de adelante", {{{"a", h(1)}, {"b", h(2)}, {"c", h(3)}}, 1}, "[b]");
  caso("lo visitado en esta sesión se queda", {{{"a", h(1)}, {"b", h(1000)}, {"c", h(2000)}}, 2}, "b[c]");
  caso("una página sin hora también se olvida", {{{"a", {}}, {"b", h(2)}}, 1}, "[b]");
  caso("una pestaña nueva no cambia", {{{"a", h(1500)}}, 0}, "[a]");
}
