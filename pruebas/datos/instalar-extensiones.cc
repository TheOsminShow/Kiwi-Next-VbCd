// Piezas simuladas de Chromium para pruebas/instalar-extensiones.sh. El código de verdad entra donde
// dice [[...]]. Un ".zip" es una carpeta: abrirlo es copiarla.
#include <deque>
#include <filesystem>
#include <fstream>
#include <functional>
#include <iostream>
#include <map>
#include <memory>
#include <optional>
#include <set>
#include <sstream>
#include <string>
#include <tuple>
#include <vector>
// [[HAY]]
#define BUILDFLAG(x) x
#define IS_ANDROID 1
#define FROM_HERE 0
#define FILE_PATH_LITERAL(x) x
#define DCHECK(x)
#define CHECK(x, ...)
#define DCHECK_CURRENTLY_ON(x)
#define EXTENSION_FUNCTION_VALIDATE(x)
namespace fs = std::filesystem;
template <class T> using scoped_refptr = std::shared_ptr<T>;
template <class T> using raw_ptr = T*;
std::deque<std::function<void()>> cola;
std::string idioma = "es-MX";

namespace base {
template <class F> class OnceCallback;
template <class R, class... A> class OnceCallback<R(A...)> {
 public:
  OnceCallback() = default;
  template <class F> requires(!std::is_same_v<std::decay_t<F>, OnceCallback>)
  OnceCallback(F f) : f_(std::move(f)) {}
  OnceCallback(OnceCallback&& o) { f_.swap(o.f_); }
  OnceCallback& operator=(OnceCallback&& o) { f_ = nullptr; f_.swap(o.f_); return *this; }
  // Chromium no deja copiar estas funciones. Aquí se comparte solo para guardarlas.
  OnceCallback(const OnceCallback& o) = default;
  R Run(A... a) && { auto f = std::move(f_); f_ = nullptr; return f(std::forward<A>(a)...); }
  explicit operator bool() const { return bool(f_); }
  bool is_null() const { return !f_; }
 private:
  std::function<R(A...)> f_;
};
using OnceClosure = OnceCallback<void()>;
struct Nada { template <class... A> void operator()(A&&...) const {} };
inline Nada DoNothing() { return {}; }
template <class F, class... B> auto BindOnce(F f, B&&... b) {
  auto datos = std::make_shared<std::tuple<std::decay_t<B>...>>(std::forward<B>(b)...);
  return [f, datos](auto&&... a) {
    return std::apply([&](auto&... x) { return std::invoke(f, std::move(x)..., std::forward<decltype(a)>(a)...); }, *datos);
  };
}
template <class T> class WeakPtr {
 public:
  WeakPtr() = default;
  explicit WeakPtr(std::shared_ptr<T*> p) : p_(p) {}
  T* get() const { return p_ ? *p_ : nullptr; }
  explicit operator bool() const { return get(); }
  T* operator->() const { return get(); }
 private:
  std::shared_ptr<T*> p_;
};
template <class T> std::shared_ptr<T> WrapRefCounted(T* t) { return {std::shared_ptr<T>(), t}; }
class FilePath {
 public:
  using StringType = std::string; using CharType = char;
  FilePath() = default;
  explicit FilePath(std::string s) : s_(std::move(s)) {}
  const std::string& value() const { return s_; }
  bool operator==(const FilePath&) const = default;
  bool empty() const { return s_.empty(); }
  FilePath Append(const std::string& x) const { return FilePath(s_ + "/" + x); }
  FilePath Append(const FilePath& x) const { return Append(x.s_); }
  FilePath DirName() const { return FilePath(fs::path(s_).parent_path().string()); }
  bool IsParent(const FilePath& h) const { return h.s_.starts_with(s_ + "/"); }
  bool MatchesExtension(const std::string& e) const { return s_.ends_with(e); }
 private:
  std::string s_;
};
class FileEnumerator {
 public:
  enum { FILES = 1 };
  FileEnumerator(const FilePath& d, bool, int) { for (auto& e : fs::recursive_directory_iterator(d.value())) if (e.is_regular_file()) v_.push_back(e.path()); }
  FilePath Next() { return i_ < v_.size() ? FilePath(v_[i_++]) : FilePath(); }
 private:
  std::vector<std::string> v_; size_t i_ = 0;
};
bool ReadFileToString(const FilePath& f, std::string* s) {
  std::ifstream e(f.value(), std::ios::binary); if (!e) return false;
  std::stringstream b; b << e.rdbuf(); *s = b.str(); return true;
}
bool Base64Decode(const std::string& a, std::string* b) { *b = a; return !a.empty(); }
std::function<void()> GetDeletePathRecursivelyCallback(const FilePath& f) { return [f] { fs::remove_all(f.value()); }; }
std::optional<FilePath> ResolveToVirtualDocumentPath(const FilePath& f) { return f; }
std::u16string UTF8ToUTF16(const std::string& s) { return fs::path(s).u16string(); }
std::string UTF16ToUTF8(const std::u16string& s) { return fs::path(s).string(); }
std::u16string StrCat(std::initializer_list<std::u16string> v) { std::u16string r; for (auto& x : v) r += x; return r; }
namespace i18n { std::string GetConfiguredLocale() { return idioma; } }
template <class T, class E> struct expected { bool has_value() const { return true; } std::string error() const { return ""; } };
struct Tareas {
  void PostTask(int, std::function<void()> f) { cola.push_back(f); }
  template <class F, class G> void PostTaskAndReplyWithResult(int, F f, G g) { cola.push_back([=]() mutable { g(f()); }); }
  template <class T> void DeleteSoon(int, std::unique_ptr<T> t) { auto p = std::shared_ptr<T>(std::move(t)); cola.push_back([p] {}); }
};
struct SequencedTaskRunner { static Tareas* GetCurrentDefault() { static Tareas t; return &t; } };
struct CommandLine {
  std::set<std::string> puestos;
  static CommandLine* ForCurrentProcess() { static CommandLine c; return &c; }
  bool HasSwitch(const std::string& s) const { return puestos.contains(s); }
};
}  // namespace base

