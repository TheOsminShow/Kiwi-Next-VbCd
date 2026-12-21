# DNS seguro: qué trae Kiwi NXT y cuál elegir

**Para bloquear anuncios y malware a la vez, elige AdGuard DNS:** Ajustes > Privacidad y seguridad > **Usar DNS seguro** > **AdGuard DNS (Ads + Malware)**. Si una página deja de funcionar, cambia a **Quad9 (9.9.9.9)**, que solo bloquea malware y phishing.

El DNS es el servicio que convierte `ejemplo.com` en la dirección del servidor. El DNS "seguro" hace esa consulta cifrada: tu operador o el wifi de la escuela no ven qué dominios pides, y algunos servicios bloquean de paso los dominios de anuncios y los peligrosos.

## Los 14 servicios, en el orden en que salen

### Anuncios y malware a la vez

| En la lista aparece como | Qué bloquea | Lo que conviene saber |
|---|---|---|
| **AdGuard DNS (Ads + Malware)** | Anuncios, rastreadores, phishing y malware | La primera opción: tiene servidores en muchos lugares |
| **Control D (Ads + Malware)** | Anuncios, rastreadores y malware | Parecido a AdGuard, también con servidores en muchos lugares |
| **DNS4EU (Ads + Malware)** | Anuncios, rastreadores, fraude y malware | Proyecto europeo, pensado para Europa: desde América puede ir más lento |
| **AdGuard Family (Ads + Malware)** | Lo mismo que AdGuard y contenido para adultos | Teléfonos de niños. Activa la búsqueda segura |

### Solo anuncios

| En la lista aparece como | Qué bloquea | Lo que conviene saber |
|---|---|---|
| **LibreDNS (Ad Filter)** | Anuncios y rastreadores | Su lista trae también algunos dominios de malware, pero no es su propósito. Servidor en Alemania, sin DNSSEC: desde América puede ir más lento |

### Solo malware y sitios peligrosos

| En la lista aparece como | Qué bloquea | Lo que conviene saber |
|---|---|---|
| **CleanBrowsing (Family Filter)** | Dominios peligrosos y contenido para adultos | También bloquea sitios mixtos, y pone Google y YouTube en modo seguro |
| **CleanBrowsing (Security Filter)** | Phishing, spam y malware | |
| **Cloudflare Security (1.1.1.2)** | Malware | |
| **Control D (Malware Filter)** | Malware | |
| **Quad9 (9.9.9.9)** | Malware y phishing | El más usado de este grupo. No rompe páginas. Sale al final de la lista |

### Sin filtro, solo cifran

| En la lista aparece como | Lo que conviene saber |
|---|---|
| **Cloudflare (1.1.1.1)** | |
| **DNS.SB** | |
| **NextDNS** | Sus filtros piden cuenta: van en **Personalizado** |
| **OpenDNS** | Comparte parte de tu dirección de red con algunas empresas y no funciona en todos los países |

En algunos países salen además servicios locales que ya trae Chromium.

## Lo que conviene saber

- **Ninguno viene activado.** De fábrica, Kiwi NXT usa el DNS de tu conexión, sin cifrar. El modo automático de Chromium solo cifra si reconoce el DNS de tu red, y ungoogled-chromium apaga ese reconocimiento.
- **El DNS no reemplaza a uBlock Origin: se suman.** El DNS bloquea dominios enteros, también en las páginas donde apagaste uBlock. No puede quitar los anuncios que vienen del mismo dominio que el contenido, como los de YouTube. De esos se encarga uBlock.
- **Un DNS no se apaga en una sola página.** Si rompe una, hay que cambiar de servicio.
- **Si no carga ninguna página** (pasa en redes de escuelas y oficinas que bloquean el DNS seguro), regresa al proveedor de tu conexión.
- **Personalizado** acepta la dirección de cualquier otro servicio, por ejemplo `https://dns.nextdns.io/TU_CODIGO`.

## Los que no están, y por qué

- **Google:** la base lo quita.
- **Mullvad:** cerró su DNS público el 2 de noviembre de 2026.
- **dnsforge.de:** bloquea anuncios y malware, pero si pasas de 100 consultas en 10 segundos te bloquea 15 minutos. Abrir varias pestañas a la vez podría dejarte sin internet.
- **BlahDNS, Tiarap y otros parecidos:** los mantienen una o pocas personas. Se pueden usar desde **Personalizado**.

## Cómo está hecho

La lista vive dentro del navegador (`patches/KiwiNext/kiwi-quad9-en-dns-seguro.patch`), así que no se puede borrar ni perder. Chromium la revuelve al azar cada vez que la abres; Kiwi NXT la deja en orden, con los que bloquean anuncios y malware primero.

Lo que bloquea cada uno sale de la [lista pública de DNSCrypt](https://github.com/DNSCrypt/dnscrypt-resolvers) y, en DNS4EU y AdGuard Family, de sus páginas oficiales ([DNS4EU](https://www.joindns4.eu/for-public), [AdGuard](https://adguard-dns.io/en/public-dns.html)). Las 14 direcciones pasan el validador de Chromium 158. Falta usarlas en un teléfono.
