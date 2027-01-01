// El guion que deja listo un VPS, y lo que hay que poner en el teléfono. Son funciones puras: hacen texto.
// Las llaves y las contraseñas se hacen aquí, en el teléfono. El guion se pega al crear el servidor.
//   https:   Caddy con forwardproxy. El navegador lo usa directo, sin instalar nada en el teléfono.
//   reality: Xray con VLESS + REALITY + Vision. Lo usa una app (v2rayNG, FlClash).
import { limpiarHost } from './datos.js';

const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789';
const azarDe = (n, letras = LETRAS) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => letras[x % letras.length]).join('');
const elegir = (l) => l[crypto.getRandomValues(new Uint32Array(1))[0] % l.length];
export const esIp = (t) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(t) && t.split('.').every((n) => Number(n) < 256);
// Dirección de una red interna: no puede ser la de un VPS.
export const ipPrivada = (t) => /^(0|10|127)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\./.test(t);

// ---- Datos nuevos ----
// Sitios para el disfraz de REALITY: conocidos, neutrales y que no estén detrás de Cloudflare. Se elige uno
// al azar para que no todos los servidores usen el mismo. El guion comprueba desde el VPS que sirva.
export const DISFRACES = ['www.python.org', 'www.debian.org', 'www.mozilla.org', 'www.wikipedia.org', 'www.nasa.gov', 'www.gnu.org'];
export const disfrazMalo = (sitio) => (/(^|\.)(apple|icloud|microsoft|google|gstatic|youtube)\.|\.(ru|ir|cn)$/.test(sitio) ? 'Xray avisa que ese sitio llama la atención. Elige otro.' : '');

export const datosHttps = () => ({ usuario: `k${azarDe(9)}`, clave: azarDe(24), secreto: `${azarDe(14)}.test`, pagina: Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] % PAGINAS.length), dominio: '', ip: '' });
export async function datosReality() {
  let par; try { par = await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']); } catch (e) { throw new Error('este navegador no sabe hacer las llaves de REALITY. Hace falta Chromium 133 o más nuevo.'); }
  const { d, x } = await crypto.subtle.exportKey('jwk', par.privateKey);
  return { uuid: crypto.randomUUID(), privada: d, publica: x, corto: Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join(''), sni: elegir(DISFRACES), salida: '', ip: '' };
}
export function limpiarDominio(texto) {
  const d = limpiarHost(String(texto || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, ''));
  if (!String(texto || '').trim()) return '';
  if (!d || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) || esIp(d)) throw new Error(`"${texto}" no es un dominio. Escribe por ejemplo casa.ejemplo.com.`);
  return d;
}
// Un nombre gratis que apunta a esa IP. Hace falta porque los certificados se dan a nombres.
export const dominioDeIp = (ip) => `${ip.replaceAll('.', '-')}.sslip.io`;

