// SQLite de Node con la misma forma de preguntar que D1 de Cloudflare. Hace falta Node 22.13 o superior; sin él, el club queda cerrado.
'use strict';
const fs = require('fs'), path = require('path');
function abre(fichero) {
  let D; const avisa = process.emitWarning; process.emitWarning = () => {}; try { D = require('node:sqlite').DatabaseSync; } catch (e) { return null; } finally { process.emitWarning = avisa; }
  if (fichero !== ':memory:') fs.mkdirSync(path.dirname(fichero), { recursive: true }); const db = new D(fichero, { timeout: 5000 }); db.exec('PRAGMA journal_mode=WAL'); db.exec(fs.readFileSync(path.join(__dirname, '../nube/esquema.sql'), 'utf8'));
  const orden = (q, a) => ({ bind: (...x) => orden(q, x), first: async () => db.prepare(q).get(...a) || null, all: async () => ({ results: db.prepare(q).all(...a) }), run: async () => ({ meta: { changes: Number(db.prepare(q).run(...a).changes) } }) });
  return { prepare: (q) => orden(q, []) };
}
module.exports = { abre };