std::string t, incluidas;  // carpetas de la prueba
namespace zip {
class ZipReader {
 public:
  struct Entry { base::FilePath path; bool is_directory; };
  bool OpenFromString(const std::string& d) { raiz_ = d; for (auto& e : fs::recursive_directory_iterator(d)) v_.push_back({base::FilePath(fs::relative(e.path(), d)), e.is_directory()}); return true; }
  const Entry* Next() { return i_ < v_.size() ? &v_[i_++] : nullptr; }
  bool ok() const { return true; }
  bool ExtractCurrentEntryToString(std::string* s) const { return base::ReadFileToString(base::FilePath(raiz_).Append(v_[i_ - 1].path), s); }
 private:
  std::string raiz_; std::vector<Entry> v_; size_t i_ = 0;
};
}  // namespace zip

namespace content {
struct BrowserContext {
  std::shared_ptr<BrowserContext*> yo = std::make_shared<BrowserContext*>(this);
  base::WeakPtr<BrowserContext> GetWeakPtr() { return base::WeakPtr<BrowserContext>(yo); }
} contexto;
struct WebContents {
  std::shared_ptr<WebContents*> yo = std::make_shared<WebContents*>(this);
  base::WeakPtr<WebContents> GetWeakPtr() { return base::WeakPtr<WebContents>(yo); }
  BrowserContext* GetBrowserContext() { return &contexto; }
};
}  // namespace content
namespace ui {
struct SelectedFileInfo { std::string display_name; base::FilePath p; base::FilePath path() const { return p; } };
struct FileInfo { base::FilePath path; };
struct SelectFileDialog {};
}  // namespace ui
struct SkBitmap {};

// Lo que ve y contesta el usuario.
enum class Toca { kAceptar, kCancelar, kCerrarPagina };
Toca toca;
struct Aviso { std::u16string titulo; std::vector<std::u16string> puede; };
std::vector<Aviso> avisos;
std::set<std::string> instaladas;
int errores;
std::unique_ptr<content::WebContents> pagina;

