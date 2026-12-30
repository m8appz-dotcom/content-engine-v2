// Estadísticas y logros, guardados en el dispositivo. Sin pantalla: la aplicación los pinta.
(function (raiz) {
  'use strict';
  const vacio = () => ({ ia: [0, 0, 0], claude: [0, 0, 0], linea: [0, 0, 0], local: 0, racha: 0, mejor: 0, capturas: 0, jaques: 0, coronas: 0, paso: 0, remates: {}, niveles: [0, 0, 0, 0], corta: 0, sinDama: 0, matePeon: 0, lecciones: {} });
  // id, meta y cuánto se lleva. El texto está en textos.js como l_<id>.
  const LISTA = [
    ['primera', 1, (e) => e.ia[0] + e.claude[0] + e.linea[0]], ['maestro', 1, (e) => e.niveles[3]], ['claude', 1, (e) => e.claude[0]], ['linea', 1, (e) => e.linea[0]],
    ['racha', 3, (e) => e.mejor], ['rayo', 1, (e) => (e.corta ? 1 : 0)], ['sinDama', 1, (e) => e.sinDama], ['matePeon', 1, (e) => e.matePeon],
    ['capturas', 100, (e) => e.capturas], ['corona', 1, (e) => e.coronas], ['paso', 1, (e) => e.paso], ['remates', 7, (e) => Object.keys(e.remates).length], ['alumno', 12, (e) => Object.keys(e.lecciones).length], ['veterano', 25, (e) => total(e)],
  ];
  const total = (e) => e.ia.concat(e.claude, e.linea).reduce((a, b) => a + b, 0) + e.local;
  function limpia(e) { const v = vacio(); if (e && typeof e === 'object') for (const k in v) if (typeof e[k] === typeof v[k] && Array.isArray(e[k]) === Array.isArray(v[k])) v[k] = e[k]; for (const k of Object.keys(v.remates)) if (!/^\w+:[KQRBNPS]$/.test(k)) delete v.remates[k]; return v; }
  // Devuelve los logros recién conseguidos y los apunta en `dados`.
  function revisa(e, dados, ahora) { const N = []; for (const [id, meta, f] of LISTA) if (!dados[id] && f(e) >= meta) { dados[id] = ahora || 1; N.push(id); } return N; }
  // p: { modo, color, gana ('w'|'b'|null), nivel, jugadas, tipo, sinDama, conPeon }
  function partida(e, p) {
    if (p.modo === 'local') { e.local++; return e; } const L = e[p.modo]; if (!L || !p.color) return e;
    if (!p.gana) { L[2]++; return e; } const bien = p.gana === p.color; L[bien ? 0 : 1]++; e.racha = bien ? e.racha + 1 : 0; e.mejor = Math.max(e.mejor, e.racha);
    if (bien) { if (p.modo === 'ia') e.niveles[p.nivel] = (e.niveles[p.nivel] || 0) + 1; if (p.tipo === 'mate') { const n = Math.ceil(p.jugadas / 2); if (n <= 20) e.corta = e.corta ? Math.min(e.corta, n) : n; if (p.sinDama) e.sinDama++; if (p.conPeon) e.matePeon++; } }
    return e;
  }
  const API = { vacio, limpia, LISTA, revisa, partida, total }; if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Logros = API;
})(typeof window !== 'undefined' ? window : globalThis);
