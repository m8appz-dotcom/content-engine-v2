// Reglas completas de ajedrez + buscador. Funciona en navegador, worker y Node.
(function (raiz) {
  'use strict';
  // Tablero 0x88. Piezas: 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama, 6 rey. Negras en negativo.
  const LETRA = ' PNBRQK';
  const DN = [-33, -31, -18, -14, 14, 18, 31, 33], DK = [-17, -16, -15, -1, 1, 15, 16, 17];
  const DB = [-17, -15, 15, 17], DR = [-16, -1, 1, 16];
  const INICIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const casilla = (s) => 'abcdefgh'.indexOf(s[0]) + (8 - +s[1]) * 16;
  const nombre = (c) => 'abcdefgh'[c & 7] + (8 - (c >> 4));

  // Zobrist con generador fijo (determinista).
  let semilla = 0x9e3779b9;
  const azar32 = () => { semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5; return semilla | 0; };
  const Z1 = [], Z2 = [];
  for (let p = 0; p < 13; p++) { Z1.push(Int32Array.from({ length: 128 }, azar32)); Z2.push(Int32Array.from({ length: 128 }, azar32)); }
  const ZC1 = Int32Array.from({ length: 16 }, azar32), ZC2 = Int32Array.from({ length: 16 }, azar32);
  const ZE1 = Int32Array.from({ length: 128 }, azar32), ZE2 = Int32Array.from({ length: 128 }, azar32);
  const ZT1 = azar32(), ZT2 = azar32();

  // Permisos de enroque que se pierden al tocar una casilla: 1 K, 2 Q, 4 k, 8 q.
  const PIERDE = new Uint8Array(128);
  PIERDE[casilla('e1')] = 3; PIERDE[casilla('h1')] = 1; PIERDE[casilla('a1')] = 2;
  PIERDE[casilla('e8')] = 12; PIERDE[casilla('h8')] = 4; PIERDE[casilla('a8')] = 8;

  const DE = (m) => m & 127, A = (m) => (m >> 7) & 127, CAP = (m) => (m >> 14) & 7, PRO = (m) => (m >> 17) & 7, FL = (m) => (m >> 20) & 15;
  // FL: 1 avance doble, 2 al paso, 3 enroque; 4 a 7 son poderes (portal, rayo, refuerzo y ascenso), que gastan el turno; 8 suelta una pieza de la reserva (2 contra 2).
  const jugada = (de, a, cap, pro, fl) => de | (a << 7) | (cap << 14) | (pro << 17) | (fl << 20);

  class Juego {
    // mazo: poderes de cada bando, { w: '1234', b: '' }; cada uno se usa una vez por partida.
    // bolsa: reserva de cada bando en el 2 contra 2, { w: [0, peones, caballos, alfiles, torres, damas], b: [...] }.
    constructor(fen, mazo, bolsa) { this.mazo = mazo || null; this.bolsa = bolsa ? { w: bolsa.w.slice(), b: bolsa.b.slice() } : null; this.carga(fen || INICIAL); }

    carga(fen) {
      const [t, turno, enr, ep, medio, num] = fen.trim().split(/\s+/);
      this.b = new Int8Array(128); this.rey = [0, 0];
      t.split('/').forEach((fila, r) => {
        let c = 0;
        for (const ch of fila) {
          if (ch >= '1' && ch <= '8') { c += +ch; continue; }
          const p = LETRA.indexOf(ch.toUpperCase()), s = ch === ch.toUpperCase() ? 1 : -1;
          this.b[r * 16 + c] = p * s;
          if (p === 6) this.rey[s > 0 ? 0 : 1] = r * 16 + c;
          c++;
        }
      });
      this.t = turno === 'b' ? -1 : 1;
      this.enr = 0;
      for (const ch of enr || '-') this.enr |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
      const alPaso = ep && ep !== '-' ? casilla(ep) : -1; this.ep = alPaso >= 0 && this.hayAlPaso(alPaso, this.t) ? alPaso : -1;
      this.medio = +medio || 0; this.num = +num || 1;
      this.pila = [];
      let h1 = 0, h2 = 0;
      for (let c = 0; c < 128; c++) if (!(c & 136) && this.b[c]) { h1 ^= Z1[this.b[c] + 6][c]; h2 ^= Z2[this.b[c] + 6][c]; }
      if (this.t < 0) { h1 ^= ZT1; h2 ^= ZT2; }
      this.h1 = h1; this.h2 = h2;
      return this;
    }

    fen() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let v = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.b[r * 16 + c];
          if (!p) { v++; continue; }
          if (v) { s += v; v = 0; }
          s += p > 0 ? LETRA[p] : LETRA[-p].toLowerCase();
        }
        if (v) s += v;
        if (r < 7) s += '/';
      }
      const e = (this.enr & 1 ? 'K' : '') + (this.enr & 2 ? 'Q' : '') + (this.enr & 4 ? 'k' : '') + (this.enr & 8 ? 'q' : '');
      return `${s} ${this.t > 0 ? 'w' : 'b'} ${e || '-'} ${this.ep >= 0 ? nombre(this.ep) : '-'} ${this.medio} ${this.num}`;
    }

    // ¿La casilla c está atacada por el bando s (1 blancas, -1 negras)?
    atacada(c, s) {
      const b = this.b;
      let q = c + 15 * s;
      if (!(q & 136) && b[q] === s) return true;
      q = c + 17 * s;
      if (!(q & 136) && b[q] === s) return true;
      for (let i = 0; i < 8; i++) { q = c + DN[i]; if (!(q & 136) && b[q] === 2 * s) return true; q = c + DK[i]; if (!(q & 136) && b[q] === 6 * s) return true; }
      for (let i = 0; i < 4; i++) {
        q = c + DB[i];
        while (!(q & 136)) { const p = b[q]; if (p) { if (p === 3 * s || p === 5 * s) return true; break; } q += DB[i]; }
        q = c + DR[i];
        while (!(q & 136)) { const p = b[q]; if (p) { if (p === 4 * s || p === 5 * s) return true; break; } q += DR[i]; }
      }
      return false;
    }

    // Una casilla al paso solo cuenta si el bando s tiene una captura legal en ella: si no, la posición es la misma y la repetición debe verla igual.
    hayAlPaso(e, s) {
      const b = this.b, a = e + 16 * s, v = b[a]; if (v !== -s || b[e]) return false;
      for (const c of [a - 1, a + 1]) {
        if (c & 136 || b[c] !== s) continue;
        b[c] = 0; b[a] = 0; b[e] = s; const mal = this.atacada(this.rey[s > 0 ? 0 : 1], -s); b[c] = s; b[a] = v; b[e] = 0;
        if (!mal) return true;
      }
      return false;
    }

    jaque(s) { s = s || this.t; return this.atacada(this.rey[s > 0 ? 0 : 1], -s); }

    genera(soloCapturas) {
      const b = this.b, t = this.t, L = [];
      for (let c = 0; c < 120; c++) {
        if (c & 136) { c += 7; continue; }
        const p = b[c] * t;
        if (p <= 0) continue;
        if (p === 1) {
          const d = -16 * t, fila = c >> 4, prom = t > 0 ? fila === 1 : fila === 6;
          let q = c + d;
          if (!b[q]) {
            if (prom) { L.push(jugada(c, q, 0, 5, 0)); if (!soloCapturas) L.push(jugada(c, q, 0, 2, 0), jugada(c, q, 0, 4, 0), jugada(c, q, 0, 3, 0)); }
            else if (!soloCapturas) {
              L.push(jugada(c, q, 0, 0, 0));
              if ((t > 0 ? fila === 6 : fila === 1) && !b[q + d]) L.push(jugada(c, q + d, 0, 0, 1));
            }
          }
          for (const l of [-1, 1]) {
            q = c + d + l;
            if (q & 136) continue;
            const v = b[q] * t;
            if (v < 0) { if (prom) for (const k of [5, 2, 4, 3]) L.push(jugada(c, q, -v, k, 0)); else L.push(jugada(c, q, -v, 0, 0)); }
            else if (q === this.ep && !v) L.push(jugada(c, q, 1, 0, 2));
          }
        } else if (p === 2 || p === 6) {
          const D = p === 2 ? DN : DK;
          for (let i = 0; i < 8; i++) {
            const q = c + D[i];
            if (q & 136) continue;
            const v = b[q] * t;
            if (v < 0) L.push(jugada(c, q, -v, 0, 0)); else if (!v && !soloCapturas) L.push(jugada(c, q, 0, 0, 0));
          }
          if (p === 6 && !soloCapturas) {
            const k = t > 0 ? 1 : 4, dq = t > 0 ? 2 : 8;
            if (this.enr & k && !b[c + 1] && !b[c + 2] && b[c + 3] === 4 * t && !this.atacada(c, -t) && !this.atacada(c + 1, -t)) L.push(jugada(c, c + 2, 0, 0, 3));
            if (this.enr & dq && !b[c - 1] && !b[c - 2] && !b[c - 3] && b[c - 4] === 4 * t && !this.atacada(c, -t) && !this.atacada(c - 1, -t)) L.push(jugada(c, c - 2, 0, 0, 3));
          }
        } else {
          for (const D of p === 3 ? [DB] : p === 4 ? [DR] : [DB, DR]) for (let i = 0; i < 4; i++) {
            let q = c + D[i];
            while (!(q & 136)) {
              const v = b[q] * t;
              if (v > 0) break;
              if (v < 0) { L.push(jugada(c, q, -v, 0, 0)); break; }
              if (!soloCapturas) L.push(jugada(c, q, 0, 0, 0));
              q += D[i];
            }
          }
        }
      }
      return L;
    }

    // Hace la jugada; devuelve false (y la deshace) si deja al rey propio en jaque.
    haz(m) {
      if (FL(m) > 3) return this.hazPoder(m);
      const b = this.b, t = this.t, de = DE(m), a = A(m), pro = PRO(m), fl = FL(m), p = b[de];
      this.pila.push([m, this.enr, this.ep, this.medio, this.h1, this.h2, b[a]]);
      let h1 = this.h1 ^ ZC1[this.enr], h2 = this.h2 ^ ZC2[this.enr];
      if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
      h1 ^= Z1[p + 6][de]; h2 ^= Z2[p + 6][de];
      if (b[a]) { h1 ^= Z1[b[a] + 6][a]; h2 ^= Z2[b[a] + 6][a]; }
      const q = pro ? pro * t : p;
      b[de] = 0; b[a] = q;
      h1 ^= Z1[q + 6][a]; h2 ^= Z2[q + 6][a];
      this.ep = -1;
      if (fl === 1) {
        if (this.hayAlPaso((de + a) >> 1, -t)) this.ep = (de + a) >> 1;
      } else if (fl === 2) { const c = a + 16 * t; h1 ^= Z1[b[c] + 6][c]; h2 ^= Z2[b[c] + 6][c]; b[c] = 0; }
      else if (fl === 3) {
        const r0 = a > de ? a + 1 : a - 2, r1 = a > de ? a - 1 : a + 1;
        b[r1] = b[r0]; b[r0] = 0;
        h1 ^= Z1[4 * t + 6][r0] ^ Z1[4 * t + 6][r1]; h2 ^= Z2[4 * t + 6][r0] ^ Z2[4 * t + 6][r1];
      }
      if (p === 6 * t) this.rey[t > 0 ? 0 : 1] = a;
      this.enr &= ~(PIERDE[de] | PIERDE[a]);
      h1 ^= ZC1[this.enr] ^ ZT1; h2 ^= ZC2[this.enr] ^ ZT2;
      if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
      this.h1 = h1; this.h2 = h2;
      this.medio = p === t || CAP(m) ? 0 : this.medio + 1;
      if (t < 0) this.num++;
      this.t = -t;
      if (this.atacada(this.rey[t > 0 ? 0 : 1], -t)) { this.deshaz(); return false; }
      return true;
    }

    deshaz() {
      const u = this.pila.pop();
      if (!u) return 0;
      const [m, enr, ep, medio, h1, h2, cap, antes] = u, b = this.b;
      this.t = -this.t;
      if (antes) { for (const [c, v] of antes) b[c] = v; this.enr = enr; this.ep = ep; this.medio = medio; this.h1 = h1; this.h2 = h2; if (this.t < 0) this.num--; if (FL(m) === 8) this.bolsa[this.t > 0 ? 'w' : 'b'][PRO(m)]++; return m; }
      const t = this.t, de = DE(m), a = A(m), fl = FL(m);
      b[de] = PRO(m) ? t : b[a]; b[a] = cap;
      if (fl === 2) b[a + 16 * t] = -t;
      else if (fl === 3) { const r0 = a > de ? a + 1 : a - 2, r1 = a > de ? a - 1 : a + 1; b[r0] = b[r1]; b[r1] = 0; }
      if (b[de] === 6 * t) this.rey[t > 0 ? 0 : 1] = de;
      this.enr = enr; this.ep = ep; this.medio = medio; this.h1 = h1; this.h2 = h2;
      if (t < 0) this.num--;
      return m;
    }

    // ---- Poderes: cambian el tablero en lugar de mover. Nunca pueden dar jaque ni dejar al rey propio atacado. ----
    hazPoder(m) {
      const b = this.b, t = this.t, de = DE(m), a = A(m), f = FL(m), N = f === 4 ? [[de, 0], [a, b[de]]] : f === 5 ? [[a, 0]] : f === 8 ? [[a, PRO(m) * t]] : [[a, 2 * t]], antes = N.map(([c]) => [c, b[c]]);
      this.pila.push([m, this.enr, this.ep, this.medio, this.h1, this.h2, 0, antes]); let h1 = this.h1 ^ ZC1[this.enr] ^ ZT1, h2 = this.h2 ^ ZC2[this.enr] ^ ZT2;
      if (this.ep >= 0) { h1 ^= ZE1[this.ep]; h2 ^= ZE2[this.ep]; }
      for (const [c, v] of N) { if (b[c]) { h1 ^= Z1[b[c] + 6][c]; h2 ^= Z2[b[c] + 6][c]; } if (v) { h1 ^= Z1[v + 6][c]; h2 ^= Z2[v + 6][c]; } b[c] = v; }
      if (f === 4) this.enr &= ~PIERDE[de]; this.ep = -1; this.h1 = h1 ^ ZC1[this.enr]; this.h2 = h2 ^ ZC2[this.enr]; this.medio = 0; if (t < 0) this.num++; this.t = -t; if (f === 8) this.bolsa[t > 0 ? 'w' : 'b'][PRO(m)]--;
      if (this.jaque(t) || (f !== 8 && this.jaque(-t))) { this.deshaz(); return false; } return true;
    }
    // Poderes que le quedan a un bando ('' si no juega con ellos).
    quedan(s) {
      s = s || this.t; if (!this.mazo) return ''; let q = this.mazo[s > 0 ? 'w' : 'b'] || ''; const n = this.pila.length;
      this.pila.forEach((u, i) => { if (u[7] && ((n - i) % 2 ? -this.t : this.t) === s) q = q.replace(String(FL(u[0]) - 3), ''); }); return q;
    }
    poderes(solo) {
      const Q = this.quedan(), L = [], b = this.b, t = this.t, rey = this.rey[t > 0 ? 0 : 1], mia = (r) => (t > 0 ? r > 3 : r < 4), base = t > 0 ? 7 : 0; if (!Q) return L;
      for (const k of Q) {
        if (solo && k !== solo) continue;
        for (let c = 0; c < 120; c++) {
          if (c & 136) { c += 7; continue; } const p = b[c] * t;
          if (k === '1' && p > 1 && p < 6) { for (let a = 0; a < 120; a++) if (!(a & 136) && !b[a] && mia(a >> 4)) L.push(jugada(c, a, 0, 0, 4)); }
          else if (k === '2' && p === -1) L.push(jugada(rey, c, 1, 0, 5));
          else if (k === '3' && !p && c >> 4 === base) L.push(jugada(rey, c, 0, 0, 6));
          else if (k === '4' && p === 1) L.push(jugada(c, c, 0, 0, 7));
        }
      }
      return L.filter((m) => this.haz(m) && (this.deshaz(), true));
    }
    // Piezas de la reserva que se pueden soltar (los peones, nunca en la primera ni en la última fila).
    sueltas(tipo) {
      const L = [], b = this.b, B = this.bolsa && this.bolsa[this.t > 0 ? 'w' : 'b']; if (!B) return L;
      for (let k = 1; k < 6; k++) if (B[k] > 0 && (!tipo || tipo === k)) for (let c = 0; c < 120; c++) { if (c & 136) { c += 7; continue; } if (!b[c] && (k > 1 || (c > 15 && c < 112))) L.push(jugada(c, c, 0, k, 8)); }
      return L.filter((m) => this.haz(m) && (this.deshaz(), true));
    }
    // Mate del 2 contra 2: ni moviendo ni tapando con una pieza que pudiera llegar del compañero. Así depende solo de este tablero.
    mateDoble() {
      const b = this.b, t = this.t; if (!this.jaque() || this.legales().length) return false;
      for (let c = 0; c < 120; c++) { if (c & 136) { c += 7; continue; } if (b[c]) continue; b[c] = 2 * t; const mal = this.jaque(); b[c] = 0; if (!mal) return false; }
      return true;
    }
    // Sin jugadas ni poderes que lo salven.
    atrapado() { if (this.bolsa) return this.mateDoble(); return !this.legales().length && !this.poderes().length; }
    // Casillas que ve un bando con la niebla: las suyas, las de alrededor y las que alcanzan sus piezas.
    ve(s) {
      const V = new Uint8Array(128), b = this.b, pon = (q) => { if (!(q & 136)) V[q] = 1; };
      for (let c = 0; c < 120; c++) {
        if (c & 136) { c += 7; continue; } const p = b[c] * s; if (p <= 0) continue; pon(c); for (const d of DK) pon(c + d);
        if (p === 1) { const q = c - 32 * s; if (!(q & 136) && c >> 4 === (s > 0 ? 6 : 1) && !b[c - 16 * s]) pon(q); }
        else if (p === 2) for (const d of DN) pon(c + d);
        else if (p < 6) for (const D of p === 3 ? [DB] : p === 4 ? [DR] : [DB, DR]) for (const d of D) { let q = c + d; while (!(q & 136)) { V[q] = 1; if (b[q]) break; q += d; } }
      }
      return V;
    }

    legales() { return this.genera().filter((m) => this.haz(m) && (this.deshaz(), true)); }

    repeticiones() {
      let n = 1;
      const P = this.pila;
      for (let i = P.length - 2; i >= 0 && i >= P.length - this.medio; i -= 2) if (P[i][4] === this.h1 && P[i][5] === this.h2) n++;
      return n;
    }

    sinMaterial() {
      let menores = 0, colorAlfil = -1, mezcla = false, caballos = 0;
      for (let c = 0; c < 128; c++) {
        if (c & 136) continue;
        const p = Math.abs(this.b[c]);
        if (!p || p === 6) continue;
        if (p === 1 || p >= 4) return false;
        menores++;
        if (p === 2) caballos++;
        else { const k = ((c >> 4) + (c & 7)) & 1; if (colorAlfil >= 0 && k !== colorAlfil) mezcla = true; colorAlfil = k; }
      }
      return menores <= 1 || (caballos === 0 && !mezcla);
    }

    estado() {
      const L = this.legales(), j = this.jaque(); if (this.bolsa) return this.mateDoble() ? { fin: true, tipo: 'mate', gana: -this.t, jaque: j } : { fin: false, jaque: j, legales: L };
      if (!L.length && !this.poderes().length) return { fin: true, tipo: j ? 'mate' : 'ahogado', gana: j ? -this.t : 0, jaque: j };
      if (this.sinMaterial() && !this.quedan(1) && !this.quedan(-1)) return { fin: true, tipo: 'material', gana: 0, jaque: j };
      if (this.medio >= 100) return { fin: true, tipo: 'cincuenta', gana: 0, jaque: j };
      if (this.repeticiones() >= 3) return { fin: true, tipo: 'repeticion', gana: 0, jaque: j };
      return { fin: false, jaque: j, legales: L };
    }

    // Notación algebraica con letras españolas (R rey, D dama, T torre, A alfil, C caballo) o inglesas.
    san(m, es) {
      const de = DE(m), a = A(m), p = Math.abs(this.b[de]), N = es ? '  CATDR' : '  NBRQK';
      let s;
      if (FL(m) === 8) s = (PRO(m) === 1 ? '' : N[PRO(m)]) + '@' + nombre(a);
      else if (FL(m) > 3) return '✦' + (FL(m) === 4 ? N[p] : FL(m) === 5 ? '×' : N[2]) + nombre(a);
      else if (FL(m) === 3) s = a > de ? 'O-O' : 'O-O-O';
      else if (p === 1) s = (CAP(m) ? nombre(de)[0] + 'x' : '') + nombre(a) + (PRO(m) ? '=' + N[PRO(m)] : '');
      else {
        const rival = this.legales().filter((x) => x !== m && A(x) === a && Math.abs(this.b[DE(x)]) === p);
        let d = '';
        if (rival.length) {
          if (!rival.some((x) => (DE(x) & 7) === (de & 7))) d = nombre(de)[0];
          else if (!rival.some((x) => DE(x) >> 4 === de >> 4)) d = nombre(de)[1];
          else d = nombre(de);
        }
        s = N[p] + d + (CAP(m) ? 'x' : '') + nombre(a);
      }
      this.haz(m);
      const j = this.jaque(), sin = j && this.atrapado();
      this.deshaz();
      return s + (sin ? '#' : j ? '+' : '');
    }

    uci(m) { if (FL(m) === 8) return LETRA[PRO(m)] + '@' + nombre(A(m)); if (FL(m) > 3) return nombre(DE(m)) + nombre(A(m)) + (FL(m) - 3); return nombre(DE(m)) + nombre(A(m)) + (PRO(m) ? LETRA[PRO(m)].toLowerCase() : ''); }
    deUci(u) { if (u[1] === '@') return this.sueltas(LETRA.indexOf(u[0])).find((m) => this.uci(m) === u) || 0; if (u[4] >= '1' && u[4] <= '4') return this.poderes(u[4]).find((m) => this.uci(m) === u) || 0; return this.legales().find((m) => this.uci(m) === u) || 0; }

    perft(n) {
      if (!n) return 1;
      let s = 0;
      for (const m of this.genera()) if (this.haz(m)) { s += n > 1 ? this.perft(n - 1) : 1; this.deshaz(); }
      return s;
    }
  }

  // ---------- Buscador ----------
  const VAL = [0, 100, 320, 335, 500, 950, 0];
  const PST = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 12, 14, 22, 32, 32, 22, 14, 12, 6, 6, 12, 26, 26, 12, 6, 6, 0, 0, 2, 22, 22, 0, 0, 0, 5, -4, -8, 2, 2, -8, -4, 5, 5, 10, 10, -22, -22, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 12, 15, 15, 12, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -35, -30, -30, -30, -30, -35, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 12, 12, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 8, 0, 0, 0, 0, 8, -10, -20, -10, -12, -10, -10, -12, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 8, 12, 12, 12, 12, 12, 12, 8, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 4, 9, 9, 6, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 15, 15, -5, -10, -10, -5, 15, 15, 18, 30, 12, 0, 0, 8, 32, 20],
    7: [-50, -30, -30, -20, -20, -30, -30, -50, -30, -10, 0, 5, 5, 0, -10, -30, -20, 0, 20, 28, 28, 20, 0, -20, -20, 5, 28, 38, 38, 28, 5, -20, -20, 5, 28, 38, 38, 28, 5, -20, -20, 0, 20, 28, 28, 20, 0, -20, -30, -15, 0, 5, 5, 0, -15, -30, -50, -35, -25, -20, -20, -25, -35, -50],
  };
  function evalua(j) {
    const b = j.b;
    let s = 0, fase = 0, reyB = 0, reyN = 0;
    const alf = [0, 0], peB = new Uint8Array(8), peN = new Uint8Array(8);
    for (let c = 0; c < 120; c++) {
      if (c & 136) { c += 7; continue; }
      const p = b[c];
      if (!p) continue;
      const i = p > 0 ? (c >> 4) * 8 + (c & 7) : (7 - (c >> 4)) * 8 + (c & 7), k = p > 0 ? p : -p, g = p > 0 ? 1 : -1;
      if (k === 6) { if (g > 0) reyB = i; else reyN = i; continue; }
      s += g * (VAL[k] + PST[k][i]);
      if (k === 1) (g > 0 ? peB : peN)[c & 7]++;
      if (k === 3) alf[g > 0 ? 0 : 1]++;
      fase += k === 5 ? 4 : k === 4 ? 2 : k > 1 ? 1 : 0;
    }
    for (let f = 0; f < 8; f++) {
      if (peB[f] > 1) s -= 14 * (peB[f] - 1);
      if (peN[f] > 1) s += 14 * (peN[f] - 1);
      if (peB[f] && !(f && peB[f - 1]) && !(f < 7 && peB[f + 1])) s -= 12;
      if (peN[f] && !(f && peN[f - 1]) && !(f < 7 && peN[f + 1])) s += 12;
    }
    if (alf[0] > 1) s += 30;
    if (alf[1] > 1) s -= 30;
    const w = Math.min(1, fase / 24);
    s += w * (PST[6][reyB] - PST[6][reyN]) + (1 - w) * (PST[7][reyB] - PST[7][reyN]);
    return Math.round(s) * j.t + 8;
  }

  const MATE = 30000;
  class Buscador {
    constructor(j) { this.j = j; this.tt = new Map(); this.hist = new Int32Array(128 * 128); this.mata = []; this.nodos = 0; this.tope = 0; this.alto = false; }

    ordena(L, tt, ply) {
      const b = this.j.b, K = this.mata[ply] || [];
      const v = L.map((m) => (m === tt ? 1e9 : CAP(m) ? 1e7 + VAL[CAP(m)] * 16 - VAL[Math.abs(b[DE(m)])] : PRO(m) ? 9e6 + PRO(m) : m === K[0] ? 8e6 : m === K[1] ? 7e6 : this.hist[DE(m) * 128 + A(m)]));
      const o = L.map((_, i) => i).sort((x, y) => v[y] - v[x]);
      return o.map((i) => L[i]);
    }

    quieta(al, be, d) {
      if ((++this.nodos & 1023) === 0 && Date.now() > this.tope) this.alto = true;
      if (this.alto) return 0;
      const e = evalua(this.j);
      if (e >= be || d > 8) return e;
      if (e > al) al = e;
      for (const m of this.ordena(this.j.genera(true), 0, 99)) {
        if (e + VAL[CAP(m)] + (PRO(m) ? 800 : 0) + 180 < al) continue;
        if (!this.j.haz(m)) continue;
        const v = -this.quieta(-be, -al, d + 1);
        this.j.deshaz();
        if (this.alto) return 0;
        if (v >= be) return v;
        if (v > al) al = v;
      }
      return al;
    }

    negamax(d, al, be, ply, nulo) {
      const j = this.j;
      if ((++this.nodos & 1023) === 0 && Date.now() > this.tope) this.alto = true;
      if (this.alto) return 0;
      if (ply && (j.medio >= 100 || j.repeticiones() >= 2 || j.sinMaterial())) return 0;
      const jq = j.jaque();
      if (jq) d++;
      if (d <= 0) return this.quieta(al, be, 0);
      const clave = j.h1 * 4294967296 + (j.h2 >>> 0), T = this.tt.get(clave);
      let ttm = 0;
      if (T) {
        ttm = T[1];
        if (T[0] >= d && ply) { const v = T[2]; if (T[3] === 0 || (T[3] === 1 && v >= be) || (T[3] === 2 && v <= al)) return v; }
      }
      if (nulo && !jq && d >= 3 && ply && Math.abs(be) < MATE - 200 && this.piezas()) {
        const ep = j.ep, h1 = j.h1, h2 = j.h2;
        if (ep >= 0) { j.h1 ^= ZE1[ep]; j.h2 ^= ZE2[ep]; }
        j.h1 ^= ZT1; j.h2 ^= ZT2; j.ep = -1; j.t = -j.t;
        const v = -this.negamax(d - 3, -be, -be + 1, ply + 1, false);
        j.t = -j.t; j.ep = ep; j.h1 = h1; j.h2 = h2;
        if (this.alto) return 0;
        if (v >= be) return be;
      }
      let mejor = -1e9, mm = 0, n = 0;
      const al0 = al;
      for (const m of this.ordena(j.genera(), ttm, ply)) {
        if (!j.haz(m)) continue;
        n++;
        let v;
        if (n === 1) v = -this.negamax(d - 1, -be, -al, ply + 1, true);
        else {
          const red = ply && d >= 3 && n > 4 && !CAP(m) && !PRO(m) && !jq ? 1 + (n > 14 ? 1 : 0) : 0;
          v = -this.negamax(d - 1 - red, -al - 1, -al, ply + 1, true);
          if (v > al && (red || v < be)) v = -this.negamax(d - 1, -be, -al, ply + 1, true);
        }
        j.deshaz();
        if (this.alto) return 0;
        if (v > mejor) { mejor = v; mm = m; }
        if (v > al) al = v;
        if (al >= be) {
          if (!CAP(m)) { const K = (this.mata[ply] = this.mata[ply] || []); if (K[0] !== m) { K[1] = K[0]; K[0] = m; } this.hist[DE(m) * 128 + A(m)] += d * d; }
          break;
        }
      }
      if (!n) return jq ? -MATE + ply : 0;
      if (this.tt.size > 400000) this.tt.clear();
      this.tt.set(clave, [d, mm, mejor, mejor >= be ? 1 : mejor <= al0 ? 2 : 0]);
      return mejor;
    }

    // ¿Hay material suficiente para que pasar turno no esconda un zugzwang?
    piezas() {
      const b = this.j.b, t = this.j.t;
      let v = 0;
      for (let c = 0; c < 120; c++) { if (c & 136) { c += 7; continue; } const p = b[c] * t; if (p > 1 && p < 6) v += VAL[p]; }
      return v >= 500;
    }

    // nivel 0..3. `azar` es una función 0..1 (con semilla) para variar aperturas y errores del nivel bajo.
    // estilo: a qué tira cada rival (P peones, N caballos, B alfiles, R seguridad, Q ataque).
    piensa(nivel, azar, estilo) {
      const N = [{ p: 1, ms: 200, ruido: 140 }, { p: 2, ms: 400, ruido: 45 }, { p: 4, ms: 900, ruido: 12 }, { p: 12, ms: 1800, ruido: 0 }, { p: 2, ms: 350, ruido: 90 }, { p: 3, ms: 650, ruido: 26 }][nivel] || { p: 3, ms: 600, ruido: 10 };
      const j = this.j, raices = j.legales();
      if (!raices.length) return 0;
      this.tope = Date.now() + N.ms; this.alto = false; this.nodos = 0;
      if (N.ruido) {
        // Puntúa cada jugada por separado y elige con algo de ruido.
        let orden = raices.map((m) => ({ m, v: 0 }));
        for (let d = 1; d <= N.p; d++) {
          for (const r of orden) { j.haz(r.m); const v = -this.negamax(d - 1, -1e8, 1e8, 1, true); j.deshaz(); if (this.alto) break; r.v = v; }
          if (this.alto) break;
          orden.sort((a, b) => b.v - a.v);
        }
        let mejor = orden[0].m, mv = -1e9;
        for (const r of orden) { const v = r.v + (Math.abs(r.v) > MATE - 200 ? 0 : (azar() - 0.5) * 2 * N.ruido + gusto(j, r.m, estilo)); if (v > mv) { mv = v; mejor = r.m; } }
        return mejor;
      }
      let mejor = raices[0];
      for (let d = 1; d <= N.p; d++) {
        const v = this.negamax(d, -1e8, 1e8, 0, false);
        if (this.alto) break;
        const T = this.tt.get(j.h1 * 4294967296 + (j.h2 >>> 0));
        if (T && T[1]) mejor = T[1];
        if (Math.abs(v) > MATE - 200 && MATE - Math.abs(v) <= d) break; // mate más corto ya confirmado
      }
      return mejor;
    }
  }

  function gusto(j, m, e) {
    if (!e) return 0; const p = Math.abs(j.b[DE(m)]); if (e === 'P') return p === 1 ? 45 : 0; if (e === 'N') return p === 2 ? 38 : 0; if (e === 'B') return p === 3 ? 30 : 0;
    if (e === 'R') return FL(m) === 3 ? 70 : p === 6 ? -25 : CAP(m) ? 0 : (A(m) >> 4 > 3) === j.t > 0 ? 14 : 0;
    if (e === 'Q') { j.haz(m); const q = j.jaque(); j.deshaz(); return (q ? 30 : 0) + (CAP(m) ? 22 : 0) + (p === 5 ? 8 : 0); } return 0;
  }
  // Jugada de la máquina: la mejor que encuentra o, si le compensa de verdad, un poder.
  function decide(j, nivel, azar, estilo) {
    const B = new Buscador(j), m = B.piensa(nivel, azar, estilo), P = j.poderes(); if (!P.length || (m && (j.pila.length < 6 || azar() > 0.4))) return m;
    B.tope = Date.now() + 500; B.alto = false; const vale = (x) => { j.haz(x); const v = -B.negamax(1, -1e8, 1e8, 1, false); j.deshaz(); return B.alto ? -1e9 : v; }; let mejor = m, v = m ? vale(m) + 90 : -1e10;
    for (const x of P.map((q) => [azar(), q]).sort((a, b) => a[0] - b[0])) { const w = vale(x[1]); if (w > v) { v = w; mejor = x[1]; } if (B.alto) break; } return mejor;
  }

  // Máquina del 2 contra 2: compara su mejor jugada con soltar una pieza. Una pieza en la mano ya vale casi lo mismo que puesta.
  // quiere: tipo de pieza que ha pedido el compañero, para inclinarse por capturarla.
  function decideDoble(j, nivel, azar, quiere) {
    const B = new Buscador(j), M = j.legales(), S = j.sueltas(), t = j.t; if (!M.length && !S.length) return 0;
    B.tope = Date.now() + 600; B.alto = false; const p = nivel > 0 ? 1 : 0, ruido = [120, 45, 18][nivel] || 18, vale = (m) => { j.haz(m); const v = -B.negamax(p, -1e8, 1e8, 1, false); j.deshaz(); return B.alto ? null : v; };
    let mejor = 0, mv = -1e9; const prueba = (m, x) => { const v = vale(m); if (v == null) return; const w = v + x + (azar() - 0.5) * 2 * ruido; if (w > mv) { mv = w; mejor = m; } };
    for (const m of B.ordena(M, 0, 0)) { prueba(m, CAP(m) && CAP(m) === quiere ? 90 : 0); if (B.alto) break; }
    // de las sueltas solo se miran las que dan jaque o caen cerca de un rey
    const suyo = j.rey[t > 0 ? 1 : 0], mio = j.rey[t > 0 ? 0 : 1], lejos = (a, c) => Math.max(Math.abs((a & 7) - (c & 7)), Math.abs((a >> 4) - (c >> 4))); B.tope = Date.now() + 500; B.alto = false;
    const C = S.map((m) => { j.haz(m); const q = j.jaque(); j.deshaz(); const d = lejos(A(m), suyo), e = lejos(A(m), mio); return { m, x: -0.85 * VAL[PRO(m)] + (q ? 45 : 0) + max0(4 - d) * 14 + (e < 2 ? 14 : 0) + azar() }; }).sort((a, b) => b.x + 0.85 * VAL[PRO(b.m)] - a.x - 0.85 * VAL[PRO(a.m)]).slice(0, 48);
    for (const c of C) { prueba(c.m, c.x); if (B.alto) break; } return mejor || M[0] || S[0];
  }
  const max0 = (x) => (x > 0 ? x : 0);

  // Máquina del medio tablero: elige entre las piezas de su mitad (0 columnas a-d, 1 e-h).
  function decideMitad(j, nivel, azar, mitad) {
    const L = j.legales().filter((m) => (DE(m) & 7) >> 2 === mitad), B = new Buscador(j), fin = Date.now() + 500, ruido = [120, 45, 12][nivel] || 12; let R = L.map((m) => [m, 0]);
    for (let d = 0; d <= Math.min(nivel, 2) + 1; d++) { const Q = []; B.tope = d ? fin : fin + 400; B.alto = false; for (const [m] of R) { j.haz(m); const v = -B.negamax(d, -1e8, 1e8, 1, false); j.deshaz(); if (B.alto) break; Q.push([m, v]); } if (B.alto) break; R = Q.sort((a, b) => b[1] - a[1]); }
    let mejor = 0, mv = -1e12; for (const [m, v] of R) { const w = v + (Math.abs(v) > MATE - 300 ? 0 : (azar() - 0.5) * 2 * ruido); if (w > mv) { mv = w; mejor = m; } } return mejor;
  }

  // Análisis de una posición: mejor jugada y valoración en centipeones para las blancas.
  function analiza(j, ms) {
    const L = j.legales(); if (!L.length) return { m: 0, v: j.jaque() ? -MATE * j.t : 0 };
    const B = new Buscador(j); B.tope = Date.now() + (ms || 200); let m = L[0], v = evalua(j);
    for (let d = 1; d <= 12; d++) { const x = B.negamax(d, -1e8, 1e8, 0, false); if (B.alto) break; v = x; const T = B.tt.get(j.h1 * 4294967296 + (j.h2 >>> 0)); if (T && T[1]) m = T[1]; if (Math.abs(v) > MATE - 200 && MATE - Math.abs(v) <= d) break; }
    return { m, v: v * j.t };
  }

  // Valor de cada jugada legal para quien mueve, cada vez más hondo mientras quede tiempo.
  function valora(j, ms) {
    const L = j.legales(), B = new Buscador(j), fin = Date.now() + (ms || 160); let R = L.map((m) => [m, 0]);
    for (let d = 0; d < 3; d++) {
      const Q = []; B.tope = d ? fin : fin + 400; B.alto = false;
      for (const [m] of R) { j.haz(m); const v = -B.negamax(d, -1e8, 1e8, 1, false); j.deshaz(); if (B.alto) return R; Q.push([m, v]); }
      R = Q.sort((a, b) => b[1] - a[1]);
    }
    return R;
  }

  const API = { Juego, Buscador, analiza, valora, decide, decideDoble, decideMitad, MATE, DE, A, CAP, PRO, FL, casilla, nombre, INICIAL, LETRA, evalua };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Ajedrez = API;

  // Modo worker: recibe la partida y contesta con la jugada elegida.
  if (typeof importScripts === 'function' && typeof document === 'undefined') {
    raiz.onmessage = (e) => {
      const { id, fen, mazo, jugadas, nivel, estilo, semilla: s, ms, bolsa, quiere } = e.data, j = new Juego(fen, mazo, bolsa);
      for (const u of jugadas) j.haz(j.deUci(u));
      if (e.data.todas) { raiz.postMessage({ id, v: valora(j, e.data.todas).map(([m, v]) => [j.uci(m), v]) }); return; }
      if (ms) { const r = analiza(j, ms); raiz.postMessage({ id, uci: r.m ? j.uci(r.m) : '', v: r.v }); return; }
      let x = (s | 0) || 1;
      const azar = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
      const m = e.data.mitad != null ? decideMitad(j, nivel, azar, e.data.mitad) : bolsa ? decideDoble(j, nivel, azar, quiere) : decide(j, nivel, azar, estilo);
      raiz.postMessage({ id, uci: m ? j.uci(m) : '' });
    };
  }
})(typeof self !== 'undefined' ? self : this);
