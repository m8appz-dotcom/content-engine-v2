#!/usr/bin/env node
// Sube el juego a Cloudflare desde tu ordenador: npm run sube   (solo comprobar: npm run sube -- --prueba)
// La primera vez se abre el navegador para entrar en Cloudflare y se pide la clave secreta de Stripe; se escribe aquí y va directa a Cloudflare.
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'), E = path.join(R, '.env'), prueba = process.argv.includes('--prueba');
const corre = (orden, op) => spawnSync(orden, Object.assign({ cwd: R, shell: true, stdio: 'inherit' }, op)), wr = (a, op) => corre(`npx --yes wrangler@4 ${a} -c nube/wrangler.jsonc`, op);
const fin = (t) => { console.error('\n' + t); process.exit(1); }, clave = () => (/^TIENDA_CLAVE=(\S+)/m.exec(fs.existsSync(E) ? fs.readFileSync(E, 'utf8') : '') || [])[1];

async function cuenta() {
  const quien = () => corre('npx --yes wrangler@4 whoami', { stdio: 'pipe' }).stdout.toString(); let t = quien();
  if (/not authenticated/i.test(t)) { if (corre('npx --yes wrangler@4 login').status) fin('No se pudo entrar en Cloudflare.'); t = quien(); }
  const L = [...t.matchAll(/[│|]\s*([^│|\n]+?)\s*[│|]\s*([0-9a-f]{32})\s*[│|]/g)].map((m) => [m[1], m[2]]); if (process.env.CLOUDFLARE_ACCOUNT_ID || L.length < 2) return;
  L.forEach(([n], i) => console.log(`  ${i + 1}. ${n}`)); const rl = require('readline/promises').createInterface({ input: process.stdin, output: process.stdout }), r = await rl.question('¿En qué cuenta está m8apps.com? Escribe el número: '); rl.close();
  if (!L[r - 1]) fin('Ese número no está en la lista.'); process.env.CLOUDFLARE_ACCOUNT_ID = L[r - 1][1];
}

(async () => {
let puestos = [];
if (!prueba) {
  await cuenta(); const r = wr('secret list', { stdio: 'pipe' }), t = r.stdout.toString() + r.stderr;
  if (!r.status) puestos = [...t.matchAll(/"name":\s*"(\w+)"/g)].map((m) => m[1]); else if (!/not found|does not exist|10007/i.test(t)) { console.error(t); fin('No se pudo consultar Cloudflare, así que no toco nada.'); }
}
const publica = require('../js/catalogo.js').clave, puesta = puestos.includes('TIENDA_CLAVE');
if (!clave() && puesta && !publica) fin('La tienda ya tiene una TIENDA_CLAVE en Cloudflare, pero faltan .env y la clave pública de js/catalogo.js. Recupera tu copia: con otra clave dejarían de valer los códigos vendidos.');
if (!clave() && !puesta && !prueba && corre('node server/clave.js').status) fin('No se pudo crear la clave de la tienda.');
if (corre('node nube/arma.js').status) fin('No se pudo preparar la web.');
if (!prueba && wr('d1 execute chess-m8-club --remote --yes --file nube/esquema.sql').status) fin('No se pudieron preparar las tablas del club.');
if (wr('deploy' + (prueba ? ' --dry-run' : '')).status) fin('Cloudflare no aceptó la subida; el motivo está justo encima.');
if (prueba) { console.log('\nPrueba correcta: no se ha subido nada.'); process.exit(0); }
if (!puestos.includes('TIENDA_CLAVE') && wr('secret put TIENDA_CLAVE', { input: clave(), stdio: ['pipe', 'inherit', 'inherit'] }).status) fin('No se guardó TIENDA_CLAVE.');
if (!puestos.includes('STRIPE_SECRET_KEY')) { console.log('\nPega la clave secreta de Stripe (sk_test_… para probar, sk_live_… para cobrar):'); if (wr('secret put STRIPE_SECRET_KEY').status) console.log('Sin clave de Stripe la tienda dirá "Muy pronto". Para ponerla: npm run stripe'); }
console.log('\nListo: https://chess.m8apps.com/\n' + (clave() ? 'Guarda una copia del archivo .env: con él se firman los códigos de compra.' : ''));
})();
