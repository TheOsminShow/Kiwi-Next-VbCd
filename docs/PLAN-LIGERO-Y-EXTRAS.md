# Plan de trabajo: Kiwi NXT ligero de fábrica, con extras opcionales

Fecha: 26 de diciembre de 2026. Pedido por Osmin.

**La idea en una línea:** el navegador arranca ligero, seguro y con la interfaz clásica. Todo lo que gaste más memoria, procesador o gráficos viene apagado, y lo enciende quien tenga un teléfono que lo aguante.

## 1. Respuestas rápidas

| Pregunta | Respuesta |
|---|---|
| ¿Quitar la telemetría arruina el panel de Rendimiento del DevKit? | **No.** Se probó: con esa telemetría apagada pasan las 18 pruebas del panel de Rendimiento y las 17 del panel de Red. El DevKit mide con las herramientas de la propia página y del depurador, no con las estadísticas de Google |
| ¿El reproductor de video y la música con pantalla apagada se pueden agregar a un proyecto GPL-3.0? | **Sí.** El código es de Bare Browser y su licencia es BSD de 3 cláusulas, compatible con GPL-3.0. Solo pide conservar su aviso de derechos, y va dentro de cada archivo |
| ¿Una opción apagada gasta memoria? | No debe gastar. Su código ocupa un poco de espacio en el APK, pero no se carga hasta encenderla. Es una regla de este plan (sección 3) |
| ¿Ya está todo lo de Bare Browser? | **Todo lo que se eligió, sí.** El panel lateral de pestañas, las descargas con otra app, el reproductor con gestos, el menú desde abajo y las ideas del sonido con la pantalla apagada, limpiar enlaces y borrar al salir. Lo que quedó fuera, y por qué, está en la sección 6 |

## 2. Diagnóstico

**Lo que ya hace ligero al navegador:**

1. Perfil de velocidad (PGO) para teléfonos de 64 bits.
2. Sin realidad virtual ni aumentada: 20 MB menos de librerías de Google.
3. Ahorro de memoria de Android encendido: descarga pestañas viejas antes de que el sistema cierre la app.
4. Sin medidor interno, sin pagos web y sin precarga de páginas.

**Lo que se midió de la telemetría** en el APK publicado de la 159:

- Hay 591 direcciones de Google anuladas en el motor y 37 en la parte de Android. Estadísticas, experimentos y reportes ya no salen del teléfono.
- En esa versión siguen trabajando **dentro** del teléfono dos sistemas que aquí no sirven: el que clasifica cómo usas el navegador y el que guarda estadísticas en el almacenamiento. No envían nada, pero gastan. La etapa 4 los apaga.

**Lo que faltaba:** un modo que junte los ajustes de rendimiento. Ya está escrito (6.4).

## 3. Reglas

1. **De fábrica:** interfaz clásica, consumo bajo, uBlock Origin, extensiones MV2 y MV3.
2. **Todo extra viene apagado** y dice qué gasta de más.
3. **Un extra apagado no carga nada:** ni memoria, ni procesador, ni tareas de fondo.
4. **El modo ligero nunca baja la seguridad.** El aislamiento de sitios y los avisos de descargas peligrosas no se apagan para ahorrar.
5. **Sin Google** y con licencias compatibles. De Titanium (GPL-2.0) se toman ideas, no código.

## 4. Árbol de trabajo

```
Kiwi NXT ligero, con extras opcionales
├── Etapa 4. Privacidad y descargas            ← publicada en la r3
│   ├── 4.1 Apagar la telemetría local
│   ├── 4.2 Descargar con otra app (opcional)
│   └── 4.3 Audio con la pantalla apagada (opcional)
├── Etapa 5. Reproductor de video (opcional)   ← publicada en la r3
│   ├── 5.1 Reproductor con gestos, adaptado de Bare
│   ├── 5.2 Ventana flotante y giro de pantalla
│   └── 5.3 Sin descargar videos ni saltar protecciones
├── Etapa 6. Modo ligero                       ← publicada en la r3
│   ├── 6.1 Guía para medir memoria y arranque: LISTA. Medir le toca a Osmin
│   ├── 6.2 Quitar páginas internas que no se usan (Helium)
│   ├── 6.3 Límite de cuadros por segundo para ahorrar batería (Helium)
│   └── 6.4 Ajustes > Rendimiento y batería: Ligero (de fábrica) o Completo
└── Etapa 7. Protección extra                  ← publicada en la r3
    ├── 7.1 Ruido contra el rastreo por huella (Helium, 5 parches)
    ├── 7.2 Rastreadores disfrazados en uBlock, y uBlock más ligero (Helium)
    ├── 7.3 Dirección local oculta en llamadas (Helium)
    ├── 7.4 Solicitud de no vender tus datos, conexiones partidas y menos Google
    └── 7.5 Borrar datos al salir (opcional, diseño propio)
```

