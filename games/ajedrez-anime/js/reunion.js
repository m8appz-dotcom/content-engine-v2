// Reunión: varias personas en una sala, con una que manda. Quien manda lleva el estado común (Z) y lo reparte con su presencia;
// si se va, toma el relevo la siguiente con la última copia que vio. Lo usan el 2 contra 2 y los torneos.
(function (raiz) {
  'use strict';
  const Red = typeof module !== 'undefined' && module.exports ? require('./red.js') : raiz.Red, RELEVO = 4000, ahora = () => Date.now();
  class Reunion {
    // o: { sala, codigo, nombre, k, e, crea, Z, h }. Sin `sala` no hay red: la partida es de este dispositivo.
    constructor(o) {
      this.sala = o.sala || ''; this.codigo = o.codigo || ''; this.nombre = Red.limpio(o.nombre, 20); this.k = /^[A-Z2-9]{10}$/.test(o.k || '') ? o.k : Red.llave(); this.e = o.e || ahora();
      this.h = o.h || 0; this.manda = false; this.Z = o.Z || null; this.crea = !!o.crea; this.mio = {}; this.gente = []; this.L = []; this.enlace = true; this.alCambio = null; this.solo = 0; this.vistos = new Map(); this.T = null; this.vivo = true;
    }
    async abre() {
      if (this.crea || !this.sala) { this.manda = true; this.h = this.h || 1; }
      if (this.sala) {
        this.T = await Red.abre(this.sala, this.presencia()); if (!this.T) return false; this.T.alEnlace = (v) => { this.enlace = v; this.solo = 0; this.avisa(); }; this.T.pares((L) => this.llegan(L));
        for (let i = 0, n = (this.T.margen || 1500) / 100; i < n && !this.manda && !this.jefe(); i++) await new Promise((r) => setTimeout(r, 100));
        if (!this.manda && !this.jefe()) { if (!this.Z) { this.cierra(); return false; } this.toma(); }                        // sin nadie al mando solo sigue quien traía una copia
      } else this.llegan([]);
      this.reloj = setInterval(() => this.late(), 200); if (this.reloj.unref) this.reloj.unref(); this.avisa(); return true;
    }
    presencia() { return Object.assign({ v: 1, n: this.nombre, k: this.k, e: this.e }, this.mio, this.manda ? Object.assign({ h: this.h }, this.Z) : this.dejo || { h: 0 }); }
    pon() { if (this.T) this.T.pon(this.presencia()); }
    // Quien manda: el relevo más reciente; si hay dos, quien llegó antes.
    jefe() { let j = null; for (const x of this.L) if (Number.isInteger(x.p.h) && x.p.h > 0 && (!j || this.gana(x.p, j.p))) j = x; return j; }
    gana(a, b) { return a.h !== b.h ? a.h > b.h : a.e !== b.e ? a.e < b.e : a.k < b.k; }
    llegan(L) {
      const V = new Map(); this.L = L.filter((x) => !x.yo && x.p && x.p.v === 1 && typeof x.p.k === 'string' && /^[A-Z2-9]{10}$/.test(x.p.k) && x.p.k !== this.k);
      for (const x of this.L) { V.set(x.p.k, x.p); this.vistos.set(x.p.k, ahora()); } this.gente = [{ k: this.k, n: this.nombre, e: this.e, yo: true, p: this.presencia() }, ...[...V].map(([k, p]) => ({ k, n: Red.limpio(p.n, 20), e: +p.e || 0, yo: false, p }))].sort((a, b) => a.e - b.e || (a.k < b.k ? -1 : 1));
      const j = this.jefe(); if (j && (!this.manda || this.gana(j.p, { h: this.h, e: this.e, k: this.k }))) { const antes = this.manda; this.manda = false; this.h = j.p.h; this.solo = 0; if (antes) { this.dejo = { h: 0 }; for (const k in this.Z) this.dejo[k] = null; } this.adopta(j.p); if (antes) this.pon(); } else if (this.manda) this.atiende();
      this.avisa();
    }
    toma() { const hueco = this.solo ? ahora() - this.solo : 0; this.manda = true; this.h++; this.solo = 0; if (this.relevo) this.relevo(hueco); this.pon(); this.avisa(); }
    late() {
      if (!this.vivo) return; if (this.manda) { this.tic(); return; } if (this.jefe() || !this.enlace || !this.Z) { this.solo = 0; return; } const t = ahora(); if (!this.solo) { this.solo = t; return; }
      const puesto = Math.max(0, this.gente.findIndex((x) => x.yo)); if (t - this.solo > RELEVO + puesto * 1200) this.toma();                 // por turnos, para que no salgan dos a la vez
    }
    // Segundos sin ver a alguien (0 si está).
    fuera(k) { if (k === this.k || this.gente.some((x) => x.k === k)) return 0; if (!this.vistos.has(k)) this.vistos.set(k, ahora()); return (ahora() - this.vistos.get(k)) / 1000; }
    quien(k) { return this.gente.find((x) => x.k === k) || null; }
    avisa() { if (this.alCambio && this.vivo) this.alCambio(this); }
    cierra() { this.vivo = false; this.alCambio = null; clearInterval(this.reloj); if (this.T) this.T.cierra(); }
    copia() { return { codigo: this.codigo, nombre: this.nombre, k: this.k, e: this.e, h: this.h, Z: this.Z }; }
    // Lo que rellena cada juego: adopta(p) lee el estado de quien manda, atiende() mira las peticiones y tic() lleva el tiempo.
    adopta() {} atiende() {} tic() {}
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = Reunion; else raiz.Reunion = Reunion;
})(typeof window !== 'undefined' ? window : globalThis);
