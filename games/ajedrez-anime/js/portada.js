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

  // Figura que respira sin saltos: malla si hay WebGL; si no, fotogramas horneados.
  function vive(horno, id, e, f, amp, viento) { return Malla.figura(id, e, Figura.reposo(id[1], id.slice(3), f, amp, viento)) || horno.pide(id, e, f, amp); }
  const pon = (g, f, x, y) => { if (f.sw) g.drawImage(f.c, f.sx, f.sy, f.sw, f.sh, x, y, f.w, f.h); else g.drawImage(f.c, x, y, f.w, f.h); };

  class Portada {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.horno = new Horno(); }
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
      const k = alta ? min(w / 560, h / 1500) : min(h / 1010, w / 1500), kf = max(0.12, k);
      for (const b of ['w', 'b']) {
        const m = b === 'w' ? 1 : -1; g.save(); this.corta(b); g.clip(); this.lado(b, t);
        const v = b + 'K.q', fa = t / 3.4 + (b === 'w' ? 0 : 0.4), f = vive(this.horno, Trazos.VISTAS[v] ? v : b + 'K.side', min(1, kf * dpr), fa, 4, 7), bal = sin(fa * PI + (b === 'w' ? 0 : 1.3));
        if (f) { const x = w / 2 - m * (alta ? w * 0.235 : max(w * 0.27, 210 * kf)) - m * (1 - q) * w * 0.6, y = alta ? h * 0.18 - 60 * kf : h * 0.5 - 520 * kf + h * 0.06;
          g.save(); g.translate(x, y + 1160 * kf); g.rotate(bal * 0.011); g.translate(0, -1160 * kf); g.scale(m * kf, kf); g.globalAlpha = 0.28; pon(g, f, f.x - 415 - 46 - bal * 9, f.y + 14); g.globalAlpha = 1; pon(g, f, f.x - 415, f.y); g.restore(); }
        g.restore();
      }
      g.save(); this.corta('w'); g.restore(); const kk = min(70, w * 0.11), x = w / 2, a = 5 + 2 * sin(t * 2.2);
      poli(g, [x + kk - a, -2, x + kk + a, -2, x - kk + a, h + 2, x - kk - a, h + 2]); g.fillStyle = '#fff'; g.fill();
      for (let i = 0; i < 26; i++) { const f = (hash(i + 9) + t * (0.03 + 0.05 * hash(i))) % 1, px = hash(i + 2) * w + sin(t + i) * 24, cl = px < w / 2, y = cl ? f * h : h - f * h, r = 3 + 5 * hash(i + 4); g.save(); g.translate(px, y); g.rotate(t + i); g.globalAlpha = min(1, 6 * f, 6 * (1 - f)) * 0.85; g.fillStyle = cl ? (i % 2 ? '#ffffff' : '#ffd0da') : i % 2 ? '#5fe3d8' : '#cda8ff'; g.beginPath(); if (cl) g.ellipse(0, 0, r, r * 0.5, 0, 0, 7); else poli(g, [0, -r, r * 0.5, 0, 0, r, -r * 0.5, 0]); g.fill(); g.restore(); }
      this.horno.trabaja(7);
    }
  }

  // Vuelta completa con las vistas dibujadas; los perfiles que faltan se reflejan.
  const VUELTA = [['front', 1], ['q', 1], ['side', 1], ['back', 1], ['side', -1], ['q', -1]];
  class Vitrina {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.horno = new Horno(); this.t = 'Q'; this.b = 'w'; this.ang = 0; this.auto = true; this.cambio = 0; }
    mide(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.c.width = round(w * dpr); this.c.height = round(h * dpr); }
    elige(b, t, ahora) { if (b === this.b && t === this.t) return; this.b = b; this.t = t; this.ang = 0; this.cambio = ahora; this.horno.vacia(); }
    gira(d) { this.auto = false; this.ang = (((this.ang + d) % 6) + 6) % 6; }
    pinta(t, dt, zona) {
      const { g, w, h, dpr } = this, B = Figura.BANDO[this.b], C = B.fondo, z = zona || { x: 0, y: 0, w, h };
      if (this.auto) this.ang = (this.ang + dt * 0.75) % 6;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(0.72, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const cx = z.x + z.w / 2, e = min((z.h - 16) / 1420, z.w / 760), y = z.y + z.h - 125 * e - 6;
      g.save(); g.translate(cx, z.y + z.h * 0.46); foco(g, 0, 0, max(z.w, z.h) * 0.42, (w + h) * 1.2, 40, 'rgba(255,255,255,.14)', 3, 0.02); g.restore();
      g.save(); g.translate(cx, z.y + z.h * 0.45); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.font = `400 ${min(z.w * 0.95, z.h * 0.8)}px "Dela Gothic One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DueloKit.COREO[this.t][0].kanji, 0, 0); g.restore();
      const pi = Sprites.PIE[this.t], r = 330 * e; g.fillStyle = 'rgba(5,4,24,.42)'; g.beginPath(); g.ellipse(cx, y, r, r * 0.2, 0, 0, 7); g.fill(); g.lineWidth = max(2, 7 * e); g.strokeStyle = B.luz; g.beginPath(); g.ellipse(cx, y, r * 1.12, r * 0.235, 0, 0, 7); g.stroke();
      const i = floor(this.ang + 0.5) % 6, fr = this.ang + 0.5 - floor(this.ang + 0.5), [v, m] = VUELTA[i], sq = min(1, min(fr, 1 - fr) / 0.13), k = E.sale(u01(t, this.cambio, this.cambio + 0.35));
      let id = `${this.b}${this.t}.${v}`; if (!Trazos.VISTAS[id]) id = `${this.b}${this.t}.front`; const fa = t / Figura.PERIODO[this.t], f = vive(this.horno, id, min(1, e * dpr), fa, 4.5, 8);
      if (f) { g.save(); g.translate(cx, y + (1 - k) * 60); g.globalAlpha = k; g.rotate(0.012 * sin(fa * PI)); g.scale(m * e * lerp(0.12, 1, E.sale(sq)) * (1 - 0.006 * sin(fa * PI * 2)), e * (1 + 0.01 * sin(fa * PI * 2))); pon(g, f, f.x - 415, f.y - pi); g.restore(); }
      this.horno.trabaja(7);
    }
  }
  window.Portada = Portada; window.Vitrina = Vitrina;
})();
