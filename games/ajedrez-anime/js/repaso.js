// Repaso de partidas: calificación de cada jugada, motivo de una pista y copia en PGN. Sin pantalla.
(function (raiz) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, Aj = nodo ? require('./ajedrez.js') : raiz.Ajedrez, { DE, A, CAP, PRO, FL, LETRA } = Aj, VAL = [0, 1, 3, 3, 5, 9, 0], lim = (v) => Math.max(-1000, Math.min(1000, v));
  // v0 y v1: valoración en centipeones para las blancas antes y después; blancas: quién movió; mejor: UCI recomendada.
  function califica(v0, v1, blancas, jugada, mejor) {
    if (v0 == null || v1 == null || jugada === mejor) return ''; const g = blancas ? 1 : -1, p = lim(v0 * g) - lim(v1 * g);
    return p >= 250 ? '??' : p >= 120 ? '?' : p >= 60 ? '?!' : '';
  }
  // Por qué es buena esta jugada: clave de textos.js y pieza implicada.
  function motivo(j, u) {
    const m = j.deUci(u); if (!m) return ['pMejora']; const de = DE(m), a = A(m), p = Math.abs(j.b[de]), t = j.t, atacada = j.atacada(de, -t), cap = CAP(m); j.haz(m); const jq = j.jaque(), mate = jq && !j.legales().length, segura = !j.atacada(a, -t); j.deshaz();
    if (mate) return ['pMate']; if (cap && (segura || VAL[cap] >= VAL[p])) return ['pCaptura', LETRA[cap]]; if (PRO(m)) return ['pCorona']; if (FL(m) === 3) return ['pEnroque']; if (atacada && segura && p > 1 && p < 6) return ['pSalva', LETRA[p]]; if (jq) return ['pJaque']; if (cap) return ['pCaptura', LETRA[cap]];
    if (p === 1) return ['pCentro']; if (j.num <= 12 && (p === 2 || p === 3) && de >> 4 === (t > 0 ? 7 : 0)) return ['pDesarrolla', LETRA[p]]; return ['pMejora', LETRA[p]];
  }
  function pgn(o) {                                                      // o: { sans, res, blancas, negras, fecha }
    const c = (s) => String(s || '?').replace(/["\\]/g, ''), d = new Date(o.fecha || Date.now()), f = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('.'), L = []; let s = '';
    for (const x of o.sans.map((y, i) => (i % 2 ? '' : i / 2 + 1 + '. ') + y).concat(o.res)) { if ((s + ' ' + x).length > 78) { L.push(s); s = x; } else s = s ? s + ' ' + x : x; } L.push(s);
    return `[Event "Chess M8"]\n[Date "${f}"]\n[White "${c(o.blancas)}"]\n[Black "${c(o.negras)}"]\n[Result "${o.res}"]\n${o.fen ? `[SetUp "1"]\n[FEN "${o.fen}"]\n` : ''}${o.va ? `[Variant "${o.va}"]\n` : ''}\n${L.join('\n')}\n`;
  }
  const API = { califica, motivo, pgn, lim }; if (nodo) module.exports = API; else raiz.Repaso = API;
})(typeof window !== 'undefined' ? window : globalThis);
