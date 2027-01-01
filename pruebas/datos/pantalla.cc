// Piezas simuladas para pruebas/pantalla.sh.
#include <algorithm>
#include <array>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <string>
#include <utility>

#define CORE_EXPORT
#define CHECK(c) if (!(c)) std::abort()
namespace base { template <class T, class U> T checked_cast(U v) { return static_cast<T>(v); } }
namespace gfx { struct Size { int w = 0, h = 0; int width() const { return w; } int height() const { return h; } }; struct Rect { Size s; Size size() const { return s; } }; }
namespace display { struct ScreenInfo { gfx::Rect rect; float device_scale_factor; }; }
namespace mojom::blink { enum class DisplayMode { kBrowser, kFullscreen }; }
namespace blink {
namespace mojom = ::mojom;
enum class HeliumNoiseFeature { kKiwi };
struct HeliumNoiseToken { uint64_t v; uint64_t Value() const { return v; } };
struct ExecutionContext { std::map<HeliumNoiseFeature, HeliumNoiseToken> t; const auto& GetHeliumNoiseTokens() const { return t; } };
struct FrameWidget { mojom::blink::DisplayMode m; mojom::blink::DisplayMode DisplayMode() const { return m; } };
struct LocalFrame { ExecutionContext* c; FrameWidget* w; FrameWidget* GetWidgetForLocalRoot() { return w; } ExecutionContext* DomWindow() { return c; } };
struct KiwiNoise {
  static bool IsActive(const ExecutionContext* c) { return c && !c->t.empty(); }
  static gfx::Size ExtraScreenSize(LocalFrame& frame, const display::ScreenInfo& screen_info);
};
}
/* [[HASH]] */
namespace blink {
/* [[AYUDAS]] */
/* [[PANTALLA]] */
}

using namespace blink;
void dice(bool bien, const std::string& que) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }
using Modo = mojom::blink::DisplayMode;
std::string dos(int a, int b) { return std::to_string(a) + " x " + std::to_string(b); }
// Lo que Android le dice al navegador: los lados divididos entre la densidad, hacia arriba.
gfx::Size css(int ancho, int largo, float densidad) { return {int(std::ceil(ancho * (1.f / densidad))), int(std::ceil(largo * (1.f / densidad)))}; }
// Lo que ve cada sitio de 200.
std::set<std::pair<int, int>> ven(gfx::Size s, float densidad, bool perfil = true, Modo modo = Modo::kBrowser) {
  std::set<std::pair<int, int>> r;
  for (uint64_t sitio = 1; sitio <= 200; ++sitio) {
    ExecutionContext c; if (perfil) c.t[HeliumNoiseFeature::kKiwi] = {sitio * 0x9e3779b97f4a7c15u};
    FrameWidget w{modo}; LocalFrame f{&c, &w}; display::ScreenInfo i{{s}, densidad};
    const gfx::Size e = KiwiNoise::ExtraScreenSize(f, i); const gfx::Size otra = KiwiNoise::ExtraScreenSize(f, i);
    if (e.w != otra.w || e.h != otra.h) r.insert({-1, -1});
    r.insert({s.w + e.w, s.h + e.h});
  }
  return r;
}
std::string lista(const std::set<std::pair<int, int>>& r) { std::string t; for (auto& [a, b] : r) t += (t.empty() ? "" : ", ") + dos(a, b); return t; }
int main() {
  using Medidas = std::set<std::pair<int, int>>;
  auto espera = [](gfx::Size s, float d, Medidas m, std::string que) { auto r = ven(s, d); dice(r == m, que + " (" + dos(s.w, s.h) + "): " + lista(r)); };
  espera(css(1440, 2960, 4), 4, {{360, 780}, {360, 800}, {360, 804}}, "Galaxy Note 9");
  espera(css(1080, 2160, 3), 3, {{360, 780}, {360, 800}, {360, 804}}, "un 18:9");
  espera(css(1080, 2340, 3), 3, {{360, 780}, {360, 800}, {360, 804}}, "un 19.5:9");
  espera(css(1080, 2400, 2.625), 2.625, {{412, 915}, {412, 919}}, "un Pixel 20:9");
  espera(css(1080, 2400, 2.75), 2.75, {{393, 873}, {393, 878}}, "un Xiaomi 20:9");
  espera(css(720, 1600, 2), 2, {{360, 800}, {360, 804}}, "un 720 20:9");
  espera({740, 360}, 4, {{780, 360}, {800, 360}, {804, 360}}, "acostado, cambia el lado largo");
  espera({360, 640}, 3, {{360, 640}}, "un 16:9 no cambia");
  espera({800, 1280}, 2, {{800, 1280}}, "una tableta no cambia");
  espera({673, 841}, 2.625, {{673, 841}}, "un plegable abierto no cambia");
  espera(css(1080, 2640, 2.625), 2.625, {{412, 1006}}, "uno más largo que los comunes no cambia");
  espera({0, 0}, 0, {{0, 0}}, "sin pantalla no falla");
  dice(ven({360, 740}, 4, false) == Medidas{{360, 740}}, "con el perfil de Helium se ve la real");
  dice(ven({360, 740}, 4, true, Modo::kFullscreen) == Medidas{{360, 740}}, "en pantalla completa se ve la real, para no cortar los videos");
  // Cualquier teléfono, con cualquier tamaño de pantalla elegido en los ajustes de Android.
  int chicos = 0, anchos = 0, lejos = 0, vistos = 0;
  for (int ancho : {720, 1080, 1176, 1220, 1260, 1440}) for (int largo = ancho * 16 / 9; largo < ancho * 5 / 2; largo += 7) for (float d = 1.5; d < 4.6; d += .0625) {
    const gfx::Size s = css(ancho, largo, d);
    for (auto& [a, b] : ven(s, d)) { ++vistos; anchos += a != s.w; chicos += b < s.h; lejos += b > s.h && b > s.h * 1.13; }
  }
  dice(!chicos && !anchos, "nunca dice menos que la real ni cambia el ancho (" + std::to_string(vistos) + " casos)");
  dice(!lejos, "nunca sube más de 13 % (" + std::to_string(lejos) + ")");
}
