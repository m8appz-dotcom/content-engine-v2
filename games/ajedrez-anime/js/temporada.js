// Temporada: puntos que solo suben, rangos, misiones del día y racha. Sin pantalla y sin reloj propio: el día llega de fuera.
(function (raiz) {
  'use strict';
  const { min, max, floor } = Math;
  // id y puntos que hacen falta; el color pinta la medalla y el marco del retrato.
  const RANGOS = [['semilla', 0, '#7fae5a'], ['bronce', 80, '#c9783a'], ['plata', 220, '#b9c6d8'], ['oro', 450, '#f0b93a'], ['jade', 800, '#2fc08a'], ['rubi', 1300, '#f0425a'], ['leyenda', 2000, '#b06bff']];
  // Qué abre cada rango: tableros y efectos del mate. Se quedan para siempre aunque empiece otra temporada.
  const PREMIOS = [[1, 'efecto', 'petalos'], [2, 'tema', 'dulce'], [3, 'efecto', 'fuegos'], [4, 'tema', 'cosmos'], [5, 'efecto', 'tormenta'], [6, 'tema', 'dragon']];
  // Misiones: id y cuántas veces. Cada día salen tres, las mismas para todo el mundo.
  const MISIONES = [['juega', 2], ['gana', 1], ['capturas', 12], ['jaques', 4], ['retos', 5], ['pisos', 2], ['poderes', 3], ['diario', 1], ['niebla', 1], ['corona', 1]];
  const PUNTOS = { mision: 25, todas: 20, partida: 10, victoria: 15, reto: 3, piso: 8, diario: 10 };
  const dia = (d) => floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5), mes = (d) => d.getFullYear() * 12 + d.getMonth();
  const azar = (s) => { let x = (Math.imul(s ^ 0x5bd1e995, 0x27d4eb2d) >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  function baraja(L, s) { const a = L.slice(), r = azar(s); for (let i = a.length - 1; i > 0; i--) { const k = floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }
  const delDia = (d) => baraja(MISIONES, d * 31 + 5).slice(0, 3).map(([id, n]) => ({ id, n, v: 0 }));
  const vacio = () => ({ mes: 0, pts: 0, tope: 0, dia: 0, mis: [], racha: 0, mejor: 0, ult: 0, marco: -1, efecto: '', estela: '', pasadas: [], total: 0 });
  function limpia(e) { const v = vacio(); if (e && typeof e === 'object') for (const k in v) if (typeof e[k] === typeof v[k] && Array.isArray(e[k]) === Array.isArray(v[k])) v[k] = e[k]; v.pts = max(0, +v.pts || 0); v.tope = min(RANGOS.length - 1, max(0, v.tope | 0)); return v; }
  const rango = (p) => { let r = 0; for (let i = 0; i < RANGOS.length; i++) if (p >= RANGOS[i][1]) r = i; return r; };
  // Pone el estado al día: misiones nuevas cada día y temporada nueva cada mes.
  function abre(e, d) {
    const m = mes(d), h = dia(d); if (e.mes !== m) { if (e.mes && e.pts) { e.pasadas.unshift([e.mes, rango(e.pts)]); e.pasadas.length = min(6, e.pasadas.length); } e.mes = m; e.pts = 0; }
    if (e.dia !== h) { e.dia = h; e.mis = delDia(h); } if (e.racha && h - e.ult > 2) e.racha = 0; return e;                 // faltar un solo día no rompe la racha
  }
  // Suma puntos; devuelve los rangos nuevos que se alcanzan.
  function suma(e, p) { const a = rango(e.pts); e.pts += p; e.total += p; const b = rango(e.pts), N = []; for (let r = a + 1; r <= b; r++) N.push({ que: 'rango', r, nuevo: r > e.tope }); e.tope = max(e.tope, b); return N; }
  // Algo ha pasado: avanza las misiones. Devuelve novedades para enseñar.
  function pasa(e, id, n, d) {
    abre(e, d); const N = []; let k = false;
    for (const m of e.mis) if (m.id === id && m.v < m.n) { m.v = min(m.n, m.v + n); if (m.v >= m.n) { k = true; N.push({ que: 'mision', id, p: PUNTOS.mision }); N.push(...suma(e, PUNTOS.mision)); } }
    if (k && e.mis.every((m) => m.v >= m.n)) { N.push({ que: 'todas', p: PUNTOS.todas }); N.push(...suma(e, PUNTOS.todas)); }
    if (e.ult !== e.dia) { e.racha++; e.mejor = max(e.mejor, e.racha); e.ult = e.dia; if (e.racha > 1) N.push({ que: 'racha', n: e.racha }); N.push(...suma(e, 2 * min(e.racha, 7))); }
    return N;
  }
  const abierto = (e, tipo, id) => { const p = PREMIOS.find((x) => x[1] === tipo && x[2] === id); return !p || e.tope >= p[0]; };
  const finMes = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1;
  const API = { RANGOS, PREMIOS, MISIONES, PUNTOS, dia, mes, azar, baraja, delDia, vacio, limpia, rango, abre, suma, pasa, abierto, finMes }; if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Temporada = API;
})(typeof window !== 'undefined' ? window : globalThis);
