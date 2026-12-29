#!/usr/bin/env node
// Servidor del juego sin dependencias: archivos estáticos + relevo WebSocket (RFC 6455) para las partidas en línea.
// Uso: node server/servidor.js [puerto]   (por defecto 8080; también vale la variable PORT)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const RAIZ = path.resolve(__dirname, '..'), PUERTO = +(process.argv[2] || process.env.PORT || 8080);
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const PUBLICO = /^(index\.html|estilo\.css|js\/(lib\/)?[\w-]+\.js|personajes\/\w+\/[\w-]+\.js|audio\/[\w-]+\.mp3)$/;       // solo se sirve el juego
const { MAX, SALA, cabida, sanea } = require('./relevo.js'), { CABECERAS } = require('./tienda.js'), Busca = require('./busca.js');

if (!process.loadEnvFile) { console.error('Hace falta Node 22 o superior; este es ' + process.version + '.'); process.exit(1); }
try { process.loadEnvFile(path.join(RAIZ, '.env')); } catch (e) { if (e.code !== 'ENOENT') throw e; /* sin .env: valen las variables del sistema */ }
const tienda = require('./tienda.js').crea(process.env), { crea, MAX_CUERPO } = require('./club.js'), base = process.env.CLUB === '0' ? null : require('./base.js').abre(process.env.CLUB_BASE || path.join(RAIZ, '.datos/club.sqlite')), club = crea(base);
if (!base) console.warn('Club cerrado: hace falta Node 22.13 o superior (o has puesto CLUB=0).');
function atiendeClub(q, r) {
  const cuerpo = () => new Promise((si, no) => { const L = []; let n = 0; q.on('data', (d) => { n += d.length; if (n > MAX_CUERPO) { no(new Error('largo')); q.destroy(); } else L.push(d); }).on('end', () => si(Buffer.concat(L).toString('utf8'))).on('error', no); });
  const ip = process.env.TRAS_PROXY === '1' ? String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() : q.socket.remoteAddress;
  club.responde({ metodo: q.method, tipo: q.headers['content-type'], ip, llave: q.headers.authorization, cuerpo }).then(([st, j]) => { if (!r.headersSent && !r.destroyed) r.writeHead(st, CABECERAS).end(JSON.stringify(j)); });
}

const srv = http.createServer((q, r) => {
  let u; try { u = new URL(q.url, 'http://x'); } catch (e) { r.writeHead(400).end(); return; }
  if (u.pathname === '/api/club') { atiendeClub(q, r); return; }
  if (u.pathname.startsWith('/api/')) { tienda.atiende(q, r, u); return; }
  let p; try { p = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html'; } catch (e) { r.writeHead(400).end(); return; }
  if (!/^(GET|HEAD)$/.test(q.method) || !PUBLICO.test(p)) { r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No encontrado'); return; }
  const f = path.join(RAIZ, p);
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) { r.writeHead(404).end(); return; }
    const h = { 'content-type': TIPO[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-cache', 'last-modified': s.mtime.toUTCString(), 'x-content-type-options': 'nosniff' };
    if (q.headers['if-modified-since'] === h['last-modified']) { r.writeHead(304, h).end(); return; }
    const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); let a = 0, b = s.size - 1, st = 200;
    if (m && (m[1] || m[2])) { a = m[1] ? +m[1] : Math.max(0, s.size - +m[2]); b = m[1] && m[2] ? Math.min(+m[2], b) : b; if (a > b) { r.writeHead(416, { 'content-range': `bytes */${s.size}` }).end(); return; } st = 206; h['content-range'] = `bytes ${a}-${b}/${s.size}`; }
    h['content-length'] = b - a + 1; r.writeHead(st, h); if (q.method === 'HEAD') r.end(); else fs.createReadStream(f, { start: a, end: b }).on('error', () => r.destroy()).pipe(r);
  });
});

