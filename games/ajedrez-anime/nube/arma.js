#!/usr/bin/env node
// Prepara la web: nube/sitio/ (los archivos públicos, para Cloudflare o cualquier alojamiento) y nube/chess-m8.html (todo en un archivo, se abre con doble clic).
// Uso: node nube/arma.js [https://direccion-de-la-web/]
'use strict';
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'), S = path.join(__dirname, 'sitio'), web = process.argv[2] || 'https://chess.m8apps.com/';
const lee = (p) => fs.readFileSync(path.join(R, p), 'utf8'), hay = (d, ext) => fs.readdirSync(path.join(R, d)).filter((f) => f.endsWith(ext)).map((f) => d + '/' + f);
const audio = fs.existsSync(path.join(R, 'audio')) ? hay('audio', '.mp3') : [], reparto = fs.readdirSync(path.join(R, 'personajes')).flatMap((d) => hay('personajes/' + d, '.js'));
if (!audio.length) console.warn('Aviso: no hay audio/*.mp3 (no está en el repositorio); la web saldrá sin sonido.');
const base = lee('index.html').replace('<meta name="juego:enlace" content="">', () => `<meta name="juego:enlace" content="${web}">`);
const cabeza = '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="iconos/192.png"><link rel="apple-touch-icon" href="iconos/180.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Chess M8"><meta name="apple-mobile-web-app-status-bar-style" content="black">';
const pagina = base.replace('</head>', () => cabeza + '\n</head>'), iconos = hay('iconos', '.png'), huella = (b) => require('crypto').createHash('sha256').update(b).digest('hex');

fs.rmSync(S, { recursive: true, force: true });
for (const p of [...hay('js', '.js'), ...hay('js/lib', '.js'), 'estilo.css', ...reparto, ...audio, ...iconos]) { fs.mkdirSync(path.dirname(path.join(S, p)), { recursive: true }); fs.copyFileSync(path.join(R, p), path.join(S, p)); }
// (self y no window: ajedrez.js corre también en segundo plano, donde no hay window.)
// Mientras Cloudflare reparte una versión nueva puede llegar la página de una y el código de otra. Cada archivo lleva su versión; si no coinciden todas, la página se recarga sola.
const propios = [...pagina.matchAll(/<script src="(js\/\w+\.js)">/g)].map((m) => m[1]), V = huella(pagina + lee('nube/sw.js') + [...hay('js', '.js'), ...hay('js/lib', '.js'), ...reparto, 'estilo.css'].map(lee).join('')).slice(0, 10);
for (const p of propios) fs.writeFileSync(path.join(S, p), `(self.VERSIONES=self.VERSIONES||[]).push('${V}');\n` + lee(p));
const vigila = `<script>(function(){var L=window.VERSIONES||[],k='chess-m8-recarga',n=0;try{n=+sessionStorage.getItem(k)||0;if(L.length===${propios.length}&&L.every(function(v){return v==='${V}'})){sessionStorage.removeItem(k);return}if(n<8){sessionStorage.setItem(k,n+1);setTimeout(function(){location.reload()},1500+n*1500)}}catch(e){}})()</script>`;
const conV = pagina.replace(/<script src="(js\/\w+\.js)">/g, (_, p) => `<script src="${p}?v=${V}">`).replace('href="estilo.css"', () => `href="estilo.css?v=${V}"`).replace('<script src="js/ruta.js', () => `<script>window.VERSION='${V}'</script>\n<script src="js/ruta.js`);
fs.writeFileSync(path.join(S, 'index.html'), conV.replace('</body>', () => vigila + '\n</body>'));
// Aplicación instalable: manifiesto, iconos y modo sin internet (nube/sw.js), con la huella de cada archivo público.
fs.writeFileSync(path.join(S, 'manifest.webmanifest'), JSON.stringify({ id: '/', name: 'Chess M8', short_name: 'Chess M8', description: 'Ajedrez anime: cada captura es un duelo. / Anime chess: every capture is a duel.', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#12112e', theme_color: '#12112e', categories: ['games'],
  icons: [{ src: 'iconos/192.png', sizes: '192x192', type: 'image/png' }, { src: 'iconos/512.png', sizes: '512x512', type: 'image/png' }, { src: 'iconos/recorte.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
const todos = ['index.html', 'estilo.css', ...hay('js', '.js'), ...hay('js/lib', '.js'), ...reparto, ...audio, ...iconos], T = Object.fromEntries(todos.map((p) => [p, huella(fs.readFileSync(path.join(S, p))).slice(0, 16)]));
const primero = ['index.html', 'estilo.css', ...new Set([...propios, 'js/ajedrez.js']), ...reparto.filter((p) => p.startsWith('personajes/yokai/')), 'iconos/192.png'];
fs.writeFileSync(path.join(S, 'sw.js'), lee('nube/sw.js').replace('%V%', V).replace('/*T*/{}', () => JSON.stringify(T)).replace('/*P*/[]', () => JSON.stringify(primero)));
fs.writeFileSync(path.join(S, '_headers'), '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/audio/*\n  Cache-Control: public, max-age=86400\n/personajes/*\n  Cache-Control: public, max-age=3600\n/sw.js\n  Cache-Control: no-cache\n/iconos/*\n  Cache-Control: public, max-age=86400\n');

const js = (p) => lee(p).replace(/<\/script/g, '<\\/script'), dentro = (p, t) => `<script type="text/plain" id="archivo:${p}">${t}</script>`;
const suelto = [...reparto, 'js/ajedrez.js', ...hay('js/lib', '.js')].map((p) => dentro(p, js(p))).concat(audio.map((p) => dentro(p, fs.readFileSync(path.join(R, p)).toString('base64')))).join('\n');
const uno = base.replace('<link rel="stylesheet" href="estilo.css">', () => `<style>\n${lee('estilo.css')}\n</style>`).replace('<script src="js/ruta.js">', () => suelto + '\n<script src="js/ruta.js">').replace(/<script src="(js\/[\w-]+\.js)"><\/script>/g, (_, p) => `<script>\n${js(p)}\n</script>`);
fs.writeFileSync(path.join(__dirname, 'chess-m8.html'), uno);
console.log(`Listo: nube/sitio (${audio.length} audios, ${reparto.length} personajes) y nube/chess-m8.html (${(Buffer.byteLength(uno) / 1048576).toFixed(1)} MB). Dirección: ${web}`);