// ---- Lo común de los dos guiones ----
const RED_INTERNA = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.168.0.0/16', '198.18.0.0/15', '224.0.0.0/4', '240.0.0.0/4', '::1/128', 'fc00::/7', 'fe80::/10'];
const cabeza = (que, puertos) => `#!/bin/bash
# ${que}
# Hecho por Kiwi NXT Proxy. Para un VPS nuevo con Ubuntu 22.04 o 24.04, o Debian 12 o 13.
# Tiene tus claves: no lo compartas. Lo que hace queda en /var/log/kiwi-vps.log
if [ "$(id -u)" != 0 ]; then echo "Hay que correrlo como root: sudo bash kiwi.sh"; exit 1; fi
exec > >(tee -a /var/log/kiwi-vps.log) 2>&1
export HOME=/root DEBIAN_FRONTEND=noninteractive
falla() { echo "KIWI FALLO: $1"; exit 1; }
paquetes() { apt-get -q -y -o DPkg::Lock::Timeout=300 -o Dpkg::Options::=--force-confold "$@"; }
bajar() { curl -fsSL --retry 3 --connect-timeout 15 --max-time 300 -o "$1" "$2"; }
echo "KIWI: empieza $(date -u)"
cd /root || exit 1
temporal=$(mktemp -d)
trap 'rm -rf "$temporal"' EXIT

paquetes update || falla "no se pudo usar apt"
paquetes install ca-certificates curl iproute2 openssl tar unzip xz-utils unattended-upgrades || falla "no se pudieron instalar los paquetes"
timedatectl set-ntp true || echo "KIWI AVISO: no se pudo poner la hora en automático"
printf 'net.core.default_qdisc=fq\\nnet.ipv4.tcp_congestion_control=bbr\\n' > /etc/sysctl.d/99-kiwi.conf
sysctl -q -p /etc/sysctl.d/99-kiwi.conf || echo "KIWI AVISO: este servidor no deja usar BBR"

# Cortafuegos: solo SSH y lo que hace falta. En Oracle ya hay uno, y se usa ese.
if [ -f /etc/iptables/rules.v4 ]; then
  iptables -C INPUT -p tcp -m multiport --dports ${puertos.replaceAll(' ', ',')} -j ACCEPT 2> /dev/null || iptables -I INPUT 1 -p tcp -m multiport --dports ${puertos.replaceAll(' ', ',')} -j ACCEPT
  netfilter-persistent save
else
  paquetes install ufw || falla "no se pudo instalar el cortafuegos"
  for p in $(sshd -T 2> /dev/null | awk '$1 == "port" { print $2 }') \${SSH_CONNECTION##* } 22 ${puertos}; do ufw allow "$p/tcp"; done
  ufw --force enable
fi
`;
const servicio = (nombre, mandato, recarga) => `cat > /etc/systemd/system/${nombre}.service << 'FIN_KIWI'
[Unit]
Description=${nombre} (Kiwi NXT Proxy)
After=network-online.target
Wants=network-online.target

[Service]
User=${nombre}
Group=${nombre}
ExecStart=${mandato}
${recarga ? `ExecReload=${recarga}\n` : ''}Restart=always
RestartSec=5
LimitNOFILE=1048576
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
FIN_KIWI
systemctl daemon-reload
systemctl enable ${nombre} || falla "no se pudo poner el servicio"
systemctl restart ${nombre} || falla "el servicio no arrancó"
`;
const usuario = (nombre) => `id ${nombre} > /dev/null 2>&1 || useradd --system --user-group --home-dir /var/lib/${nombre} --create-home --shell /usr/sbin/nologin ${nombre} || falla "no se pudo crear el usuario ${nombre}"\n`;

