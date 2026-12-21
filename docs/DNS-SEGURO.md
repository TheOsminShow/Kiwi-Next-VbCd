# DNS seguro: qué trae Kiwi NXT y cuál elegir

**Si no sabes cuál, elige Quad9:** Ajustes > Privacidad y seguridad > **Usar DNS seguro** > **Quad9 (9.9.9.9)**. Bloquea dominios de malware y phishing, y no rompe páginas.

El DNS es el servicio que convierte `ejemplo.com` en la dirección del servidor. El DNS "seguro" hace esa consulta cifrada: tu operador o el wifi de la escuela no ven qué dominios pides, y algunos servicios bloquean de paso los dominios peligrosos.

## Los 11 servicios de la lista

| En la lista aparece como | Bloquea dominios peligrosos | Bloquea anuncios | Para quién |
|---|---|---|---|
| **Quad9 (9.9.9.9)** | Sí | No | Casi todos: protege y no toca lo demás |
| **Cloudflare Security (1.1.1.2)** | Sí | No | Igual que Quad9, con la red de Cloudflare |
| **CleanBrowsing (Security Filter)** | Sí | No | Otra opción parecida |
| **Control D (Malware Filter)** | Sí | No | Otra opción parecida |
| **Control D (Malware and Ad Filter)** | Sí | Sí | Un filtro para todo, también rastreadores |
| **AdGuard DNS (Ad Filter)** | Sí | Sí | Lo mismo, de AdGuard |
| **CleanBrowsing (Family Filter)** | Sí | No | Teléfonos de niños: bloquea contenido para adultos y sitios mixtos, y pone Google y YouTube en modo seguro |
| **Cloudflare (1.1.1.1)** | No | No | Solo cifrar, sin filtrar nada |
| **DNS.SB** | No | No | Solo cifrar, sin filtrar nada |
| **NextDNS** | No | No | Solo cifrar. Los filtros de NextDNS piden cuenta: van en **Personalizado** |
| **OpenDNS** | Sin confirmar | No | Quien ya lo usa en su casa. Comparte parte de tu dirección de red con algunas empresas y no funciona en todos los países |

En algunos países salen además servicios locales que ya trae Chromium.

## Lo que conviene saber

- **Ninguno viene activado.** De fábrica, Kiwi NXT usa el DNS de tu conexión, sin cifrar. El modo automático de Chromium solo cifra si reconoce el DNS de tu red, y ungoogled-chromium apaga ese reconocimiento.
- **Para anuncios ya tienes uBlock Origin.** Bloquea más y se puede apagar en una sola página. Un DNS que bloquea anuncios no: si rompe una página, hay que cambiar de servicio.
- **Si no carga ninguna página** (pasa en redes de escuelas y oficinas que bloquean el DNS seguro), regresa al proveedor de tu conexión.
- **Personalizado** acepta la dirección de cualquier otro servicio, por ejemplo `https://dns.nextdns.io/TU_CODIGO`.
- **Google no está en la lista:** la base lo quita.
- **Mullvad tampoco:** cerró su DNS público el 2 de noviembre de 2026.

## Cómo está hecho

La lista vive dentro del navegador (`patches/KiwiNext/kiwi-quad9-en-dns-seguro.patch`), así que no se puede borrar ni perder. Quad9, Cloudflare Security, CleanBrowsing, NextDNS y DNS.SB ya estaban en Chromium 158, apagados o limitados a ciertos países. AdGuard y los 2 de Control D son nuevos. Las direcciones y lo que bloquea cada uno salen de la [lista pública de DNSCrypt](https://github.com/DNSCrypt/dnscrypt-resolvers) y del propio Chromium. Las 11 pasan el validador de Chromium 158. Falta usarlas en un teléfono.
