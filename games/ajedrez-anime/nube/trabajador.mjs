// El juego en Cloudflare: archivos estáticos, tienda (server/tienda.js) y relevo de las partidas en línea.
// Cada sala es un objeto (Durable Object) con sus sockets; duerme cuando nadie juega. Mismo protocolo que server/servidor.js.
import { DurableObject } from 'cloudflare:workers';
import { crea, CABECERAS } from '../server/tienda.js';
import relevo from '../server/relevo.js';
import clubes from '../server/club.js';
import Busca from '../server/busca.js';

const { MAX, sanea, SALA, cabida } = relevo;
let tienda = null, club = null;
const CONTRA_CLAUDE = 'https://claude.ai/artifact/8GmLTpvufz4qRBXtWwBDA6';        // dirección corta para la publicidad: ese modo solo existe en el artifact

export default {
  async fetch(q, env) {
    const u = new URL(q.url);
    if (/^\/claude\/?$/i.test(u.pathname)) return Response.redirect(CONTRA_CLAUDE, 302);
    if (u.pathname === '/ws') {
      const sala = u.searchParams.get('sala') || '';
      if ((q.headers.get('upgrade') || '').toLowerCase() !== 'websocket' || !SALA.test(sala)) return new Response(null, { status: 400 });
      return env.SALAS.get(env.SALAS.idFromName(sala)).fetch(q);
    }
    if (u.pathname.startsWith('/api/')) {
      const cuerpo = async (tope = 2048) => { if (+(q.headers.get('content-length') || 0) > tope) throw new Error('largo'); const t = await q.text(); if (t.length > tope) throw new Error('largo'); return t; };
      const llega = { metodo: q.method, tipo: q.headers.get('content-type'), ip: q.headers.get('cf-connecting-ip') || '' }, da = ([st, j]) => new Response(JSON.stringify(j), { status: st, headers: CABECERAS });
      if (u.pathname === '/api/club') { club = club || clubes.crea(env.BASE); return da(await club.responde(Object.assign(llega, { llave: q.headers.get('authorization'), cuerpo }))); }
      tienda = tienda || crea(env, { recibos: { lee: (k) => env.CAJA.get(env.CAJA.idFromName('caja')).lee(k), pon: (L) => env.CAJA.get(env.CAJA.idFromName('caja')).pon(L) } });
      return da(await tienda.responde(Object.assign(llega, { ruta: u.pathname, s: u.searchParams.get('s'), firma: q.headers.get('stripe-signature'), cuerpo })));
    }
    return u.pathname.startsWith('/audio/') ? trozo(q, await env.ASSETS.fetch(q)) : env.ASSETS.fetch(q);
  },
};

// Safari solo reproduce música si el servidor sabe entregar trozos, y los archivos estáticos de Cloudflare van enteros.
async function trozo(q, r) {
  if (r.status !== 200) return r; const h = new Headers(r.headers); h.set('accept-ranges', 'bytes');
  const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || ''); if (!m || !(m[1] || m[2]) || q.method !== 'GET') return new Response(r.body, { status: 200, headers: h });
  const b = await r.arrayBuffer(), n = b.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } });
  h.set('content-range', `bytes ${a}-${z}/${n}`); h.set('content-length', String(z - a + 1)); return new Response(b.slice(a, z + 1), { status: 206, headers: h });
}

// Recibos de la tienda: los escribe el aviso firmado de Stripe y los consulta el jugador al volver.
export class Caja extends DurableObject {
  lee(k) { return this.ctx.storage.get(k); }
  pon(L) { return this.ctx.storage.put(L); }
}