namespace extensions {
struct Extension {
  std::string id_, nombre_; base::FilePath path_;
  const std::string& id() const { return id_; }
  const std::string& name() const { return nombre_; }
  const base::FilePath& path() const { return path_; }
};
using ExtensionId = std::string;
constexpr char kMetadataFolder[] = "_metadata";
base::Tareas* GetExtensionFileTaskRunner() { return base::SequencedTaskRunner::GetCurrentDefault(); }
struct PermissionIDSet {};
struct PermissionMessage { std::u16string texto; PermissionMessage(std::u16string x, PermissionIDSet) : texto(x) {} };
using PermissionMessages = std::vector<PermissionMessage>;
struct ExtensionPrefs { static ExtensionPrefs* Get(content::BrowserContext*) { static ExtensionPrefs p; return &p; } void SetWithholdingPermissions(const std::string&, bool) {} };
struct ExtensionRegistrar {
  static ExtensionRegistrar* Get(content::BrowserContext*) { static ExtensionRegistrar r; return &r; }
  base::FilePath unpacked_install_directory() { return base::FilePath(t + "/perfil"); }
};
// Las que la persona ya tiene, de la tienda o de un archivo.
struct ExtensionRegistry {
  static ExtensionRegistry* Get(content::BrowserContext*) { static ExtensionRegistry r; return &r; }
  const Extension* GetInstalledExtension(const std::string& id) const { auto i = tiene.find(id); return i == tiene.end() ? nullptr : &i->second; }
  static inline std::map<std::string, Extension> tiene;
};
struct LoadErrorReporter {
  static LoadErrorReporter* GetInstance() { static LoadErrorReporter l; return &l; }
  void ReportLoadError(const base::FilePath&, const std::u16string&, content::BrowserContext*, bool) { ++errores; }
};
class InstallPromptData {
 public:
  enum PromptType { UNSET_PROMPT_TYPE = -1, INSTALL_PROMPT = 0 };
  explicit InstallPromptData(PromptType x) : type_(x) {}
  void set_kiwi_title(std::u16string x) { kiwi_title_ = std::move(x); }
  void AddPermissionMessages(const PermissionMessages& m) { mensajes.insert(mensajes.end(), m.begin(), m.end()); }
  std::u16string GetDialogTitle() const;
  PromptType type_; std::u16string kiwi_title_; const Extension* extension_ = nullptr; PermissionMessages mensajes;
};
// [[TITULO]]
}  // namespace extensions

struct ExtensionInstallPrompt {
  enum class Result { ACCEPTED, ACCEPTED_WITH_WITHHELD_PERMISSIONS, USER_CANCELED, ABORTED };
  struct DoneCallbackPayload { Result result; };
  using DoneCallback = base::OnceCallback<void(DoneCallbackPayload)>;
  static int GetDefaultShowDialogCallback() { return 0; }
  ExtensionInstallPrompt(content::WebContents*, std::unique_ptr<extensions::InstallPromptData> d) : datos(std::move(d)) {}
  ~ExtensionInstallPrompt() { datos.reset(); }
  void ShowDialog(DoneCallback c, const extensions::Extension* e, const SkBitmap*, int) {
    done = std::move(c); datos->extension_ = e;
    cola.push_back([this] {
      datos->AddPermissionMessages({{u"Leer y cambiar todos tus datos en todos los sitios", {}}});
      Aviso a{datos->GetDialogTitle(), {}};
      for (auto& m : datos->mensajes) a.puede.push_back(m.texto);
      avisos.push_back(a);
      if (toca == Toca::kCerrarPagina) pagina.reset();
      std::move(done).Run({toca == Toca::kAceptar ? Result::ACCEPTED : Result::USER_CANCELED});
      if (!datos) std::cout << "FALLA el aviso se borra mientras trabaja\n";
    });
  }
  std::unique_ptr<extensions::InstallPromptData> datos; DoneCallback done;
};

