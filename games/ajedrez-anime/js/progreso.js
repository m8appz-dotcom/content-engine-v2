// Lo que viaja a la cuenta: temporada, estadísticas, logros, récords y códigos de compra. Nada escrito por el jugador.
(function (raiz) {
  'use strict';
  const { max, min } = Math, COD = /^M8\.[\w-]{10,900}\.[\w-]{86}$/, obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
  // Copia solo números, sí/no y textos cortos sin espacios.
  function sano(x, h) {
    if (typeof x === 'number') return isFinite(x) ? x : 0; if (typeof x === 'boolean') return x; if (typeof x === 'string') return /^[\w:.-]{0,24}$/.test(x) ? x : ''; if (h <= 0 || !x || typeof x !== 'object') return null;
    if (Array.isArray(x)) return x.slice(0, 40).map((y) => sano(y, h - 1)); const r = {}; for (const k of Object.keys(x).slice(0, 200)) if (/^[\w:.-]{1,24}$/.test(k) && !/^(__proto__|constructor|prototype)$/.test(k)) r[k] = sano(x[k], h - 1); return r;
  }
  function sana(d) { const r = {}; if (!obj(d)) d = {}; for (const k of ['temp', 'est', 'logros', 'retos']) r[k] = obj(d[k]) ? sano(d[k], 4) : {}; r.avMejor = min(8, max(0, num(d.avMejor) | 0)); r.cod = Array.isArray(d.cod) ? [...new Set(d.cod.filter((c) => typeof c === 'string' && COD.test(c)))].slice(0, 12) : []; return r; }
  const saca = (M, cod) => { const t = Object.assign({}, M.temp); delete t.total; return sana({ temp: t, est: M.est, logros: M.logros, retos: M.retos, avMejor: M.avMejor, cod }); };
  // Une dos contadores quedándose con el mayor: nunca se pierde lo ganado.
  function mayor(a, b) {
    if (a == null) return b; if (b == null) return a; if (typeof a === 'number' && typeof b === 'number') return max(a, b); if (Array.isArray(a) && Array.isArray(b)) return Array.from({ length: max(a.length, b.length) }, (_, i) => mayor(a[i], b[i]));
    if (obj(a) && obj(b)) { const r = Object.assign({}, a); for (const k in b) r[k] = mayor(a[k], b[k]); return r; } return a || b;
  }
  function temporada(a, b) {
    if (!a.mes && !a.pts && !a.tope) return Object.assign({}, a, b); if (!b.mes) return Object.assign({}, a); const x = num(a.mes) >= num(b.mes) ? a : b, r = Object.assign({}, x);
    if (a.mes === b.mes) r.pts = max(num(a.pts), num(b.pts)); r.tope = max(num(a.tope), num(b.tope)); r.mejor = max(num(a.mejor), num(b.mejor));
    const d = num(a.dia) >= num(b.dia) ? a : b; r.dia = d.dia; r.mis = (d.mis || []).map((m) => { const o = a.dia === b.dia ? ((d === a ? b : a).mis || []).find((y) => y && m && y.id === m.id) : null; return o ? Object.assign({}, m, { v: max(num(m.v), num(o.v)) }) : m; });
    const u = num(a.ult) === num(b.ult) ? (num(a.racha) >= num(b.racha) ? a : b) : num(a.ult) > num(b.ult) ? a : b; r.ult = u.ult; r.racha = u.racha;
    const P = new Map(); for (const p of [...(a.pasadas || []), ...(b.pasadas || [])]) if (Array.isArray(p)) P.set(p[0], max(num(p[1]), P.get(p[0]) || 0)); r.pasadas = [...P].sort((y, z) => z[0] - y[0]).slice(0, 6); r.marco = a.marco >= 0 ? a.marco : b.marco; r.efecto = a.efecto || b.efecto || ''; r.estela = a.estela || b.estela || ''; return r;
  }
  function funde(a, b) {
    a = sana(a); b = sana(b); const L = Object.assign({}, a.logros), da = a.retos.dia, db = b.retos.dia; for (const k in b.logros) L[k] = L[k] ? min(L[k], b.logros[k]) : b.logros[k];
    return { temp: temporada(a.temp, b.temp), est: mayor(a.est, b.est), logros: L, retos: { mejor: max(num(a.retos.mejor), num(b.retos.mejor)), dia: !da ? db || null : !db ? da : num(da.d) >= num(db.d) ? da : db }, avMejor: max(a.avMejor, b.avMejor), cod: [...new Set([...a.cod, ...b.cod])].slice(0, 12) };
  }
  // Vuelca el progreso sobre los objetos que el juego ya tiene en uso.
  function pon(M, d, Temporada, Logros) { const total = M.temp.total; Object.assign(M.temp, Temporada.limpia(d.temp), { total }); Object.assign(M.est, Logros.limpia(d.est)); Object.assign(M.logros, d.logros); Object.assign(M.retos, d.retos); M.avMejor = d.avMejor; }
  const API = { sana, saca, funde, pon }; if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Progreso = API;
})(typeof window !== 'undefined' ? window : globalThis);
