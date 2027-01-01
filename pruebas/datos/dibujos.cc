// Piezas simuladas para pruebas/dibujos.sh.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <limits>
#include <map>
#include <optional>
#include <span>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
#include <bit>
#include <cstdlib>

struct Muere { ~Muere() { std::abort(); } template <class T> Muere& operator<<(const T&) { return *this; } };
#define CHECK(c) if (!(c)) Muere()
#define DCHECK(c) CHECK(c)
#define CHECK_EQ(a, b) CHECK((a) == (b))
#define NOTREACHED() Muere()
#define CORE_EXPORT
namespace base {
using std::span;
template <class T, class U> T checked_cast(U v) { CHECK(std::in_range<T>(v)); return static_cast<T>(v); }
template <class T> struct CheckedNumeric { T v; template <class U> CheckedNumeric(U x) : v(x) {} template <class U> CheckedNumeric& operator*=(U x) { v *= x; return *this; } T ValueOrDie() const { return v; } };
inline uint32_t U32FromLittleEndian(std::span<const uint8_t, 4> b) { return b[0] | b[1] << 8 | b[2] << 16 | uint32_t(b[3]) << 24; }
struct FeatureList { static bool IsEnabled(int) { return true; } };
}
namespace gfx {
struct Rect {
  int x_ = 0, y_ = 0, w = 0, h = 0;
  Rect() = default; Rect(int a, int b) : w(a), h(b) {} Rect(int x, int y, int a, int b) : x_(x), y_(y), w(a), h(b) {}
  int x() const { return x_; } int y() const { return y_; } int width() const { return w; } int height() const { return h; }
  int right() const { return x_ + w; } int bottom() const { return y_ + h; }
  bool Contains(int x, int y) const { return x >= x_ && y >= y_ && x < right() && y < bottom(); }
};
inline Rect IntersectRects(Rect a, Rect b) {
  const int x = std::max(a.x(), b.x()), y = std::max(a.y(), b.y());
  return {x, y, std::max(0, std::min(a.right(), b.right()) - x), std::max(0, std::min(a.bottom(), b.bottom()) - y)};
}
}
using SkHalf = uint16_t; constexpr SkHalf SK_HalfNaN = 0x7c01;
enum SkColorType { kUnknown, kRGBA_8888_SkColorType, kBGRA_8888_SkColorType, kRGBA_F16_SkColorType, kRGBA_F32_SkColorType };
namespace skvx {
template <class T> struct v4 {
  T v[4]; static v4 Load(const void* p) { v4 r; std::memcpy(r.v, p, sizeof r.v); return r; }
  void store(void* p) const { std::memcpy(p, v, sizeof v); } T& operator[](int i) { return v[i]; }
};
using half4 = v4<uint16_t>; struct float4 : v4<float> { float4(float a, float b, float c, float d) : v4{{a, b, c, d}} {} float4(v4<float> o) : v4(o) {} };
inline half4 to_half(float4 f) { half4 r; for (int i = 0; i < 4; ++i) { _Float16 h = static_cast<_Float16>(f[i]); std::memcpy(&r[i], &h, 2); } return r; }
inline float4 from_half(half4 h) { float4 r(0, 0, 0, 0); for (int i = 0; i < 4; ++i) { _Float16 f; std::memcpy(&f, &h[i], 2); r[i] = f; } return r; }
}
using wtf_size_t = uint32_t; template <class T> using Vector = std::vector<T>;

namespace blink {
enum class HeliumNoiseFeature { kCanvas, kAudio, kHardware, kKiwi, kKiwiColors };
struct HeliumNoiseToken { uint64_t v = 0; uint64_t Value() const { return v; } };
using HeliumNoiseTokenMap = std::map<HeliumNoiseFeature, HeliumNoiseToken>;
namespace features { constexpr int kHeliumNoiseCanvas = 0; }
struct ExecutionContext { HeliumNoiseTokenMap t; const HeliumNoiseTokenMap& GetHeliumNoiseTokens() const { return t; } };
struct KiwiGpuPicture { enum class Format { kBytes, kHalfFloats, kFloats }; };
}
/* [[HASH]] */
namespace blink {
/* [[DIBUJO]] */
}

