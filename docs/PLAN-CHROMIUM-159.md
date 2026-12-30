# Plan de trabajo: Kiwi NXT en Chromium 159

> **Estado:** terminado. Se aprobó el 24 de diciembre de 2026, la 159 compiló el 25 (corrida 17) y salió como versión estable el 27, en la `v159.0.8154.112-r3`.
> **Fecha:** 24 de diciembre de 2026.
> **Rama de trabajo:** `claude/aportes`.
> **Revisa y aprueba:** Osmin. **Ejecuta:** Claude.

## 1. En un minuto

- **Problema:** Kiwi NXT usa Chromium 158.0.8127.88 y no tiene los arreglos de seguridad que Google publicó en diciembre.
- **Solución:** pasar a Chromium **159.0.8154.112**, la versión que Google tiene en casi todos los Android.
- **Trabajo:** adaptar 18 de 235 parches, corregir el proxy de las extensiones y preparar los scripts.
- **Tiempo:** entre 1 y 2 horas de adaptación, unas 15 horas de compilación en GitHub y unos 30 minutos de prueba en tu teléfono.
- **Tú decides en 3 momentos:** al aprobar este plan, antes de compilar y antes de publicar.

## 2. Diagnóstico

### 2.1 Cómo está hoy

| Qué se revisó | Resultado |
|---|---|
| Versión de Chromium en Kiwi NXT | 158.0.8127.88 |
| Versión estable de Chrome en Android | 159.0.8154.112 (99.5 % de los teléfonos) |
| Base de Android (ungoogled-chromium-android) | Su última versión es la 158.0.8127.88-1. No hay 159 |
| Base general (ungoogled-chromium) | Ya tiene la 159.0.8154.112-1 |
| Compilación 14 en GitHub | Terminó bien el 24 de diciembre, en 14 h 48 min. También es la 158: no trae estos arreglos |

Arreglos de Chrome que nos faltan, según las notas de Google. Algunos son solo de computadora:

| Fecha | Arreglos | Críticos |
|---|---:|---:|
| 1 de diciembre | 229 | 21 |
| 8 de diciembre | 273 | 6 |
| 15 de diciembre | 236 | 22 |
| 17 de diciembre | 16 | 1 |

### 2.2 Qué pasa con los parches en la 159

Se probaron los 235, en el mismo orden en que los aplica la compilación:

| Capa | Entran | Por adaptar |
|---|---:|---:|
| ungoogled-chromium | 107 de 107 | 0 |
| ungoogled-chromium-android | 79 de 95 | 16 |
| Kiwi NXT | 31 de 33 | 2 |
| **Total** | **217 de 235 (92 %)** | **18** |

De los que entran, 9 lo hacen con un ajuste automático y hay que revisar que cayeran en su lugar.

También se revisaron los argumentos de compilación, las rutas de `build.sh` y las listas de la base. No apareció nada que falte en la 159.

### 2.3 Otros hallazgos

1. **Las extensiones de proxy o VPN podrían no tener efecto.** Un parche de la base hace que el navegador lea el proxy de un lugar y las extensiones lo guardan en otro. Visto en el código, falta probarlo en el teléfono.
2. **Las extensiones no se actualizan solas.** ungoogled-chromium apaga esa consulta para no contactar a Google. Una extensión con una falla se queda así hasta que la reinstales.
3. **No hay política de seguridad.** Falta `SECURITY.md` y un canal privado para reportar fallas.

### 2.4 Árbol de problemas

Se lee de abajo hacia arriba: causas, problema y efectos.

