// Buscar rival: reglas comunes al servidor de Node y a Cloudflare. Quien busca manda { v, min, yo, no } y recibe { n } o { par }.
//   yo  llave secreta del aparato; al rival solo le llega su huella, que sirve para no volver a cruzarse con esa persona
//   no  huellas vetadas, separadas por comas · min  minutos por jugador (0 = me da igual)
'use strict';
const crypto = require('crypto');
const SALA_BUSCA = 'busca', MIN = [3, 5, 10], LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', AVISA = 30;
const huella = (yo) => crypto.createHash('sha256').update('chess-m8:busca:' + yo).digest('hex').slice(0, 10);
const azar = (n) => { const r = []; while (r.length < n) for (const x of crypto.randomBytes(n * 2)) if (x < 248 && r.length < n) r.push(LETRAS[x % 31]); return r.join(''); };
// Lo que se guarda de cada persona que busca, o null si el mensaje no vale.
function lee(p) {
  if (!p || p.v !== 1 || !/^[A-Z0-9]{16,24}$/.test(p.yo || '')) return null;
  const no = String(p.no || '').split(',').filter((x) => /^[0-9a-f]{10}$/.test(x)).slice(0, 80);
  return { h: huella(p.yo), min: MIN.includes(p.min) ? p.min : 0, no: no.join(',') };
}
const casan = (a, b) => a.h !== b.h && (!a.min || !b.min || a.min === b.min) && !a.no.includes(b.h) && !b.no.includes(a.h);
// L: [[quién, datos]] por orden de llegada. Devuelve a quién emparejar con el que acaba de llegar.
const pareja = (d, L) => L.find(([, x]) => casan(d, x)) || null;
// La mesa y el sitio de cada uno: [primero, segundo].
function mesa(a, b) {
  const m = azar(4), min = a.min || b.min || 5, c = crypto.randomBytes(1)[0] & 1 ? 'w' : 'b';
  return [{ m, min, c, s: 0, r: b.h }, { m, min, c, s: 1, r: a.h }];
}
module.exports = { SALA_BUSCA, AVISA, MIN, huella, lee, casan, pareja, mesa };
