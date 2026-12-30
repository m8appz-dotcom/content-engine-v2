// Tienda: cobra con Stripe Checkout y entrega una licencia firmada. Sin dependencias ni base de datos: Stripe es quien sabe qué está pagado.
//   POST /api/comprar {articulo, idioma}  -> {url, id}   crea la sesión de pago con el precio de js/catalogo.js
//   GET  /api/recibo?s=cs_...             -> {estado, codigo, skins}   si Stripe confirma el pago, firma el código
//   GET  /api/tienda                      -> {activa, clave, pases}
//   POST /api/aviso                       <- aviso firmado de Stripe (solo con enlaces de pago)
// Dos formas de cobrar: con STRIPE_SECRET_KEY, o sin ella con los enlaces de pago de js/catalogo.js, STRIPE_AVISO (whsec_…) y un almacén de recibos.
// Variables: STRIPE_SECRET_KEY, TIENDA_CLAVE (npm run clave) y SITIO_URL (https://tu-dominio). Opcionales: STRIPE_IMPUESTOS=1 y TRAS_PROXY=1.
'use strict';
const crypto = require('crypto'), Catalogo = require('../js/catalogo.js');
const VERSION = '2026-12-16.endive', MARCA = 'chess-m8', SESION = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/, FICHA = /^r_[0-9a-f]{32}$/, b64 = (x) => Buffer.from(x).toString('base64url');

const CABECERAS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

