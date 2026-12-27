// Aventura: ocho pisos contra ejércitos que crecen. Tras cada piso se elige una mejora y, al caer, se empieza de nuevo. Sin pantalla.
(function (raiz) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, Te = nodo ? require('./temporada.js') : raiz.Temporada;
  // Cada piso: rival, su primera fila, cuántos peones trae y su fuerza (índice de niveles de ajedrez.js).
  const PISOS = [['P', '....k...', 4, 0], ['P', '.n..k...', 5, 0], ['N', '.n..k.n.', 6, 4], ['B', '..b.kbn.', 7, 1], ['N', 'rnb.k.n.', 7, 1], ['R', 'rn..kbnr', 8, 5], ['Q', 'rnbqkb..', 8, 5], ['K', 'rnbqkbnr', 8, 2]];
  const HUECO = { N: [1, 6], B: [2, 5], R: [0, 7], Q: [3] }, MEJORAS = ['N', 'B', 'R', 'Q', 'PP', '1', '2', '3', '4', 'vida'], PEONES = [3, 4, 2, 5, 1, 6, 0, 7];
  const nueva = (s) => ({ piso: 0, fila: 'R...K.N.', peones: 5, mazo: '', vidas: 1, s: s >>> 0, elige: false });
  function sana(a) { return a && typeof a === 'object' && a.piso >= 0 && a.piso < PISOS.length && /^[RNBQ.]{4}K[RNBQ.]{3}$/.test(a.fila) && a.peones >= 0 && a.peones <= 8 && /^[1-4]*$/.test(a.mazo) && a.vidas >= 0 ? a : null; }
  const cabe = (a, m) => (HUECO[m] ? HUECO[m].some((c) => a.fila[c] === '.') : m === 'PP' ? a.peones < 8 : m === 'vida' ? a.vidas < 2 : !a.mazo.includes(m)) && (m !== 'Q' || a.piso >= 3) && (m !== 'R' || a.piso >= 1);
  // Tres mejoras distintas; siempre hay al menos una pieza si queda sitio. Con la misma semilla salen las mismas.
  function ofrece(a) { const L = Te.baraja(MEJORAS.filter((m) => cabe(a, m)), a.s + a.piso * 977), pz = L.find((m) => HUECO[m]), O = L.slice(0, 3); if (pz && !O.includes(pz)) O[0] = pz; return O; }
  function mejora(a, m) { if (HUECO[m]) { const c = HUECO[m].find((x) => a.fila[x] === '.'); if (c != null) a.fila = a.fila.slice(0, c) + m + a.fila.slice(c + 1); } else if (m === 'PP') a.peones = Math.min(8, a.peones + 2); else if (m === 'vida') a.vidas++; else a.mazo += m; a.piso++; a.elige = false; return a; }
  const junta = (s) => s.replace(/\.+/g, (x) => x.length), fila = (n, p) => { const F = Array(8).fill('.'); for (const c of PEONES.slice(0, n)) F[c] = p; return junta(F.join('')); };
  const fen = (a) => { const p = PISOS[a.piso]; return `${junta(p[1])}/${fila(p[2], 'p')}/8/8/8/8/${fila(a.peones, 'P')}/${junta(a.fila)} w - - 0 1`; };
  const API = { PISOS, MEJORAS, nueva, sana, cabe, ofrece, mejora, fen }; if (nodo) module.exports = API; else raiz.Aventura = API;
})(typeof window !== 'undefined' ? window : globalThis);
