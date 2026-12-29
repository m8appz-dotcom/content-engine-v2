// Partidas en línea. Un transporte reparte la "presencia" de cada jugador; la Mesa valida las jugadas con el motor.
// Transportes: la sala del artifact de Claude (capacidad room) o el servidor propio (server/servidor.js) por WebSocket.
(function () {
  'use strict';
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---- Transportes: { tipo, pon(parche), pares(fn), cierra() } ; cada par: { id, yo, p } ----
  let sala = null;
  const cap = () => (sala = sala || (async () => { try { return window.claude && claude.use ? await claude.use('room') : null; } catch (e) { return null; } })());

  // Todas las mesas comparten la sala común de la página (las salas con nombre no siempre se ofrecen).
  // Cada una ocupa un campo de la presencia: `l` para el vestíbulo, `t` para el torneo, `m` para la mesa, con `r` = su nombre.
  const ranura = {};
  async function porSala(nombre, estado) {
    const room = await cap(); if (!room) return null;
    const campo = nombre === 'vestibulo' ? 'l' : /^torneo-/.test(nombre) ? 't' : 'm', mio = Object.assign({}, estado); let fn = null, ult = [], vivo = true, muerta = false, visto = '', dicho = ''; const bajas = [];
    const falla = () => { muerta = true; if (vivo && T.alEnlace) T.alEnlace(false); };
    const manda = (v) => { try { const q = room.presence({ [campo]: v }); if (q && q.catch) q.catch(() => {}); } catch (e) { /* sin enlace: la plataforma reenvía al volver */ } };
    const T = {
      tipo: 'sala', margen: 2200, pon: (p) => { Object.assign(mio, p); const v = Object.assign({ r: nombre }, mio), d = JSON.stringify(v); if (vivo && d !== dicho) { dicho = d; manda(v); } }, pares: (f) => { fn = f; if (ult.length) f(ult); },
      cierra: () => { if (!vivo) return; vivo = false; for (const f of bajas) try { f(); } catch (e) { /* ya fuera */ } if (ranura[campo] === T) { ranura[campo] = null; manda(null); } }
    };
    const unido = await new Promise((ok) => {
      setTimeout(() => ok(false), 9000);
      try { bajas.push(room.onConnection((c) => { if (c) ok(true); if (vivo && T.alEnlace) T.alEnlace(!!c); }, () => { falla(); ok(false); })); } catch (e) { ok(false); }
    });
    if (!unido || muerta) { T.cierra(); return null; }
    ranura[campo] = T; T.pon({});
    bajas.push(room.onPeers((e) => {
      const L = []; for (const x of e.peers || []) { const q = x && x.kind !== 'agent' && x.presence && x.presence[campo]; if (q && typeof q === 'object' && q.r === nombre) L.push({ id: String(x.peer), yo: !!x.sameTab, p: q }); }
      // la presencia cambia también por lo que hacen las otras mesas: solo se avisa si cambió esta
      const d = JSON.stringify(L); if (d === visto) return; visto = d; ult = L; if (fn && vivo) fn(ult);
    }, falla));
    return T;
  }

  function urlServidor() {
    let q = null; try { q = new URLSearchParams(location.search).get('servidor'); } catch (e) { /* sin url */ }
    if (q && /^wss?:\/\/[\w.:-]+(\/[\w./-]*)?$/.test(q)) return q;
    return /^https?:$/.test(location.protocol) ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws' : null;
  }

  function porServidor(nombre, estado) {
    const base = urlServidor(); if (!base) return Promise.resolve(null);
    return new Promise((ok) => {
      let ws = null, fn = null, ult = [], vivo = true, mio = Object.assign({}, estado), intento = 0, listo = false;
      const manda = () => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ p: mio })); };
      const T = { tipo: 'servidor', pon: (p) => { Object.assign(mio, p); manda(); }, pares: (f) => { fn = f; if (ult.length) f(ult); }, cierra: () => { vivo = false; if (ws) ws.close(); } };
      const pulso = setInterval(() => { if (!vivo) clearInterval(pulso); else if (ws && ws.readyState === 1) ws.send('p'); }, 20000); if (pulso.unref) pulso.unref();       // señal de vida: el servidor echa a quien calla un minuto
      const abre = () => {
        ws = new WebSocket(base + '?sala=' + encodeURIComponent(nombre));
        ws.onopen = () => { intento = 0; manda(); if (T.alEnlace) T.alEnlace(true); if (!listo) { listo = true; ok(T); } };
        ws.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (!d || !Array.isArray(d.pares)) return; ult = d.pares.map((x) => ({ id: String(x.id), yo: x.id === d.yo, p: x.p && typeof x.p === 'object' ? x.p : {} })); if (fn && vivo) fn(ult); };
        ws.onclose = () => { if (!vivo) return; if (!listo) { vivo = false; ok(null); return; } if (T.alEnlace) T.alEnlace(false); setTimeout(() => { if (vivo) abre(); }, Math.min(8000, 500 * 2 ** intento++)); };
      };
      abre();
    });
  }

  async function abre(nombre, estado) { return (window.claude && claude.use ? await porSala(nombre, estado) : null) || porServidor(nombre, estado); }

  // ---- Lista de jugadas compacta: 3 caracteres por jugada (el tercero, la coronación o el poder), en trozos de 900 ----
  const C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', PR = ' nbrq1234';
  const cas = (u) => 'abcdefgh'.indexOf(u[0]) + (u.charCodeAt(1) - 49) * 8, nom = (i) => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
  function empaca(U) { const s = U.map((u) => C[cas(u)] + C[cas(u.slice(2))] + C[u[4] ? PR.indexOf(u[4]) : 0]).join(''); return { j0: s.slice(0, 900), j1: s.slice(900, 1800), j2: s.slice(1800, 2700) }; }
  function desempaca(p) {
    const s = ['j0', 'j1', 'j2'].map((k) => (typeof p[k] === 'string' ? p[k] : '')).join(''), U = [];
    for (let i = 0; i + 2 < s.length && U.length < 900; i += 3) { const a = C.indexOf(s[i]), b = C.indexOf(s[i + 1]), q = C.indexOf(s[i + 2]); if (a < 0 || b < 0 || q < 0 || q > 8) break; U.push(nom(a) + nom(b) + (q ? PR[q] : '')); }
    return U;
  }
  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const azar = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => LETRAS[x % LETRAS.length]).join(''); };
  const limpio = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
  const minutos = (v) => ([2, 3, 5, 10, 15].includes(v) ? v : 0);
  const variante = (v) => (v === 'p' || v === 'n' ? v : '');
  const ventaja = (v) => (typeof v === 'string' && /^[01][-PNRQ][125][01]$/.test(v) ? v : '');
  const codigo = (s) => { s = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 4 && [...s].every((c) => LETRAS.includes(c)) ? s : null; };

  // ---- Mesa: dos asientos y espectadores ----
  // Presencia: v versión, n nombre, k llave del asiento, s asiento (0 anfitrión, 1 invitado, -1 mira), e hora de entrada,
  //            c color del anfitrión en la partida 1, g número de partida, j* jugadas, f 'r' si se rinde, t jugada en la que ofrece tablas, q revancha pedida,
  //            min minutos de reloj (0 = sin reloj, lo fija el anfitrión), x relojes "blancas,negras" en décimas tras su última jugada, em reacción "contador:índice"
  //            va variante que fija el anfitrión: '' clásico, 'p' poderes, 'n' niebla
  //            vj ventaja que da un asiento (ayuda.js) y ay 1 si se permiten ayudas; también los fija el anfitrión
  //            f también vale: p perdió por tiempo, t gana por tiempo, v gana porque el rival se fue
  class Mesa {
    constructor(o) {
      this.codigo = o.codigo; this.nombre = limpio(o.nombre, 20) || 'Jugador'; this.k = o.k || azar(10); this.e = o.e || Date.now();
      this.s = o.s == null ? null : o.s; this.c = o.c || 'w'; this.g = o.g || 1; this.U = o.U || []; this.f = o.f || ''; this.t = -1; this.q = 0;
      this.min = o.min || 0; this.va = variante(o.va); this.vj = ventaja(o.vj); this.ay = o.ay ? 1 : 0; this.acepta = null; this.x = o.x || ''; this.hx = o.hx || 0; this.em = ''; this.nem = 0;
      this.az = !!o.az; this.rv = o.rv || '';                                       // rival encontrado con «Buscar rival» y su huella
      this.nueva = o.s == null || !this.U.length; this.pares = []; this.rival = null; this.enlace = true; this.alCambio = null; this.eco = null;
    }
    mio() { return Object.assign({ v: 1, n: this.nombre, k: this.k, s: this.s == null ? -2 : this.s, e: this.e, c: this.c, g: this.g, f: this.f, t: this.t, q: this.q, min: this.min, va: this.va, vj: this.vj, ay: this.ay, x: this.x, em: this.em, sk: this.sk || '', mr: this.mr == null ? -1 : this.mr }, empaca(this.U)); }
    async abre() {
      this.T = await abre('mesa-' + this.codigo.toLowerCase(), this.mio()); if (!this.T) return false;
      this.T.alEnlace = (v) => { this.enlace = v; this.avisa(); };
      this.T.pares((L) => this.llegan(L));
      if (this.s == null) {                                                       // margen para ver quién está ya sentado
        for (let i = 0, n = (this.T.margen || 900) / 100; i < n && !this.enAsiento(0); i++) await espera(100);
        await espera(200); const h = this.enAsiento(0);                             // con ventaja o ayudas, se pregunta antes de sentarse
        if (this.acepta && h && !this.enAsiento(1) && (ventaja(h.p.vj) || h.p.ay) && !(await this.acepta(ventaja(h.p.vj), !!h.p.ay, minutos(h.p.min)))) { this.rechazada = true; return false; }
        this.sienta();
      }
      this.avisa(); return true;
    }
    otros() { return this.pares.filter((x) => !x.yo && x.p.v === 1 && x.p.k !== this.k); }
    enAsiento(s) { return this.otros().filter((x) => x.p.s === s).sort((a, b) => a.p.e - b.p.e || (a.id < b.id ? -1 : 1))[0] || null; }
    sienta() {
      const h = this.enAsiento(0), i = this.enAsiento(1);
      this.s = !h && i ? 0 : h && i ? -1 : h ? 1 : 0;
      const x = h || i; if (x) { this.c = x.p.c === 'b' ? 'b' : 'w'; if (Number.isInteger(x.p.g) && x.p.g > 0 && x.p.g < 999) this.g = x.p.g; this.min = minutos((h || x).p.min); this.va = variante((h || x).p.va); this.vj = ventaja((h || x).p.vj); this.ay = (h || x).p.ay ? 1 : 0; }
      this.pon();
    }
    pon() { this.T.pon(this.mio()); if (this.eco) this.eco(); }
    // Color de un asiento: se alterna en cada revancha.
    color(s) { if (s == null) s = this.s; if (s < 0 || s == null) return null; return ((s ^ (this.g - 1)) & 1) === (this.c === 'b' ? 1 : 0) ? 'w' : 'b'; }
    llegan(L) {
      this.pares = L;
      if (this.s === 0 || this.s === 1) {                                        // dos en el mismo asiento: se queda quien llegó antes
        const x = this.enAsiento(this.s), yo = L.find((y) => y.yo);
        if (x && (x.p.e < this.e || (x.p.e === this.e && yo && x.id < yo.id))) { this.s = this.enAsiento(1 - this.s) ? -1 : 1 - this.s; const h = this.enAsiento(0); if (h) this.c = h.p.c === 'b' ? 'b' : 'w'; this.pon(); }
      }
      this.rival = this.s === 0 || this.s === 1 ? this.enAsiento(1 - this.s) : null;
      this.avisa();
    }
    avisa() { if (this.alCambio) this.alCambio(this); }
    nombreDe(color) { for (const s of [0, 1]) if (this.color(s) === color) { if (s === this.s) return this.nombre; const x = this.enAsiento(s); return x ? limpio(x.p.n, 20) : ''; } return ''; }

    // Jugadas que faltan por aplicar, comparadas con las ya jugadas. `turno(i)` da el color que movió la jugada i.
    pendientes() {
      const F = this.s === 0 || this.s === 1 ? [this.rival] : [this.enAsiento(0), this.enAsiento(1)]; let M = [];
      for (const x of F) {
        if (!x || x.p.g !== this.g) continue; const L = desempaca(x.p); if (L.length <= this.U.length || L.length <= this.U.length + M.length) continue;
        if (!this.U.every((u, i) => u === L[i])) continue;
        const N = L.slice(this.U.length), yo = this.color();
        // en juego normal solo se acepta la jugada del rival; al volver a la mesa sin copia, toda la lista
        if (yo && !(this.nueva && !this.U.length) && !(N.length === 1 && (this.U.length % 2 === 0 ? 'w' : 'b') !== yo)) continue;
        M = N;
      }
      return M;
    }
    aplicada(u) { this.U.push(u); this.pon(); }
    juega(u, x) { this.nueva = false; this.U.push(u); if (x != null) this.x = x; this.pon(); }
    rinde(f) { this.f = f || 'r'; this.pon(); }
    // Reloj que publicó un asiento: { w, b } en segundos, o null.
    relojDe(p) { const q = /^(\d{1,6}),(\d{1,6})$/.exec(p && typeof p.x === 'string' ? p.x : ''); return q ? { w: +q[1] / 10, b: +q[2] / 10 } : null; }
    // Reacciones: seis frases fijas por índice. El contador distingue dos iguales seguidas.
    reacciona(i) { this.em = ++this.nem + ':' + i; this.pon(); }
    get reaccion() { const q = this.rival && /^(\d{1,5}):([0-5])$/.exec(this.rival.p.em || ''); return q ? { n: this.rival.id + ':' + q[1], i: +q[2] } : null; }
    // Cómo dicen los asientos que acabó la partida: { tipo, gana } o null.
    get final() {
      for (const s of [0, 1]) { const x = s === this.s ? { p: { g: this.g, f: this.f } } : this.enAsiento(s); if (!x || x.p.g !== this.g) continue; const c = this.color(s), o = c === 'w' ? 'b' : 'w', f = x.p.f; if (f === 'r') return { tipo: 'abandono', gana: o }; if (f === 'p' && this.min) return { tipo: 'tiempo', gana: o }; if (f === 't' && this.min) return { tipo: 'tiempo', gana: c, de: s }; if (f === 'v') return { tipo: 'ausencia', gana: c, de: s }; }
      return null;
    }
    tablas() { this.t = this.U.length; this.pon(); }
    get rivalRinde() { return !!(this.rival && this.rival.p.g === this.g && this.rival.p.f === 'r'); }
    get ofrecen() { return !!(this.rival && this.rival.p.g === this.g && this.rival.p.t === this.U.length && this.U.length); }
    // Quien mira lo sabe por los dos asientos; quien juega, por el rival y su propia oferta.
    get acuerdo() { const pide = (x) => !!(x && x.p.g === this.g && x.p.t === this.U.length && this.U.length); return this.s === -1 ? pide(this.enAsiento(0)) && pide(this.enAsiento(1)) : this.ofrecen && this.t === this.U.length; }
    pideRevancha() { this.q = this.g + 1; this.pon(); }
    get revanchaRival() { return !!(this.rival && (this.rival.p.q === this.g + 1 || this.rival.p.g === this.g + 1)); }
    // Avanza a la partida siguiente cuando ambos la piden (o cuando el rival ya avanzó).
    avanza() {
      const obs = this.s === -1, h = obs ? this.enAsiento(0) : this.rival; if (!h) return false;
      if (obs ? h.p.g > this.g && h.p.g < 999 : this.q === this.g + 1 && this.revanchaRival) { this.g = obs ? h.p.g : this.g + 1; this.U = []; this.f = ''; this.t = -1; this.q = 0; this.x = ''; this.hx = 0; this.nueva = obs; this.pon(); return true; }
      return false;
    }
    cierra() { this.alCambio = null; if (this.T) this.T.cierra(); }
    copia() { return { codigo: this.codigo, nombre: this.nombre, k: this.k, e: this.e, s: this.s, c: this.c, g: this.g, U: this.U, f: this.f, min: this.min, va: this.va, vj: this.vj, ay: this.ay, x: this.x, hx: this.hx, az: this.az, rv: this.rv }; }
  }

  // ---- Vestíbulo: lista de mesas abiertas ----
  class Vestibulo {
    constructor(fn) { this.fn = fn; this.vivo = true; }
    async abre(yo) { this.T = await abre('vestibulo', yo || { v: 1, m: '' }); if (!this.T) return false; if (!this.vivo) { this.T.cierra(); return false; } this.T.pares((L) => { const V = new Map(); for (const x of L) if (!x.yo && x.p.v === 1) { const m = codigo(x.p.m); if (m && !V.has(m)) V.set(m, { codigo: m, nombre: limpio(x.p.n, 20), min: minutos(x.p.min), va: variante(x.p.va), vj: ventaja(x.p.vj), color: x.p.c === 'b' ? 'b' : 'w' }); } this.fn([...V.values()].slice(0, 20), L.length); }); return true; }
    anuncia(m, n, c, min, va, vj) { if (this.T) this.T.pon({ v: 1, m: m || '', n: n || '', c: c || 'w', min: min || 0, va: va || '', vj: vj || '' }); }
    cierra() { this.vivo = false; if (this.T) this.T.cierra(); }
  }

  // ---- Buscar rival: el servidor empareja y dice en qué mesa y en qué sitio ----
  class Buscador {
    // o: { min, yo, no, par(mesa), cuenta(n), falla() }
    constructor(o) { this.o = o; this.vivo = true; this.intento = 0; this.abre(); }
    abre() {
      const base = urlServidor(); if (!base) { this.cierra(); this.o.falla(); return; } const ws = (this.ws = new WebSocket(base + '?sala=busca')), o = this.o;
      ws.onopen = () => { this.intento = 0; ws.send(JSON.stringify({ p: { v: 1, min: o.min || 0, yo: o.yo, no: o.no || '' } })); };
      ws.onmessage = (e) => { let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (!this.vivo || !d) return; const q = d.par; if (q && codigo(q.m) && (q.s === 0 || q.s === 1)) { this.cierra(); o.par({ codigo: codigo(q.m), s: q.s, c: q.c === 'b' ? 'b' : 'w', min: minutos(q.min) || 5, az: true, rv: /^[0-9a-f]{10}$/.test(q.r) ? q.r : '' }); } else if (Number.isInteger(d.n)) o.cuenta(d.n); };
      ws.onclose = () => { if (!this.vivo) return; if (++this.intento > 4) { this.cierra(); o.falla(); return; } setTimeout(() => { if (this.vivo) this.abre(); }, 600 * this.intento); };
      clearInterval(this.pulso); this.pulso = setInterval(() => { if (ws.readyState === 1) ws.send('p'); }, 20000); if (this.pulso.unref) this.pulso.unref();
    }
    cierra() { this.vivo = false; clearInterval(this.pulso); if (this.ws) this.ws.close(); }
  }

  const Red = { Mesa, Vestibulo, Buscador, busca: () => !window.claude && !!urlServidor(), abre, empaca, desempaca, codigo, limpio, nuevoCodigo: () => azar(4), llave: () => azar(10), posible: () => !!(window.claude && window.claude.use) || !!urlServidor() };
  if (typeof module !== 'undefined' && module.exports) module.exports = Red; else window.Red = Red;
})();
