// Tienda contra un Stripe de mentira: precio del servidor, pago confirmado, devoluciones y firma del código.
const assert = require('assert'), http = require('http'), crypto = require('crypto'), { crea, firma } = require('../server/tienda.js'), Catalogo = require('../js/catalogo.js');
let n = 0; const bien = (t) => { n++; console.log('ok', n, '-', t); };
const par = () => { const k = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }); return k.privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'); };
const escucha = (f) => new Promise((si) => { const s = http.createServer(f).listen(0, '127.0.0.1', () => si([s, 'http://127.0.0.1:' + s.address().port])); });
(async () => {
  const ses = {}, vistas = []; let falla = false;
  const [falso, api] = await escucha((q, r) => {
    let t = ''; q.on('data', (d) => (t += d)).on('end', () => {
      const da = (c, j) => r.writeHead(c, { 'content-type': 'application/json' }).end(JSON.stringify(j)); vistas.push([q.method, q.url, q.headers, new URLSearchParams(t)]);
      if (falla) return da(500, { error: { type: 'api_error' } });
      if (q.method === 'POST') { const p = new URLSearchParams(t), id = 'cs_test_' + crypto.randomBytes(12).toString('hex'); ses[id] = { id, status: 'open', payment_status: 'unpaid', metadata: { tienda: p.get('metadata[tienda]'), skins: p.get('metadata[skins]') }, payment_intent: null }; return da(200, { id, url: 'https://checkout.stripe.com/c/pay/' + id }); }
      const id = q.url.split('?')[0].split('/').pop(); return ses[id] ? da(200, ses[id]) : da(404, { error: { code: 'resource_missing' } });
    });
  });
  const clave = par(), env = { STRIPE_SECRET_KEY: 'sk_test_falsa', TIENDA_CLAVE: clave, SITIO_URL: 'https://juego.example/ajedrez' }, abre = async (e) => { const T = crea(e, { api }); return escucha((q, r) => T.atiende(q, r, new URL(q.url, 'http://x'))); };
  const [s1, url] = await abre(env), [s2, cerrada] = await abre({}), [s3, inseguro] = await abre(Object.assign({}, env, { SITIO_URL: 'http://juego.example' }));
  const compra = (b, h) => fetch(url + '/api/comprar', { method: 'POST', headers: h || { 'content-type': 'application/json' }, body: JSON.stringify(b) }), recibo = async (id) => { const r = await fetch(url + '/api/recibo?s=' + id); return [r.status, await r.json()]; };

  const info = await (await fetch(url + '/api/tienda')).json(); assert(info.activa && info.clave); assert.strictEqual((await (await fetch(cerrada + '/api/tienda')).json()).activa, false); assert.strictEqual((await fetch(cerrada + '/api/recibo?s=x')).status, 503); assert.strictEqual((await (await fetch(inseguro + '/api/tienda')).json()).activa, false); bien('sin claves o sin https la tienda no abre');

  const c = await (await compra({ articulo: 'vivas', idioma: 'es', precio: 1, unit_amount: 1 })).json(), P = vistas[vistas.length - 1];
  assert.strictEqual(P[3].get('line_items[0][price_data][unit_amount]'), String(Catalogo.skins.vivas.precio)); assert.strictEqual(P[3].get('mode'), 'payment'); assert.strictEqual(P[3].get('success_url'), 'https://juego.example/ajedrez/?recibo={CHECKOUT_SESSION_ID}'); assert.strictEqual(P[2].authorization, 'Bearer sk_test_falsa'); assert(/^https:\/\/checkout/.test(c.url)); bien('el precio lo pone el servidor, no el navegador');
  for (const a of ['nada', '__proto__', 'constructor', '', null]) assert.strictEqual((await compra({ articulo: a })).status, 400); assert.strictEqual((await compra({ articulo: 'vivas' }, { 'content-type': 'text/plain' })).status, 415); bien('artículos inventados y formularios ajenos, rechazados');

  let r = await recibo(c.id); assert.deepStrictEqual(r, [200, { estado: 'abierto' }]); ses[c.id].status = 'complete'; r = await recibo(c.id); assert.strictEqual(r[1].estado, 'pendiente'); assert(!r[1].codigo); bien('sin pago confirmado no hay código');
  ses[c.id].payment_status = 'paid'; ses[c.id].payment_intent = { latest_charge: { refunded: false, disputed: false } }; r = await recibo(c.id); assert.strictEqual(r[1].estado, 'pagado'); assert.deepStrictEqual(r[1].skins, ['vivas']); assert(/expand/.test(vistas[vistas.length - 1][1]));

  // El mismo comprobador que usa el juego.
  global.window = { crypto: crypto.webcrypto }; global.localStorage = { getItem: () => null, setItem: () => {} }; global.location = { protocol: 'file:' }; global.Catalogo = Object.assign(Catalogo, { clave: info.clave }); require('../js/tienda.js'); const T = window.Tienda;
  assert.deepStrictEqual(await T.canjea(' ' + r[1].codigo.slice(0, 40) + '\n' + r[1].codigo.slice(40)), ['vivas']); assert(T.tiene('vivas') && !T.tiene('bestias')); bien('el código pagado abre su skin en el juego, sin conexión');
  const [, d, f] = r[1].codigo.split('.'), otro = Buffer.from(JSON.stringify({ v: 1, s: Catalogo.lista, r: 'x' })).toString('base64url'); assert.strictEqual(await T.canjea(`M8.${otro}.${f}`), null); assert.strictEqual(await T.canjea(await firma(crypto.createPrivateKey({ key: Buffer.from(par(), 'base64'), format: 'der', type: 'pkcs8' }), ['bestias'], 'x')), null); assert.strictEqual(await T.canjea('M8.' + d), null); assert(!T.tiene('bestias')); bien('códigos cambiados o firmados por otro no valen');

  ses[c.id].payment_intent.latest_charge.refunded = true; r = await recibo(c.id); assert.deepStrictEqual(r[1], { estado: 'devuelto' }); ses.cs_test_ajena00000000 = { id: 'cs_test_ajena00000000', status: 'complete', payment_status: 'paid', metadata: {} }; assert.strictEqual((await recibo('cs_test_ajena00000000'))[0], 404); assert.strictEqual((await recibo('../../v1/customers'))[0], 400); assert.strictEqual((await recibo('cs_test_noexiste0000'))[0], 404); bien('devoluciones, ventas de otra tienda y recibos falsos no dan código');
  const t = await (await compra({ articulo: 'todas', idioma: 'en' })).json(); Object.assign(ses[t.id], { status: 'complete', payment_status: 'paid' }); assert.deepStrictEqual((await recibo(t.id))[1].skins, Catalogo.lista); bien('la colección abre todas');
  const err = console.error; console.error = () => {}; falla = true; const x = await compra({ articulo: 'bestias' }), tx = await x.text(); console.error = err; assert.strictEqual(x.status, 502); assert(!/sk_test|api_error/.test(tx)); bien('si Stripe falla, no se filtra nada');
  // Enlaces de pago: sin clave secreta, solo vale el aviso firmado.
  const M = new Map(), sello = 'whsec_prueba', enlaces = Object.fromEntries([...Catalogo.lista, 'todas'].map((a) => [a, 'https://buy.stripe.com/' + a])), recibos = { lee: async (k) => M.get(k), pon: async (L) => { for (const k in L) M.set(k, L[k]); } };
  const E = crea({ STRIPE_AVISO: sello, TIENDA_CLAVE: clave, SITIO_URL: 'https://juego.example/' }, { recibos, enlaces }), va = (o) => E.responde(Object.assign({ metodo: 'POST', tipo: 'application/json', ip: '1' }, o)), ve = (s) => va({ metodo: 'GET', ruta: '/api/recibo', s });
  const manda = (type, object, op) => { op = op || {}; const t = op.t || Math.floor(Date.now() / 1000), c = JSON.stringify({ type, data: { object } }); return va({ ruta: '/api/aviso', firma: `t=${t},v1=${crypto.createHmac('sha256', op.k || sello).update(t + '.' + c).digest('hex')}`, cuerpo: async () => c }); };
  assert(E.activa && !crea({ TIENDA_CLAVE: clave, SITIO_URL: 'https://x.example' }, { recibos, enlaces }).activa && !crea({ STRIPE_AVISO: sello, TIENDA_CLAVE: clave, SITIO_URL: 'https://x.example' }, { recibos, enlaces: {} }).activa);
  const [, k] = await va({ ruta: '/api/comprar', cuerpo: async () => '{"articulo":"mechas","idioma":"en"}' }); assert.strictEqual(k.url, `https://buy.stripe.com/mechas?client_reference_id=${k.id}&locale=en`); assert.strictEqual((await ve(k.id))[1].estado, 'abierto'); bien('con enlaces, la compra lleva a Stripe con su ficha');
  const o = { id: 'cs_live_abcdefghijkl', client_reference_id: k.id, payment_status: 'paid', payment_intent: 'pi_1', metadata: { tienda: 'chess-m8', skins: 'mechas' } }, tipo = 'checkout.session.completed';
  assert.strictEqual((await manda(tipo, o, { k: 'otra' }))[0], 400); assert.strictEqual((await manda(tipo, o, { t: 1000 }))[0], 400); await manda(tipo, Object.assign({}, o, { payment_status: 'unpaid' })); await manda(tipo, Object.assign({}, o, { metadata: {} })); assert.strictEqual(M.size, 0); bien('avisos falsos, viejos, sin pagar o de otro producto no entregan nada');
  await manda(tipo, o); const a1 = (await ve(o.id))[1], a2 = (await ve(k.id))[1]; assert.strictEqual(a1.estado, 'pagado'); assert.strictEqual(a1.codigo, a2.codigo); assert.deepStrictEqual(await T.canjea(a1.codigo), ['mechas']); await manda(tipo, o); assert.strictEqual((await ve(o.id))[1].codigo, a1.codigo); bien('el aviso firmado entrega un único código, aunque se repita');
  await manda('charge.refunded', { payment_intent: 'pi_ajeno', refunded: true }); assert(!M.has('pi_ajeno')); await manda('charge.refunded', { payment_intent: 'pi_1', refunded: false }); assert.strictEqual((await ve(o.id))[1].estado, 'pagado'); await manda('charge.refunded', { payment_intent: 'pi_1', refunded: true }); assert.strictEqual((await ve(k.id))[1].estado, 'devuelto'); bien('solo la devolución completa de esta tienda cierra el recibo');
  for (const s of [falso, s1, s2, s3]) s.close(); console.log(n, 'pruebas de tienda superadas');
})().catch((e) => { console.error(e); process.exit(1); });
