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

  assert.strictEqual((await pide(puerto, '/')).s, 200); for (const r of ['/server/servidor.js', '/package.json', '/js/../package.json', '/%2e%2e/%2e%2e/package.json', '/js/%2e%2e%2fpackage.json']) assert.strictEqual((await pide(puerto, r)).s, 404, r);
  const x = await pide(puerto, '/js/red.js', { range: 'bytes=10-19' }); assert.strictEqual(x.s, 206); assert.strictEqual(x.b, 10); bien('solo se sirven los archivos del juego, con rangos');

  const A = new Red.Mesa({ codigo: 'TEST', nombre: 'Ana', s: 0, c: 'b' }), B = new Red.Mesa({ codigo: 'TEST', nombre: 'Beto' });
  assert(await A.abre()); assert(await B.abre()); await espera(120);
  assert.strictEqual(A.s, 0); assert.strictEqual(B.s, 1); assert.strictEqual(A.color(), 'b'); assert.strictEqual(B.color(), 'w'); assert.strictEqual(A.nombreDe('w'), 'Beto'); bien('dos jugadores se sientan con colores opuestos');
  B.juega('e2e4'); await espera(100); assert.deepStrictEqual(A.pendientes(), ['e2e4']); A.aplicada('e2e4'); A.juega('e7e5'); await espera(100); assert.deepStrictEqual(B.pendientes(), ['e7e5']); B.aplicada('e7e5'); bien('las jugadas llegan en los dos sentidos');
  A.T.pon(Red.empaca(['e2e4', 'e7e5', 'g1f3'])); await espera(100); assert.deepStrictEqual(B.pendientes(), []); A.pon(); bien('el rival no puede mover por ti');
  const C = new Red.Mesa({ codigo: 'TEST', nombre: 'Curioso' }); await C.abre(); assert.strictEqual(C.s, -1); assert.deepStrictEqual(C.pendientes(), ['e2e4', 'e7e5']); C.cierra(); bien('el tercero solo mira y ve la partida entera');
  const copia = JSON.parse(JSON.stringify(B.copia())); B.cierra(); await espera(100); assert.strictEqual(A.rival, null); const B2 = new Red.Mesa(copia); await B2.abre(); await espera(100); assert.strictEqual(B2.s, 1); assert(A.rival); assert.strictEqual(B2.color(), 'w'); bien('quien se cae vuelve a su asiento');
  A.tablas(); B2.tablas(); await espera(100); assert(A.acuerdo && B2.acuerdo); A.pideRevancha(); await espera(100); assert(B2.revanchaRival); B2.pideRevancha(); assert(B2.avanza()); await espera(100); assert(A.avanza()); await espera(100); assert.strictEqual(A.color(), 'w'); assert.strictEqual(B2.color(), 'b'); assert.strictEqual(A.g, 2); bien('tablas por acuerdo y revancha con colores cambiados');

  let L = null; const V = new Red.Vestibulo((l) => { L = l; }), W = new Red.Vestibulo(() => {}); await V.abre(); await W.abre({ v: 1, m: 'WXYZ', n: 'Zoe', c: 'w' }); await espera(120); assert.strictEqual(L.length, 1); assert.strictEqual(L[0].codigo, 'WXYZ'); W.cierra(); await espera(120); assert.strictEqual(L.length, 0); V.cierra(); bien('el vestíbulo muestra y retira mesas');
  const cruda = (datos) => new Promise((ok) => { const s = net.connect(puerto, () => s.write('GET /ws?sala=test-x HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')); let vio = ''; s.on('data', (d) => { if (!vio) s.write(datos); vio += d.toString('latin1'); }); s.on('close', () => ok(vio)); s.on('error', () => ok(vio)); setTimeout(() => { s.destroy(); ok('abierta'); }, 1500); });
  const r1 = await cruda(Buffer.from([0x81, 0x02, 0x7b, 0x7d])); assert(/s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=/.test(r1)); assert.notStrictEqual(await cruda(Buffer.from([0x81, 0xff, 0, 0, 0, 0, 0xff, 0, 0, 0])), 'abierta'); bien('las tramas sin máscara o gigantes cierran la conexión');
  A.cierra(); B2.cierra(); console.log(n + '/' + n + ' pruebas de red correctas'); process.exit(0);
})().catch((e) => { console.error('FALLO', e); process.exit(1); });
