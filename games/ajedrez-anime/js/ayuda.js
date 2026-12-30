// Ayuda por colores y ventaja (hándicap). Sin pantalla: qué jugada es buena o mala, y con qué empieza cada bando.
(function (raiz) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, Aj = nodo ? require('./ajedrez.js') : raiz.Ajedrez, MATE = Aj.MATE - 300, TOPE = 1500;
  // Clases: b buena · n normal · m mala (pierde algo importante) · l la menos mala de una pieza sin jugada buena.
  // L: [[uci, valor para quien mueve]]. Los mates ganadores son buenos; el resto se compara con la mejor jugada sin mate, para no pintar de rojo lo que también gana.
  function clases(L) {
    const C = {}, casa = {}; if (!L.length) return { C, casa, mejor: '' }; const S = L.slice().sort((a, b) => b[1] - a[1]), sin = S.find((x) => x[1] < MATE), ref = sin ? sin[1] : 0, mate = S[0][1] >= MATE, lim = (v) => Math.max(-TOPE, Math.min(TOPE, v));
    for (const [u, v] of L) { const d = lim(ref) - lim(v); C[u] = v >= MATE ? 'b' : d >= 150 ? 'm' : d <= 40 && !mate ? 'b' : 'n'; }
    const G = new Map(); for (const x of S) { const de = x[0].slice(0, 2); if (!G.has(de)) G.set(de, []); G.get(de).push(x[0]); }
    for (const Q of G.values()) if (Q.every((u) => C[u] === 'm')) C[Q[0]] = 'l';
    for (const [u] of S) { const k = u.slice(0, 4); if (!casa[k]) casa[k] = C[u]; }                 // al coronar cuenta la mejor pieza
    return { C, casa, mejor: S[0][0] };
  }

  // ---- Ventaja: { q bando que la da, f pieza que le falta, t divisor de su reloj, a juega sin ayuda } ----
  const PIEZAS = ['', 'P', 'N', 'R', 'Q'], TIEMPOS = [1, 2, 5], CASA = { P: 5, N: 1, R: 0, Q: 3 };
  const limpia = (h) => { if (!h || (h.q !== 'w' && h.q !== 'b')) return null; const x = { q: h.q, f: PIEZAS.includes(h.f) ? h.f : '', t: TIEMPOS.includes(h.t) ? h.t : 1, a: h.a ? 1 : 0 }; return x.f || x.t > 1 || x.a ? x : null; };
  function fen(h) {
    if (!h || !h.f) return undefined; const F = ['rnbqkbnr', 'pppppppp', '8', '8', '8', '8', 'PPPPPPPP', 'RNBQKBNR'], w = h.q === 'w', i = h.f === 'P' ? (w ? 6 : 1) : w ? 7 : 0, c = CASA[h.f];
    F[i] = F[i].slice(0, c) + '1' + F[i].slice(c + 1); return F.join('/') + ' w ' + (h.f === 'R' ? (w ? 'Kkq' : 'KQk') : 'KQkq') + ' - 0 1';
  }
  const reloj = (min, h) => { const r = { w: min * 60, b: min * 60 }; if (h) r[h.q] = Math.round(r[h.q] / h.t); return r; };
  // En línea va escrita por asiento (0 quien crea la mesa, 1 quien entra): los colores cambian en cada revancha.
  const escribe = (s, h) => (s === 0 || s === 1) && h && (h.f || h.t > 1 || h.a) ? `${s}${h.f || '-'}${h.t}${h.a ? 1 : 0}` : '', lee = (x) => { const q = /^([01])([-PNRQ])([125])([01])$/.exec(typeof x === 'string' ? x : ''); return q ? { s: +q[1], f: q[2] === '-' ? '' : q[2], t: +q[3], a: +q[4] } : null; };
  const API = { clases, PIEZAS, TIEMPOS, limpia, fen, reloj, escribe, lee }; if (nodo) module.exports = API; else raiz.Ayuda = API;
})(typeof window !== 'undefined' ? window : globalThis);
