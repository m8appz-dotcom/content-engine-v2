// Escenas de la interfaz: portada con los dos rivales y vitrina de personajes. Todos de frente y sin girar.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, round } = Math;
  const { E, u01, foco, poli } = FX;
  // Pose tranquila con un gesto propio cada C segundos.
  const vive = (t, T, s, C) => { const z = (T + s * C) % C; return z < Reparto.D_ACTO ? Reparto.acto(t, z) : Reparto.reposo(t, T, s, 1); };
  const HALO = { halo: 'rgb(214,200,255)', anchoHalo: 6 };

  class Portada {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.r = this.r0 = 'K'; this.tc = -9; }
    elige(r, t, quieto) { if (r === this.r) return; this.r0 = this.r; this.r = r; this.tc = quieto ? -9 : t; }
    mide(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.c.width = round(w * dpr); this.c.height = round(h * dpr); }
    lado(b, t) {                                                                      // medio cielo de cada reino
      const { g, w, h } = this, C = Reparto.bando(b), m = b === 'w' ? 1 : -1, R = (w + h) * 1.1, cx = w * (b === 'w' ? 0.24 : 0.76), cy = h * 0.46;
      const gr = g.createLinearGradient(0, 0, 0, h); C.fondo.forEach((q, i) => gr.addColorStop([0, 0.55, 1][i], q)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + t * 0.03 * m; g.moveTo(cx, cy); g.lineTo(cx + cos(a - 0.09) * R, cy + sin(a - 0.09) * R); g.lineTo(cx + cos(a + 0.09) * R, cy + sin(a + 0.09) * R); } g.fill();
    }
    corta(b) {                                                                        // la grieta diagonal que separa los reinos
      const { g, w, h } = this, k = min(70, w * 0.11), x = w / 2; g.beginPath();
      if (b === 'w') { g.moveTo(0, 0); g.lineTo(x + k, 0); g.lineTo(x - k, h); g.lineTo(0, h); } else { g.moveTo(w, 0); g.lineTo(x + k, 0); g.lineTo(x - k, h); g.lineTo(w, h); } g.closePath();
    }
    pinta(t, entra) {
      const { g, w, h, dpr } = this, alta = h > w * 1.05, q = E.saleF(u01(entra, 0, 0.6)), z = this.zona;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // zona: hueco libre entre el título y los botones; los rivales lo llenan de la corona a los pies
      const F = this.fija, alto = F ? F.b - F.a + 26 : alta ? (z ? z.b - z.a : h * 0.42) + 26  : h * 0.7, kf = max(0.1, min(alto / 690, (alta ? w * 0.6 : w * 0.34) / 470)), pie = F ? F.b + 16 : alta ? (z ? z.b + 22 : h * 0.62) : h * 0.95;
      const u = t - this.tc, sale = u < 0.15, listo = Reparto.vista(Reparto.puesta.b, 'b', this.r), rival = sale ? this.r0 : listo ? this.r : 'K', dr = sale ? u / 0.15 : 1 - E.saleF(u01(u, 0.15, 0.5));
      for (const b of ['w', 'b']) {
        const T = b === 'w' ? 'K' : rival, m = b === 'w' ? 1 : -1, f = Reparto.puesta[b]; g.save(); this.corta(b); g.clip(); this.lado(b, t);
        const x = w / 2 - m * (alta ? w * 0.255 : w * 0.31) - m * ((1 - q) + (b === 'b' ? dr : 0)) * w * 0.6;
        g.fillStyle = 'rgba(8,5,24,.4)'; g.beginPath(); g.ellipse(x, pie, 230 * kf, 34 * kf, 0, 0, 7); g.fill();
        const P = this.quieta ? {} : vive(T, t, b === 'w' ? 0.35 : 0.85, 8.5); Reparto.pinta(g, f, b, T, P, Object.assign({ x, y: pie - (P.alto || 0) * 200 * kf, e: kf }, b === 'b' ? HALO : {}));
        g.save(); g.translate(w / 2 - m * w * 0.25, h * 0.45); Reparto.lluvia(g, f, b, t * 0.8, w * 0.28, h * 0.5, 14, 6); g.restore(); g.restore();
      }
      const kk = min(70, w * 0.11), x = w / 2, a = 5; poli(g, [x + kk - a, -2, x + kk + a, -2, x - kk + a, h + 2, x - kk - a, h + 2]); g.fillStyle = '#fff'; g.fill();
      if (this.suelo && !alta) { const ry = h - this.suelo + 70; g.save(); g.translate(w / 2, h); g.scale(min(w * 0.42, 440) / ry, 1); const gr = g.createRadialGradient(0, 0, ry * 0.45, 0, 0, ry * 1.25); gr.addColorStop(0, 'rgba(19,18,46,.96)'); gr.addColorStop(0.55, 'rgba(19,18,46,.86)'); gr.addColorStop(1, 'rgba(19,18,46,0)'); g.fillStyle = gr; g.fillRect(-w * 2, -h, w * 4, h); g.restore(); }
      else if (this.suelo) { const y = this.suelo, gr = g.createLinearGradient(0, y - min(60, h * 0.08), 0, y + 40); gr.addColorStop(0, 'rgba(19,18,46,0)'); gr.addColorStop(0.55, 'rgba(19,18,46,.72)'); gr.addColorStop(1, 'rgba(19,18,46,.96)'); g.fillStyle = gr; g.fillRect(0, y - 200, w, h - y + 200); }
    }
  }

  // Vitrina: un personaje grande, de frente, que respira y hace su gesto; al tocarlo lo repite.
  class Vitrina {
    constructor(c) { this.c = c; this.g = c.getContext('2d'); this.t = 'Q'; this.b = 'w'; this.f = null; this.cambio = 0; this.ini = 0; this.quieta = false; this.antes = null; }
    mide(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.c.width = round(w * dpr); this.c.height = round(h * dpr); }
    // Cambia de personaje: el nuevo entra desde el lado `lado` (1 derecha, -1 izquierda).
    elige(b, t, ahora, f, lado) { if (b === this.b && t === this.t && (f || null) === this.f) return; this.antes = { b: this.b, t: this.t, f: this.f }; this.lado = lado || 1; this.b = b; this.t = t; this.f = f || null; this.cambio = ahora; this.ini = ahora - 1.2; }
    actua(ahora) { this.ini = ahora - 2.4; }
    pinta(t, dt, zona) {
      const { g, w, h, dpr } = this, f = this.f || Reparto.puesta[this.b], B = Reparto.bando(this.b, f), C = B.fondo, z = zona || { x: 0, y: 0, w, h };
      g.setTransform(dpr, 0, 0, dpr, 0, 0); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(0.72, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const cx = z.x + z.w / 2, e = min((z.h - 24) / 760, z.w / 560), y = z.y + z.h - 60 * e - 4;
      g.save(); g.translate(cx, z.y + z.h * 0.46); foco(g, 0, 0, max(z.w, z.h) * 0.42, (w + h) * 1.2, 40, 'rgba(255,255,255,.14)', 3, 0.02); g.restore();
      g.save(); g.translate(cx, z.y + z.h * 0.45); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.font = `400 ${min(z.w * 0.95, z.h * 0.8)}px "Dela Gothic One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DueloKit.COREO[this.t].kanji, 0, 0); g.restore();
      const r = 215 * e; g.fillStyle = 'rgba(5,4,24,.42)'; g.beginPath(); g.ellipse(cx, y, r, r * 0.2, 0, 0, 7); g.fill(); g.lineWidth = max(2, 5 * e); g.strokeStyle = B.luz; g.beginPath(); g.ellipse(cx, y, r * 1.12, r * 0.235, 0, 0, 7); g.stroke();
      if (!this.quieta) { g.save(); g.translate(cx, z.y + z.h / 2); Reparto.lluvia(g, f, this.b, t * 0.8, z.w * 0.5, z.h * 0.5, 14, 6); g.restore(); }
      const k = this.quieta ? 1 : E.saleF(u01(t, this.cambio, this.cambio + 0.34)), pon = (b, ti, fa, dx, alfa) => {
        // gesto a los pocos segundos de entrar y después cada cinco
        const s = t - this.ini - 2.4, n = floor(s / 5), q = s - n * 5, P = this.quieta ? {} : n >= 0 && q < Reparto.D_ACTO ? Reparto.acto(ti, q) : Reparto.reposo(ti, t, 0.3, 1);
        return Reparto.pinta(g, fa, b, ti, P, Object.assign({ x: cx + dx, y: y - (P.alto || 0) * 220 * e, e, alfa }, b === 'b' ? HALO : {}));
      };
      if (!this.quieta) { g.save(); g.translate(cx, y); g.scale(1.35, 1); Reparto.aura(g, f, this.b, t, 0.3, 520 * e, k); g.restore(); }
      if (k < 1 && this.antes) pon(this.antes.b, this.antes.t, this.antes.f || Reparto.puesta[this.antes.b], -this.lado * k * z.w * 0.8, 1 - k);
      pon(this.b, this.t, f, this.lado * (1 - k) * z.w * 0.8 || 0, k);
    }
  }
  window.Portada = Portada; window.Vitrina = Vitrina;
})();
