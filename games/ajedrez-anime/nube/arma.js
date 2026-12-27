#!/usr/bin/env node
// Prepara la web: nube/sitio/ (los archivos públicos, para Cloudflare o cualquier alojamiento) y nube/chess-m8.html (todo en un archivo, se abre con doble clic).
// Uso: node nube/arma.js [https://direccion-de-la-web/]
'use strict';
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'), S = path.join(__dirname, 'sitio'), web = process.argv[2] || 'https://chess.m8apps.com/';
const lee = (p) => fs.readFileSync(path.join(R, p), 'utf8'), hay = (d, ext) => fs.readdirSync(path.join(R, d)).filter((f) => f.endsWith(ext)).map((f) => d + '/' + f);
const audio = fs.existsSync(path.join(R, 'audio')) ? hay('audio', '.mp3') : [], reparto = fs.readdirSync(path.join(R, 'personajes')).flatMap((d) => hay('personajes/' + d, '.js'));
if (!audio.length) console.warn('Aviso: no hay audio/*.mp3 (no está en el repositorio); la web saldrá sin sonido.');
const pagina = lee('index.html').replace('<meta name="juego:enlace" content="">', () => `<meta name="juego:enlace" content="${web}">`);

fs.rmSync(S, { recursive: true, force: true });
for (const p of [...hay('js', '.js'), ...hay('js/lib', '.js'), 'estilo.css', ...reparto, ...audio]) { fs.mkdirSync(path.dirname(path.join(S, p)), { recursive: true }); fs.copyFileSync(path.join(R, p), path.join(S, p)); }
fs.writeFileSync(path.join(S, 'index.html'), pagina);
fs.writeFileSync(path.join(S, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/audio/*\n  Cache-Control: public, max-age=86400\n/personajes/*\n  Cache-Control: public, max-age=3600\n');

const js = (p) => lee(p).replace(/<\/script/g, '<\\/script'), dentro = (p, t) => `<script type="text/plain" id="archivo:${p}">${t}</script>`;
const suelto = [...reparto, 'js/ajedrez.js', ...hay('js/lib', '.js')].map((p) => dentro(p, js(p))).concat(audio.map((p) => dentro(p, fs.readFileSync(path.join(R, p)).toString('base64')))).join('\n');
const uno = pagina.replace('<link rel="stylesheet" href="estilo.css">', () => `<style>\n${lee('estilo.css')}\n</style>`).replace('<script src="js/ruta.js">', () => suelto + '\n<script src="js/ruta.js">').replace(/<script src="(js\/[\w-]+\.js)"><\/script>/g, (_, p) => `<script>\n${js(p)}\n</script>`);
fs.writeFileSync(path.join(__dirname, 'chess-m8.html'), uno);
console.log(`Listo: nube/sitio (${audio.length} audios, ${reparto.length} personajes) y nube/chess-m8.html (${(Buffer.byteLength(uno) / 1048576).toFixed(1)} MB). Dirección: ${web}`);