// ---- Relevo: cada sala guarda el último estado de sus miembros y lo reparte a todos ----
const salas = new Map(); let total = 0;
function trama(op, datos) {
  const b = Buffer.from(datos || ''), n = b.length;
  const c = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x80 | op; x[1] = 127; x.writeUInt32BE(n, 6); return x; })();
  return Buffer.concat([c, b]);
}
const manda = (c, x) => { if (c.s.writableLength < 1 << 20) c.s.write(trama(1, JSON.stringify(x))); };
// Buscar rival: empareja en cuanto hay dos que casan; a los demás solo les dice cuántos buscan.
const cuenta = (S, solo) => { const L = [...S.m.values()].filter((c) => c.d); for (const c of solo && L.length > Busca.AVISA ? [solo] : L) manda(c, { n: L.length }); };
function busca(S, c, p) {
  const d = Busca.lee(p); if (!d) return; const nuevo = !c.d; c.d = d; const x = Busca.pareja(d, [...S.m.values()].filter((o) => o !== c && o.d).map((o) => [o, o.d]));
  if (!x) { if (nuevo) cuenta(S, c); return; }
  const [a, b] = Busca.mesa(x[1], d); manda(x[0], { par: a }); manda(c, { par: b }); x[0].d = c.d = null; cuenta(S);
}
function reparte(S) {
  if (S.busca) { cuenta(S); return; } if (S.reloj) return;
  S.reloj = setTimeout(() => { S.reloj = null; const pares = [...S.m.values()].map((c) => ({ id: c.id, p: c.estado })); for (const c of S.m.values()) if (c.s.writableLength < 1 << 20) c.s.write(trama(1, JSON.stringify({ yo: c.id, pares }))); }, 25);
}
srv.on('upgrade', (q, s, cab) => {
  const fuera = (c) => { s.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`); };
  let u; try { u = new URL(q.url, 'http://x'); } catch (e) { return fuera('400 Bad Request'); }
  const nombre = u.searchParams.get('sala') || '', llave = q.headers['sec-websocket-key'];
  if (u.pathname !== '/ws' || !SALA.test(nombre) || !llave || String(q.headers.upgrade).toLowerCase() !== 'websocket') return fuera('400 Bad Request');
  let S = salas.get(nombre);
  if (total >= MAX.clientes || (!S && salas.size >= MAX.salas) || (S && S.m.size >= cabida(nombre))) return fuera('503 Service Unavailable');
  if (!S) salas.set(nombre, (S = { m: new Map(), reloj: null, busca: nombre === Busca.SALA_BUSCA }));
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(llave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  s.setNoDelay(true); s.setTimeout(0);
  const c = { id: crypto.randomBytes(6).toString('hex'), s, estado: {}, vivo: true, cupo: MAX.porSegundo }; S.m.set(c.id, c); total++;
  let buf = cab && cab.length ? Buffer.from(cab) : Buffer.alloc(0), ido = false;
  const adios = () => { if (ido) return; ido = true; clearInterval(late); S.m.delete(c.id); total--; if (S.m.size) reparte(S); else { clearTimeout(S.reloj); salas.delete(nombre); } s.destroy(); };
  const late = setInterval(() => { c.cupo = MAX.porSegundo; if (++c.t % 15) return; if (!c.vivo) return adios(); c.vivo = false; s.write(trama(9)); }, 1000); c.t = 0;
  s.on('error', adios).on('close', adios).on('end', adios);
  const lee = () => {
    while (buf.length >= 2) {
      const op = buf[0] & 15, fin = buf[0] & 128; let n = buf[1] & 127, i = 2;
      if (!(buf[1] & 128) || !fin || n === 127) return adios();                    // sin máscara, fragmentada o enorme: no es nuestro cliente
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); i = 4; }
      if (n > MAX.mensaje) return adios(); if (buf.length < i + 4 + n) return;
      const k = buf.subarray(i, i + 4), d = Buffer.from(buf.subarray(i + 4, i + 4 + n)); for (let j = 0; j < n; j++) d[j] ^= k[j & 3]; buf = buf.subarray(i + 4 + n);
      if (op === 8) { s.write(trama(8)); return adios(); } if (op === 9) { s.write(trama(10, d)); continue; } if (op === 10) { c.vivo = true; continue; } if (op !== 1) return adios();
      c.vivo = true; if (--c.cupo < 0) return adios();
      let m; try { m = JSON.parse(d.toString('utf8')); } catch (e) { continue; }
      const p = sanea(m && m.p); if (p && S.busca) busca(S, c, p); else if (p) { c.estado = p; reparte(S); }
    }
  };
  s.on('data', (d) => { buf = buf.length ? Buffer.concat([buf, d]) : d; lee(); }); reparte(S); if (buf.length) lee();
});

if (require.main === module) srv.listen(PUERTO, () => {
  console.log(`Chess M8 en http://localhost:${srv.address().port}`);
  for (const L of Object.values(os.networkInterfaces())) for (const d of L || []) if (d.family === 'IPv4' && !d.internal) console.log(`En tu red:      http://${d.address}:${srv.address().port}`);
});
module.exports = srv;
