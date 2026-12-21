// Lo minimo de //base de Chromium para compilar solas las funciones que prueba
// extensiones.sh. Mismos nombres y mismo comportamiento que en Chromium.
#ifndef KN_BASE_MINIMA_H_
#define KN_BASE_MINIMA_H_

#include <limits.h>
#include <stdlib.h>
#include <sys/stat.h>

#include <chrono>
#include <filesystem>
#include <map>
#include <memory>
#include <sstream>
#include <string>
#include <vector>

namespace base {

using TimeDelta = std::chrono::nanoseconds;
constexpr TimeDelta Minutes(int n) { return std::chrono::minutes(n); }
struct Time {
  static std::chrono::system_clock::time_point Now() {
    return std::chrono::system_clock::now();
  }
};

class FilePath {
 public:
  FilePath() = default;
  explicit FilePath(std::string ruta) : ruta_(std::move(ruta)) {}
  const std::string& value() const { return ruta_; }
  bool empty() const { return ruta_.empty(); }
  FilePath AppendASCII(const std::string& parte) const {
    return FilePath(ruta_ + "/" + parte);
  }
  bool operator==(const FilePath& otra) const { return ruta_ == otra.ruta_; }
  // Como FilePath::IsParent(): compara por partes, no por texto, y una ruta no
  // es padre de si misma.
  bool IsParent(const FilePath& hija) const {
    const std::vector<std::string> a = Partes(), b = hija.Partes();
    if (a.empty() || a.size() >= b.size()) return false;
    return std::vector<std::string>(b.begin(), b.begin() + a.size()) == a;
  }

 private:
  std::vector<std::string> Partes() const {
    std::vector<std::string> partes;
    for (const auto& p : std::filesystem::path(ruta_)) partes.push_back(p);
    return partes;
  }
  std::string ruta_;
};

struct File {
  struct Info {
    std::chrono::system_clock::time_point last_modified;
  };
};

// En Chromium tambien es realpath(): sigue los enlaces y da vacio si no existe.
inline FilePath MakeAbsoluteFilePath(const FilePath& ruta) {
  char real[PATH_MAX];
  return realpath(ruta.value().c_str(), real) ? FilePath(real) : FilePath();
}
inline bool GetFileInfo(const FilePath& ruta, File::Info* info) {
  struct stat s;
  if (stat(ruta.value().c_str(), &s) != 0) return false;
  info->last_modified = std::chrono::system_clock::from_time_t(s.st_mtime);
  return true;
}
inline bool DeletePathRecursively(const FilePath& ruta) {
  std::filesystem::remove_all(ruta.value());
  return true;
}

// Numeros separados por puntos, como base::Version.
class Version {
 public:
  explicit Version(const std::string& texto) {
    std::stringstream s(texto);
    for (std::string n; std::getline(s, n, '.');) partes_.push_back(std::stoi(n));
  }
  bool IsValid() const { return !partes_.empty(); }
  int CompareTo(const Version& otra) const {
    return partes_ < otra.partes_ ? -1 : partes_ == otra.partes_ ? 0 : 1;
  }

 private:
  std::vector<int> partes_;
};

// Lo que usa el instalador de base::DictValue: textos, marcas y un nivel mas.
class DictValue {
 public:
  const std::string* FindString(const std::string& k) const {
    auto i = textos_.find(k);
    return i == textos_.end() ? nullptr : &i->second;
  }
  DictValue* FindDict(const std::string& k) {
    auto i = dentro_.find(k);
    return i == dentro_.end() ? nullptr : i->second.get();
  }
  DictValue* EnsureDict(const std::string& k) {
    if (!dentro_[k]) dentro_[k] = std::make_shared<DictValue>();
    return dentro_[k].get();
  }
  void Set(const std::string& k, const std::string& v) { textos_[k] = v; }
  void Set(const std::string& k, bool v) { textos_[k] = v ? "si" : "no"; }
  bool Remove(const std::string& k) { return textos_.erase(k) > 0; }
  bool contains(const std::string& k) const { return textos_.contains(k); }

 private:
  std::map<std::string, std::string> textos_;
  std::map<std::string, std::shared_ptr<DictValue>> dentro_;
};

}  // namespace base

using ExtensionId = std::string;
using ExtensionPathsMultimap = std::multimap<ExtensionId, base::FilePath>;

#endif  // KN_BASE_MINIMA_H_