// ---- HTTPS con Caddy ----
// La página que ve cualquiera que visite el servidor. Varias, para que no todos se parezcan.
const PAGINAS = [
  ['Notas del huerto', 'Apuntes sobre tomates, albahaca y riego por goteo.', 'Esta semana: cómo cuidar las plantas cuando llueve mucho.'],
  ['Recetas de la abuela', 'Platos sencillos, con lo que hay en casa.', 'Pronto: pan de maíz, sopa de frijoles y horchata.'],
  ['Club de lectura', 'Un libro al mes y mucho café.', 'La próxima lista de libros sale el primer lunes.'],
  ['Caminatas y senderos', 'Rutas cortas para el fin de semana.', 'Lleva agua, gorra y zapatos cómodos.'],
  ['Taller de bicicletas', 'Ajustes, parches y cadenas.', 'Abierto de martes a sábado.'],
  ['Fotos del barrio', 'Calles, mercados y atardeceres.', 'El álbum nuevo está en camino.'],
];
export const caddyfile = ({ usuario: u, clave, secreto }, dominio) => `{
	order forward_proxy before file_server
	servers {
		protocols h1 h2
	}
}
:443, ${dominio} {
	forward_proxy {
		basic_auth ${u} ${clave}
		hide_ip
		hide_via
		probe_resistance ${secreto}
		acl {
			deny ${RED_INTERNA.join(' ')}
			allow all
		}
	}
	root * /var/www/html
	file_server
}
`;
export function guionHttps(d) {
  const [titulo, linea, otra] = PAGINAS[d.pagina % PAGINAS.length];
  return `${cabeza('Servidor HTTPS para Kiwi NXT Proxy, con Caddy', '80 443')}
# Caddy con forwardproxy. Primero uno ya hecho; si no sirve en este servidor, el de caddyserver.com;
# y si tampoco, se hace aquí mismo, que tarda unos minutos.
caddy=/usr/local/bin/caddy
sirve() { [ -s "$1" ] && chmod 755 "$1" && "$1" list-modules 2> /dev/null | grep -q '^http.handlers.forward_proxy$'; }
poner() { sirve "$1" && install -m 755 "$1" "$caddy"; }
if ! sirve "$caddy"; then
  bajar "$temporal/caddy.tar.xz" https://github.com/klzgrad/forwardproxy/releases/latest/download/caddy-forwardproxy-naive.tar.xz && tar -xJf "$temporal/caddy.tar.xz" -C "$temporal" && poner "$temporal/caddy-forwardproxy-naive/caddy"
fi
if ! sirve "$caddy"; then
  bajar "$temporal/caddy" "https://caddyserver.com/api/download?os=linux&arch=$(dpkg --print-architecture)&p=github.com%2Fcaddyserver%2Fforwardproxy" && poner "$temporal/caddy"
fi
if ! sirve "$caddy"; then
  echo "KIWI: no hay un Caddy ya hecho para este servidor. Se hace aquí."
  if [ "$(awk '/MemTotal/ { print $2 }' /proc/meminfo)" -lt 1900000 ] && [ ! -e /kiwi.swap ]; then fallocate -l 2G /kiwi.swap && chmod 600 /kiwi.swap && mkswap /kiwi.swap && swapon /kiwi.swap; fi
  version=$(curl -fsSL 'https://go.dev/VERSION?m=text' | head -n 1)
  bajar "$temporal/go.tar.gz" "https://dl.google.com/go/$version.linux-$(dpkg --print-architecture).tar.gz" && tar -xzf "$temporal/go.tar.gz" -C "$temporal"
  export GOPATH="$temporal/gopath" GOCACHE="$temporal/gocache" GOTOOLCHAIN=auto PATH="$temporal/go/bin:$PATH"
  go install github.com/caddyserver/xcaddy/cmd/xcaddy@latest && "$GOPATH/bin/xcaddy" build --with github.com/caddyserver/forwardproxy --output "$temporal/caddy" && poner "$temporal/caddy"
  if [ -e /kiwi.swap ]; then swapoff /kiwi.swap; rm -f /kiwi.swap; fi
fi
sirve "$caddy" || falla "no se pudo conseguir Caddy con forwardproxy"

dominio=${d.dominio ? `"${d.dominio}"` : `$(curl -4 -fsS --max-time 20 https://www.cloudflare.com/cdn-cgi/trace | sed -n 's/^ip=//p' | tr . -)
[ -n "$dominio" ] || dominio=$(curl -4 -fsS --max-time 20 https://api.ipify.org | tr . -)
[ -n "$dominio" ] || dominio=$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \\([0-9.]*\\).*/\\1/p' | grep -Ev '^(10|127|172\\.(1[6-9]|2[0-9]|3[01])|192\\.168|100\\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7]))\\.' | tr . -)
[ -n "$dominio" ] || falla "no se pudo saber la IP de este servidor"
dominio="$dominio.sslip.io"`}
${usuario('caddy')}mkdir -p /etc/caddy /var/www/html
cat > /etc/caddy/Caddyfile << 'FIN_KIWI'
${caddyfile(d, 'DOMINIO_KIWI')}FIN_KIWI
sed -i "s/DOMINIO_KIWI/$dominio/" /etc/caddy/Caddyfile
chown root:caddy /etc/caddy/Caddyfile
chmod 640 /etc/caddy/Caddyfile
# Una página propia que ya esté ahí se respeta.
if [ ! -e /var/www/html/index.html ]; then cat > /var/www/html/index.html << 'FIN_KIWI'
<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titulo}</title></head>
<body style="font-family: sans-serif; max-width: 40em; margin: 3em auto; padding: 0 1em"><h1>${titulo}</h1><p>${linea}</p><p>${otra}</p></body></html>
FIN_KIWI
fi
HOME=$temporal "$caddy" validate --config /etc/caddy/Caddyfile --adapter caddyfile || falla "la configuración de Caddy no es válida"
${servicio('caddy', '/usr/local/bin/caddy run --config /etc/caddy/Caddyfile --adapter caddyfile', '/usr/local/bin/caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile')}
# El certificado tarda un poco: Let's Encrypt visita el servidor por los puertos 80 y 443.
for _ in $(seq 30); do
  if curl -fsS --max-time 10 --resolve "$dominio:443:127.0.0.1" "https://$dominio/" > /dev/null 2>&1; then echo "KIWI LISTO: https://$dominio"; exit 0; fi
  sleep 10
done
journalctl -u caddy -n 20 --no-pager
falla "Caddy anda, pero no tiene certificado. Revisa que los puertos 80 y 443 estén abiertos en el panel de tu proveedor y que $dominio apunte a este servidor.${d.dominio ? '' : ' Si están bien, el dominio gratis puede haber llegado a su límite de certificados de la semana: usa uno tuyo.'}"
`;
}