```mermaid
flowchart BT
  C1["La base de Android<br/>no ha publicado la 159"]
  C2["18 parches chocan<br/>con el código nuevo"]
  C3["Los scripts solo aceptan<br/>la versión de la base"]
  C4["No hay un proceso para<br/>avanzar sin la base"]
  P["PROBLEMA<br/>Kiwi NXT se quedó en Chromium 158<br/>sin los arreglos de diciembre"]
  E1["Fallas ya conocidas<br/>siguen abiertas"]
  E2["Menos protección que<br/>navegadores al día"]
  E3["Riesgo al usar<br/>cuentas personales"]
  C1 --> P
  C2 --> P
  C3 --> P
  C4 --> P
  P --> E1
  P --> E2
  P --> E3
  classDef causa fill:#e8f1fb,stroke:#3b6ea5,color:#12263a
  classDef problema fill:#fbe3e0,stroke:#b23a2e,color:#3d0f0a
  classDef efecto fill:#fdf1d6,stroke:#b07d18,color:#3a2a05
  class C1,C2,C3,C4 causa
  class P problema
  class E1,E2,E3 efecto
```

## 3. De dónde sale cada cosa

**Los parches de seguridad salen de Google.** Ya vienen dentro del código de Chromium 159, así que no se copian uno por uno de otro navegador. Los demás proyectos ayudan a que nuestros cambios funcionen sobre esa versión.

