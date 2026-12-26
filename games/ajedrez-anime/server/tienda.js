// Tienda: cobra con Stripe Checkout y entrega una licencia firmada. Sin dependencias ni base de datos: Stripe es quien sabe qué está pagado.
//   POST /api/comprar {articulo, idioma}  -> {url, id}   crea la sesión de pago con el precio de js/catalogo.js
//   GET  /api/recibo?s=cs_...             -> {estado, codigo, skins}   si Stripe confirma el pago, firma el código
//   GET  /api/tienda                      -> {activa, clave}
// Variables: STRIPE_SECRET_KEY, TIENDA_CLAVE (npm run clave) y SITIO_URL (https://tu-dominio). Opcionales: STRIPE_IMPUESTOS=1 y TRAS_PROXY=1.
'use strict';
const crypto = require('crypto'), Catalogo = require('../js/catalogo.js');
const VERSION = '2026-12-16.endive', MARCA = 'chess-m8', SESION = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/, b64 = (x) => Buffer.from(x).toString('base64url');

function firma(privada, skins, recibo) {
  const datos = b64(JSON.stringify({ v: 1, s: skins, r: crypto.createHash('sha256').update(recibo).digest('hex').slice(0, 16) }));
  return `M8.${datos}.${crypto.sign('sha256', Buffer.from(datos), { key: privada, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

function crea(env, op) {
  op = op || {}; const secreta = env.STRIPE_SECRET_KEY || '', api = op.api || 'https://api.stripe.com', pide = op.fetch || fetch; let privada = null, publica = '', sitio = '';
  try { if (env.TIENDA_CLAVE) { privada = crypto.createPrivateKey({ key: Buffer.from(env.TIENDA_CLAVE, 'base64'), format: 'der', type: 'pkcs8' }); publica = crypto.createPublicKey(privada).export({ format: 'der', type: 'spki' }).toString('base64'); } } catch (e) { privada = null; console.error('TIENDA_CLAVE no es válida: genera otra con "npm run clave".'); }
  try { const u = new URL(env.SITIO_URL); if (u.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(u.hostname)) sitio = u.origin + u.pathname.replace(/\/*$/, '/'); } catch (e) { /* sin dirección no hay tienda */ }
  const activa = !!(secreta && privada && sitio);
  async function stripe(metodo, ruta, campos) {
    const c = new URLSearchParams(campos), r = await pide(api + ruta + (metodo === 'GET' ? '?' + c : ''), { method: metodo, headers: Object.assign({ authorization: 'Bearer ' + secreta, 'stripe-version': VERSION }, metodo === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), body: metodo === 'POST' ? c.toString() : undefined, signal: AbortSignal.timeout(15000) });
    const j = await r.json(); if (!r.ok) { const e = new Error('Stripe ' + r.status + ' ' + ((j.error && (j.error.code || j.error.type)) || '')); e.estado = r.status; throw e; } return j;
  }
  async function compra(p) {
    const id = String(p.articulo || ''), a = Catalogo.articulo(id), es = p.idioma !== 'en'; if (!a) return [400, { error: 'articulo' }];
    const c = { mode: 'payment', success_url: sitio + '?recibo={CHECKOUT_SESSION_ID}', cancel_url: `${sitio}?tienda=${id}`, locale: es ? 'es' : 'en', client_reference_id: id, 'metadata[tienda]': MARCA, 'metadata[skins]': Catalogo.contenido(id).join(','), 'payment_intent_data[metadata][tienda]': MARCA, 'payment_intent_data[metadata][articulo]': id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': Catalogo.moneda, 'line_items[0][price_data][unit_amount]': String(a.precio), 'line_items[0][price_data][product_data][name]': 'Chess M8 · ' + a.nombre[es ? 'es' : 'en'] };
    if (env.STRIPE_IMPUESTOS === '1') c['automatic_tax[enabled]'] = 'true';
    const s = await stripe('POST', '/v1/checkout/sessions', c); return [200, { url: s.url, id: s.id }];
  }
  async function recibo(id) {
    if (!SESION.test(id)) return [400, { error: 'recibo' }]; let s; try { s = await stripe('GET', '/v1/checkout/sessions/' + id, { 'expand[]': 'payment_intent.latest_charge' }); } catch (e) { if (e.estado === 404) return [404, { error: 'recibo' }]; throw e; }
    if (!s.metadata || s.metadata.tienda !== MARCA) return [404, { error: 'recibo' }];
    if (s.status === 'expired') return [200, { estado: 'caducado' }];
    if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return [200, { estado: s.status === 'complete' ? 'pendiente' : 'abierto' }];
    const k = s.payment_intent && s.payment_intent.latest_charge; if (k && (k.refunded || k.disputed)) return [200, { estado: 'devuelto' }];
    const skins = String(s.metadata.skins || '').split(',').filter((x) => Catalogo.lista.includes(x)); return skins.length ? [200, { estado: 'pagado', skins, codigo: firma(privada, skins, s.id) }] : [404, { error: 'recibo' }];
  }
  const cupo = new Map(); let minuto = 0;
  const pasa = (ip) => { const m = Math.floor(Date.now() / 60000); if (m !== minuto) { minuto = m; cupo.clear(); } const n = (cupo.get(ip) || 0) + 1; cupo.set(ip, n); return n <= 120; };
  const cuerpo = (q) => new Promise((si, no) => { let t = ''; q.setEncoding('utf8'); q.on('data', (d) => { t += d; if (t.length > 2048) { no(new Error('largo')); q.destroy(); } }).on('end', () => { try { si(JSON.parse(t) || {}); } catch (e) { si({}); } }).on('error', no); });
  async function atiende(q, r, u) {
    const da = (st, j) => { if (!r.headersSent) r.writeHead(st, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(j)); };
    try {
      if (u.pathname === '/api/tienda' && q.method === 'GET') return da(200, { activa, clave: publica });
      if (!activa) return da(503, { error: 'cerrada' }); if (!pasa(env.TRAS_PROXY === '1' ? String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() : q.socket.remoteAddress)) return da(429, { error: 'cupo' });
      if (u.pathname === '/api/comprar' && q.method === 'POST') { if (!/^application\/json/.test(q.headers['content-type'] || '')) return da(415, { error: 'tipo' }); return da(...await compra(await cuerpo(q))); }
      if (u.pathname === '/api/recibo' && q.method === 'GET') return da(...await recibo(u.searchParams.get('s') || ''));
      da(404, { error: 'ruta' });
    } catch (e) { console.error('tienda:', e.message); da(502, { error: 'stripe' }); }
  }
  return { activa, clave: publica, atiende };
}
module.exports = { crea, firma };