const LATIDO = 60000;                                                               // el juego manda "p" cada 20 s
export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cupos = new WeakMap(); this.reloj = null; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o')); }
  async fetch(q) {
    if (this.ctx.getWebSockets().length >= cabida(new URL(q.url).searchParams.get('sala'))) return new Response(null, { status: 503 });
    const [cliente, s] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(s); s.serializeAttachment({ id: crypto.randomUUID().replace(/-/g, '').slice(0, 12), t: Date.now(), p: {}, b: new URL(q.url).searchParams.get('sala') === Busca.SALA_BUSCA });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + LATIDO);
    this.reparte(); return new Response(null, { status: 101, webSocket: cliente });
  }
  vivos(menos) { return this.ctx.getWebSockets().filter((s) => s !== menos && s.readyState === 1); }
  // Buscar rival: empareja en cuanto hay dos que casan; a los demás solo les dice cuántos buscan.
  buscan(menos) { return this.vivos(menos).map((s) => [s, s.deserializeAttachment()]).filter(([, a]) => a.d).sort((x, y) => x[1].t0 - y[1].t0); }
  cuenta(menos, solo) { const L = this.buscan(menos), m = JSON.stringify({ n: L.length }); for (const [s] of solo && L.length > Busca.AVISA ? [[solo]] : L) try { s.send(m); } catch (e) { /* ya cerrado */ } }
  busca(s, a, p) {
    const d = Busca.lee(p); if (!d) return; const nuevo = !a.d; a.d = d; a.t = Date.now(); a.t0 = a.t0 || a.t; s.serializeAttachment(a);
    const x = Busca.pareja(d, this.buscan(s).map(([o, y]) => [o, y.d])); if (!x) { if (nuevo) this.cuenta(null, s); return; }
    const [m, n] = Busca.mesa(x[1], d), o = x[0].deserializeAttachment(); o.d = a.d = null; x[0].serializeAttachment(o); s.serializeAttachment(a);
    try { x[0].send(JSON.stringify({ par: m })); } catch (e) { /* ya cerrado: el otro vuelve a buscar solo */ } s.send(JSON.stringify({ par: n })); this.cuenta();
  }
  reparte(menos) {
    const uno = this.vivos()[0] || menos; if (uno && uno.deserializeAttachment().b) { this.cuenta(menos); return; } if (this.reloj) return;
    this.reloj = setTimeout(() => { this.reloj = null; const L = this.vivos(menos).map((s) => [s, s.deserializeAttachment()]), pares = L.map(([, a]) => ({ id: a.id, p: a.p })); for (const [s, a] of L) try { s.send(JSON.stringify({ yo: a.id, pares })); } catch (e) { /* ya cerrado */ } }, 25);
  }
  webSocketMessage(s, m) {
    const ahora = Date.now(), seg = Math.floor(ahora / 1000), c = this.cupos.get(s) || { seg, n: 0 }; if (c.seg !== seg) { c.seg = seg; c.n = 0; } this.cupos.set(s, c);
    if (typeof m !== 'string' || m.length > MAX.mensaje || ++c.n > MAX.porSegundo) { s.close(1008, 'limite'); return this.reparte(s); }
    let d; try { d = JSON.parse(m); } catch (e) { return; }
    const p = sanea(d && d.p); if (p) { const a = s.deserializeAttachment(); if (a.b) { this.busca(s, a, p); return; } a.p = p; a.t = ahora; s.serializeAttachment(a); this.reparte(); }
  }
  webSocketClose(s) { try { s.close(); } catch (e) { /* ya cerrado */ } this.reparte(s); }
  webSocketError(s) { this.reparte(s); }
  // Echa a quien dejó de dar señales (móvil sin cobertura) y se apaga cuando no queda nadie.
  async alarm() {
    const ahora = Date.now(); let fuera = false;
    for (const s of this.vivos()) { const a = s.deserializeAttachment(), v = this.ctx.getWebSocketAutoResponseTimestamp(s); if (ahora - Math.max(a.t, v ? v.getTime() : 0) > LATIDO) { s.close(1001, 'sin señal'); fuera = true; } }
    if (fuera) this.reparte(); if (this.vivos().length) await this.ctx.storage.setAlarm(ahora + LATIDO); else await this.ctx.storage.deleteAll();
  }
}