// Con WebCrypto, que funciona igual en Node y en Cloudflare.
async function firma(privada, skins, recibo) {
  const datos = b64(JSON.stringify({ v: 1, s: skins, r: crypto.createHash('sha256').update(recibo).digest('hex').slice(0, 16) }));
  const llave = await crypto.webcrypto.subtle.importKey('pkcs8', privada.export({ format: 'der', type: 'pkcs8' }), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `M8.${datos}.${b64(await crypto.webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, llave, Buffer.from(datos)))}`;
}

function crea(env, op) {
  op = op || {}; const secreta = env.STRIPE_SECRET_KEY || '', api = op.api || 'https://api.stripe.com', pide = op.fetch || fetch; let privada = null, publica = '', sitio = '';
  try { if (env.TIENDA_CLAVE) { privada = crypto.createPrivateKey({ key: Buffer.from(env.TIENDA_CLAVE, 'base64'), format: 'der', type: 'pkcs8' }); publica = crypto.createPublicKey(privada).export({ format: 'der', type: 'spki' }).toString('base64'); } } catch (e) { privada = null; console.error('TIENDA_CLAVE no es válida: genera otra con "npm run clave".'); }
  try { const u = new URL(env.SITIO_URL); if (u.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(u.hostname)) sitio = u.origin + u.pathname.replace(/\/*$/, '/'); } catch (e) { /* sin dirección no hay tienda */ }
  const aviso = env.STRIPE_AVISO || '', recibos = op.recibos, enlaces = op.enlaces || Catalogo.enlaces || {};
  const conEnlaces = !secreta && !!(aviso && recibos) && [...Catalogo.lista, 'todas'].every((x) => /^https:\/\/buy\.stripe\.com\//.test(enlaces[x] || ''));
  const vende = (id) => { const a = Catalogo.articulo(id); return !!a && a.precio > 0 && (!conEnlaces || /^https:\/\/buy\.stripe\.com\//.test(enlaces[id] || '')); };
  const activa = !!((secreta || conEnlaces) && privada && sitio);
  async function stripe(metodo, ruta, campos) {
    const c = new URLSearchParams(campos), r = await pide(api + ruta + (metodo === 'GET' ? '?' + c : ''), { method: metodo, headers: Object.assign({ authorization: 'Bearer ' + secreta, 'stripe-version': VERSION }, metodo === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), body: metodo === 'POST' ? c.toString() : undefined, signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok) { const e = new Error('Stripe ' + r.status + ' ' + ((j.error && (j.error.code || j.error.type)) || '')); e.estado = r.status; throw e; } return j;
  }
  async function compra(p) {
    const id = String(p.articulo || ''), a = Catalogo.articulo(id), es = p.idioma !== 'en'; if (!vende(id)) return [400, { error: 'articulo' }];
    if (conEnlaces) { const f = 'r_' + crypto.randomBytes(16).toString('hex'); return [200, { url: `${enlaces[id]}?client_reference_id=${f}&locale=${es ? 'es' : 'en'}`, id: f }]; }
    const c = { mode: 'payment', success_url: sitio + '?recibo={CHECKOUT_SESSION_ID}', cancel_url: `${sitio}?tienda=${id}`, locale: es ? 'es' : 'en', client_reference_id: id, 'metadata[tienda]': MARCA, 'metadata[skins]': Catalogo.contenido(id).join(','), 'payment_intent_data[metadata][tienda]': MARCA, 'payment_intent_data[metadata][articulo]': id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': Catalogo.moneda, 'line_items[0][price_data][unit_amount]': String(a.precio), 'line_items[0][price_data][product_data][name]': 'Chess M8 · ' + a.nombre[es ? 'es' : 'en'] };
    if (env.STRIPE_IMPUESTOS === '1') c['automatic_tax[enabled]'] = 'true';
    const s = await stripe('POST', '/v1/checkout/sessions', c); return [200, { url: s.url, id: s.id }];
  }
  // La firma cubre la hora y el texto exacto; se rechazan avisos de hace más de 5 minutos.
  function firmado(texto, cabecera) {
    const v = String(cabecera || '').split(',').map((x) => x.split('=')), t = (v.find((x) => x[0] === 't') || [])[1]; if (!/^\d+$/.test(t || '') || Math.abs(Date.now() / 1000 - t) > 300) return false;
    const bueno = crypto.createHmac('sha256', aviso).update(t + '.' + texto).digest(); return v.some(([k, x]) => k === 'v1' && /^[0-9a-f]{64}$/.test(x || '') && crypto.timingSafeEqual(Buffer.from(x, 'hex'), bueno));
  }
  // La cuenta de Stripe es de varios productos: aquí solo cuenta lo que lleva la marca de la tienda.
  async function avisa(texto, cabecera) {
    if (!firmado(texto, cabecera)) return [400, { error: 'firma' }]; const e = JSON.parse(texto), o = e.data && e.data.object || {}, pago = typeof o.payment_intent === 'string' ? o.payment_intent : '';
    if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(e.type) && o.metadata && o.metadata.tienda === MARCA && o.payment_status === 'paid' && !await recibos.lee(o.id)) {
      const skins = String(o.metadata.skins || '').split(',').filter((x) => Catalogo.vale(x)), ids = [o.id].concat(FICHA.test(o.client_reference_id || '') ? [o.client_reference_id] : []);
      if (skins.length) { const r = { skins, codigo: await firma(privada, skins, o.id), pago, ids }, L = Object.fromEntries(ids.map((x) => [x, r])); if (pago) L[pago] = { devuelto: false }; await recibos.pon(L); }
    }
    if (pago && ((e.type === 'charge.refunded' && o.refunded) || e.type === 'charge.dispute.created') && await recibos.lee(pago)) await recibos.pon({ [pago]: { devuelto: true } });
    return [200, { ok: true }];
  }
  async function anotado(id) {
    if (!SESION.test(id) && !FICHA.test(id)) return [400, { error: 'recibo' }]; const r = await recibos.lee(id); if (!r) return [200, { estado: 'abierto' }];
    const p = r.pago && await recibos.lee(r.pago); return [200, p && p.devuelto ? { estado: 'devuelto', ids: r.ids } : { estado: 'pagado', skins: r.skins, codigo: r.codigo, ids: r.ids }];
  }
  async function recibo(id) {
    if (conEnlaces) return anotado(id);
    if (!SESION.test(id)) return [400, { error: 'recibo' }]; let s; try { s = await stripe('GET', '/v1/checkout/sessions/' + id, { 'expand[]': 'payment_intent.latest_charge' }); } catch (e) { if (e.estado === 404) return [404, { error: 'recibo' }]; throw e; }
    if (!s.metadata || s.metadata.tienda !== MARCA) return [404, { error: 'recibo' }];
    if (s.status === 'expired') return [200, { estado: 'caducado' }];
    if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return [200, { estado: s.status === 'complete' ? 'pendiente' : 'abierto' }];
    const k = s.payment_intent && s.payment_intent.latest_charge; if (k && (k.refunded || k.disputed)) return [200, { estado: 'devuelto' }];
    const skins = String(s.metadata.skins || '').split(',').filter((x) => Catalogo.vale(x)); return skins.length ? [200, { estado: 'pagado', skins, codigo: await firma(privada, skins, s.id) }] : [404, { error: 'recibo' }];
  }
  const cupo = new Map(); let minuto = 0;
  const pasa = (ip) => { const m = Math.floor(Date.now() / 60000); if (m !== minuto) { minuto = m; cupo.clear(); } const n = (cupo.get(ip) || 0) + 1; cupo.set(ip, n); return n <= 120; };
  // Una petición, sin depender del servidor que la reciba: p = { metodo, ruta, s, tipo, ip, cuerpo() }  ->  [estado, json]
  async function responde(p) {
    try {
      if (p.ruta === '/api/tienda' && p.metodo === 'GET') return [200, { activa, clave: publica, pases: activa ? Object.keys(Catalogo.pases).filter(vende) : [] }];
      if (!activa) return [503, { error: 'cerrada' }];
      if (conEnlaces && p.ruta === '/api/aviso' && p.metodo === 'POST') return await avisa(await p.cuerpo(262144), p.firma);
      if (!pasa(p.ip)) return [429, { error: 'cupo' }];
      if (p.ruta === '/api/comprar' && p.metodo === 'POST') { if (!/^application\/json/.test(p.tipo || '')) return [415, { error: 'tipo' }]; let c; try { c = JSON.parse(await p.cuerpo()); } catch (e) { c = null; } return await compra(c && typeof c === 'object' ? c : {}); }
      if (p.ruta === '/api/recibo' && p.metodo === 'GET') return await recibo(p.s || '');
      return [404, { error: 'ruta' }];
    } catch (e) { console.error('tienda:', e.message); return [502, { error: 'stripe' }]; }
  }
  const cuerpo = (q) => new Promise((si, no) => { let t = ''; q.setEncoding('utf8'); q.on('data', (d) => { t += d; if (t.length > 2048) { no(new Error('largo')); q.destroy(); } }).on('end', () => si(t)).on('error', no); });
  async function atiende(q, r, u) {
    const ip = env.TRAS_PROXY === '1' ? String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() : q.socket.remoteAddress;
    const [st, j] = await responde({ metodo: q.method, ruta: u.pathname, s: u.searchParams.get('s'), tipo: q.headers['content-type'], ip, cuerpo: () => cuerpo(q) });
    if (!r.headersSent) r.writeHead(st, CABECERAS).end(JSON.stringify(j));
  }
  return { activa, clave: publica, atiende, responde };
}
module.exports = { crea, firma, CABECERAS };