// ---- VLESS + REALITY con Xray ----
// salida: '' (el propio VPS) o un servidor de la extensión: { tipo, host, puerto, usuario, clave }.
export function configXray(d, salida) {
  const regla = (r) => ({ type: 'field', ...r });
  const directo = { tag: 'directo', protocol: 'freedom' };
  const comprado = salida && { tag: 'comprado', protocol: salida.tipo === 'socks5' ? 'socks' : 'http',
    settings: { address: salida.host, port: salida.puerto, ...(salida.usuario && { user: salida.usuario, pass: salida.clave }) },
    ...(salida.tipo === 'https' && { streamSettings: { network: 'raw', security: 'tls', tlsSettings: { serverName: salida.host, fingerprint: 'chrome', alpn: ['http/1.1'] } } }) };
  // A donde sea que vaya una búsqueda de nombres, se le pregunta a 1.1.1.1. Así nadie más recibe algo directo del VPS.
  const nombres = { tag: 'nombres', protocol: 'freedom', settings: { redirect: '1.1.1.1:53' } };
  return {
    log: { loglevel: 'warning' },
    inbounds: [{ listen: '0.0.0.0', port: 443, protocol: 'vless', settings: { clients: [{ id: d.uuid, flow: 'xtls-rprx-vision' }], decryption: 'none' },
      streamSettings: { network: 'raw', security: 'reality', realitySettings: { target: `${d.sni}:443`, serverNames: [d.sni], privateKey: d.privada, shortIds: [d.corto] } },
      sniffing: { enabled: true, destOverride: ['http', 'tls', 'quic'], routeOnly: true } }],
    // "bloqueo" es un freedom con una regla que corta todo: Xray va a quitar "blackhole".
    // El primero es el que se usa si ninguna regla aplica. Con proxy comprado, si se cae no se sale por otro lado.
    outbounds: [...(comprado ? [comprado, nombres] : [directo]), { tag: 'bloqueo', protocol: 'freedom', settings: { firewall: [{ action: 'block' }] } }],
    routing: { domainStrategy: 'IPIfNonMatch', rules: [
      regla({ ip: RED_INTERNA, outboundTag: 'bloqueo' }),
      // Los proxies comprados casi nunca llevan UDP. Solo se dejan pasar las búsquedas de nombres.
      ...(comprado ? [regla({ network: 'udp', port: '53', outboundTag: 'nombres' }), regla({ network: 'udp', outboundTag: 'bloqueo' }), regla({ network: 'tcp', outboundTag: 'comprado' })] : []),
    ] },
  };
}
export function guionReality(d, salida) {
  return `${cabeza('Servidor VLESS + REALITY, con Xray', '443')}
# Xray, del sitio oficial, con su suma revisada.
case $(dpkg --print-architecture) in amd64) paquete=Xray-linux-64.zip ;; arm64) paquete=Xray-linux-arm64-v8a.zip ;; *) falla "Xray no tiene un paquete para este servidor" ;; esac
probar() { "$1/xray" run -test -config "$temporal/config.json"; }
traer() { # de dónde
  rm -rf "\${temporal:?}/xray"
  bajar "$temporal/$paquete" "$1/$paquete" && bajar "$temporal/$paquete.dgst" "$1/$paquete.dgst" || return 1
  [ "$(awk '/256=/ { print $2 }' "$temporal/$paquete.dgst")" = "$(sha256sum "$temporal/$paquete" | cut -d ' ' -f 1)" ] || { echo "KIWI AVISO: la suma de Xray no coincide"; return 1; }
  unzip -q "$temporal/$paquete" -d "$temporal/xray" && chmod 755 "$temporal/xray/xray"
}
cat > "$temporal/config.json" << 'FIN_KIWI'
${JSON.stringify(configXray(d, salida), null, 2)}
FIN_KIWI
# La versión más nueva. Si no entendiera esta configuración, la que se probó con ella.
de=https://github.com/XTLS/Xray-core/releases
{ traer $de/latest/download && probar "$temporal/xray"; } || { traer $de/download/v26.12.22 && probar "$temporal/xray"; } || falla "no se pudo preparar Xray"

# El sitio del disfraz tiene que hablar TLS 1.3 y HTTP/2, visto desde este servidor.
saludo=$(echo | timeout 20 openssl s_client -connect ${d.sni}:443 -servername ${d.sni} -tls1_3 -alpn h2 2> /dev/null)
if echo "$saludo" | grep -q 'ALPN protocol: h2'; then echo "KIWI: ${d.sni} sirve de disfraz"; else echo "KIWI AVISO: ${d.sni} no sirve de disfraz desde aquí. Elige otro sitio en la extensión y vuelve a correr el guion"; fi

${usuario('xray')}mkdir -p /usr/local/etc/xray
install -m 755 "$temporal/xray/xray" /usr/local/bin/xray
install -m 640 -o root -g xray "$temporal/config.json" /usr/local/etc/xray/config.json
${servicio('xray', '/usr/local/bin/xray run -config /usr/local/etc/xray/config.json')}
sleep 3
systemctl is-active xray || { journalctl -u xray -n 20 --no-pager; falla "Xray no se quedó andando"; }
echo "KIWI LISTO"
`;
}

