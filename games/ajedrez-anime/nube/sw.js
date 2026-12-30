// Modo sin internet de la web instalada. nube/arma.js escribe aquí la versión (V), las huellas de cada archivo (T) y lo que se guarda al instalar (P).
// Solo se guarda un archivo si su huella coincide: mientras Cloudflare reparte una versión nueva pueden llegar archivos de la anterior.
// Nunca toca la tienda, el Club, las partidas en línea ni otras direcciones.
'use strict';
const V = '%V%', T = /*T*/{}, P = /*P*/[];
const B = new URL('./', self.location).pathname, C = 'chess-m8', L = 'chess-m8-letra', LETRA = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const TIPO = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', html: 'text/html; charset=utf-8', mp3: 'audio/mpeg', png: 'image/png' };
const llave = (p) => B + p + '?h=' + T[p], dir = (p) => B + (p === 'index.html' ? '' : p) + (/\.(js|css)$/.test(p) ? '?v=' + V : ''), enCurso = new Map();
const huella = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');

// Lo guardado o, si falta, lo de la red. Devuelve { b: contenido, ok: es de esta versión } o { r: respuesta de error }.
async function baja(p, op) {
  const r = await fetch(dir(p), op); if (r.status !== 200) return { r }; const b = await r.arrayBuffer(); if (await huella(b) !== T[p]) return { b, ok: false };
  try { await (await caches.open(C)).put(llave(p), new Response(b, { headers: { 'content-type': TIPO[p.split('.').pop()] } })); } catch (e) { /* sin sitio: se sirve igual */ } return { b, ok: true };
}
async function trae(p) {
  const g = await caches.match(llave(p), { cacheName: C }); if (g) return { b: await g.arrayBuffer(), ok: true };
  if (!enCurso.has(p)) enCurso.set(p, baja(p).then((x) => (x.ok === false ? baja(p, { cache: 'reload' }) : x)).finally(() => enCurso.delete(p))); return enCurso.get(p);
}
async function sirve(p, q) {
  const x = await trae(p); if (x.r) return x.r.clone(); const h = { 'content-type': TIPO[p.split('.').pop()], 'accept-ranges': 'bytes' }, n = x.b.byteLength, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || '');
  if (!m || !(m[1] || m[2])) return new Response(x.b, { headers: h });                // Safari pide la música a trozos
  const a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } });
  return new Response(x.b.slice(a, z + 1), { status: 206, headers: Object.assign(h, { 'content-range': `bytes ${a}-${z}/${n}`, 'content-length': String(z - a + 1) }) });
}
// La página, siempre la última si hay red; sin red (o si tarda más de 5 s), la guardada.
async function pagina(q) {
  const guardada = () => caches.match(llave('index.html'), { cacheName: C }), red = fetch(q); red.catch(() => 0);
  try { const r = await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('tarda')), 5000))]); return r.status < 500 ? r : (await guardada()) || r; } catch (e) { return (await guardada()) || red; }
}
async function letra(u) {
  const c = await caches.open(L), g = await c.match(u); if (g) return g; const r = await fetch(u, { mode: 'cors', credentials: 'omit' }); if (r.ok) try { await c.put(u, r.clone()); } catch (e) { /* sin sitio */ } return r;
}

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(Promise.all(P.map(async (p) => { const x = await trae(p); if (!x.ok) throw new Error('versión a medias: ' + p); }))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(C), vale = new Set(Object.keys(T).map(llave)); for (const k of await c.keys()) { const u = new URL(k.url); if (!vale.has(u.pathname + u.search)) await c.delete(k); } await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET') return; if (LETRA.test(q.url)) { e.respondWith(letra(q.url)); return; }
  const u = new URL(q.url); if (u.origin !== self.location.origin || !u.pathname.startsWith(B)) return;
  const p = decodeURIComponent(u.pathname.slice(B.length)); if (q.mode === 'navigate') { if (!p || p === 'index.html') e.respondWith(pagina(q)); return; }
  if (!Object.hasOwn(T, p) || p === 'index.html' || (/\.(js|css)$/.test(p) && u.searchParams.get('v') !== V)) return;      // una página de otra versión pide lo suyo a la red
  e.respondWith(sirve(p, q));
});
// La primera visita carga antes de que esto funcione: la página avisa de lo que ya bajó (letra, sonidos, personajes) y se guarda también.
self.addEventListener('message', (e) => {
  if (!e.data || !Array.isArray(e.data.guarda)) return; e.waitUntil((async () => {
    for (const x of e.data.guarda.slice(0, 200)) try { if (LETRA.test(x)) { await letra(x); continue; } const u = new URL(x), p = u.pathname.slice(B.length); if (u.origin === self.location.origin && u.pathname.startsWith(B) && Object.hasOwn(T, p) && /^(audio|personajes)\//.test(p)) await trae(p); } catch (y) { /* otra vez será */ }
  })());
});