namespace extensions {
Extension LeerExtension(const base::FilePath& d) {
  std::string id = "ajena", m;
  base::ReadFileToString(d.Append("manifest.json"), &m);
  // La "key" del manifest da el id: se compara con la de cada incluida.
  auto key = [](const std::string& x) { auto i = x.find("\"key\""); if (i == std::string::npos) return std::string(); i = x.find('"', x.find(':', i)); return x.substr(i, x.find('"', i + 1) - i); };
  for (auto& e : fs::directory_iterator(incluidas)) {
    std::string n;
    if (e.is_directory() && base::ReadFileToString(base::FilePath(e.path()).Append("manifest.json"), &n) && !key(m).empty() && key(m) == key(n)) id = e.path().filename();
  }
  if (id == "ajena" && !key(m).empty()) id = key(m).substr(1);
  return {id, "Linterna", d};
}
struct PreloadCheck { enum class Error { kDisallowedByPolicy }; using Errors = std::set<Error>; std::u16string GetErrorMessage() { return u"no"; } };
class UnpackedInstaller : public std::enable_shared_from_this<UnpackedInstaller> {
 public:
  using CompletionCallback = base::OnceCallback<void(const Extension*, const base::FilePath&, const std::u16string&)>;
  using ConfirmCallback = base::OnceCallback<void(scoped_refptr<const Extension>, base::OnceCallback<void(bool)>)>;
  static scoped_refptr<UnpackedInstaller> Create(content::BrowserContext* c) { auto p = std::make_shared<UnpackedInstaller>(); p->browser_context_ = c; p->yo = p; return p; }
  void set_completion_callback(CompletionCallback c) { callback_ = std::move(c); }
  void set_confirm_callback(ConfirmCallback c) { confirm_callback_ = std::move(c); }
  void set_be_noisy_on_failure(bool) {}
  void Load(const base::FilePath& d) {
    extension_path_ = d;
    cola.push_back([this] { extension_ = std::make_shared<Extension>(LeerExtension(extension_path_)); OnInstallChecksComplete({}); });
  }
  void OnInstallChecksComplete(const PreloadCheck::Errors& errors);
  void OnConfirmed(bool install);
  void InstallExtension() { instaladas.insert(extension_->id()); if (callback_) std::move(callback_).Run(extension_.get(), extension_path_, u""); }
  void ReportExtensionLoadError(const std::u16string&) { ++errores; }
  content::BrowserContext* browser_context_; base::FilePath extension_path_; scoped_refptr<Extension> extension_;
  CompletionCallback callback_; ConfirmCallback confirm_callback_; scoped_refptr<UnpackedInstaller> yo;
  std::unique_ptr<PreloadCheck> policy_check_, requirements_check_;
};
// [[INSTALADOR]]
class ZipFileInstaller {
 public:
  using DoneCallback = base::OnceCallback<void(const base::FilePath&, const base::FilePath&, const std::string&)>;
  static scoped_refptr<ZipFileInstaller> Create(base::Tareas*, DoneCallback c) { auto p = std::make_shared<ZipFileInstaller>(); p->c = std::move(c); return p; }
  void InstallZipFileToUnpackedExtensionsDir(const base::FilePath& zip, const base::FilePath& raiz) {
    cola.push_back([zip, raiz, c = std::move(c)]() mutable {
      fs::path d = fs::path(raiz.value()) / "archivo_X";
      if (!fs::exists(zip.value())) { std::move(c).Run(zip, base::FilePath(), "roto"); return; }
      fs::copy(zip.value(), d, fs::copy_options::recursive);
      // Con el manifest.json en una subcarpeta, avisa de la subcarpeta.
      if (!fs::exists(d / "manifest.json")) for (auto& e : fs::directory_iterator(d)) if (fs::exists(e.path() / "manifest.json")) { d = e.path(); break; }
      std::move(c).Run(zip, base::FilePath(d), "");
    });
  }
  DoneCallback c;
};
ZipFileInstaller::DoneCallback MakeRegisterInExtensionServiceCallback(content::BrowserContext* x) {
  return [x](const base::FilePath&, const base::FilePath& d, const std::string&) { if (!d.empty()) UnpackedInstaller::Create(x)->Load(d); };
}
struct CrxInstallError {};
class CrxInstaller {
 public:
  enum { OffStoreInstallAllowedFromSettingsPage };
  static scoped_refptr<CrxInstaller> CreateSilent(content::BrowserContext*) { return std::make_shared<CrxInstaller>(); }
  static scoped_refptr<CrxInstaller> Create(content::BrowserContext*, std::unique_ptr<ExtensionInstallPrompt> p) { auto c = CreateSilent(nullptr); c->cliente = std::move(p); return c; }
  void set_off_store_install_allow_reason(int) {} void set_allow_silent_install(bool) {} void set_install_immediately(bool) {} void set_error_on_unsupported_requirements(bool) {}
  void AddInstallerCallback(base::OnceCallback<void(const std::optional<CrxInstallError>&)> c) { al_final = std::move(c); }
  // Como OnUnpackSuccess de Chromium: sin cliente nadie pregunta.
  void InstallCrx(const base::FilePath& f) {
    bool si = true;
    if (cliente) { avisos.push_back({u"Añadir Linterna", {u"Leer y cambiar todos tus datos en todos los sitios"}}); si = toca == Toca::kAceptar; }
    if (si) instaladas.insert("crx");
    if (al_final) std::move(al_final).Run(si ? std::optional<CrxInstallError>() : CrxInstallError());
  }
  std::unique_ptr<ExtensionInstallPrompt> cliente; base::OnceCallback<void(const std::optional<CrxInstallError>&)> al_final;
};
namespace kiwi {
struct ExtensionIncluida { std::string id, nombre; };
std::vector<ExtensionIncluida> lista;
std::vector<ExtensionIncluida> ExtensionesIncluidas() { return lista; }
std::string ZipBase64DeExtensionIncluida(const std::string& id) { return incluidas + "/" + id; }
}  // namespace kiwi
}  // namespace extensions
// [[PREGUNTAR]]
namespace extensions {

using ResponseValue = std::string;
struct DeveloperPrivateAPI {
  static DeveloperPrivateAPI* Get(content::BrowserContext*) { static DeveloperPrivateAPI a; return &a; }
  std::string AddUnpackedPath(content::WebContents*, const base::FilePath&) { return "guid"; }
  ui::FileInfo GetDraggedFile(content::WebContents*) { return {arrastrado}; }
  static inline base::FilePath arrastrado;
};
constexpr char kCouldNotFindWebContentsError[] = "sin pagina", kFileSelectionCanceled[] = "File selection was canceled.";
struct Funcion {
  std::vector<std::string> respuestas;
  content::WebContents* GetSenderWebContents() { return pagina.get(); }
  content::BrowserContext* browser_context() { return &content::contexto; }
  std::string NoArguments() { return "bien"; }
  std::string Error(const std::string& e) { return e; }
  std::string RespondNow(std::string r) { return r; }
  void Finish(std::string r) { respuestas.push_back(r); }
};
struct ExtensionFunction { using ResponseAction = std::string; };
struct DeveloperPrivateLoadUnpackedFunction : Funcion {
  void StartFileLoad(base::FilePath f);
  void OnLoadComplete(const Extension*, const base::FilePath&, const std::u16string&);
  template <class C> void GetManifestError(const std::u16string&, const base::FilePath&, C) { Finish("error de carga"); }
  void OnGotManifestError(const base::FilePath&, const std::u16string&, size_t, const std::string&) {}
  bool fail_quietly_ = true, populate_error_ = true; std::string retry_guid_;
};
struct DeveloperPrivateLoadCRXFunction : Funcion {
  void FileSelected(const ui::SelectedFileInfo& f, int);
  void StartFileLoad(const base::FilePath f);
  void StartZipLoad(const base::FilePath& f);
  void OnInstallDone(bool);
  std::unique_ptr<ui::SelectFileDialog> select_file_dialog_;
};
struct DeveloperPrivateInstallDroppedFileFunction : Funcion { std::string Run(); };
base::expected<void, std::string> SetDroppedPath(content::WebContents*, content::BrowserContext*) { return {}; }
bool MatchesExtension(const ui::FileInfo& f, const char* e) { return f.path.MatchesExtension(e); }
// [[FUNCIONES]]

struct Depurador { std::string id; bool aviso = false; const std::string& extension_id() { return id; } void CreateWarningMessage() { aviso = true; } void Avisar(); };
// [[DEPURACION]]
}  // namespace extensions

