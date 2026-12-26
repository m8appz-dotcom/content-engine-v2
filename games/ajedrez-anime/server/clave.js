#!/usr/bin/env node
// Crea la pareja de claves de la tienda. La privada va a .env (no se sube a GitHub); la pública, a js/catalogo.js.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.resolve(__dirname, '..'), E = path.join(R, '.env'), C = path.join(R, 'js/catalogo.js');
const env = fs.existsSync(E) ? fs.readFileSync(E, 'utf8') : '';
if (/^TIENDA_CLAVE=\S/m.test(env)) { console.error('Ya hay una TIENDA_CLAVE en .env. Si la cambias, los códigos ya vendidos dejarán de valer: bórrala a mano si de verdad quieres otra.'); process.exit(1); }
const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
fs.writeFileSync(E, env.replace(/^TIENDA_CLAVE=.*\n?/m, '').replace(/([^\n])$/, '$1\n') + 'TIENDA_CLAVE=' + privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64') + '\n', { mode: 0o600 });
fs.writeFileSync(C, fs.readFileSync(C, 'utf8').replace(/clave: '[^']*'/, `clave: '${publicKey.export({ format: 'der', type: 'spki' }).toString('base64')}'`));
console.log('Listo. Clave privada en .env (guarda una copia segura) y clave pública en js/catalogo.js.');