## 5. Actividades

| Etapa | Qué verás en el teléfono | De dónde sale | De fábrica |
|---|---|---|---|
| **4.1** | Nada. Menos trabajo de fondo | Ajuste propio | Apagada la telemetría |
| **4.2** | Ajustes > Descargas > "Descargar con otra app". Eliges 1DM, ADM u otra, o que pregunte siempre | Bare | Apagado |
| **4.3** | Ajustes > Video y audio. La música sigue al bloquear el teléfono o cambiar de app | Idea de Bare, código propio | Apagado |
| **5** | Ajustes > Video y audio > "Reproductor con gestos". Adelantar, brillo, volumen y más sobre los videos a pantalla completa | Bare, adaptado en unas 1900 líneas | Apagado |
| **6** | Ajustes > Rendimiento y batería > "Uso del teléfono": Ligero o Completo | Helium y propio | Ligero |
| **7** | Ajustes > Privacidad y seguridad > **Protección contra el rastreo** | Helium, con pantallas propias | Encendido el ruido, los disfrazados y la dirección oculta. Apagado lo demás |

**Privacidad de "Descargar con otra app":**

- Las descargas de Incógnito nunca salen del navegador.
- Una página no puede abrir otra app por su cuenta: hace falta que toques algo.
- Con un proxy puesto en el navegador, los archivos se bajan aquí, porque la otra app no lo usa. Un interruptor, apagado, hace que pregunte con cada archivo y avise que se verá tu IP (INFORME 10.102).
- Lo que viaja sin cifrar (`http`) se baja siempre aquí.
- Las cookies van aparte, apagadas, y solo a la app que hayas elegido, mientras tenga la misma firma.
- Si la app falla o se desinstaló, el archivo se baja aquí, como siempre.

## 6. Funciones que quedaban por elegir

Osmin las pidió todas el 26 de diciembre. Vienen apagadas.

| Función | De dónde | Cómo quedó |
|---|---|---|
| Cambiar de pestaña deslizando la barra | Gesto que Chromium ya trae en la barra de direcciones | Escrita: Botones de la barra inferior |
| Menú que sube desde abajo | Bare | Escrita: Apariencia > Menú desde abajo |
| Limpiar rastreadores de los enlaces | Listas de uBlock Origin | Escrita: Protección contra el rastreo |
| Bloquear Incógnito con huella | Chromium 159 | Ya venía: Privacidad y seguridad. Pide Android 11 y bloqueo de pantalla |
| Barra adaptable | Bare, unas 6000 líneas | No se copió, por lo que cuesta mantenerla. En su lugar, **Estilo de la interfaz > Limpio** enciende de un toque todo lo que se le parece |

**Se descarta:** gestor de contraseñas y copias de seguridad de Bare (unas 16000 líneas y mucho riesgo si algo falla), y todo lo que use inteligencia artificial.

**Sobre Helium:** la mayoría de sus parches es para computadora y en Android no hace nada. Para aligerar sirven pocos: los de 6.2 y 6.3. El ahorro de memoria, la restauración de pestañas y la precarga ya están resueltos en nuestra base.

## 7. Riesgos

| Riesgo | Qué se hace |
|---|---|
| Un parche rompe la compilación | Cada archivo tocado se compila aquí antes de subirlo |
| La compilación que corre hoy no trae las etapas 4 a 7 | Trae la 1, la 2 y la 3. Las demás entran en la siguiente, que puede continuar sobre ese avance |
| El reproductor falla en algunos sitios | Un botón regresa al reproductor de la página, y si la página no suelta el video se le devuelve solo |
| "Más ligero" sin pruebas | Se mide antes y después en el mismo teléfono. Sin medición no se anuncia una cifra |

## 8. Avance

| Fecha | Qué se hizo |
|---|---|
| 26 dic 2026 | Plan escrito. Telemetría medida en el APK. DevKit probado con la telemetría apagada: 35 de 35 pruebas |
| 26 dic 2026 | Etapa 4 escrita en 3 parches y probada en un Android simulado: 13 de 13 pruebas (INFORME 10.65). Falta compilarla y probarla en el teléfono |
| 26 dic 2026 | Etapa 7 y el límite de cuadros (6.3) escritos en 9 parches, a pedido de Osmin (INFORME 10.66). Pasan 12 pruebas en un Android simulado y 13 de uBlock Origin en un Chrome real. Falta compilar y probar en el teléfono |
| 26 dic 2026 | Etapa 5 escrita en un parche (INFORME 10.67). Pasan 24 pruebas en un Android simulado y 11 en un Chromium real. Falta compilarla y probarla en el teléfono |
| 26 dic 2026 | Etapas 6 y 7 completas y las funciones de la sección 6, en 7 parches (INFORME 10.68). Pasan 36 pruebas en un Android simulado. **Con esto queda escrito todo el plan.** Falta compilar, probar en el teléfono y medir |
