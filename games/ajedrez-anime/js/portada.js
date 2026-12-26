// Escenas de la interfaz: portada con los dos reyes y vitrina giratoria de personajes.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs, round } = Math;
  const { E, u01, lerp, hash, velocidad, foco, poli } = FX;
  const N = 12;

  // Hornea fotogramas de reposo poco a poco, a la resolución pedida.
  class Horno {
    constructor() { this.m = new Map(); this.cola = []; }
    pide(id, e, f, amp) {
      const v = Trazos.VISTAS[id]; if (!v) return null;
      let h = this.m.get(id);
      if (!h || abs(h.e - e) > e * 0.04) { h = { e, v, t: id[1], w: id.slice(3), fr: [], amp: amp || 2.4 }; this.m.set(id, h); this.haz(h, 0); for (let i = 1; i < N; i++) this.cola.push([h, i]); }
      const k = floor((((f % 1) + 1) % 1) * N); if (h.fr[k]) return h.fr[k];
      for (let d = 1; d < N; d++) { const a = h.fr[(k + d) % N] || h.fr[(k - d + N) % N]; if (a) return a; } return h.fr[0];
    }
    haz(h, i) {
      const [x0, y0, x1, y1] = h.v.caja, m = 34, c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0 + 2 * m) * h.e); c.height = Math.ceil((y1 - y0 + 2 * m) * h.e);
      const g = c.getContext('2d'); g.setTransform(h.e, 0, 0, h.e, (m - x0) * h.e, (m - y0) * h.e); Trazos.pinta(g, h.v, Figura.reposo(h.t, h.w, i / N, h.amp)); h.fr[i] = { c, x: x0 - m, y: y0 - m, w: c.width / h.e, h: c.height / h.e };
    }
    trabaja(ms) { const f = performance.now() + ms; while (this.cola.length && performance.now() < f) { const [h, i] = this.cola.shift(); if (!h.fr[i] && [...this.m.values()].includes(h)) this.haz(h, i); } }
    vacia() { this.m.clear(); this.cola.length = 0; }
  }

  // Pinta con los pies en el origen y el eje del cuerpo en x = 0: malla si hay WebGL; si no, fotograma horneado.
  const pon = (g, f, dx) => { if (f.sx != null) g.drawImage(f.c, f.sx, f.sy, f.w, f.h, f.x0 - 415 + dx, f.y0, f.w / f.e, f.h / f.e); else g.drawImage(f.c, f.x - 415 + dx, f.y - f.pie, f.w, f.h); };
  const cocido = (horno, id, e, f) => { const h = horno.pide(id, e, f, 4.5); return h && Object.assign({ pie: id.endsWith('side') ? Figura.RIG[id[1]].pie : Sprites.PIE[id[1]] }, h); };

  const TALLA = { K: 1150, R: 1235, B: 985, N: 1195 };                                // de los pies a la cabeza, para que las caras queden a la misma altura
  class Portada {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.horno = new Horno(); this.r = this.r0 = 'K'; this.tc = -9; }
    elige(r, t, quieto) { if (r === this.r) return; this.r0 = this.r; this.r = r; this.tc = quieto ? -9 : t; }
    mide(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.c.width = round(w * dpr); this.c.height = round(h * dpr); }
    lado(b, t) {                                                                      // medio cielo de cada reino
      const { g, w, h } = this, cl = b === 'w', m = cl ? 1 : -1, R = (w + h) * 1.1, cx = w * (cl ? 0.24 : 0.76), cy = h * 0.52;
      const gr = g.createLinearGradient(0, 0, 0, h); (cl ? ['#1c3f9e', '#4d86dc', '#c4e2fb'] : ['#12072c', '#43207c', '#2fa79f']).forEach((q, i) => gr.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = cl ? 'rgba(255,255,255,.12)' : 'rgba(120,240,225,.09)'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + t * 0.035 * m; g.moveTo(cx, cy); g.lineTo(cx + cos(a - 0.09) * R, cy + sin(a - 0.09) * R); g.lineTo(cx + cos(a + 0.09) * R, cy + sin(a + 0.09) * R); } g.fill();
    }
    corta(b) {                                                                        // la grieta diagonal que separa los reinos
      const { g, w, h } = this, k = min(70, w * 0.11), x = w / 2; g.beginPath();
      if (b === 'w') { g.moveTo(0, 0); g.lineTo(x + k, 0); g.lineTo(x - k, h); g.lineTo(0, h); } else { g.moveTo(w, 0); g.lineTo(x + k, 0); g.lineTo(x - k, h); g.lineTo(w, h); } g.closePath();
    }
    pinta(t, entra) {
      const { g, w, h, dpr } = this, alta = h > w * 1.05, q = E.saleF(u01(entra, 0, 0.6));
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // zona: hueco libre entre el título y los botones; en vertical los reyes llenan ese hueco de la corona a la cintura
      const z = this.zona, kf = max(0.12, alta ? min(w / 600, (z ? z.b - z.a + 90 : h * 0.4) / 640) : min(h / 1010, w / 1500));
      // relevo del rival: el anterior sale por su lado y entra el nuevo
      const u = t - this.tc, sale = u < 0.15, listo = Trazos.VISTAS['b' + this.r + '.q'], rival = sale ? this.r0 : listo ? this.r : 'K', dr = sale ? u / 0.15 : 1 - E.saleF(u01(u, 0.15, 0.5));
      for (const b of ['w', 'b']) {
        const T = b === 'w' ? 'K' : rival, m = b === 'w' ? 1 : -1, pie = (alta ? (z ? z.a : h * 0.2) + 1150 * kf : h * 0.56 + 660 * kf) + (TALLA[T] - 1150) * kf, fa = t + (b === 'w' ? 0 : 1.6), e = min(1, kf * dpr); g.save(); this.corta(b); g.clip(); this.lado(b, t);
        // Sin giros ni torsiones: respira despacio y se balancea entero, como un bloque, desde los pies.
        const S = Malla.lote([{ b, t: T, th: Malla.angulo(T, 'q'), e, fn: (v) => Figura.sereno(T, v, t, b === 'w' ? 0.1 : 0.45) }], true), f = (S && S[0]) || cocido(this.horno, b + T + '.q', e, 0);
        if (f) { const x = w / 2 - m * (alta ? w * 0.25 : max(w * 0.25, 210 * kf)) - m * ((1 - q) + (b === 'b' ? dr : 0)) * w * 0.6; g.save(); g.translate(x, pie); g.scale(m * kf, kf); g.rotate(0.005 * sin(fa * 0.6)); g.globalAlpha = 0.2; pon(g, f, -50 - 4 * sin(fa * 0.6)); g.globalAlpha = 1; pon(g, f, 0); g.restore(); }
        if (Skins.puesta[b]) { g.save(); g.translate(w / 2 - m * w * 0.25, h * 0.42); Skins.lluvia(g, Skins.puesta[b], t * 0.8, w * 0.28, h * 0.5, 16, 7); g.restore(); }
        g.restore();
      }
      g.save(); this.corta('w'); g.restore(); const kk = min(70, w * 0.11), x = w / 2, a = 5 + 2 * sin(t * 2.2);
      poli(g, [x + kk - a, -2, x + kk + a, -2, x - kk + a, h + 2, x - kk - a, h + 2]); g.fillStyle = '#fff'; g.fill();
      for (let i = 0; i < 26; i++) { const f = (hash(i + 9) + t * (0.03 + 0.05 * hash(i))) % 1, px = hash(i + 2) * w + sin(t + i) * 24, cl = px < w / 2, y = cl ? f * h : h - f * h, r = 3 + 5 * hash(i + 4); g.save(); g.translate(px, y); g.rotate(t + i); g.globalAlpha = min(1, 6 * f, 6 * (1 - f)) * 0.85; g.fillStyle = cl ? (i % 2 ? '#ffffff' : '#ffd0da') : i % 2 ? '#5fe3d8' : '#cda8ff'; g.beginPath(); if (cl) g.ellipse(0, 0, r, r * 0.5, 0, 0, 7); else poli(g, [0, -r, r * 0.5, 0, 0, r, -r * 0.5, 0]); g.fill(); g.restore(); }
      if (this.suelo && !alta) { const ry = h - this.suelo + 70; g.save(); g.translate(w / 2, h); g.scale(min(w * 0.5, 520) / ry, 1); const gr = g.createRadialGradient(0, 0, ry * 0.45, 0, 0, ry * 1.25); gr.addColorStop(0, 'rgba(19,18,46,.96)'); gr.addColorStop(0.55, 'rgba(19,18,46,.86)'); gr.addColorStop(1, 'rgba(19,18,46,0)'); g.fillStyle = gr; g.fillRect(-w * 2, -h, w * 4, h); g.restore(); }
      else if (this.suelo) { const y = this.suelo, gr = g.createLinearGradient(0, y - min(130, h * 0.2), 0, y + 40); gr.addColorStop(0, 'rgba(19,18,46,0)'); gr.addColorStop(0.55, 'rgba(19,18,46,.72)'); gr.addColorStop(1, 'rgba(19,18,46,.96)'); g.fillStyle = gr; g.fillRect(0, y - 200, w, h - y + 200); }
      this.horno.trabaja(7);
    }
  }

  // Vuelta completa. ang: 0..6, una unidad por vista; entre dos vistas el cuerpo gira con volumen (malla.js).
  const VUELTA = [['front', 1], ['q', 1], ['side', 1], ['back', 1], ['side', -1], ['q', -1]];
  class Vitrina {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.horno = new Horno(); this.t = 'Q'; this.b = 'w'; this.ang = 0; this.gir = 0; this.ult = 0; this.auto = true; this.cambio = 0; }
    mide(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.c.width = round(w * dpr); this.c.height = round(h * dpr); }
    elige(b, t, ahora) { if (b === this.b && t === this.t) return; this.b = b; this.t = t; this.ang = 0; this.cambio = ahora; this.horno.vacia(); }
    gira(d) { this.auto = false; this.ang = (((this.ang + d) % 6) + 6) % 6; }
    pinta(t, dt, zona) {
      const { g, w, h, dpr } = this, B = Figura.BANDO[this.b], C = B.fondo, z = zona || { x: 0, y: 0, w, h };
      if (this.auto) this.ang = (this.ang + dt * 0.62) % 6;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(0.72, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const cx = z.x + z.w / 2, e = min((z.h - 16) / 1420, z.w / 760), y = z.y + z.h - 125 * e - 6;
      g.save(); g.translate(cx, z.y + z.h * 0.46); foco(g, 0, 0, max(z.w, z.h) * 0.42, (w + h) * 1.2, 40, 'rgba(255,255,255,.14)', 3, 0.02); g.restore();
      g.save(); g.translate(cx, z.y + z.h * 0.45); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.font = `400 ${min(z.w * 0.95, z.h * 0.8)}px "Dela Gothic One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((Skins.puesta[this.b] ? Skins.REMATE[Skins.puesta[this.b]] : DueloKit.COREO[this.t][0]).kanji, 0, 0); g.restore();
      const r = 330 * e; g.fillStyle = 'rgba(5,4,24,.42)'; g.beginPath(); g.ellipse(cx, y, r, r * 0.2, 0, 0, 7); g.fill(); g.lineWidth = max(2, 7 * e); g.strokeStyle = B.luz; g.beginPath(); g.ellipse(cx, y, r * 1.12, r * 0.235, 0, 0, 7); g.stroke();
      const n = floor(this.ang), fr = this.ang - n, k = E.sale(u01(t, this.cambio, this.cambio + 0.35)), A = (j) => { const [v, m] = VUELTA[j % 6], a = Malla.angulo(this.t, v, m < 0); return a + (a < 0 || j > 5 ? 2 * PI : 0); };
      // se demora en cada vista y pasa rápido de una a otra; al arrastrar, sigue al dedo
      const paso = this.auto ? fr * 0.12 + 0.88 * E.ambos(u01(fr, 0.3, 0.86)) : fr, th = lerp(A(n), A(n + 1), paso); let d = (th - this.ult) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; this.ult = th; this.gir += (max(-1, min(1, d / max(0.004, dt) / 3.6)) - this.gir) * min(1, dt * 11);
      const s = Malla.lote([{ b: this.b, t: this.t, th, e: min(1, e * dpr), tuerce: 0.34 * this.gir, vuela: 0.2 * abs(this.gir), fn: (v) => Figura.vida(this.t, v, t, 0.3, 1.15) }], true); let f = s && s[0], m = 1;
      if (!f) { const j = floor(this.ang + 0.5) % 6; m = VUELTA[j][1]; const id = `${this.b}${this.t}.${VUELTA[j][0]}`; f = cocido(this.horno, Trazos.VISTAS[id] ? id : `${this.b}${this.t}.front`, min(1, e * dpr), t / Figura.PERIODO[this.t]); }
      const aura = (c) => { if (!Skins.puesta[this.b]) return; g.save(); g.translate(cx, y + (1 - k) * 60); g.globalAlpha = k; Skins.aura(g, this.b, this.quieta ? 1.7 : t, 0.3, 900 * e, c); g.restore(); }; aura(0);
      if (f) { g.save(); g.translate(cx, y + (1 - k) * 60); g.globalAlpha = k; g.scale(m * e, e); pon(g, f, 0); g.restore(); } aura(1);
      this.horno.trabaja(7);
    }
  }
  window.Portada = Portada; window.Vitrina = Vitrina;
})();