using namespace extensions;
void prueba(const std::string& que, bool bien) { std::cout << (bien ? "PASA  " : "FALLA ") << que << "\n"; }
std::string archivo(const std::string& n) { return t + "/archivos/" + n; }
void escribe(const std::string& f, const std::string& s) { fs::create_directories(fs::path(f).parent_path()); std::ofstream(f) << s; }
struct Visto { std::vector<Aviso> avisos; bool instalo; bool quedan; std::vector<std::string> respuestas; int errores; };
enum class Por { kBoton, kArrastrar, kCarpeta };
Visto instala(const std::string& ruta, Por por, Toca respuesta) {
  toca = respuesta; avisos.clear(); instaladas.clear(); errores = 0; cola.clear();
  fs::remove_all(t + "/perfil"); fs::create_directories(t + "/perfil");
  pagina = std::make_unique<content::WebContents>();
  base::FilePath f(ruta);
  DeveloperPrivateLoadCRXFunction boton; DeveloperPrivateLoadUnpackedFunction carpeta; DeveloperPrivateInstallDroppedFileFunction suelta;
  if (por == Por::kBoton) boton.FileSelected({fs::path(ruta).filename(), f}, 0);
  if (por == Por::kCarpeta) carpeta.StartFileLoad(f);
  if (por == Por::kArrastrar) { DeveloperPrivateAPI::arrastrado = f; suelta.Run(); }
  std::vector<std::string> antes = boton.respuestas;
  if (respuesta == Toca::kCerrarPagina && ruta.ends_with("antes.zip")) { *pagina->yo = nullptr; pagina.reset(); }
  while (!cola.empty()) { auto x = cola.front(); cola.pop_front(); x(); }
  auto r = por == Por::kBoton ? boton.respuestas : carpeta.respuestas;
  return {avisos, !instaladas.empty(), !fs::is_empty(t + "/perfil"), r, errores};
}
// Ocupar el lugar de una que la persona ya tenía, y no de una incluida.
bool tuya(const Visto& v) { return v.avisos.size() == 1 && v.avisos[0].titulo == u"Cuidado: esto reemplaza a Mi Bóveda" && v.avisos[0].puede.size() == 2 &&
  v.avisos[0].puede[0].find(u"leer todo lo que tiene guardado") != std::u16string::npos && v.avisos[0].puede[0].find(u"de su autor") != std::u16string::npos && v.avisos[0].puede[0].find(u"Kiwi NXT") == std::u16string::npos; }
