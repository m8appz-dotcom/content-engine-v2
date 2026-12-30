// Prueba de «Buscar rival» con clientes reales. Sin argumentos usa el servidor de Node; con una dirección ws:// prueba ese servidor.
'use strict';
const assert = require('assert'), Busca = require('../server/busca.js'), Red = require('../js/red.js');
const espera = (ms) => new Promise((r) => setTimeout(r, ms)); let n = 0; const bien = (t) => { n++; console.log('ok', n, '-', t); };
(async () => {
  const ya = process.argv[2]; let srv = null, host = ya; if (!ya) { srv = require('../server/servidor.js'); await new Promise((r) => srv.listen(0, r)); host = 'localhost:' + srv.address().port; }
  global.location = { protocol: 'http:', host, search: '' }; global.window = {}; const llave = () => Red.llave() + Red.llave(), T = ya ? 700 : 150;
  const busca = (o) => { const x = { n: [], par: null, falla: 0 }; x.b = new Red.Buscador(Object.assign({ min: 0, yo: llave(), no: '', par: (m) => { x.par = m; }, cuenta: (k) => x.n.push(k), falla: () => { x.falla++; } }, o)); return x; };

  assert.strictEqual(Busca.lee({ v: 1, yo: 'corta' }), null); assert.strictEqual(Busca.lee({ v: 1, yo: 'A'.repeat(20), min: 7 }).min, 0); assert.strictEqual(Busca.lee({ v: 1, yo: 'A'.repeat(20), no: 'x,0123456789,<b>' }).no, '0123456789'); bien('los datos raros se descartan');

  const a = busca({ min: 5 }); await espera(T); assert.deepStrictEqual(a.n, [1]); const b = busca({ min: 0 }); await espera(T); assert(a.par && b.par); assert.strictEqual(a.par.codigo, b.par.codigo); assert.deepStrictEqual([a.par.s, b.par.s], [0, 1]); assert.strictEqual(a.par.c, b.par.c); assert.strictEqual(a.par.min, 5); assert.strictEqual(b.par.min, 5); bien('quien llega se empareja con quien esperaba, con su reloj');
  const A = new Red.Mesa(Object.assign({ nombre: 'Ana' }, a.par)), B = new Red.Mesa(Object.assign({ nombre: 'Beto' }, b.par)); await Promise.all([A.abre(), B.abre()]); await espera(T); assert(A.rival && B.rival); assert.notStrictEqual(A.color(), B.color()); const bl = A.color() === 'w' ? A : B, ne = bl === A ? B : A; bl.juega('e2e4'); await espera(T); assert.deepStrictEqual(ne.pendientes(), ['e2e4']); assert.strictEqual(JSON.parse(JSON.stringify(A.copia())).rv, a.par.rv); A.cierra(); B.cierra(); bien('los dos llegan a la misma mesa y juegan');

  const c = busca({ min: 3 }), d = busca({ min: 10 }); await espera(T); assert(!c.par && !d.par); assert.strictEqual(c.n.at(-1), 2); const e = busca({ min: 10 }); await espera(T); assert(d.par && e.par && !c.par); assert.strictEqual(d.par.min, 10); assert.strictEqual(c.n.at(-1), 1); c.b.cierra(); await espera(T); bien('relojes distintos no se juntan y la cuenta baja');

  const ya1 = llave(), ya2 = llave(), f = busca({ yo: ya1, no: Busca.huella(ya2) }), g = busca({ yo: ya2 }); await espera(T); assert(!f.par && !g.par); f.b.cierra(); g.b.cierra(); await espera(T); const f2 = busca({ yo: ya1 }), g2 = busca({ yo: ya2, no: Busca.huella(ya1) }); await espera(T); assert(!f2.par && !g2.par); f2.b.cierra(); g2.b.cierra(); await espera(T); bien('quien veta a alguien no vuelve a cruzarse, llegue quien llegue antes');
  assert.strictEqual(a.par.rv.length, 10); assert(!JSON.stringify(a.par).includes(ya1)); const h = busca({ yo: ya1 }), i = busca({ yo: ya1 }); await espera(T); assert(!h.par && !i.par); h.b.cierra(); i.b.cierra(); await espera(T); bien('dos pestañas del mismo aparato no juegan entre sí');

  const j = busca({}); await espera(T); j.b.cierra(); await espera(T); const k = busca({}); await espera(T); assert(!k.par); assert.strictEqual(k.n.at(-1), 1); k.b.cierra(); await espera(T); bien('quien deja de buscar no se empareja');
  const M = Array.from({ length: ya ? 10 : 41 }, () => busca({ min: 0 })); await espera(T * 4); const P = M.filter((x) => x.par); assert.strictEqual(P.length, M.length - M.length % 2); const C = {}; for (const x of P) (C[x.par.codigo] = C[x.par.codigo] || []).push(x.par.s); assert(Object.values(C).every((s) => s.length === 2 && s[0] !== s[1])); assert(M.every((x) => !x.falla)); for (const x of M) x.b.cierra(); bien('muchos a la vez: cada mesa recibe a dos');
  await espera(T); if (srv) srv.close(); console.log('1..' + n); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
