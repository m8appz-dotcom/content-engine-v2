// Reglas del relevo en línea, comunes al servidor de Node y a Cloudflare.
'use strict';
const MAX = { mensaje: 6144, estado: 4096, porSala: 24, vestibulo: 200, busca: 500, salas: 2000, clientes: 5000, porSegundo: 30 };
const SALA = /^[a-z0-9][a-z0-9_.-]{0,47}$/, cabida = (sala) => (sala === 'vestibulo' ? MAX.vestibulo : sala === 'busca' ? MAX.busca : MAX.porSala);
// Solo pasan valores simples con claves cortas; el cliente valida además cada jugada con el motor.
function sanea(p) {
  const r = {}; if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  for (const k of Object.keys(p).slice(0, 24)) { if (!/^[a-z][a-z0-9]{0,11}$/i.test(k) || k === 'constructor') continue; const v = p[k]; if (v === null || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 1024)) r[k] = v; }
  return new TextEncoder().encode(JSON.stringify(r)).length <= MAX.estado ? r : null;
}
module.exports = { MAX, SALA, cabida, sanea };
