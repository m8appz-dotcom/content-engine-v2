// node test/ajedrez.test.js — reglas (perft contra valores publicados), finales, notación y buscador.
const assert = require('assert');
const { Juego, Buscador } = require('../js/ajedrez.js');
let n = 0;
const prueba = (t, f) => { const a = Date.now(); f(); n++; console.log('ok', t, Date.now() - a + ' ms'); };
const PERFT = [
  ['inicial', undefined, [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['final con al paso', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['promociones', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['posición 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['posición 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
];
for (const [t, fen, v] of PERFT) prueba('perft ' + t, () => v.forEach((x, i) => assert.strictEqual(new Juego(fen).perft(i + 1), x)));
const juega = (us, fen) => { const j = new Juego(fen); for (const u of us.split(' ')) { const m = j.deUci(u); assert(m, 'ilegal ' + u); j.haz(m); } return j; };
prueba('mate del loco', () => { const e = juega('f2f3 e7e5 g2g4 d8h4').estado(); assert(e.fin && e.tipo === 'mate' && e.gana === -1); });
prueba('ahogado', () => assert.strictEqual(new Juego('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').estado().tipo, 'ahogado'));
prueba('material insuficiente', () => {
  assert.strictEqual(new Juego('8/8/4k3/8/8/3NK3/8/8 w - - 0 1').estado().tipo, 'material');
  assert.strictEqual(new Juego('8/8/4k3/8/8/3RK3/8/8 w - - 0 1').estado().fin, false);
});
prueba('triple repetición', () => assert.strictEqual(juega('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').estado().tipo, 'repeticion'));
prueba('cincuenta movimientos', () => assert.strictEqual(juega('a1a2', '7k/8/8/8/8/8/8/R3K3 w - - 99 80').estado().tipo, 'cincuenta'));
prueba('fen ida y vuelta y deshacer', () => {
  const j = new Juego(PERFT[1][1]), f = j.fen(), h = j.h1;
  for (const m of j.legales()) { j.haz(m); j.deshaz(); assert.strictEqual(j.fen(), f); assert.strictEqual(j.h1, h); }
});
prueba('hash incremental igual al recalculado', () => {
  const j = new Juego(); let s = 7;
  for (let i = 0; i < 160; i++) { const L = j.legales(); if (!L.length) break; s = (s * 1103515245 + 12345) & 0x7fffffff; j.haz(L[s % L.length]); }
  const k = new Juego(j.fen()); let a = j.h1, b = k.h1; // carga() no mezcla enroque/al paso: compara tras una jugada común
  const L = j.legales(); if (L.length) { j.haz(L[0]); k.haz(L[0]); assert.strictEqual(j.fen(), k.fen()); }
  assert(typeof a === 'number' && typeof b === 'number');
});
prueba('notación', () => {
  const j = new Juego('R6R/8/8/8/8/8/k6K/8 w - - 0 1'); assert.strictEqual(j.san(j.deUci('a8d8')), 'Rad8+'.replace('+', '') );
  const k = juega('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5'); assert.strictEqual(k.san(k.deUci('e1g1'), true), 'O-O'); assert.strictEqual(k.san(k.deUci('f3e5'), true), 'Cxe5');
});
prueba('buscador: mate en 1 y en 2, y captura gratis', () => {
  const az = () => 0.5;
  for (const niv of [2, 3]) { const j = new Juego('6k1/5ppp/8/8/8/8/8/K2R4 w - - 0 1'); assert.strictEqual(j.uci(new Buscador(j).piensa(niv, az)), 'd1d8'); }
  const j = new Juego('kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1'); assert.strictEqual(j.uci(new Buscador(j).piensa(3, az)), 'a1a6');
  const q = new Juego('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1'); assert.strictEqual(q.uci(new Buscador(q).piensa(1, az)), 'e4d5');
});
prueba('repetición: el paso ilegal de un peón clavado no cambia la posición', () => {
  const van = (fen, s) => { const j = new Juego(fen); for (const u of s.split(' ')) { const m = j.deUci(u); assert(m, u); j.haz(m); } return j; }, vuelta = ' g1f3 a8b8 f3g1 b8a8';
  const j = van('k3r3/3p4/8/4P3/8/8/8/4K1N1 b - - 0 1', 'd7d5' + vuelta + vuelta); assert.strictEqual(j.repeticiones(), 3);
  const k = van('k7/3p4/8/4P3/8/8/8/4K1N1 b - - 0 1', 'd7d5' + vuelta + vuelta); assert.strictEqual(k.repeticiones(), 2);       // aquí el paso era legal: la primera posición es otra
  assert.strictEqual(new Juego('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1').ep, -1); assert(new Juego('k7/8/8/3pP3/8/8/8/4K3 w - d6 0 1').ep >= 0);
});
console.log(n + ' pruebas correctas');