// ---- Qué ruido le toca a cada pestaña ----
struct BrowserContext { bool kiwi, incognito; bool IsOffTheRecord() const { return incognito; } };
struct Navegador { bool KiwiNoiseProfileEnabled(BrowserContext* c) { return c->kiwi; } Navegador* browser() { return this; } };
Navegador* GetContentClient() { static Navegador n; return &n; }
struct Datos { blink::HeliumNoiseTokenMap m; const blink::HeliumNoiseTokenMap& GetSessionTokens(int) { return m; } };
blink::HeliumNoiseToken DeriveTokenFromSite(blink::HeliumNoiseToken t, const std::string& s) { for (char c : s) t.v = (t.v ^ c) * 0x100000001b3; return t; }
blink::HeliumNoiseTokenMap tokens(bool kiwi, bool incognito, const std::string& site) {
  using blink::HeliumNoiseFeature;
  BrowserContext yo{kiwi, incognito}; BrowserContext* context = &yo; Datos d; Datos* data = &d; int storage_partition_config = 0;
  uint64_t azar = 0x9e3779b97f4a7c15;
  for (auto f : {/* [[NACEN]] */}) d.m[f] = {azar = azar * 6364136223846793005u + 1442695040888963407u};
/* [[TOKENS]] */
}

// ---- Las comprobaciones ----
void dice(bool bien, const std::string& que) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }
using namespace blink;
constexpr int kLado = 40;
using Punto = std::array<uint8_t, 4>; using Dibujo = std::vector<Punto>;
// Un degradado, letras con bordes suaves y una parte transparente, donde todo está en la transparencia.
Dibujo original() {
  Dibujo d(kLado * kLado);
  for (int y = 0; y < kLado; ++y) for (int x = 0; x < kLado; ++x) {
    const uint8_t borde = (x * 37 + y * 91) % 200 + 20;
    d[y * kLado + x] = y < 15 ? Punto{uint8_t(60 + x * 3), uint8_t(200 - y * 4), uint8_t(90 + x + y), 255}
                     : y < 30 ? Punto{borde, uint8_t(borde + 9), uint8_t(borde + 20), 255}
                     : x < 30 ? Punto{0, 0, 0, borde} : Punto{0, 0, 0, 0};
  }
  return d;
}
Dibujo grande(const Dibujo& d, int n) { Dibujo r(d.size() * n * n); for (int y = 0; y < kLado * n; ++y) for (int x = 0; x < kLado * n; ++x) r[y * kLado * n + x] = d[y / n * kLado + x / n]; return r; }
Dibujo leer(const Dibujo& d, int lado, ExecutionContext& c, gfx::Rect que, SkColorType tipo = kRGBA_8888_SkColorType) {
  auto hash = GetCanvasTokenHash(&c); auto pon = [&](const Dibujo& de, auto&& f) { for (auto& p : de) for (int i = 0; i < 4; ++i) f(p[tipo == kBGRA_8888_SkColorType && i < 3 ? 2 - i : i]); };
  auto bytes = [&](const Dibujo& de) {
    std::vector<uint8_t> b;
    pon(de, [&](uint8_t v) {
      uint8_t t[4]; size_t n = 1;
      if (tipo == kRGBA_F32_SkColorType) { float f = v / 255.f; std::memcpy(t, &f, n = 4); } else if (tipo == kRGBA_F16_SkColorType) { _Float16 f = static_cast<_Float16>(v / 255.f); std::memcpy(t, &f, n = 2); } else t[0] = v;
      b.insert(b.end(), t, t + n);
    });
    return b;
  };
  Dibujo parte; for (int y = que.y(); y < que.bottom(); ++y) for (int x = que.x(); x < que.right(); ++x) parte.push_back(d[y * lado + x]);
  auto todo = bytes(d), p = bytes(parte); const gfx::Rect lienzo(lado, lado);
  NoiseSource fuente{lienzo, lienzo, QuantizePixels(tipo, todo)};
  if (hash) HeliumNoisePixelBuffer(*hash, fuente, tipo, p, que);
  const size_t n = p.size() / parte.size() / 4;
  for (size_t i = 0; i < parte.size(); ++i) for (int j = 0; j < 4; ++j) {
    const uint8_t* q = &p[(i * 4 + j) * n]; float f = 0; _Float16 h;
    if (n == 4) std::memcpy(&f, q, 4); else if (n == 2) { std::memcpy(&h, q, 2); f = h; }
    parte[i][tipo == kBGRA_8888_SkColorType && j < 3 ? 2 - j : j] = n == 1 ? *q : uint8_t(std::clamp(std::lround(f * 255), 0l, 255l));
  }
  return parte;
}
// Qué parte de los puntos sale igual que el original al leer el dibujo muchas veces y quedarse con lo que más se repite.
int recupera(const Dibujo& d, ExecutionContext& c, int n) {
  const int lado = kLado * n; Dibujo r = leer(grande(d, n), lado, c, {lado, lado}); int bien = 0, todos = 0;
  for (int y = 0; y < kLado; ++y) for (int x = 0; x < kLado; ++x) {
    if (d[y * kLado + x] == Punto{}) continue;
    std::map<Punto, int> v; for (int j = 1; j < n - 1; ++j) for (int i = 1; i < n - 1; ++i) ++v[r[(y * n + j) * lado + x * n + i]];
    auto m = std::max_element(v.begin(), v.end(), [](auto& a, auto& b) { return a.second < b.second; }); ++todos; bien += m->first == d[y * kLado + x];
  }
  return 100 * bien / todos;
}
int main() {
  const Dibujo d = original(); const gfx::Rect todo(kLado, kLado);
  auto pestana = [](bool kiwi, bool inc, std::string s = "https://a.test") { return ExecutionContext{tokens(kiwi, inc, s)}; };
  ExecutionContext hn = pestana(false, false), hi = pestana(false, true), kn = pestana(true, false), ki = pestana(true, true), nada;
  Dibujo r = leer(d, kLado, hn, todo); uint64_t h = 1469598103934665603u; for (auto& p : r) for (uint8_t v : p) h = (h ^ v) * 1099511628211u;
  std::cout << "huella helium-normal " << h << "\n";
  dice(leer(d, kLado, nada, todo) == d, "sin ruido, el dibujo no cambia");
  dice(r != d, "Helium en pestañas normales: sigue con su ruido");
  for (auto& [c, n] : {std::pair{&hi, "Helium en Incógnito"}, {&kn, "Privacidad Kiwi en pestañas normales"}, {&ki, "Privacidad Kiwi en Incógnito"}}) {
    const std::string s = n; int peor = 0, igual = 0, raros = 0, visibles = 0;
    for (int veces : {3, 8}) { const int q = recupera(d, *c, veces); dice(q <= 2, s + ": repetir el dibujo no devuelve el original (" + std::to_string(q) + " %)"); }
    Dibujo q = leer(d, kLado, *c, todo);
    for (size_t i = 0; i < d.size(); ++i) {
      if (d[i] == Punto{}) { raros += q[i] != d[i]; continue; }
      ++visibles; igual += q[i] == d[i]; raros += d[i][3] == 255 && q[i][3] != 255; raros += q[i][3] == 0;
      for (int j = 0; j < 4; ++j) peor = std::max(peor, std::abs(q[i][j] - d[i][j]));
    }
    dice(peor <= 4, s + ": ningún color cambia más de 4 de 255 (" + std::to_string(peor) + ")");
    dice(!raros, s + ": lo transparente y lo opaco siguen igual");
    dice(igual * 20 < visibles, s + ": casi ningún punto sale igual (" + std::to_string(igual) + " de " + std::to_string(visibles) + ")");
    dice(q == leer(d, kLado, *c, todo), s + ": leer otra vez da lo mismo");
    const gfx::Rect trozo(7, 11, 20, 24); Dibujo parte = leer(d, kLado, *c, trozo); bool bien = true;
    for (int y = 0; y < 24; ++y) for (int x = 0; x < 20; ++x) bien &= parte[y * 20 + x] == q[(y + 11) * kLado + x + 7];
    dice(bien, s + ": leer un trozo da lo mismo que leerlo entero");
    for (auto& [t, f] : {std::pair{kRGBA_F16_SkColorType, "de 16 bits"}, {kRGBA_F32_SkColorType, "de 32 bits"}}) {
      Dibujo o = leer(d, kLado, *c, todo, t); int dif = 0; for (size_t i = 0; i < d.size(); ++i) for (int j = 0; j < 4; ++j) dif += std::abs(o[i][j] - q[i][j]) > 1;
      dice(!dif, s + ": el formato " + f + " cambia igual (" + std::to_string(dif) + ")");
    }
  }
  // En un color liso, el cambio por color se ve solo: tiene que ser el mismo con el rojo y el azul al revés.
  auto liso = [&](SkColorType t) { Dibujo a(kLado * kLado, Punto{40, 120, 200, 255}); Dibujo q = leer(a, kLado, hi, todo, t); std::map<Punto, int> v; for (auto& p : q) ++v[p]; return std::max_element(v.begin(), v.end(), [](auto& x, auto& y) { return x.second < y.second; })->first; };
  dice(liso(kRGBA_8888_SkColorType) == liso(kBGRA_8888_SkColorType), "el orden de los colores en la memoria no cambia el resultado");
  ExecutionContext otro = pestana(false, true, "https://b.test"); dice(leer(d, kLado, hi, todo) != leer(d, kLado, otro, todo), "cada sitio ve un dibujo distinto");
  auto comun = [](ExecutionContext& c) { int n = 0; for (auto& [f, t] : c.t) n += f == HeliumNoiseFeature::kKiwi; return n; };
  dice(!comun(hn) && !comun(hi) && comun(kn) && comun(ki), "Incógnito con Helium no enciende lo demás de Privacidad Kiwi");
}
