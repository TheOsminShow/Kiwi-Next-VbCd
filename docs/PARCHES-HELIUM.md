# Los parches de Helium en Kiwi NXT

Revisión de los 471 parches de [Helium](https://github.com/imputnet/helium/tree/main/patches), uno por uno, hecha el 29 dic 2026 contra el commit [`1e76334`](https://github.com/imputnet/helium/tree/1e76334f58f7e5b8098e1724c1196fb901cdd759/patches). Helium y Kiwi NXT usan la misma versión de Chromium, la 159.0.8154.112, así que se pudieron comparar línea por línea.

La licencia de Helium es la GPL-3.0, la misma de este proyecto. Cada parche nuestro dice en su primera línea de dónde viene.

## 1. Resumen del diagnóstico

| Grupo | Cuántos | Resultado |
|---|---|---|
| `helium/core` | 168 | Aquí está casi todo lo útil. La tabla completa está en la sección 4 |
| `helium/ui` | 122 | 2 pasados. Los demás cambian la ventana de la PC (barras, menús, panel lateral), que en Android es otro código |
| `ungoogled-chromium` | 82 | Ya vienen en nuestra base, casi todos idénticos. 12 son solo para Windows |
| `helium/settings` | 32 | Son las páginas de ajustes de la PC. En Android los ajustes son pantallas propias, y las hicimos aparte |
| `helium/macos`, `helium/windows` y `helium/linux` | 33 | No aplican: son de esos sistemas |
| `brave`, `inox`, `iridium`, `bromite` y `debian` | 21 | Los de `inox`, `iridium`, `bromite` y `debian` ya vienen en nuestra base, algunos con otro nombre. Los 8 de `brave` son de PC, y 4 de ellos son para los contenedores |
| `upstream-fixes` | 7 | 3 pasados ahora, 2 ya estaban, 2 no hacen falta |
| `helium/build` | 6 | Son para las máquinas donde Helium compila. No aplican |

## 2. Lo que se pasó ahora

Los 19 parches están en `patches/KiwiNext/`, en las mismas carpetas que usa Helium. Los 3 arreglos de Chromium se quitan cuando nuestra versión ya los traiga. Los que hicimos nosotros empiezan con `kiwi-`.

| Parche | Qué hace | Origen | Privacidad | Carga |
|---|---|---|---|---|
| `helium/core/disable-page-preloading` | Con la precarga apagada, como viene, el navegador ya no aprende ni guarda en disco qué servidores usa cada sitio que visitas. Borra lo que ya había guardado | Versión propia | Mejora | Baja |
| `helium/core/disable-google-features` | Las páginas ya no mandan estadísticas al proceso principal, y Chromium ya no sigue cada script para etiquetar anuncios. Eso lo hace uBlock Origin. Completa `proteccion-6` | Helium, lo que sirve en Android | Mejora | Baja |
| `helium/core/kiwi-buscar-sin-ubicacion` | Las búsquedas con Google ya no llevan tu ubicación pegada, aunque le hayas dado permiso a google.com | Propio. El de Helium, copiado tal cual, volvía a encender un código viejo de Android que sí la manda | Mejora | Igual |
| `helium/core/clean-omnibox-suggestions` | La barra de direcciones ya no ofrece "Administrar contraseñas" ni "Revisión de seguridad", que dependen de Google | Helium | Igual | Igual |
| `helium/core/omnibox-suggestions` | 2 interruptores: sugerencias del historial y de los marcadores. Vienen encendidos | Helium, con ajustes de Android | Mejora si los apagas | Baja si los apagas |
| `helium/core/noise/kiwi-perfil-privacidad` | El segundo perfil del ruido. Ver la sección 3 | Propio, sobre el ruido de Helium | Mejora | Igual |
| `helium/core/noise/kiwi-zona-horaria` | Eliges la zona horaria que ven los sitios | Propio | Mejora con VPN o proxy | Igual |
| `helium/core/kiwi-wifi-con-inicio-de-sesion` | Si una página no carga porque la wifi pide iniciar sesión, como en un hotel, lo dice y abre la página de esa red | Versión propia de `connectivity-check`, sin servidor | Igual | Igual |
| `helium/core/network/kiwi-ech-opcional` | En **Avanzado**, un ajuste para apagar ECH cuando una red o un sitio falla con él. Viene encendido. Si una página no carga y puede ser por eso, el navegador ofrece probar sin él | Versión propia de `disable-ech-flag` | Baja solo mientras lo apagues | Igual |
| `helium/core/network/kiwi-pedido-partido-al-proxy` | **Partir el inicio de las conexiones seguras** (`proteccion-5`) sirve también con proxies HTTP: el pedido, que va sin cifrar y dice el nombre del sitio, sale en cuatro trozos. Viene apagado | Propio, amplía `split-clienthello` (INFORME 10.85) | Mejora si lo enciendes | Igual |
| `helium/core/network/kiwi-llamadas-con-proxy` | Si el navegador o una extensión usa un proxy, las llamadas de los sitios (WebRTC) solo pasan por servidores. En **Avanzado**, un interruptor lo apaga para quien no logre conectarlas (INFORME 10.108) | Propio, amplía `kiwi-perfil-privacidad` | Mejora | Igual. Con un proxy, algunas llamadas no conectan |
| `helium/core/noise/kiwi-dibujos-reforzados` | Ruido más fuerte en los dibujos: con Helium, solo en Incógnito; con Privacidad Kiwi, en todas las pestañas (INFORME 10.110) | Propio, se suma al de `proteccion-1` sin cambiarlo | Mejora | Una cuenta más por punto, solo cuando la página lee un dibujo. Un editor de fotos puede guardar colores apenas distintos |
| `helium/core/noise/kiwi-pantalla-comun` | Con Privacidad Kiwi, la pantalla que ve un sitio es la de un teléfono común parecido (INFORME 10.110) | Propio, amplía `kiwi-perfil-privacidad` | Mejora | Igual |
| `helium/ui/kiwi-texto-al-zoom` | **Ajustar el texto al hacer zoom**, en Accesibilidad, apagado de fábrica (INFORME 10.110) | Propio. La idea es de Kiwi Browser | Igual. Encendido, un sitio puede notar que el texto se acomodó | Nada si está apagado |
| `helium/core/kiwi-atajos-de-busqueda` | 72 sitios famosos con `!` en la barra de direcciones: `!yt gatos` o `gatos !yt` buscan en YouTube. Usa la búsqueda en sitios de Chromium, que en Android venía apagada. Un interruptor en Ajustes los quita | Versión propia de `add-native-bangs`, sin servidor | Igual: no consulta nada por internet mientras escribes | Igual |
| `helium/core/noise/kiwi-ruido-graficos` | Ruido en lo que las páginas leen de WebGL y WebGPU, en los 2 perfiles. Ver la sección 3 | Propio, sobre el ruido de Helium | Mejora | Igual, salvo páginas que leen dibujos grandes en cada cuadro |
| `helium/core/noise/kiwi-perfil-al-volver-a-encender` | Al apagar o encender el ruido, las pestañas abiertas se enteran enseguida de la regla de las llamadas (WebRTC) de Privacidad Kiwi (INFORME 10.106) | Propio, amplía `kiwi-perfil-privacidad` | Mejora | Igual |
| `helium/core/noise/kiwi-ruido-solo-al-destino` | El ruido del sitio al que vas ya no le llega a la página que dejas (INFORME 10.106) | Propio, corrige el aviso de `noise/core` de Helium | Mejora | Igual |
| `helium/ui/improve-flags-webui` | `chrome://flags` dice si "Default" significa encendido o apagado, y muestra la descripción completa en el teléfono | Helium | Igual | Igual |
| `helium/ui/generate-standard-qr-codes` | Los códigos QR de Compartir salen normales, sin el dinosaurio, y se leen mejor | Helium | Igual | Igual |
| `upstream-fixes/devtools-detached-contents-context` | El navegador ya no se cierra si una extensión depura una página justo cuando esa página se cierra | Arreglo de Chromium, por Helium | Igual | Igual |
| `upstream-fixes/template-url-prefix-lookup` | Escribir en la barra ya no recorre toda la lista de buscadores en cada tecla | Arreglo de Chromium, por Helium | Igual | Baja |
| `upstream-fixes/webui-nav-menu-focus-visible` | En `chrome://extensions` ya no queda un marco pintado al tocar una opción del menú | Arreglo de Chromium, por Helium | Igual | Igual |

Ninguno toca el aislamiento de sitios, la zona de pruebas (sandbox) ni las actualizaciones de seguridad de Chromium.

## 3. El ruido: predeterminado (Helium) y Privacidad Kiwi

El ruido cambia un poco lo que una página puede medir del teléfono, para que no pueda reconocerlo aunque borres las cookies. Está en **Ajustes > Privacidad y seguridad > Protección contra el rastreo > Perfil del ruido**. Viene en el predeterminado.

El motor del ruido de Helium ya estaba completo en `proteccion-1`: imágenes, sonido, núcleos del procesador y separación por sitio. Privacidad Kiwi incluye todo eso y agrega lo demás.

| Qué puede ver un sitio | Predeterminado (Helium) | Privacidad Kiwi |
|---|---|---|
| Imágenes que dibuja la página (canvas) | Con ruido distinto en cada sitio, y más fuerte en Incógnito | Con el ruido más fuerte en todas las pestañas |
| Sonido (audio) | Con ruido. Ver **Hasta dónde protege** | Igual |
| Núcleos del procesador | Cambiados | Igual |
| Dibujos de WebGL y WebGPU en un lienzo, leídos punto por punto | Con ruido, por cualquier camino | Igual |
| Dibujos escondidos de WebGPU, que la página nunca muestra | Con ruido | Igual |
| Dibujos escondidos de WebGL | Sin ruido | Con ruido |
| Resultados de cálculo de WebGPU | Exactos | Exactos, para no romper juegos ni inteligencia artificial |
| Reloj de la tarjeta gráfica (WebGPU) | Lo ve | No lo ve |
| Modelo exacto de los gráficos | Lo ve, por ejemplo "Adreno 642L" | Ve uno común de la misma generación, por ejemplo "Adreno 618" |
| Modelo del teléfono | Lo ve si lo pide | Vacío |
| Memoria | La real, redondeada | 4 GB como mucho |
| Tipo y velocidad de la conexión | Los reales, redondeados | Siempre los mismos. Tampoco avisa cuando cambias de red |
| Voces instaladas | Todas, y delatan tus idiomas | Solo las de tu idioma principal |
| Lista de idiomas | Completa | Solo el primero, como en Incógnito |
| Tamaño de la pantalla | El real | El de un teléfono común parecido, que puede cambiar de un sitio a otro. Por ejemplo, 360 × 740 se ve como 360 × 780, 800 u 804 |
| Medidas de textos y elementos | Exactas | Con un cambio de menos de 0.0004 %, distinto en cada sitio. Ver **Hasta dónde protege** |
| Dirección real detrás de un proxy, en las llamadas (WebRTC) | No, salvo que apagues **Proteger las llamadas cuando hay un proxy** | Nunca |

**Cómo está cuidado**

- Los scripts de la página y las cabeceras que recibe el servidor dicen lo mismo. Una contradicción delata más que el dato real.
- Los valores son de un teléfono común. La memoria nunca sube, para que los sitios no manden páginas más pesadas.
- Apagado no cuesta nada, y encendido casi nada: son cuentas pequeñas solo cuando la página pregunta.
- Se puede quitar por sitio con el permiso del ruido.

**Hasta dónde protege**

El ruido del sonido y el de las medidas sirven contra los rastreadores comunes, que toman el dato tal como sale. No frenan a un sitio que se proponga a propósito quitar ese ruido. Es un límite conocido (INFORME 10.106). No cuentes con esas dos filas como si fueran un candado.

El ruido fuerte de los dibujos aguanta mucho más que el normal, pero tampoco es un candado. Un sitio que lo busque a propósito puede notar que hay ruido.

El tamaño de la pantalla cambia solo en teléfonos de 18:9 o más largos. En teléfonos 16:9, tabletas y plegables abiertos se ve el real, y también en pantalla completa, para no cortar los videos. La parte de la pantalla donde se ve la página sigue siendo la real, porque los sitios la necesitan para acomodarse.

**Qué precio tiene**

- Algún sitio puede pedir más veces que demuestres que no eres un robot.
- Las llamadas dentro de una página pueden fallar si el sitio no tiene un servidor propio para ellas.
- Hay que volver a cargar las páginas abiertas después de cambiarlo.
- Una página que haga sus cálculos dibujando con WebGL y guardándolos como colores, como los programas viejos de TensorFlow.js, puede dar resultados un poco distintos. Se arregla quitando el ruido en ese sitio.

**¿No basta con borrar los datos?** Borrar los datos, a mano o al salir, quita las cookies y también cambia el ruido. Con cualquiera de los 2 perfiles, el sitio te ve como alguien nuevo en lo que el ruido cambia. Lo que no cambia al borrar es lo demás: modelo, gráficos, voces, idiomas, medidas. Eso es lo que cubre Privacidad Kiwi. Además, antes, borrar los datos de **un solo sitio** no le cambiaba el ruido. Ahora sí, en los 2 perfiles.

**Lo que ningún perfil cambia:** tu dirección IP, tu cuenta si inicias sesión, el tamaño de la parte donde se ve la página y la forma en que el navegador inicia la conexión segura. Los precios también dependen de tu ubicación, la fecha y la demanda. Por eso no promete precios más bajos. Lo que hace es quitarles formas de saber que ya habías entrado.

**ECH y el ruido.** Son cosas distintas: el ruido cambia lo que mide la página, y ECH es parte del primer mensaje de la conexión. Apagar ECH no cambia el ruido, pero la conexión deja de parecerse a la de un Chrome normal, y algunos sitios comparan eso. Con Privacidad Kiwi conviene dejarlo encendido. Por eso su ajuste está en la misma pantalla, en **Avanzado**, y lo explica.

**Para comparar precios:** Privacidad Kiwi, VPN o proxy, la zona horaria de ese país y borrar los datos entre una visita y otra.

## 4. `helium/core`, parche por parche

### Ya estaban en Kiwi NXT

| Helium | Dónde está |
|---|---|
| `noise/core`, `noise/canvas`, `noise/audio`, `noise/hardware-concurrency`, `noise/partitions` | `proteccion-1` |
| `ublock-dns-uncloaking` | `proteccion-2` |
| `webrtc-default-handling-policy` | `proteccion-3` |
| `network/global-privacy-control-pref` | `proteccion-4` |
| `network/split-clienthello` | `proteccion-5`, y `kiwi-pedido-partido-al-proxy` para los proxies HTTP |
| `disable-google-features` (primera parte), `remove-dead-web-apis` (lo que sirve) | `proteccion-6` |
| `spoof-chrome-ua-brand` | `proteccion-7` |
| `add-low-power-framerate-flag` | `rendimiento-1`, con ajuste propio |
| `ublock-selector-tokens` | `rendimiento-2` |
| `drop-late-event-ack-tasks` | `kiwi-eventos-sin-tarea-de-estadistica` |
| `disable-stack-profiler` | `kiwi-sin-medidor-interno` |
| `disable-payment-apis` | `kiwi-sin-pagos-web` |
| `disable-non-standard-auth-features` | `kiwi-sin-accesos-especiales` |
| `remove-unused-paks`, `remove-unused-webui-configs`, `remove-unused-ai-resources` | `velocidad-apk-sin-paginas-de-sobra` |
| `clear-data-on-exit` | `salir-borra-los-datos`, versión propia |
| `network/dns-providers` | `kiwi-quad9-en-dns-seguro`, versión propia |
| `add-native-bangs` | `kiwi-atajos-de-busqueda`, versión propia. El de Helium depende de sus servidores; el nuestro lleva la lista dentro |
| `increase-incognito-storage-quota`, `drm-consent` | En la base |
| `infinite-tab-freezing`, `memory-saving-by-default`, `lazy-session-restore` | Android ya congela y descarga pestañas, y se suma `kiwi-ahorro-de-memoria` |
| `disable-history-clusters`, `disable-fedcm-bubble` | Ya están apagados en Android |

### Se podrían pasar, pero no conviene

| Helium | Por qué no |
|---|---|
| Quitar las "sugerencias de optimización" (`kOptimizationHints`, dentro de `disable-google-features`) | Ahorraría algo de memoria al abrir, pero muchas partes de Android dan por hecho que existe. Una versión nuestra ya se cerró por algo parecido. Pide compilar y probar en un teléfono |
| `spoof-extension-downloader-platform` | Las extensiones ya se instalan bien |
| `exclude-irrelevant-flags`, `remove-unused-interstitials`, `flags-setup` | Solo orden o unos pocos KB, con riesgo de romper algo |
| `remove-reading-mode` | En Android sí se usa |
| `crash-reporter-privacy-tweaks`, `crash-reporting-prefs` | Kiwi NXT no manda informes de fallos a nadie |
| `search/force-eu-search-features`, `search/break-favicons`, `search/fix-search-engine-icons`, `search/fix-brave-name`, `search/engine-defaults`, `search/restore-google`, `search/add-kagi-image-search`, `search/omnibox-default-search-icon`, `search/remove-description-snippet-deps` | La lista de buscadores de Kiwi NXT ya funciona, y lo demás es apariencia |
| `fix-instance-id-stuck` | Kiwi NXT ya lo resuelve de otra forma |
| `spoof-chrome-google-voices` | Imita las voces de Chrome en la PC. En Android salen del teléfono |
| `ridiculous-google-compat-exceptions` | Solo sirve para iniciar sesión en Google |
| `reenable-spellcheck-downloads`, `bundled-hyphenation-dictionaries` | Descargas o tamaño extra. Android corrige con el teclado |
| `widevine-vmp` | Es para video protegido en la PC |
| `replace-default-profile-name`, `update-credits`, `unbreak-chromium-link`, `add-component-l10n-support` | Son nombres y créditos de Helium |

### No se pueden

| Helium | Por qué |
|---|---|
| `sync/*` (17 parches), `services-prefs`, `services-schema-nag`, `proxy-extension-downloads`, `component-updates`, `ublock-helium-services` | Dependen de los servidores de Helium |
| `ublock-install-as-component`, `ublock-reconfigure-defaults`, `ublock-setup-sources`, `fixups-component-setup`, `add-component-managed-schema-support` | Es la forma de Helium de incluir uBlock. Aquí ya viene incluido de otra manera |
| `translate/*` (4) y su aviso en `helium/ui` | Son solo el hueco para enchufar un traductor. No traen ningún servidor, ni API, ni traductor, y Helium los deja apagados. Copiarlos no traduciría nada |
| `enable-crlset-compact-serials` | Necesita el actualizador de componentes, que está apagado |
| `pins/*` (8), `tab-cycling-mru`, `close-tabs-to-left`, `mute-tab-context-menu`, `hibernate-tab-context-menu`, `copy-url-tab-context-menu`, `browser-window-context-menu`, `simplify-context-menu`, `shift-right-click-context-menu`, `force-paste-action`, `degoogle-context-menu`, `keyboard-shortcuts`, `custom-keyboard-shortcuts`, `add-middle-click-autoscroll-flag`, `open-new-tabs-next-to-active-tab-option`, `enable-tab-hover-cards`, `enable-back-to-opener`, `disable-touch-ui`, `ui-density-prefs`, `enable-glow-up-features`, `disable-bookmarks-bar`, `bookmark-open-all-confirmation-flag`, `disable-side-panel-flyover`, `disable-top-chrome-webui-preload`, `disable-webui-omnibox`, `disable-actions-for-browser-commands`, `remove-dead-toolbar-actions`, `enable-screenshots` | Son del ratón, del teclado o de la ventana de la PC |
| `onboarding-page`, `custom-profile-avatar`, `change-chromium-branding`, `add-helium-versioning`, `add-update-channel-flag`, `add-updater-preference`, `reenable-update-checks`, `add-default-browser-reject-button`, `update-default-browser-prefs`, `disable-update-toast`, `disable-user-education-nags` | Bienvenida, marca y actualizador de Helium en la PC. Kiwi NXT tiene los suyos |
| `add-arc-importer`, `add-zen-importer`, `disable-unsupported-importers` | Traen datos de otros navegadores de PC |
| `scan-chrome-native-messaging-hosts`, `override-chrome-protocol`, `prioritize-platform-policy-loading`, `remove-google-updater-policies`, `disable-annoying-infobars`, `disable-outdated-build-detector`, `disable-live-caption-completely`, `enterprise-context-info`, `network/keep-doh-with-machine-policies`, `disable-password-manager` | Ese código no está en la app de Android |
| `remove-dead-webui`, `remove-google-account-webui`, `remove-history-sync-promo`, `remove-google-promotional-resources`, `remove-unused-ntp-resources`, `remove-unused-illustrations`, `fix-tab-sync-unreached-error` | Son páginas de la PC que no van en el APK |
| `disable-depot-tools-telemetry`, `rbe-nativelink-config` | Son de las máquinas donde compila Helium |

### Los decide Osmin: suben la carga o bajan la privacidad

| Helium | Qué da | Qué cuesta | Decisión |
|---|---|---|---|
| `web-push-service` | Notificaciones de sitios sin Google | Una conexión siempre abierta (batería) y un servidor ajeno que hay que elegir | No. Decidido el 29 dic 2026 |
| `add-cache-encryption-flag` | Cifra la caché con una llave que se pierde al cerrar | Más trabajo del procesador en cada página. Android ya cifra el almacenamiento | No. Decidido el 29 dic 2026 |
| `network/disable-ech-flag` | Arregla la conexión en algunas redes | Baja la privacidad: la red vuelve a ver a qué sitio entras | Sí, como opción avanzada y apagada de fábrica. Hecho |
| `containers/*` (4), más 4 de `brave` | Pestañas con cookies separadas. Es lo mejor para comparar precios con varias "personas" a la vez | Más memoria y mucho trabajo: hay que hacer toda la pantalla de Android | Sin decidir. La recomendación es hacerlo como proyecto aparte |
| `connectivity-check` | Detecta la wifi que pide iniciar sesión en una página | El de Helium pregunta a un servidor suyo cuando una página segura no carga. El nuestro no pregunta a ninguno: Android ya hizo esa prueba | Sí. Hecho |
| `translate/*` (4) | Traducir páginas sin Google | Haría falta un servidor, y el texto de la página saldría a él | Solo si Helium ya tenía el servidor puesto. No lo tiene, así que no |

## 5. `helium/ui` y `helium/settings`

- **Pasados:** `improve-flags-webui` y `generate-standard-qr-codes`.
- **Ya hay algo parecido:** `compact-debugger-warning` (`kiwi-sin-aviso-depuracion`), `helium-noise-page-info` (el permiso del ruido por sitio), y de los ajustes `helium-noise-settings`, `omnibox-suggestions-settings`, `clear-data-on-exit-settings` y `drm-settings`.
- **Se podrían pasar, pero son apariencia:** `add-more-zoom-presets`, `square-ntp-monograms`, `style/*`, `tab-favicon-retention`, `remove-devtools-annoyances`.
- **No se pueden:** el resto (barra de herramientas, panel lateral, pestañas verticales, vista dividida, marco de la ventana, modo zen, menús). Están hechos con piezas que Chromium solo usa en la PC.

## 6. Plan de trabajo

| # | Tarea | Estado |
|---|---|---|
| 1 | Clasificar los 471 parches | Hecho |
| 2 | Pasar los que sirven y organizarlos por carpetas | Hecho: 14 parches |
| 3 | Perfil Privacidad Kiwi y zona horaria | Hecho |
| 4 | Comprobar que entran limpios en Chromium 159 | Hecho |
| 5 | Compilar los archivos de C++ que cambian | Hecho: 44 de 46, en una compilación parcial para Linux. Los otros 2 solo existen en Android |
| 6 | Compilar el APK completo | Falta. Lo lanza Osmin |
| 7 | Probar en un teléfono con la lista de la sección 7 | Falta |
| 8 | Decidir los de la tabla "Los decide Osmin" | Hecho con 5. Faltan los contenedores |
| 9 | Apagar `kOptimizationHints` para gastar menos memoria al abrir | Idea para después de la 159 |

## 7. Qué probar en el teléfono

1. Con el perfil predeterminado, abrir varios sitios. Todo tiene que verse igual que antes.
2. Elegir **Privacidad Kiwi**, recargar y entrar a una página que muestre la huella del navegador. Tienen que salir 4 GB de memoria, un modelo de gráficos común (a veces coincide con el real) y el modelo del teléfono vacío.
3. Cerrar y abrir el navegador, y volver a entrar a esa página: la huella tiene que cambiar.
4. Borrar los datos de un solo sitio y recargarlo: también tiene que cambiar.
5. Elegir una zona horaria, aceptar el reinicio y ver la hora en una página que la muestre. Una extensión tiene que seguir viendo la del teléfono.
6. Con un proxy, probar una página de fugas de WebRTC: no tiene que salir tu dirección real.
7. Jugar algo en 3D y ver un mapa con cada perfil: no tienen que verse raros ni más lentos.
8. Apagar las sugerencias del historial y de los marcadores, y escribir en la barra de direcciones.
9. En una wifi que pida iniciar sesión, sin datos móviles: abrir una página. Tiene que salir "Esta red pide iniciar sesión", y el botón tiene que abrir la página de esa red. Al entrar, la primera página carga sola en poco tiempo.
10. En **Protección contra el rastreo > Avanzado**, poner ECH en "Siempre apagado" y abrir `https://www.cloudflare.com/cdn-cgi/trace`: tiene que decir `sni=plaintext`. Al volver a encenderlo, con DNS seguro, puede decir `sni=encrypted`.
11. Usar el navegador unos días con todo como viene: el aviso de ECH no tiene que salir en páginas que cargan bien.
12. Abrir `pruebas/ruido-graficos.html` con cada perfil, marcar cuál es y ver que todo diga **Bien**.
13. En la barra de direcciones: `!yt`, `!yt gatos`, `gatos !yt` y solo `!`. Después apagar **Sitios famosos con !** en **Búsqueda en sitios** y ver que ya no salgan.
