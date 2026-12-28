// Club: cuentas anónimas, progreso guardado, ligas semanales y clanes. Una sola ruta: POST /api/club {que, ...}.
// La cuenta es una clave al azar que solo tiene el jugador; aquí se guarda su huella (SHA-256), no la clave.
// `base` es D1 en Cloudflare o server/base.js (SQLite) en el servidor propio: misma forma de preguntar.
'use strict';
const Apodos = require('../js/apodos.js'), Progreso = require('../js/progreso.js');
const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', TOPE_DIA = 400, CUPO_LIGA = 30, CUPO_CLAN = 30, DIVISIONES = 5, SUBEN = 7, BAJAN = 24, MINIMO = 100, FRASES = 8, OLVIDO = 550, MAX_CUERPO = 16384;
const azar = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => LETRAS[x & 31]).join(''); };
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('chess-m8:' + t)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
const lee = (c) => String(c || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''), entero = (x) => (Number.isInteger(x) ? x : 0);
const diaDe = (ms) => Math.floor(ms / 864e5), semana = (ms) => Math.floor((diaDe(ms) + 3) / 7);                              // semanas de lunes a domingo, hora universal

function crea(base, op) {
  op = op || {}; const ahora = op.ahora || Date.now, uno = (q, ...a) => base.prepare(q).bind(...a).first(), todos = async (q, ...a) => (await base.prepare(q).bind(...a).all()).results, haz = async (q, ...a) => (await base.prepare(q).bind(...a).run()).meta.changes;

  // ---- Liga ----
  const puesto = async (sem, grupo, id, xp) => 1 + (await uno('SELECT COUNT(*) AS n FROM liga WHERE sem=? AND grupo=? AND (xp>? OR (xp=? AND id<?))', sem, grupo, xp, xp, id)).n;
  // Al empezar otra semana se mira cómo quedó la última jugada y se sube o baja de división.
  async function cierraSemana(j, sem) {
    const [s] = String(j.antes || '').split('.').map(Number), u = await uno('SELECT sem, grupo, xp FROM liga WHERE id=? AND sem IN (?,?,?) ORDER BY sem DESC LIMIT 1', j.id, sem - 1, sem - 2, sem - 3); if (!u || s === u.sem) return;
    const p = await puesto(u.sem, u.grupo, j.id, u.xp), d = p <= SUBEN && u.xp >= MINIMO && j.div < DIVISIONES - 1 ? 1 : p >= BAJAN && j.div > 0 ? -1 : 0; j.div += d; j.antes = [u.sem, p, d].join('.');
    await haz('UPDATE jugador SET div=?, antes=? WHERE id=?', j.div, j.antes, j.id);
  }
  async function sumaLiga(j, xp, sem) {
    if (await haz('UPDATE liga SET xp=xp+? WHERE sem=? AND id=?', xp, sem, j.id)) return; await cierraSemana(j, sem);
    let g = await uno('UPDATE grupo SET hay=hay+1 WHERE sem=?1 AND div=?2 AND n=(SELECT n FROM grupo WHERE sem=?1 AND div=?2 AND hay<?3 ORDER BY n DESC LIMIT 1) RETURNING n', sem, j.div, CUPO_LIGA);
    if (!g) { g = await uno('INSERT INTO grupo (sem,div,n,hay) SELECT ?1,?2,COALESCE(MAX(n),0)+1,1 FROM grupo WHERE sem=?1 AND div=?2 RETURNING n', sem, j.div); if (g.n === 1) await limpia(sem); }
    await haz('INSERT INTO liga (sem,id,grupo,xp) VALUES (?,?,?,?) ON CONFLICT (sem,id) DO UPDATE SET xp=xp+excluded.xp', sem, j.id, j.div + '.' + g.n, xp);
  }
  // Una vez por semana y división: fuera ligas viejas y cuentas sin usar en año y medio.
  async function limpia(sem) { await haz('DELETE FROM liga WHERE sem<?', sem - 3); await haz('DELETE FROM grupo WHERE sem<?', sem - 3); await haz('DELETE FROM jugador WHERE visto<?', diaDe(ahora()) - OLVIDO); await haz('DELETE FROM clan WHERE hecho<? AND id NOT IN (SELECT clan FROM jugador WHERE clan IS NOT NULL)', diaDe(ahora()) - 1); }
  const ficha = (x, yo) => ({ pub: x.pub, a: x.apodo, c: x.cara, m: x.marco, xp: x.xp || 0, yo: x.id === yo.id || undefined });
  async function verLiga(j) {
    const t = ahora(), sem = semana(t); let u = await uno('SELECT grupo FROM liga WHERE sem=? AND id=?', sem, j.id); if (!u) await cierraSemana(j, sem);
    const [s, p, d] = String(j.antes || '').split('.').map(Number), r = { div: j.div, quedan: ((sem + 1) * 7 - 3) * 864e5 - t, suben: SUBEN, bajan: BAJAN, minimo: MINIMO, tope: TOPE_DIA, L: [], pasada: p && s === sem - 1 ? { p, d } : null }; if (!u) return r;
    const L = await todos('SELECT l.id, l.xp, j.pub, j.apodo, j.cara, j.marco FROM liga l JOIN jugador j ON j.id=l.id WHERE l.sem=? AND l.grupo=? ORDER BY l.xp DESC, l.id', sem, u.grupo); r.div = +u.grupo.split('.')[0]; r.L = L.map((x) => ficha(x, j)); return r;
  }

  // ---- Clanes ----
  async function verClan(j) {
    if (!j.clan) return null; const c = await uno('SELECT * FROM clan WHERE id=?', j.clan); if (!c) { await haz('UPDATE jugador SET clan=NULL WHERE id=?', j.id); j.clan = null; return null; }
    const h = diaDe(ahora()), L = await todos('SELECT j.id, j.pub, j.apodo, j.cara, j.marco, j.desde, j.frase, j.frdia, l.xp FROM jugador j LEFT JOIN liga l ON l.sem=? AND l.id=j.id WHERE j.clan=? ORDER BY COALESCE(l.xp,0) DESC, j.desde', semana(ahora()), c.id);
    if (!L.some((x) => x.pub === c.jefe) && L.length) { c.jefe = L.slice().sort((a, b) => a.desde - b.desde || (a.id < b.id ? -1 : 1))[0].pub; await haz('UPDATE clan SET jefe=? WHERE id=?', c.jefe, c.id); }         // si el jefe se fue, manda el más antiguo
    return { n: c.nombre, color: c.color, inv: c.inv, jefe: c.jefe, manda: c.jefe === j.pub, cupo: CUPO_CLAN, xp: L.reduce((s, x) => s + (x.xp || 0), 0), L: L.map((x) => Object.assign(ficha(x, j), h - x.frdia < 2 && x.frase >= 0 ? { f: x.frase } : {})) };
  }
  async function entra(j, id) { return !!(await haz('UPDATE jugador SET clan=?1, desde=?2, frase=-1 WHERE id=?3 AND clan IS NULL AND (SELECT COUNT(*) FROM jugador WHERE clan=?1)<?4', id, ahora(), j.id, CUPO_CLAN)); }
  const clanes = {
    async crea(j, p) {
      if (j.clan) return [409, { error: 'yaClan' }]; if (!Apodos.valeClan(p.nombre) || !Apodos.COLORES[p.color]) return [400, { error: 'datos' }];
      const id = azar(10); await haz('INSERT INTO clan (id,inv,nombre,color,jefe,hecho) VALUES (?,?,?,?,?,?)', id, azar(6), p.nombre, p.color, j.pub, diaDe(ahora())); if (!await entra(j, id)) { await haz('DELETE FROM clan WHERE id=?', id); return [409, { error: 'yaClan' }]; } j.clan = id; return [200, { clan: await verClan(j) }];
    },
    async mira(j, p) { const c = await uno('SELECT id, nombre, color, (SELECT COUNT(*) FROM jugador WHERE clan=clan.id) AS hay FROM clan WHERE inv=?', lee(p.codigo).slice(0, 6)); return c ? [200, { n: c.nombre, color: c.color, hay: c.hay, cupo: CUPO_CLAN, mio: c.id === j.clan }] : [404, { error: 'sinClan' }]; },
    async entra(j, p) { if (j.clan) return [409, { error: 'yaClan' }]; const c = await uno('SELECT id FROM clan WHERE inv=?', lee(p.codigo).slice(0, 6)); if (!c) return [404, { error: 'sinClan' }]; if (!await entra(j, c.id)) return [409, { error: 'lleno' }]; j.clan = c.id; return [200, { clan: await verClan(j) }]; },
    async sale(j) { const c = j.clan; if (c) { await haz('UPDATE jugador SET clan=NULL, frase=-1 WHERE id=?', j.id); await haz('DELETE FROM clan WHERE id=?1 AND NOT EXISTS (SELECT 1 FROM jugador WHERE clan=?1)', c); } return [200, { clan: null }]; },
    // Al quitar a alguien cambia también el código, para que no vuelva a entrar con el antiguo.
    async quita(j, p) { const c = j.clan && await uno('SELECT id FROM clan WHERE id=? AND jefe=?', j.clan, j.pub); if (!c || p.pub === j.pub) return [403, { error: 'jefe' }]; if (await haz('UPDATE jugador SET clan=NULL, frase=-1 WHERE clan=? AND pub=?', c.id, String(p.pub))) await haz('UPDATE clan SET inv=? WHERE id=?', azar(6), c.id); return [200, { clan: await verClan(j) }]; },
    async codigo(j) { return j.clan && await haz('UPDATE clan SET inv=? WHERE id=? AND jefe=?', azar(6), j.clan, j.pub) ? [200, { clan: await verClan(j) }] : [403, { error: 'jefe' }]; },
    async frase(j, p) { if (!j.clan) return [409, { error: 'sinClan' }]; if (!(entero(p.i) === p.i && p.i >= 0 && p.i < FRASES)) return [400, { error: 'datos' }]; await haz('UPDATE jugador SET frase=?, frdia=? WHERE id=?', p.i, diaDe(ahora()), j.id); return [200, { clan: await verClan(j) }]; },
  };

  // ---- Cuenta ----
  const marco = (m) => (Number.isInteger(m) && m >= -1 && m <= 9 ? m : -1), yo = (j) => ({ pub: j.pub, a: j.apodo, c: j.cara });
  async function nuevo(p) {
    if (!Apodos.vale(p.apodo) || !Apodos.valeCara(p.cara)) return [400, { error: 'datos' }]; const clave = azar(20), h = diaDe(ahora()), j = { id: await huella(clave), pub: azar(8), apodo: p.apodo, cara: p.cara };
    await haz('INSERT INTO jugador (id,pub,apodo,cara,marco,hecho,visto,datos) VALUES (?,?,?,?,?,?,?,?)', j.id, j.pub, j.apodo, j.cara, marco(p.marco), h, h, JSON.stringify(Progreso.sana(p.datos))); return [200, { clave, v: 1, yo: yo(j) }];
  }
  const ordenes = {
    async estado(j) { const h = diaDe(ahora()); if (j.visto !== h) await haz('UPDATE jugador SET visto=? WHERE id=?', h, j.id); const liga = await verLiga(j); return [200, { v: j.v, datos: JSON.parse(j.datos), yo: yo(j), liga, clan: await verClan(j) }]; },
    // v: versión que conoce el móvil; o: número de la operación, para no sumar dos veces si se perdió la respuesta (se recuerdan las últimas 16, por si entretanto guardó otro móvil); g: puntos ganados desde la última vez.
    async guarda(j, p) {
      if (typeof p.o !== 'string' || !/^\w{6,24}$/.test(p.o)) return [400, { error: 'datos' }]; const hechas = j.ult ? j.ult.split(' ') : []; if (hechas.includes(p.o)) return [200, hechas[0] === p.o ? { v: j.v } : { v: j.v, datos: JSON.parse(j.datos) }]; const choque = async () => { const x = await uno('SELECT v, datos FROM jugador WHERE id=?', j.id); return x ? [409, { v: x.v, datos: JSON.parse(x.datos) }] : [401, { error: 'cuenta' }]; }; if (p.v !== j.v) return choque();
      const h = diaDe(ahora()), antes = j.dia === h ? j.hoy : 0, xp = Math.max(0, Math.min(entero(p.g), TOPE_DIA - antes)), d = JSON.stringify(Progreso.sana(p.datos));
      if (!await haz('UPDATE jugador SET datos=?, marco=?, v=v+1, ult=?, dia=?, hoy=?, visto=? WHERE id=? AND v=?', d, marco(p.marco), [p.o, ...hechas].slice(0, 16).join(' '), h, antes + xp, h, j.id, j.v)) return choque(); if (xp) await sumaLiga(j, xp, semana(ahora())); return [200, { v: j.v + 1, xp }];
    },
    async perfil(j, p) { if (!Apodos.vale(p.apodo) || !Apodos.valeCara(p.cara)) return [400, { error: 'datos' }]; await haz('UPDATE jugador SET apodo=?, cara=? WHERE id=?', p.apodo, p.cara, j.id); return [200, { yo: { pub: j.pub, a: p.apodo, c: p.cara } }]; },
    async borra(j) { await clanes.sale(j); await haz('DELETE FROM liga WHERE id=? AND sem>=?', j.id, semana(ahora()) - 4); await haz('DELETE FROM jugador WHERE id=?', j.id); return [200, { ok: true }]; },
  };

  const cupo = new Map(); let minuto = 0;
  const pasa = (k, n) => { const m = Math.floor(ahora() / 60000); if (m !== minuto) { minuto = m; cupo.clear(); } const v = (cupo.get(k) || 0) + 1; cupo.set(k, v); return v <= n; };
  // p = { metodo, tipo, ip, llave, cuerpo(tope) }  ->  [estado, json]
  async function responde(p) {
    try {
      if (!base) return [503, { error: 'cerrado' }]; if (p.metodo !== 'POST') return [404, { error: 'ruta' }]; if (!/^application\/json/.test(p.tipo || '')) return [415, { error: 'tipo' }]; if (!pasa(p.ip, 240)) return [429, { error: 'cupo' }];
      let c; try { c = JSON.parse(await p.cuerpo(MAX_CUERPO)); } catch (e) { c = null; } if (!c || typeof c !== 'object' || Array.isArray(c)) return [400, { error: 'datos' }]; const q = String(c.que);
      if (q === 'nuevo') return pasa('n' + p.ip, 20) ? await nuevo(c) : [429, { error: 'cupo' }];
      const m = /^Bearer ([0-9A-Z]{20})$/.exec(p.llave || ''), j = m && await uno('SELECT * FROM jugador WHERE id=?', await huella(m[1])); if (!j) return [401, { error: 'cuenta' }];
      const f = Object.hasOwn(ordenes, q) ? ordenes[q] : q.startsWith('clan.') && Object.hasOwn(clanes, q.slice(5)) ? clanes[q.slice(5)] : null; return f ? await f(j, c) : [404, { error: 'ruta' }];
    } catch (e) { console.error('club:', e.message); return [503, { error: 'base' }]; }
  }
  return { responde };
}
module.exports = { crea, semana, TOPE_DIA, MAX_CUERPO };