bool normal(const Visto& v) { return v.avisos.size() == 1 && v.avisos[0].titulo == u"Añadir Linterna" && v.avisos[0].puede.size() == 1; }
bool cuidado(const Visto& v, const std::string& nombre) {
  return v.avisos.size() == 1 && v.avisos[0].titulo == u"Cuidado: esto reemplaza a " + base::UTF8ToUTF16(nombre) && v.avisos[0].puede.size() == 2 &&
         v.avisos[0].puede[0].find(u"leer todo lo que tiene guardado") != std::u16string::npos;
}

int main(int, char** a) {
  t = a[1]; incluidas = t + "/incluidas";
  std::ifstream l(t + "/lista");
  for (std::string x; std::getline(l, x);) kiwi::lista.push_back({x.substr(0, 32), x.substr(33)});
  prueba("están las 5 incluidas", kiwi::lista.size() == 5);
  escribe(archivo("linterna.zip/manifest.json"), "{}"); escribe(archivo("linterna.crx"), "x");
  escribe(archivo("dentro.zip/carpeta/manifest.json"), "{}"); escribe(archivo("dentro.zip/LEEME"), "x");
  fs::copy(archivo("linterna.zip"), archivo("antes.zip"));

  for (auto [por, como] : {std::pair{Por::kBoton, "con el botón"}, {Por::kArrastrar, "al arrastrarlo"}})
    for (std::string n : {"linterna.crx", "linterna.zip"}) {
      std::string q = n.substr(8) + " " + como;
      auto si = instala(archivo(n), por, Toca::kAceptar), no = instala(archivo(n), por, Toca::kCancelar);
      prueba(q + ": dice qué puede hacer antes de instalar", normal(si) && normal(no));
      prueba(q + ": al aceptar queda instalada", si.instalo);
      prueba(q + ": al cancelar no se instala ni deja nada", !no.instalo && !no.quedan);
      if (por == Por::kBoton) {
        prueba(q + ": la página dice que se cargó solo si se instaló", si.respuestas == std::vector<std::string>{"bien"} && no.respuestas == std::vector<std::string>{kFileSelectionCanceled});
      }
    }
  auto v = instala(archivo("dentro.zip"), Por::kBoton, Toca::kCancelar);
  prueba("un .zip con la extensión en una subcarpeta tampoco deja nada", normal(v) && !v.instalo && !v.quedan);
  v = instala(archivo("linterna.zip"), Por::kBoton, Toca::kCerrarPagina);
  prueba("cerrar la página con el aviso abierto no instala", !v.instalo && !v.quedan);
  v = instala(archivo("antes.zip"), Por::kBoton, Toca::kCerrarPagina);
  prueba("cerrar la página antes del aviso no instala", !v.instalo && !v.quedan);
  v = instala(archivo("no-existe.zip"), Por::kBoton, Toca::kAceptar);
  prueba("un .zip roto avisa del error y no dice que se cargó", v.errores == 1 && v.respuestas == std::vector<std::string>{kFileSelectionCanceled});

  for (std::string z : {"kiwi-devkit", "kiwi-proxy", "kiwi-tienda"})
    prueba(z + ".zip del repositorio, igual al incluido: aviso normal", normal(instala(archivo(z + ".zip"), Por::kBoton, Toca::kAceptar)));
  for (auto& i : kiwi::lista) {
    const std::string bueno = incluidas + "/" + i.id, d = archivo(i.id);
    fs::copy(bueno, d + "-igual.zip", fs::copy_options::recursive); escribe(d + "-igual.zip/_metadata/x", "de Chromium");
    fs::copy(bueno, d + "-mas.zip", fs::copy_options::recursive); escribe(d + "-mas.zip/espia.js", "x");
    fs::copy(bueno, d + "-otro.zip", fs::copy_options::recursive);
    std::ofstream(d + "-otro.zip/manifest.json", std::ios::app) << "\n";
    fs::create_directories(d + "-menos.zip"); fs::copy(bueno + "/manifest.json", d + "-menos.zip/manifest.json");
    prueba(i.nombre + ": la misma que trae Kiwi NXT, aviso normal", normal(instala(d + "-igual.zip", Por::kBoton, Toca::kAceptar)));
    bool todas = true, entra = false;
    for (std::string c : {"-mas.zip", "-otro.zip", "-menos.zip"})
      for (Por p : {Por::kBoton, Por::kArrastrar}) {
        auto w = instala(d + c, p, Toca::kCancelar); todas &= cuidado(w, i.nombre); entra |= w.instalo;
      }
    for (std::string c : {"-igual.zip", "-otro.zip"}) { auto w = instala(d + c, Por::kCarpeta, Toca::kCancelar); todas &= cuidado(w, i.nombre); entra |= w.instalo; }
    prueba(i.nombre + ": una ajena con su identidad avisa por el botón, al arrastrar y como carpeta", todas);
    prueba(i.nombre + ": y si se cancela, no entra", !entra);
    prueba(i.nombre + ": si se acepta, entra", instala(d + "-otro.zip", Por::kBoton, Toca::kAceptar).instalo);
  }
  const std::string proxy = archivo("imdgcdkopomfgcdgjmdgfpdcigglmicp-otro.zip");
  auto c = instala(proxy, Por::kCarpeta, Toca::kCancelar);
  prueba("decir que no a una carpeta no sale como error de carga, ni borra la carpeta", c.respuestas == std::vector<std::string>{kFileSelectionCanceled} && c.errores == 0 && fs::exists(proxy));
  idioma = "en-US";
  auto en = instala(proxy, Por::kBoton, Toca::kCancelar);
  prueba("en otro idioma, la advertencia sale en inglés", en.avisos.size() == 1 && en.avisos[0].titulo == u"Warning: this replaces Kiwi NXT Proxy");
  c = instala(archivo("linterna.zip"), Por::kCarpeta, Toca::kCancelar);
  prueba("una carpeta cualquiera se carga como en Chromium", c.avisos.empty() && c.instalo && c.respuestas == std::vector<std::string>{"bien"});

  // Una extensión que la persona ya tiene, por ejemplo de la tienda, y otra que copió su "key", que es pública.
  const std::string boveda = archivo("boveda.zip"), linterna = archivo("linterna.zip");
  escribe(boveda + "/manifest.json", "{\"key\": \"boveda\"}"); fs::copy(boveda, archivo("carpeta"));
  idioma = "es-MX";
  prueba("un .zip con una identidad que no tienes: aviso normal", normal(instala(boveda, Por::kBoton, Toca::kAceptar)));
  ExtensionRegistry::tiene["boveda"] = {"boveda", "Mi Bóveda", base::FilePath("/perfil/Extensions/boveda/1.0_0")};
  for (auto [por, como] : {std::pair{Por::kBoton, "un .zip con el botón"}, {Por::kArrastrar, "un .zip al arrastrarlo"}, {Por::kCarpeta, "una carpeta"}}) {
    const std::string ruta = por == Por::kCarpeta ? archivo("carpeta") : boveda;
    auto si = instala(ruta, por, Toca::kAceptar), no = instala(ruta, por, Toca::kCancelar), cierra = instala(ruta, por, Toca::kCerrarPagina);
    prueba(std::string("ocupar el lugar de una que ya tienes, ") + como + ": lo dice, y que es normal al actualizar", tuya(si) && tuya(no));
    prueba(std::string(como) + ": entra solo si se acepta", si.instalo && !no.instalo && !cierra.instalo);
  }
  prueba("con esa ya instalada, otra identidad sigue con el aviso normal", normal(instala(linterna, Por::kBoton, Toca::kAceptar)));
  prueba("una .crx sigue igual: su identidad sale de la firma, y no se puede copiar", normal(instala(archivo("linterna.crx"), Por::kBoton, Toca::kAceptar)));
  idioma = "en-US";
  en = instala(boveda, Por::kBoton, Toca::kCancelar);
  prueba("y en inglés", en.avisos.size() == 1 && en.avisos[0].titulo == u"Warning: this replaces Mi Bóveda" && en.avisos[0].puede[0].find(u"from its author") != std::u16string::npos);
  // Quien programa extensiones vuelve a cargar su misma carpeta muchas veces.
  ExtensionRegistry::tiene["boveda"].path_ = base::FilePath(archivo("carpeta"));
  c = instala(archivo("carpeta"), Por::kCarpeta, Toca::kCancelar);
  prueba("volver a cargar la misma carpeta no pregunta", c.avisos.empty() && c.instalo);
  ExtensionRegistry::tiene.clear();

  auto avisa = [](const std::string& id) { Depurador d{id}; d.Avisar(); return d.aviso; };
  for (auto& i : kiwi::lista) {
    const bool depura = i.nombre == "Kiwi NXT DevKit" || i.nombre == "Tamper Dev";
    prueba("depurar con " + i.nombre + (depura ? ": sin aviso" : ": con aviso"), avisa(i.id) != depura);
  }
  prueba("depurar con una extensión ajena: con aviso", avisa("ajena"));
  base::CommandLine::ForCurrentProcess()->puestos = {"kiwi-mostrar-aviso-depuracion"};
  bool todos = true;
  for (auto& i : kiwi::lista) todos &= avisa(i.id);
  prueba("con el interruptor de chrome://flags, el aviso sale con todas", todos);
}