// ---- Para el teléfono ----
const NOMBRE = 'Mi VPS';
// Xray rechaza desde noviembre de 2026 a quien no ofrece X25519MLKEM768. v2rayNG la ofrece siempre;
// mihomo (FlClash) solo si se le pide, en el enlace o en el archivo.
export const enlaceVless = (d) => `vless://${d.uuid}@${d.ip}:443?encryption=none&flow=xtls-rprx-vision&security=reality&sni=${d.sni}&fp=chrome&pbk=${d.publica}&sid=${d.corto}&type=tcp&support-x25519mlkem768=true#${encodeURIComponent(NOMBRE)}`;
export const yamlMihomo = (d) => `mixed-port: 7890
mode: rule
log-level: warning
ipv6: false
dns:
  enable: true
  enhanced-mode: fake-ip
  nameserver:
    - "https://1.1.1.1/dns-query#Salida"
    - "https://9.9.9.9/dns-query#Salida"
proxies:
  - name: "${NOMBRE}"
    type: vless
    server: ${d.ip}
    port: 443
    uuid: ${d.uuid}
    network: tcp
    udp: true
    tls: true
    flow: xtls-rprx-vision
    servername: ${d.sni}
    client-fingerprint: chrome
    reality-opts:
      public-key: "${d.publica}"
      short-id: "${d.corto}"
      support-x25519mlkem768: true
proxy-groups:
  - name: Salida
    type: select
    proxies:
      - "${NOMBRE}"
rules:
  - IP-CIDR,10.0.0.0/8,DIRECT,no-resolve
  - IP-CIDR,172.16.0.0/12,DIRECT,no-resolve
  - IP-CIDR,192.168.0.0/16,DIRECT,no-resolve
  - MATCH,Salida
`;
export const servidorDeVps = (d) => ({ nombre: NOMBRE, tipo: 'https', host: d.dominio || dominioDeIp(d.ip), puerto: 443, usuario: d.usuario, clave: d.clave, dominioSecreto: d.secreto });

// Qué dice que conteste (o no) la visita directa: https://dominio/ en uno, https://IP/ en el otro.
export function leerVps(clase, { llego, ok, codigo, error = '' }) {
  const bien = (texto) => ({ listo: true, texto }); const mal = (texto) => ({ listo: false, texto });
  if (clase === 'reality' && (llego || /CERT_|SSL_VERSION|SSL_PROTOCOL/.test(error))) return bien('Está listo: contesta con el certificado del sitio del disfraz, como debe ser.');
  if (llego) return ok || codigo === 0 ? bien('Está listo: contesta con su página y su certificado.') : mal(`Contesta, pero con el código ${codigo}. Espera unos minutos y prueba otra vez.`);
  if (/NAME_NOT_RESOLVED|NAME_RESOLUTION/.test(error)) return mal('No se encontró el dominio. Revisa que apunte a la IP del VPS, o que tu red no lo bloquee.');
  if (/CERT_|SSL/.test(error)) return mal('Contesta, pero todavía no tiene su certificado. Espera unos minutos. Si sigue igual, abre los puertos 80 y 443 en el panel de tu proveedor.');
  if (/REFUSED/.test(error)) return mal('El VPS está encendido, pero el guion no ha terminado. Tarda unos 5 minutos.');
  if (/RESET|CLOSED|EMPTY/.test(error)) return mal('La conexión se corta. Si el guion ya terminó, puede ser tu red: prueba con datos móviles.');
  return mal('No contesta. Si ya pasaron 10 minutos, abre el puerto 443 en el panel de tu proveedor, o prueba con datos móviles por si tu red bloquea esa dirección.');
}
