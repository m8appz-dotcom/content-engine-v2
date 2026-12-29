// 2 contra 2: dos tableros y cuatro sitios. Lo que captura uno pasa a la reserva de su compañero, que puede soltarlo en su tablero.
// Segundo modo, medio tablero (md 1): un solo tablero y un ejército por equipo; uno mueve las piezas de a-d y el otro las de e-h.
// Sitios: 0 blancas y 1 negras del tablero A; 2 blancas y 3 negras del B. Equipos: 0 y 3 contra 1 y 2. Sin pantalla.
// En medio tablero: 0 blancas a-d, 3 blancas e-h, 1 negras a-d, 2 negras e-h.
(function (raiz) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, Aj = nodo ? require('./ajedrez.js') : raiz.Ajedrez, Reunion = nodo ? require('./reunion.js') : raiz.Reunion, { DE, A, CAP, PRO, FL } = Aj, ahora = () => Date.now();
  const C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', cas = (s) => 'abcdefgh'.indexOf(s[0]) + (s.charCodeAt(1) - 49) * 8, nom = (i) => 'abcdefgh'[i & 7] + ((i >> 3) + 1), PR = ' nbrqPNBRQ';
  const pareja = (s) => 3 - s, equipo = (s) => (s === 0 || s === 3 ? 0 : 1), sitio = (t, turno) => t * 2 + (turno > 0 ? 0 : 1), MIN = [3, 5], TOPE = 900;
  // Cada jugada son 3 caracteres; el tercero lleva el tablero y la coronación o la pieza soltada.
  const escribe = (t, u) => (u[1] === '@' ? C[cas(u.slice(2))] + C[cas(u.slice(2))] + C[t * 32 + PR.indexOf(u[0], 5)] : C[cas(u)] + C[cas(u.slice(2))] + C[t * 32 + (u[4] ? PR.indexOf(u[4]) : 0)]);
  function lee(s) { const a = C.indexOf(s[0]), b = C.indexOf(s[1]), q = C.indexOf(s[2]), k = q & 31; if (s.length !== 3 || a < 0 || b < 0 || q < 0 || k > 9) return null; return [q >> 5, k > 4 ? PR[k] + '@' + nom(b) : nom(a) + nom(b) + (k ? PR[k] : '')]; }

  // La partida entera sale de la lista de jugadas de los dos tableros, en orden.
  class Tableros {
    constructor() { const B = () => ({ w: [0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0] }); this.j = [0, 1].map(() => new Aj.Juego(null, null, B())); this.pro = [new Set(), new Set()]; this.U = [[], []]; this.log = ''; }
    turno(t) { return sitio(t, this.j[t].t); }
    // Hace la jugada en el tablero t; devuelve lo que pasó o null si no vale.
    haz(t, u) {
      const j = this.j[t]; if (!j || typeof u !== 'string' || this.log.length >= TOPE * 3) return null; const m = j.deUci(u); if (!m) return null; const de = DE(m), a = A(m), P = this.pro[t], f = FL(m), b = j.t > 0 ? 'w' : 'b'; let cae = 0;
      if (CAP(m)) { cae = P.has(a) ? 1 : CAP(m); P.delete(a); const o = b === 'w' ? 'b' : 'w'; this.j[1 - t].bolsa[o][cae]++; }                  // una pieza coronada vuelve a ser peón
      if (f !== 8) { if (P.delete(de) || PRO(m)) P.add(a); } j.haz(m); this.U[t].push(u); this.log += escribe(t, u); return { m, cae, mate: j.mateDoble() };
    }
    static de(log) { const x = new Tableros(); for (let i = 0; i + 2 < log.length; i += 3) { const q = lee(log.slice(i, i + 3)); if (!q || !x.haz(q[0], q[1])) break; } return x; }
  }

  // Medio tablero. Se turnan: primero la mitad e-h y después la a-d. Si a quien le toca no tiene jugada en su mitad, mueve su compañero.
  // Presenta el mismo aspecto que Tableros (dos entradas que son la misma) para que la mesa no distinga.
  const COL = (b) => (b === 'w' ? 0 : 1), ASIENTO = [[0, 3], [1, 2]], mitadDe = (c) => (c & 7) >> 2;
  class Medio {
    constructor() { const j = new Aj.Juego(), U = []; this.j = [j, j]; this.U = [U, U]; this.log = ''; this.mira(); }
    // tocaba: mitad que tocaba por orden; mitad: la que mueve de verdad.
    mira() { const j = this.j[0], n = this.U[0].length; this.tocaba = 1 - ((n >> 1) & 1); const L = j.legales(); this.mitad = L.length && !L.some((m) => mitadDe(DE(m)) === this.tocaba) ? 1 - this.tocaba : this.tocaba; this.s = ASIENTO[j.t > 0 ? 0 : 1][this.mitad]; }
    turno() { return this.s; }
    // Quién moverá después por ese bando, si nadie se queda sin jugada.
    proximo(b) { const j = this.j[0], mio = (j.t > 0 ? 'w' : 'b') === b, n = this.U[0].length; return mio ? this.s : ASIENTO[COL(b)][1 - (((n + 1) >> 1) & 1)]; }
    haz(t, u) {
      const j = this.j[0]; if (typeof u !== 'string' || this.log.length >= TOPE * 3) return null; const m = j.deUci(u); if (!m || mitadDe(DE(m)) !== this.mitad) return null; j.haz(m); this.U[0].push(u); this.log += escribe(0, u); this.mira();
      const e = j.estado(); return { m, cae: 0, mate: e.fin && e.tipo === 'mate', tablas: e.fin && e.tipo !== 'mate' ? e.tipo : '' };
    }
    static de(log) { const x = new Medio(); for (let i = 0; i + 2 < log.length; i += 3) { const q = lee(log.slice(i, i + 3)); if (!q || !x.haz(0, q[1])) break; } return x; }
  }
  const colorS = (s, md) => ((md ? equipo(s) : s & 1) ? 'b' : 'w'), rehace = (md, log) => (md ? Medio : Tableros).de(log), FINES = '(?:[01]:(?:mate|tiempo)|2:(?:ahogado|material|cincuenta|repeticion)):[0-3]';

  // Z: md 1 si es a medio tablero, g partida, st 0 sala · 1 jugando · 2 terminada, S sitios "llave,*,..." (* es la máquina), bt "0010" sitios que lleva la máquina por ausencia,
  //    l0-l2 jugadas, x relojes en décimas, z final "equipo:tipo:sitio" (equipo 2 = tablas), tm minutos, nv nivel de la máquina
  // Cada cual pide: s sitio que quiere, a jugada "partida:número:jugada", em reacción "contador:frase", sk skin
  class Dobles extends Reunion {
    constructor(o) {
      super(Object.assign({}, o, { sala: o.codigo ? 'pareja-' + o.codigo.toLowerCase() : '' })); this.piensa = o.piensa; this.min = MIN.includes(o.min) ? o.min : 3; this.nivel = o.nivel | 0; this.t = rehace(o.md, ''); this.x = [0, 0, 0, 0]; this.marca = [0, 0]; this.nem = 0; this.pide = [0, 0, 0, 0]; this.bots = [0, 0]; this.adelanto = null; this.habia = [];
      if (!this.Z) { if (this.crea || !this.sala) this.Z = { md: o.md ? 1 : 0, g: 1, st: 0, S: [this.k, '', '', ''].join(','), bt: '0000', l0: '', l1: '', l2: '', x: '', z: '', tm: this.min, nv: this.nivel }; } else { const Z = this.Z; this.Z = null; this.adopta(Z); }
      this.mio = { s: o.s == null ? -1 : o.s, a: '', em: '', sk: o.sk || '' };
    }
    get st() { return this.Z ? this.Z.st : 0; } get S() { return this.Z ? this.Z.S.split(',') : ['', '', '', '']; }
    get md() { return this.Z ? this.Z.md : 0; }
    color(s) { return colorS(s, this.md); }
    get yo() { return this.S.indexOf(this.k); }
    maquina(s) { return this.S[s] === '*' || (this.Z.bt || '0000')[s] === '1'; }
    get fin() { const q = /^([012]):([a-z]+):([0-3])$/.exec((this.Z && this.Z.z) || ''); return q ? { eq: +q[1], tipo: q[2], s: +q[3] } : null; }
    // Segundos que le quedan a un sitio.
    resta(s) { const t = s >> 1; return Math.max(0, this.x[s] / 10 - (this.st === 1 && this.marca[t] && this.t.turno(t) === s ? (ahora() - this.marca[t]) / 1000 : 0)); }

    // ---- Quien no manda ----
    adopta(p) {
      const n = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : a), s = (v, r) => (typeof v === 'string' && r.test(v) ? v : ''), l = (v) => s(v, /^[A-Za-z0-9_-]{0,900}$/);
      const S = s(p.S, /^(?:[A-Z2-9]{10}|\*|)(?:,(?:[A-Z2-9]{10}|\*|)){3}$/); if (!S) return; const Z = { md: n(p.md, 0, 1), g: n(p.g, 1, 9999), st: n(p.st, 0, 2), S, bt: s(p.bt, /^[01]{4}$/) || '0000', l0: l(p.l0), l1: l(p.l1), l2: l(p.l2), x: s(p.x, /^\d{1,5}(,\d{1,5}){3}$/), z: s(p.z, new RegExp(`^${FINES}$`)), tm: MIN.includes(p.tm) ? p.tm : 3, nv: n(p.nv, 0, 2) };
      const V = this.Z, log = Z.l0 + Z.l1 + Z.l2, igual = V && V.md === Z.md && V.g === Z.g && log.startsWith(this.t.log), cambia = !igual || log !== this.t.log || !V || V.st !== Z.st || V.x !== Z.x; this.Z = Z;
      if (!igual) { this.t = rehace(Z.md, log); this.adelanto = null; this.mio.a = ''; this.marca = [ahora(), ahora()]; } else for (let i = this.t.log.length; i + 2 < log.length; i += 3) { const q = lee(log.slice(i, i + 3)); if (!q || !this.t.haz(q[0], q[1])) break; this.marca[q[0]] = ahora(); if (Z.md) this.marca[1] = this.marca[0]; }
      if (V && V.st !== 1 && Z.st === 1) this.marca = [ahora(), ahora()];                // la espera en la sala no cuenta
      this.olvidaSitio(); if (cambia && Z.x) { const x = Z.x.split(',').map(Number); if (igual) for (const s of [0, 1, 2, 3]) if (this.t.turno(s >> 1) === s && x[s] !== this.x[s]) this.marca[s >> 1] = ahora(); this.x = x; }   // foto nueva del reloj en marcha: se cuenta desde ahora
      if (this.adelanto && (this.adelanto.g !== Z.g || this.t.U[this.adelanto.t].length > this.adelanto.n)) { this.adelanto = null; this.mio.a = ''; this.pon(); }
    }
    // Mi jugada: quien manda la hace ya; los demás la piden y siguen como si estuviera hecha.
    mueve(u) {
      const s = this.yo; if (s < 0 || this.st !== 1) return false; const t = s >> 1; if (this.t.turno(t) !== s) return false; if (this.manda) return this.aplica(t, u); this.adelanto = { g: this.Z.g, t, n: this.t.U[t].length, u, en: ahora() }; this.mio.a = `${this.Z.g}:${this.t.U[t].length}:${u}`; this.pon(); return true;
    }
    // La petición de sitio vale una vez: se retira al cumplirse o si ya no puede ser.
    olvidaSitio() { const q = this.mio.s; if (q < 0) return; const k = this.S[q]; if (this.st === 1 || (k && k !== '*')) { this.mio.s = -1; this.pon(); } }
    sienta(s) { this.mio.s = s; if (this.manda) this.atiende(); this.pon(); this.avisa(); }
    // i: 0-4 pide peón, caballo, alfil, torre o dama; 5 ataca, 6 espera, 7 bien.
    di(i) { this.mio.em = `${++this.nem}:${i}`; const s = this.yo, c = pareja(s); if (s >= 0 && i < 5) this.pide[c] = i + 1; this.pon(); }
    dice(p) { const q = /^(\d{1,5}):([0-7])$/.exec(p.em || ''); return q ? { n: +q[1], i: +q[2] } : null; }

    // ---- Quien manda ----
    guarda() { const l = this.t.log, Z = this.Z; Z.l0 = l.slice(0, 900); Z.l1 = l.slice(900, 1800); Z.l2 = l.slice(1800, 2700); Z.x = this.x.map((v) => Math.max(0, Math.round(v))).join(','); this.pon(); this.avisa(); }
    empieza() { if (!this.manda || this.st === 1) return; const Z = this.Z, S = this.S.map((k) => k || '*'); if (this.st === 2) { [S[0], S[1], S[2], S[3]] = [S[1], S[0], S[3], S[2]]; Z.g++; } Z.S = S.join(','); Z.bt = '0000'; Z.st = 1; Z.z = ''; this.t = rehace(Z.md, ''); this.x = [0, 0, 0, 0].map(() => Z.tm * 600); this.marca = [ahora(), ahora()]; this.bots = [0, 0]; this.pide = [0, 0, 0, 0]; this.adelanto = null; this.mio.a = ''; this.guarda(); }
    aplica(t, u) {
      const s = this.t.turno(t), q = this.resta(s); if (this.st !== 1 || q <= 0) return false; const r = this.t.haz(t, u); if (!r) return false; this.x[s] = q * 10; if (this.md) { this.marca = [ahora(), ahora()]; this.bots = [0, 0]; } else { this.marca[t] = ahora(); this.bots[t] = 0; }
      if (r.cae && this.pide[s] === r.cae) this.pide[s] = 0; if (r.mate) this.acaba(equipo(s), 'mate', s); else if (r.tablas) this.acaba(2, r.tablas, s); else this.guarda(); return true;
    }
    acaba(eq, tipo, s) { if (this.st !== 1) return; for (const t of [0, 1]) { const q = this.t.turno(t); if (!this.md) this.x[q] = this.resta(q) * 10; else if (tipo === 'tiempo') this.x[s] = 0; } this.Z.st = 2; this.Z.z = `${eq}:${tipo}:${s}`; this.guarda(); }
    // Apunta lo que queda a quienes tienen el reloj en marcha y vuelve a contar desde ahora. `hueco`: milisegundos sin nadie al mando, que no se cobran.
    foto(hueco) { if (this.st === 1) this.x = this.x.map((v, s) => (this.t.turno(s >> 1) === s ? Math.min(v, this.resta(s) * 10 + (hueco || 0) / 100) : v)); this.marca = [ahora(), ahora()]; this.Z.x = this.x.map((v) => Math.max(0, Math.round(v))).join(','); }
    relevo(hueco) { this.foto(hueco); this.bots = [0, 0]; if (this.adelanto) { const a = this.adelanto; this.adelanto = null; this.mio.a = ''; if (this.st === 1) this.aplica(a.t, a.u); } }
    atiende() {
      const K = this.gente.map((x) => x.k), nuevo = K.some((k) => !this.habia.includes(k)); this.habia = K; if (nuevo && this.st === 1) { this.foto(); this.pon(); }                // quien entra o recarga recibe el reloj al día
      const Z = this.Z; if (!Z) return; const S = this.S; let cambia = false;
      if (Z.st !== 1) {                                                             // sala: cada cual en su sitio; se libera el de quien se fue
        S.forEach((k, i) => { if (k && k !== '*' && this.fuera(k) > 6) { S[i] = ''; cambia = true; } });
        for (const x of this.gente) { const q = x.yo ? this.mio.s : x.p.s, a = S.indexOf(x.k), libre = (i) => !S[i] || S[i] === '*'; if (Number.isInteger(q) && q >= 0 && q < 4 && q !== a && libre(q)) { if (a >= 0) S[a] = ''; S[q] = x.k; cambia = true; } else if (a < 0) { const i = [0, 3, 1, 2].find(libre); if (i != null) { S[i] = x.k; cambia = true; } } }
      } else {
        let bt = Z.bt.split(''); S.forEach((k, i) => { if (k === '*') return; const v = this.fuera(k) > 12 ? '1' : this.fuera(k) ? bt[i] : '0'; if (v !== bt[i]) { bt[i] = v; cambia = true; } }); Z.bt = bt.join('');
        for (const x of this.gente) { const s = S.indexOf(x.k); if (x.yo || s < 0) continue; const q = /^(\d{1,4}):(\d{1,3}):([a-h1-8]{4}[nbrq]?|[PNBRQ]@[a-h][1-8])$/.exec(x.p.a || ''), t = s >> 1; if (q && +q[1] === Z.g && +q[2] === this.t.U[t].length && this.t.turno(t) === s) this.aplica(t, q[3]); if (this.st !== 1) return; const d = this.dice(x.p); if (d && d.i < 5 && x.em !== d.n && (this.oidos = this.oidos || {})[x.k] !== d.n) { this.oidos[x.k] = d.n; this.pide[pareja(s)] = d.i + 1; } }
      }
      if (cambia) { Z.S = S.join(','); this.pon(); this.avisa(); } this.olvidaSitio();
    }
    tic() {
      const n = ahora(); if (!this.ultimo || n - this.ultimo > 1000) { this.ultimo = n; if (this.sala) this.atiende(); } if (this.st !== 1) return;
      for (const t of this.md ? [0] : [0, 1]) { const s = this.t.turno(t); if (this.resta(s) <= 0) { this.acaba(1 - equipo(s), 'tiempo', s); return; } if (this.maquina(s) && !this.bots[t]) this.juegaBot(t, s); }
    }
    async juegaBot(t, s) {
      const j = this.t.j[t], n = this.t.U[t].length, g = this.Z.g, id = (this.bots[t] = Math.random() + 1), t0 = ahora(); let u = ''; try { u = await this.piensa(this.md ? { jugadas: this.t.U[0].slice(), mitad: this.t.mitad, nivel: this.Z.nv } : { fen: j.fen(), bolsa: { w: j.bolsa.w.slice(), b: j.bolsa.b.slice() }, nivel: this.Z.nv, quiere: this.pide[s] }); } catch (e) { u = ''; }
      const ritmo = Dobles.prisa || (n < 6 ? 900 : 1300) + Math.random() * 1700; await new Promise((r) => setTimeout(r, Math.max(u ? 0 : 400, ritmo - (ahora() - t0)))); if (!this.vivo || this.bots[t] !== id) return; this.bots[t] = 0; if (u && this.manda && this.st === 1 && this.Z.g === g && this.t.U[t].length === n && this.maquina(s)) this.aplica(t, u);
    }
  }
  Object.assign(Dobles, { Tableros, Medio, mitadDe, pareja, equipo, lee, escribe, MIN, prisa: 0 }); if (nodo) module.exports = Dobles; else raiz.Dobles = Dobles;
})(typeof window !== 'undefined' ? window : globalThis);
