// Prueba del relevo WebSocket y del protocolo de mesas con dos jugadores reales sobre el servidor local.
'use strict';
const assert = require('assert'), net = require('net'), http = require('http'), srv = require('../server/servidor.js'), Red = require('../js/red.js');
const espera = (ms) => new Promise((r) => setTimeout(r, ms)); let n = 0; const bien = (t) => { n++; console.log('ok', n, '-', t); };
const pide = (puerto, ruta, h) => new Promise((ok) => http.get({ port: puerto, path: ruta, headers: h || {} }, (r) => { let b = 0; r.on('data', (d) => (b += d.length)).on('end', () => ok({ s: r.statusCode, b, h: r.headers })); }));
(async () => {
  await new Promise((r) => srv.listen(0, r)); const puerto = srv.address().port;
  global.location = { protocol: 'http:', host: 'localhost:' + puerto, search: '' }; global.window = {};

  const U = ['e2e4', 'd7d5', 'a7b8q', 'h2g1n']; assert.deepStrictEqual(Red.desempaca(Red.empaca(U)), U); assert.deepStrictEqual(Red.desempaca({ j0: '**!' }), []); bien('las jugadas se empaquetan y desempaquetan');
  assert.strictEqual(Red.codigo(' ab-c3 '), 'ABC3'); assert.strictEqual(Red.codigo('AB0O'), null); assert.strictEqual(Red.limpio('Ana\u202e\u0007 ', 20), 'Ana'); bien('códigos y nombres se limpian');

  // El servidor entrega todos los guiones del juego, también los de subcarpetas.
  const raiz = require('path').join(__dirname, '..'), guiones = (d) => require('fs').readdirSync(raiz + '/' + d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? guiones(d + '/' + f.name) : [d + '/' + f.name]);
  for (const f of ['index.html', 'estilo.css', ...guiones('js'), ...guiones('personajes')]) assert.strictEqual((await pide(puerto, '/' + f)).s, 200, 'el servidor no entrega ' + f);
  assert.strictEqual((await pide(puerto, '/')).s, 200); for (const r of ['/server/servidor.js', '/package.json', '/js/../package.json', '/%2e%2e/%2e%2e/package.json', '/js/%2e%2e%2fpackage.json']) assert.strictEqual((await pide(puerto, r)).s, 404, r);
  const x = await pide(puerto, '/js/red.js', { range: 'bytes=10-19' }); assert.strictEqual(x.s, 206); assert.strictEqual(x.b, 10); bien('solo se sirven los archivos del juego, con rangos');

  const A = new Red.Mesa({ codigo: 'TEST', nombre: 'Ana', s: 0, c: 'b' }), B = new Red.Mesa({ codigo: 'TEST', nombre: 'Beto' });
  assert(await A.abre()); assert(await B.abre()); await espera(120);
  assert.strictEqual(A.s, 0); assert.strictEqual(B.s, 1); assert.strictEqual(A.color(), 'b'); assert.strictEqual(B.color(), 'w'); assert.strictEqual(A.nombreDe('w'), 'Beto'); bien('dos jugadores se sientan con colores opuestos');
  B.juega('e2e4'); await espera(100); assert.deepStrictEqual(A.pendientes(), ['e2e4']); A.aplicada('e2e4'); A.juega('e7e5'); await espera(100); assert.deepStrictEqual(B.pendientes(), ['e7e5']); B.aplicada('e7e5'); bien('las jugadas llegan en los dos sentidos');
  A.T.pon(Red.empaca(['e2e4', 'e7e5', 'g1f3'])); await espera(100); assert.deepStrictEqual(B.pendientes(), []); A.pon(); bien('el rival no puede mover por ti');
  const C = new Red.Mesa({ codigo: 'TEST', nombre: 'Curioso' }); await C.abre(); assert.strictEqual(C.s, -1); assert.deepStrictEqual(C.pendientes(), ['e2e4', 'e7e5']); C.cierra(); bien('el tercero solo mira y ve la partida entera');
  const copia = JSON.parse(JSON.stringify(B.copia())); B.cierra(); await espera(100); assert.strictEqual(A.rival, null); const B2 = new Red.Mesa(copia); await B2.abre(); await espera(100); assert.strictEqual(B2.s, 1); assert(A.rival); assert.strictEqual(B2.color(), 'w'); bien('quien se cae vuelve a su asiento');
  const C2 = new Red.Mesa({ codigo: 'TEST', nombre: 'Curioso' }); await C2.abre(); assert.strictEqual(C2.s, -1); for (const u of C2.pendientes()) C2.aplicada(u); A.tablas(); await espera(100); assert(!C2.acuerdo); B2.tablas(); await espera(100); assert(A.acuerdo && B2.acuerdo); assert(C2.acuerdo, 'quien mira también ve las tablas'); C2.cierra(); await espera(60); A.pideRevancha(); await espera(100); assert(B2.revanchaRival); B2.pideRevancha(); assert(B2.avanza()); await espera(100); assert(A.avanza()); await espera(100); assert.strictEqual(A.color(), 'w'); assert.strictEqual(B2.color(), 'b'); assert.strictEqual(A.g, 2); bien('tablas por acuerdo y revancha con colores cambiados');

  let L = null; const V = new Red.Vestibulo((l) => { L = l; }), W = new Red.Vestibulo(() => {}); await V.abre(); await W.abre({ v: 1, m: 'WXYZ', n: 'Zoe', c: 'w' }); await espera(120); assert.strictEqual(L.length, 1); assert.strictEqual(L[0].codigo, 'WXYZ'); W.cierra(); await espera(120); assert.strictEqual(L.length, 0); V.cierra(); bien('el vestíbulo muestra y retira mesas');
  // Sala común de un artifact: varias mesas en la misma presencia, sin salas con nombre
  const todos = new Map(); let envios = 0; const reparte = () => { for (const x of todos.values()) setTimeout(() => x.f && x.f({ peers: [...todos].map(([k, v]) => ({ peer: k, sameTab: v === x, kind: 'viewer', presence: Object.assign({}, v.p) })) }), 0); };
  const pagina = (id) => { const x = { p: {}, fs: [] }; x.f = (e) => x.fs.forEach((f) => f(e)); todos.set(id, x); delete require.cache[require.resolve('../js/red.js')]; const claude = { use: async () => ({ join: () => Promise.reject({ code: 'not_permitted' }), presence: async (q) => { envios++; for (const k in q) if (q[k] === null) delete x.p[k]; else x.p[k] = q[k]; reparte(); }, onPeers: (f) => { x.fs.push(f); reparte(); return () => { x.fs = x.fs.filter((y) => y !== f); }; }, onConnection: (f) => { setTimeout(() => f(true), 5); return () => {}; } }) }; return { x, R: require('../js/red.js'), claude }; };
  const con = async (P, fn) => { global.claude = global.window.claude = P.claude; const r = await fn(P.R); delete global.window.claude; return r; };
  const P1 = pagina('a'), P2 = pagina('b'), P3 = pagina('c'); let vistas = [];
  const [M1, N1] = await con(P1, async (R) => { const m = new R.Mesa({ codigo: 'AAAA', nombre: 'Uno', s: 0, c: 'w' }), v = new R.Vestibulo(() => {}); m.alCambio = () => v.anuncia('AAAA', 'Uno', 'w'); await m.abre(); await v.abre({ v: 1, m: 'AAAA', n: 'Uno', c: 'w' }); return [m, v]; });
  const M3 = await con(P3, async (R) => { const m = new R.Mesa({ codigo: 'BBBB', nombre: 'Tres', s: 0, c: 'w' }); await m.abre(); return m; });
  const [M2, N2] = await con(P2, async (R) => { const v = new R.Vestibulo((l) => { vistas = l; }); await v.abre(); const m = new R.Mesa({ codigo: 'AAAA', nombre: 'Dos' }); await m.abre(); return [m, v]; });
  await espera(60); assert.strictEqual(M2.s, 1); assert.strictEqual(M1.rival.p.n, 'Dos'); assert.strictEqual(M3.rival, null); assert.strictEqual(vistas[0].codigo, 'AAAA'); M1.juega('e2e4'); await espera(60); assert.deepStrictEqual(M2.pendientes(), ['e2e4']); assert.deepStrictEqual(M3.pendientes(), []);
  const quieto = envios; await espera(200); assert.strictEqual(envios, quieto); N1.cierra(); await espera(60); assert.strictEqual(vistas.length, 0); assert(M2.rival); for (const m of [M1, M2, M3, N2]) m.cierra(); bien('en la sala común cada mesa va por su lado y nadie envía en reposo');
  const cruda = (datos) => new Promise((ok) => { const s = net.connect(puerto, () => s.write('GET /ws?sala=test-x HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')); let vio = ''; s.on('data', (d) => { if (!vio) s.write(datos); vio += d.toString('latin1'); }); s.on('close', () => ok(vio)); s.on('error', () => ok(vio)); setTimeout(() => { s.destroy(); ok('abierta'); }, 1500); });
  const r1 = await cruda(Buffer.from([0x81, 0x02, 0x7b, 0x7d])); assert(/s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=/.test(r1)); assert.notStrictEqual(await cruda(Buffer.from([0x81, 0xff, 0, 0, 0, 0, 0xff, 0, 0, 0])), 'abierta'); bien('las tramas sin máscara o gigantes cierran la conexión');
  const X = new Red.Mesa({ codigo: 'RELO', nombre: 'Eva', s: 0, c: 'w', min: 5 }), Y = new Red.Mesa({ codigo: 'RELO', nombre: 'Leo' }); await X.abre(); await Y.abre(); await espera(120); assert.strictEqual(Y.min, 5);
  X.juega('e2e4', '2985,3000'); await espera(100); assert.deepStrictEqual(Y.relojDe(Y.rival.p), { w: 298.5, b: 300 }); assert.strictEqual(Y.relojDe({ x: 'NaN,1' }), null); assert.strictEqual(Y.relojDe({ x: '-5,1' }), null); bien('el reloj de la mesa y el tiempo de cada jugada llegan al rival');
  X.reacciona(2); await espera(100); const e1 = Y.reaccion; assert.strictEqual(e1.i, 2); X.reacciona(2); await espera(100); assert.notStrictEqual(Y.reaccion.n, e1.n); X.T.pon({ em: '9:<b>' }); await espera(100); assert.strictEqual(Y.reaccion, null); bien('las reacciones son solo las seis fijas');
  assert.strictEqual(Y.final, null); X.rinde('p'); await espera(100); assert.deepStrictEqual(Y.final, { tipo: 'tiempo', gana: 'b' }); X.f = ''; X.pon(); Y.rinde('v'); await espera(100); assert.deepStrictEqual(X.final, { tipo: 'ausencia', gana: 'b', de: 1 }); X.cierra(); Y.cierra(); bien('el final por tiempo o por ausencia se comunica');
  A.cierra(); B2.cierra(); console.log(n + '/' + n + ' pruebas de red correctas'); process.exit(0);
})().catch((e) => { console.error('FALLO', e); process.exit(1); });