| Proyecto | Qué aporta | Qué no hacemos |
|---|---|---|
| **Chromium 159.0.8154.112** (Google) | Todos los arreglos de seguridad del navegador | |
| **ungoogled-chromium 159** | Quita los servicios de Google. Entra completo | |
| **ungoogled-chromium-android 158** | Sigue siendo nuestra base en Android. Se adaptan 16 parches | Cambiar de base |
| **[Kromite](https://github.com/askanen/kromite)** | Guía: ya resolvió en la 159 choques en 27 de los 38 archivos que nos fallan | Usar su APK o copiarlo completo |
| **[Helium](https://github.com/imputnet/helium)** | Ideas para después de la 159 (sección 9) | Usar su binario: es de Linux de escritorio |
| **[Bare](https://github.com/BareBrowser/bare-browser)** | Panel lateral de pestañas de la etapa 3 de la interfaz (sección 9.2). Usa la misma versión de Chromium que nosotros, y su licencia BSD de 3 cláusulas permite tomar código con su crédito | Usar su nombre o su logo |
| **[Vanadium](https://github.com/GrapheneOS/Vanadium)**, [Palladium](https://github.com/WeiguangTWK/Palladium) y [Titanium](https://github.com/jqssun/android-titanium-browser) | Lista de protecciones para comparar | Copiar su código: su licencia es GPL-2.0 y la nuestra GPL-3.0 |

Cómo se usa Kromite, archivo por archivo:

1. Se mira qué cambió Google en la 159.
2. Se compara con la solución de Kromite.
3. Se escribe el cambio en nuestro parche y se lee completo.
4. Si se toma código suyo, se anota el crédito y la licencia en el parche.
5. Se comprueba que entre junto con los demás.

## 4. Objetivos

**General:** publicar un Kiwi NXT con Chromium 159.0.8154.112 que conserve las extensiones y las funciones propias.

| Objetivo específico | Cómo se sabe que se cumplió |
|---|---|
| Adaptar los parches | Entran los 235, sin ajustes automáticos por revisar |
| Poder usar una versión de Chromium más nueva que la base | `scripts/06-probar-version.sh` pasa con la 159 |
| Corregir el proxy de las extensiones | Con una extensión de proxy, cambia la IP que ven los sitios |
| Compilar | GitHub entrega los 2 APK firmados con la misma llave |
| Tener una política de seguridad | `SECURITY.md` publicado y reportes privados activados |

## 5. Árbol de trabajo

```mermaid
flowchart LR
  R["Kiwi NXT en<br/>Chromium 159"]
  R --> A["1. Parches"]
  R --> B["2. Versión y<br/>documentos"]
  R --> C["3. Proxy"]
  R --> D["4. Compilación"]
  R --> F["5. Prueba y<br/>publicación"]
  A --> A1["11 fáciles"]
  A --> A2["4 medianos"]
  A --> A3["3 difíciles"]
  A --> A4["Revisar 9<br/>con ajuste"]
  B --> B1["Scripts y<br/>configuración"]
  B --> B2["SECURITY.md"]
  B --> B3["Informe"]
  C --> C1["Leer el proxy que<br/>pone la extensión"]
  C --> C2["Conservar<br/>chrome://proxy"]
  D --> D1["Tu aprobación"]
  D --> D2["Compilar desde cero"]
  D --> D3["Corregir errores"]
  F --> F1["Probar en<br/>el teléfono"]
  F --> F2["Tu aprobación"]
  F --> F3["Publicar"]
  classDef raiz fill:#1f4e79,stroke:#1f4e79,color:#ffffff
  classDef etapa fill:#dcebf7,stroke:#3b6ea5,color:#12263a
  classDef tarea fill:#ffffff,stroke:#8aa4bd,color:#12263a
  classDef decision fill:#fdf1d6,stroke:#b07d18,color:#3a2a05
  class R raiz
  class A,B,C,D,F etapa
  class A1,A2,A3,A4,B1,B2,B3,C1,C2,D2,D3,F1,F3 tarea
  class D1,F2 decision
```

## 6. Actividades y tiempos

Van en este orden. Los tiempos de compilación salen de las corridas anteriores en GitHub.

| Etapa | Qué se hace | Qué queda | Cómo se comprueba | Tiempo | Quién |
|---|---|---|---|---|---|
| **1. Parches** | Adaptar 18 y revisar 9 | Parches de la 159 en el repositorio | Prueba de los 235 | 30 a 60 min | Claude |
| **2. Versión y documentos** | Separar la versión de Chromium de la versión de la base, escribir `SECURITY.md` e informe | Scripts, configuración y documentos | `06-probar-version.sh` y las pruebas del repositorio | 20 a 40 min | Claude |
| **3. Proxy** | Corregir la lectura del proxy | Un parche nuevo de Kiwi NXT | Entra limpio; el efecto se prueba en la etapa 5 | 10 a 20 min | Claude |
| **4. Compilación** | Compilar desde cero y corregir errores | 2 APK firmados | La compilación termina bien | Unas 15 h, más las correcciones | GitHub y Claude |
| **5. Prueba y publicación** | Instalar y probar | Versión de prueba, luego estable | Lista de la sección 8 | Unos 30 min | Osmin |

**Puntos donde se espera tu aprobación:** antes de la etapa 1, antes de la 4 y antes de publicar en la 5. Los pull requests se abren solo si los pides.

La compilación 14 ya terminó, así que GitHub está libre para la etapa 4.

## 7. Los 18 parches

| Nivel | Parche | Qué cambió en la 159 | ¿Kromite ayuda? |
|---|---|---|---|
| Fácil | `fix-degoogle-core-werror-batch2-150` | El archivo cambió de carpeta | No hace falta |
| Fácil | `fix-safebrowsing-android-password-reuse` | Los archivos cambiaron de carpeta | No hace falta |
| Fácil | `fix-webview-safebrowsing-155` | ungoogled-chromium 159 ya trae ese arreglo: se quitó | No hace falta |
| Fácil | `fix-webview-safebrowsing-154` | Cambió una parte cercana | No hace falta |
| Fácil | `Change-package-name-chromium` | Cambió un comentario al lado | No hace falta |
| Fácil | `Add-save-data-flag` | Cambió una parte cercana | Sí |
| Fácil | `Add-option-to-force-tablet-UI` | Cambiaron las líneas de importación | Sí |
| Fácil | `Add-exit-menu-item` | Cambió una parte cercana del menú | Sí |
| Fácil | `Add-clear-data-on-exit-flag` | Depende del anterior | No hace falta |
| Fácil | `load-crx` | Una línea en una lista | No hace falta |
| Fácil | `kiwi-sin-sugerencias` | Google cambió la condición que apagamos | No |
| Mediano | `android-extensions-support` | Unos 20 choques de 546 cambios. Es el soporte de extensiones | Como guía: el suyo es distinto |
| Mediano | `kiwi-ventanas-de-extension-como-pestanas` | Cambió cómo se abren las ventanas | No |
| Mediano | Quitar `gms.cast` (transmitir a la TV) | Google ya quitó una parte | Sí |
| Mediano | Quitar `gms.common-auth-signin` | Cambiaron 2 archivos | Sí |
| Difícil | `fix-gms-consumer-stubs` (contraseñas y passkeys) | Google agregó código que depende de Play | Sí |
| Difícil | Quitar `gms.vision` (códigos de barras) | Google reescribió el lector | Sí: lo saca de la compilación |
| Difícil | `fix-gms-dangling-deps-158` (actualizador de Play) | Google reescribió el archivo | Sí |

## 8. Prueba en el teléfono

1. **Actualización:** se instala encima de la versión actual sin borrar pestañas, extensiones ni datos.
2. **Extensiones:** uBlock Origin bloquea, el DevKit abre y una `.crx` nueva se instala.
3. **Proxy:** con una extensión de proxy activa, un sitio de "cuál es mi IP" muestra otra dirección. Al apagarla, vuelve la tuya.
4. **Uso diario:** descargas, menú Salir, modo noche y ventanas de extensiones.
5. **Versión:** `chrome://version` dice 159.0.8154.112.
6. **Cerrar y reabrir:** con la página de inicio a la vista, cierra la app desde Recientes y vuelve a abrirla. Repítelo después de instalar limpio, de actualizar desde la 158, de tocar `+`, de elegir el negro puro, de elegir **Estilo de la interfaz > Limpio** y de cambiar cada ajuste nuevo. La r2 falló justo aquí (INFORME 10.72). Hazlo también con una página web abierta, después de estar en ella medio minuto: ahí falló la corrida 25 (INFORME 10.92).

## 9. Riesgos y plan B

| Riesgo | Qué tan probable | Qué se hace |
|---|---|---|
| Errores al compilar, aunque todos los parches entren | Medio: en versiones pasadas la base necesitó arreglos extra, pero lo que tocamos ya compila (sección 11) | Se corrige y se continúa la compilación donde quedó |
| Algo compila pero falla en el teléfono | Medio | Sale primero como versión de prueba. La r7 sigue publicada |
| Google publica la 160 para todos durante el trabajo | Medio | Se termina la 159. La 160 llega después, cuando ungoogled-chromium la tenga |
| Un cambio tomado de Kromite trae un error | Bajo | Se lee cada cambio y se usa como guía, sin copiar a ciegas |
| La 159 se atora | Bajo | Plan B: 158.0.8127.138, que pide adaptar 2 parches y trae 21 de los 29 arreglos críticos del 8, 15 y 17 de diciembre |

**Queda fuera de este plan**, para no mezclar seguridad con funciones nuevas:

1. **Protección contra rastreo** de Helium: ruido en canvas, audio y número de núcleos. Aprobada, va en la etapa que sigue a la 159.
2. **Bloqueo de rastreadores disfrazados** (CNAME) para uBlock Origin, también de Helium. Aprobado para esa misma etapa. Es un cambio grande.
3. **Actualizar las extensiones solas:** descartado, por privacidad. En su lugar, Kiwi NXT Tienda 0.2.0 tiene el botón **Buscar actualizaciones**, que consulta las tiendas solo cuando lo tocas. Ya está hecho.
4. **Interfaz limpia**, con ideas de Bare: va por etapas, en la sección 9.2.
5. **Chromium 160.**

### 9.1 Qué sirve de los otros navegadores

El 24 de diciembre se revisaron todos los repositorios de Helium, además de Kromite, Vanadium, Palladium, Titanium y [chromium_patches](https://github.com/KoffeinFlummi/chromium_patches). La mayoría de los parches de Helium cambia la interfaz de computadora y en Android no hace nada.

**Agregado antes de compilar la 159** (aprobado el 24 de diciembre). Los dos cambian casi todo lo compilado, así que agregarlos después habría obligado a repetir la compilación completa:

| Cambio | Qué da | Prueba hecha aquí |
|---|---|---|
| **Perfil de velocidad de Google** (PGO y orden de funciones) para arm64 | El motor se optimiza según el uso real en teléfonos y arranca leyendo menos del almacenamiento. ungoogled-chromium lo apaga, Kromite 159 lo usa | `gn` lo acepta y 155 archivos compilan sin errores ni avisos, en casi el mismo tiempo. `06-probar-version.sh` revisa que cada versión nueva lo siga trayendo |
| **Quitar realidad virtual y aumentada** | Menos código expuesto a las páginas, 2 permisos menos (`HAND_TRACKING` y `SCENE_UNDERSTANDING_FINE`) y fuera 20 MB de librerías ya compiladas de ARCore, Impress y OpenXR (estaban en el `-smallinstall`). Kromite, Vanadium, Palladium y la versión principal de Titanium también apagan estas opciones | El Java completo, R8 y los recursos pasan, y 49 archivos de C++ compilan con los 2 cambios juntos |

El perfil de velocidad es un archivo de datos que solo se usa al compilar: no va dentro del APK ni agrega conexiones.

No hay una cifra publicada de cuánto acelera el perfil en Android. Se sabrá al medirlo en el teléfono.

Apagar las opciones de realidad virtual no bastaba. Chromium mete siempre un módulo para visores Android XR, y ese módulo trae las librerías de Google. Lo quita el parche `kiwi-sin-realidad-aumentada`.

**Agregado después de compilar la 159** (aprobado el 25 de diciembre, INFORME 10.61). Son cambios chicos en 4 archivos, así que se pueden compilar sobre el árbol de la corrida 17:

| Cambio | Qué da |
|---|---|
| `kiwi-depurar-pagina-cerrada` | El navegador no se cierra si una extensión depura una página que ya no existe |
| `kiwi-guardar-sin-contar-espacio` | Las extensiones con espacio ilimitado, como uBlock Origin, guardan su primer dato sin que se lea antes todo lo guardado |
| `kiwi-eventos-sin-tarea-de-estadistica` | Quita una tarea que se programaba por cada evento de extensión y solo servía para estadísticas |

**Agregado el 26 de diciembre** (INFORME 10.66): la protección contra el rastreo de Helium, el límite de cuadros por segundo y un uBlock Origin más ligero. Son 9 parches y van en la compilación siguiente.

**Para después de la 159:**

| Idea | Por qué espera |
|---|---|
| Lista de certificados revocados (CRLSet) dentro del APK | Hoy no la tenemos, porque se quitó el actualizador de componentes de Google. Incluirla en cada versión evita consultar a un servidor |
| Integridad del flujo de control (CFI), como Vanadium | Es la protección más fuerte que nos falta. Kromite y Titanium no la usan en Android: puede cerrar la app en casos raros y hay que probarla sola |
| WebGPU apagado, aislamiento por origen y permiso de JavaScript rápido por sitio | Kromite ya los tiene con una licencia compatible. Cambian cómo se ven o cuánta memoria usan algunas páginas |
| Quitar del APK la plataforma de segmentación | Desde INFORME 10.65 ya está apagada. Quitar su código ahorraría espacio, pero Kromite lo hace con un parche grande |

**Se descarta:**

1. **Búsqueda rápida de palabras clave** de Helium: solo se nota con miles de buscadores guardados.
2. **Apagar la precarga de páginas:** ya viene apagada en nuestra base.
3. **Palladium como base:** va en la 150, de mayo de 2026, y sus protecciones vienen de Vanadium.
4. **chromium_patches:** son 23 parches de agosto de 2018 para Chromium 67 y 68, con una licencia que prohíbe el uso comercial. Lo útil ya lo tenemos.
5. **[helium-android](https://github.com/Juanoto2012/helium-android)** de Juanoto2012: es una app sobre el WebView de Android, sin código de Chromium ni parches. Además no publica licencia, así que su código no se puede copiar.

### 9.2 Interfaz limpia, por etapas

Pedida por Osmin el 25 de diciembre: una interfaz sencilla y ligera, que sirva en teléfonos pequeños y medianos. Los parches de interfaz de Helium son para computadora, así que de ahí se toman las ideas y no el código.

**Regla (Osmin, 25 de diciembre):** el navegador arranca con la interfaz clásica de Kiwi. La interfaz limpia, al estilo de [Bare](https://github.com/BareBrowser/bare-browser), es una opción que cada quien enciende y ajusta en Ajustes. Nada de esto viene encendido de fábrica.

| Etapa | Qué trae | Estado |
|---|---|---|
| **1. Interruptor "Interfaz limpia"** | Solo el nombre del sitio arriba y una barra inferior con inicio, nueva pestaña, pestañas y menú. Junto con el ahorro de memoria y 3 apagados tomados de Helium | Escrita (INFORME 10.62). Falta compilarla y probarla |
| **2. Lectura** | Nombre del sitio en una pastilla al bajar por la página, elegir qué botones se ven y tema negro puro para pantallas OLED | Escrita (INFORME 10.63). Falta compilarla y probarla |
| **3. Panel lateral de pestañas** | Lista de pestañas que se desliza desde un lado, sobre la página. Adaptada de Bare | Escrita (INFORME 10.64). Falta compilarla y probarla |

**Qué se tomó de Bare para la etapa 3** (su versión 2.3.0):

- Está hecho sobre Chromium 159.0.8154.112, la misma versión que la nuestra. Son 524 parches sin descripción, y cada función está repartida en varios.
- **Panel lateral de pestañas:** un solo archivo, `BareVerticalTabsDrawer.java`, de 1850 líneas, repartido en 10 parches. Trae lista o cuadrícula, se abre del lado izquierdo o del derecho y cierra pestañas al deslizarlas. Se adaptó sin su logo ni su ventana de vidrio, y se conectó a nuestros ajustes.
- **Barra centrada:** no hizo falta. Chromium 159 ya centra el nombre del sitio con la interfaz limpia encendida.
- **Licencia:** BSD de 3 cláusulas, compatible con GPL-3.0. Su aviso de derechos va dentro del archivo y el crédito está en el parche. Se revisó que no viniera de Titanium ni de Palladium, que son GPL-2.0.

Lo que sigue después de estas 3 etapas está en [PLAN-LIGERO-Y-EXTRAS.md](PLAN-LIGERO-Y-EXTRAS.md).

## 10. Cierre

El trabajo se da por terminado cuando:

1. Los 235 parches, menos el que ya trae ungoogled-chromium y más el del proxy, entran en la 159.
2. GitHub entrega los 2 APK firmados.
3. La lista de la sección 8 pasa en tu teléfono.
4. La versión queda publicada en Releases, con tu aprobación.
5. `docs/INFORME.md` cuenta qué se hizo, qué falló y qué se aprendió.

## 11. Avance

| Etapa | Estado | Resultado |
|---|---|---|
| **1. Parches** | ✅ | Los de la base y Kiwi NXT entran en la 159 sin ajustes automáticos. Los 9 que se acomodaban solos se revisaron: todos caían en su lugar |
| **2. Versión y documentos** | ✅ | `config.env` separa la versión de Chromium de la de la base. `SECURITY.md` escrito. Falta que actives los reportes privados en GitHub |
| **3. Proxy** | ✅ en código | Parche `kiwi-proxy-de-extensiones`. Falta probarlo en el teléfono |
| **4. Compilación** | Espera tu aprobación | |
| **5. Prueba y publicación** | Pendiente | |

**Lo que no estaba en el diagnóstico** y habría detenido la compilación:

1. El paso de `build.sh` que crea un archivo vacío fallaba porque la 159 ya no trae esa carpeta.
2. La 159 quitó un argumento de compilación (`android_override_version_name`) y `build.sh` lo seguía pasando.

Los dos están corregidos en `scripts/01-preparar.sh`. Se encontraron al generar los archivos de compilación con el código real de la 159: 92,259 objetivos, sin errores.

**Lo que ya se compiló de verdad**, para llegar a la etapa 4 con menos riesgo:

1. Todo el Java de la app (865 módulos), sin errores.
2. Los 445 archivos de C++ que tocan los parches y otros 1,262 elegidos por riesgo, sin errores.
3. R8, el paso que revisa la app completa: no falta ninguna clase.
4. Los recursos y el manifiesto: la app se llama Kiwi NXT, versión 159.0.8154.112, y nuestros textos están en español e inglés.
5. La página de extensiones, con las mismas revisiones de tipos y estilo que usa Google.

**Revisión del código escrito**, hecha el 24 de diciembre:

1. El árbol que se compiló es idéntico al que arman los parches del repositorio.
2. Se leyeron los parches de Kiwi NXT línea por línea.
3. En los 18 adaptados se comparó cada cambio con el parche original: solo difieren en 47 archivos.
4. No se encontraron errores que corregir.

Después se agregaron los 2 cambios de la sección 9.1 y se repitieron las pruebas con ellos puestos. El detalle está en `docs/INFORME.md`, apartado 10.54.

Queda por ver en la etapa 4 el resto del C++ y la unión final.

## 12. Parches, protecciones y confianza

Revisado el 24 de diciembre, con el código real de la 159 y todos los parches puestos.

### 12.1 Cómo se aplican los parches

Van por capas, siempre en este orden. `scripts/01-preparar.sh` arma la lista y `build.sh` los aplica sobre el código de Google.

| Orden | Capa | Parches | Qué hace |
|---:|---|---:|---|
| 1 | Chromium 159.0.8154.112 | 0 | Ya trae los arreglos de seguridad de Google |
| 2 | ungoogled-chromium 159 | 107 | Quita los servicios de Google |
| 3 | ungoogled-chromium-android 158 | 94 | Lo adapta a Android, con extensiones. 19 van en nuestra versión para la 159, en `patches/adelanto/` |
| 4 | Kiwi NXT | 35 | Lo nuestro: menú, extensiones, DevKit, DNS, proxy y sin realidad virtual |
| 5 | Opciones de compilación | | Nombre del paquete, perfil de velocidad y realidad virtual apagada (`flags/`) |

Los 236 parches entran sin ajustes automáticos.

### 12.2 Quién ya está en la 159

| Navegador | Versión | Qué nos confirma |
|---|---|---|
| **[Kromite](https://github.com/askanen/kromite)** | 159.0.8154.115, 22 de diciembre | La 159 compila en Android con parches parecidos y con el mismo perfil de velocidad |
| **[Titanium](https://github.com/jqssun/android-titanium-browser)** | 159.0.8154.112, 18 de diciembre | Compila en Android con extensiones y sin realidad virtual |
| **[Vanadium](https://github.com/GrapheneOS/Vanadium)** | 159.0.8154.112, 18 de diciembre | Compila sin realidad virtual y con más protecciones que nosotros |
| **[Helium](https://github.com/imputnet/helium)** | 159.0.8154.112, 18 de diciembre | Los parches de ungoogled-chromium funcionan en la 159, en computadora |
| **Brave** | 159.0.8154.113 | Ya la publicó en Android |

La .113, la .114 y la .115 solo cambian el número de versión: tienen los mismos arreglos que nuestra .112.

**Nadie ha publicado todavía ungoogled-chromium-android en la 159.** Esa combinación la estamos haciendo nosotros primero, y por eso la confianza no puede ser del 100 %.

### 12.3 Qué tenemos

1. **Los arreglos de Google de diciembre:** 754, de ellos 50 críticos. Algunos son solo de computadora.
2. **Protección de memoria al compilar**, comprobada en las opciones que recibe el compilador: pila protegida, variables que inician en cero, saltos firmados (PAC y BTI) y límites de arreglos.
3. **Menos exposición:** sin servicios de Google, sin realidad virtual, sin transmisión a la TV, con sensores y sincronización de fondo apagados.
4. **Privacidad de fábrica:** uBlock Origin 1.78.2, DNS cifrado con Quad9, caché separada por sitio y Do Not Track encendido.
5. **Política de seguridad** en `SECURITY.md`.

### 12.4 Qué no tenemos

| Falta | Quién lo tiene | Qué conviene |
|---|---|---|
| **Apagar WebGPU.** 6 de las 22 fallas críticas del 15 de diciembre estaban en Tint, una de sus piezas | Kromite y Vanadium | Se queda encendido en esta versión, por decisión de Osmin (24 de diciembre). Queda para después de la 159. Vanadium lo hace con 1 línea y Kromite con 3 archivos. Algunos juegos, demos 3D o IA dentro de una página podrían dejar de funcionar |
| Aislamiento estricto: cada sitio en su propio proceso | Vanadium y Kromite | Ya se puede encender en `chrome://flags#enable-site-per-process`. De fábrica va como en Chrome, porque gasta mucha memoria en teléfonos de 3 a 4 GB |
| Integridad del flujo de control (CFI) | Vanadium | Después de la 159, en una prueba aparte |
| JavaScript rápido (JIT) con permiso por sitio | Vanadium y Kromite | Después de la 159 |
| Ruido contra rastreo y bloqueo de CNAME para uBlock Origin | Helium | Ya aprobado, para después de la 159 |

Tampoco hay lista de certificados revocados dentro del APK, auditoría externa ni actualización automática. Ningún navegador de esta lista está libre de fallas: lo que más cuenta es actualizar rápido.

### 12.5 Qué tan probable es que compile

Son estimaciones a partir de las pruebas de abajo, no una medición. La única forma de saberlo con certeza es compilar.

| Etapa | Confianza | Por qué |
|---|---:|---|
| Los parches entran | 100 % | Comprobado: 236 de 236 |
| Preparación en GitHub | 97 % | Se corrieron aquí los pasos que cambiaron en la 159 |
| Java, recursos y R8 | 97 % | Se compiló completo aquí, sin errores |
| C++ | 93 % | 1,707 de 39,324 archivos compilados aquí, elegidos por riesgo y sin una sola falla. Entre ellos, los 445 que toca algún parche. El resto no lo toca ningún parche |
| Unión final (`libchrome.so`) | 88 % | No cabe en el disco de aquí. Se cruzaron 34,883 funciones: 23 parecían faltar y ninguna debería dar error, porque nadie las usa o fue falsa alarma |
| Tiempo y espacio en GitHub | 95 % | La 14 terminó con 21 GB libres |

| Resultado | Confianza |
|---|---:|
| **Compila a la primera** (todas las etapas juntas) | **alrededor de 70 %** |
| **Termina compilando, con 1 o 2 correcciones** | **alrededor de 95 %** |
| Funciona bien en el teléfono desde la primera prueba | alrededor de 75 %, porque eso no se puede probar aquí |

Si falla, no se empieza de cero: se corrige el archivo y la compilación continúa donde quedó.

**Lo que más me preocupa es la unión final.** El perfil de velocidad cambia qué código se elimina al final. En una unión de prueba con 4 archivos, dejó viva una parte que en la 158 desaparecía sola (análisis de archivos para empresas, que sigue apagado). Todo lo que esa parte necesita sí está en la compilación, pero ahí es donde puede salir una sorpresa. El detalle está en `docs/INFORME.md`, apartado 10.55.

### 12.6 Qué sigue

El pull request 46 ya está fusionado: `main` compila la 159.

1. Compilar desde `main`. En GitHub tarda unas 15 horas (`continuar_run` vacío). En un servidor de UpCloud, unas 2 horas, con `tutoriales/GUIA-UPCLOUD.md`.
2. Si se detiene, corregir con el informe de errores y seguir desde lo compilado.
3. Instalar el APK en el teléfono y pasar la lista de la sección 8.
4. Publicar, primero como versión de prueba.
