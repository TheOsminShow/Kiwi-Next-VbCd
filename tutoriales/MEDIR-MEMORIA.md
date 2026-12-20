# Medir cuánta memoria usa Kiwi NXT

Para comparar una versión con otra (por ejemplo, antes y después de un cambio) en tu propio teléfono. Toma unos 15 minutos y no necesitas PC.

## 1. Activar las opciones de desarrollador (una sola vez)

1. **Ajustes** > **Acerca del teléfono** > **Información de software**.
2. Toca **Número de compilación** 7 veces (en Xiaomi y Redmi: **Versión de MIUI** o **Versión de HyperOS**).
3. Aparece **Opciones de desarrollador** al final de Ajustes.

## 2. Usar Kiwi NXT siempre igual

Para que la comparación sirva, repite lo mismo con cada versión:

1. Cierra Kiwi NXT desde las apps recientes.
2. Ábrelo y carga las mismas 5 páginas en 5 pestañas (por ejemplo: un periódico, YouTube, Wikipedia, una tienda y tu correo).
3. Úsalo así unos 10 minutos.

## 3. Ver la memoria

1. **Ajustes** > **Opciones de desarrollador** > **Memoria**.
2. Elige el periodo más corto (3 horas).
3. Toca **Memoria usada por las apps** y busca **Kiwi NXT**. Anota el **promedio** y el **máximo**.

En algunos teléfonos está en **Opciones de desarrollador** > **Servicios en ejecución**: ahí sale la memoria de Kiwi NXT y la de sus procesos (cada pestaña o sitio aislado usa uno).

## 4. Ver cuántos procesos usa

Escribe `chrome://process-internals` en la barra. Dice el modo de aislamiento de sitios y cuántos procesos hay. Menos procesos casi siempre es menos memoria.

## Qué cambia la memoria en Kiwi NXT

| Ajuste | Dónde | Efecto |
|---|---|---|
| Aislamiento estricto de sitios | `chrome://flags#enable-site-per-process` | Apagado de fábrica, como en Chrome para Android: solo se aíslan los sitios donde escribes una contraseña o inicias sesión. Encenderlo protege más contra ataques tipo Spectre y gasta más memoria (Google calcula 10 a 13 % contra 3 a 5 %) |
| uBlock Origin | Viene instalado | Las páginas sin anuncios ni rastreadores cargan menos cosas y usan menos memoria. Él mismo usa algo de memoria por sus listas |
| Lista de phishing de uBlock | Panel de uBlock > ⚙ > Listas de filtros | Apagada de fábrica porque es grande. Encenderla protege más y usa más memoria |
| Precargar páginas | Ajustes > Privacidad | Apagado de fábrica: no gasta datos ni memoria en páginas que tal vez no abras |

Si mides algo, compártelo en un issue: así se puede comparar entre teléfonos.
