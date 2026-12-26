// Tablero en perspectiva: escenario, casillas, piezas en reposo, movimiento y selección.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, round, abs } = Math;
  const LET = ' PNBRQK';
  const lerp = (a, b, t) => a + (b - a) * t;
  const sale = (t) => 1 - Math.pow(1 - t, 3), ambos = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const ALTO = { P: 0.86, N: 1, B: 0.97, R: 1.02, Q: 1, K: 1.06 };   // tamaño relativo en el tablero

  class Tablero {
    constructor(canvas) {
      this.c = canvas; this.g = canvas.getContext('2d');
      this.piezas = []; this.gira = false; this.sel = -1; this.destinos = []; this.ultima = null; this.jaque = -1; this.cursor = -1; this.sobre = -1;
      this.anim = []; this.fondo = null; this.emblemas = true; this.reducido = false; this.arrastre = null; this.humo = []; this.restos = [];
      this.margen = { a: 60, b: 60, i: 0, d: 0 };
    }

    // ---- Geometría ----
    mide(w, h, dpr) {
      this.w = w; this.h = h; this.dpr = dpr;
      this.c.width = round(w * dpr); this.c.height = round(h * dpr);
      const M = this.margen, aw = w - M.i - M.d, ah = h - M.a - M.b;
      // y total = tablero + cabezas de la última fila; se busca el mayor ancho que cabe
      const incl = aw / ah < 0.9 ? 1 : 0.72;
      let W = min((aw - 8) / 1.115, 1000);
      const sobra = (W0) => ah - (W0 * incl + W0 / 8 * 1.02 + W0 / 8 * 0.42);
      if (sobra(W) < 0) W = (ah) / (incl + 1.02 / 8 + 0.42 / 8);
      this.W = W; this.H = W * incl; this.p = 0.29; this.celda = W / 8;
      this.cx = M.i + aw / 2; this.y1 = M.a + ah - this.celda * 0.4 - max(0, sobra(W)) * 0.42;
      this.y0 = this.y1 - this.H;
      this.k = this.celda * 1.2 / 1100;                                 // px css por px de lámina en primera fila
      Sprites.escala(this.k * dpr * 1.02);
      this.fondo = null; this.losa = null;
    }
    esc(v) { return 1 / (1 + this.p * (8 - v) / 8); }
    pos(u, v) { const s = this.esc(v), f = (8 - v) / 8; return [this.cx + (u - 4) * this.celda * s, this.y1 - this.H * f * (1 + this.p) * s, s]; }
    inversa(x, y) {
      const q = (this.y1 - y) / this.H, f = q / (1 + this.p - q * this.p), v = 8 - f * 8, s = this.esc(v);
      return [(x - this.cx) / (this.celda * s) + 4, v];
    }
    // casilla 0x88 <-> coordenadas de pantalla (columna, fila visibles)
    uv(c) { const f = c & 7, r = c >> 4; return this.gira ? [7 - f, 7 - r] : [f, r]; }
    de(u, v) { return this.gira ? (7 - v) * 16 + (7 - u) : v * 16 + u; }
    casillaEn(x, y) { const [u, v] = this.inversa(x, y); if (u < 0 || v < 0 || u >= 8 || v >= 8 || !(v === v)) return -1; return this.de(floor(u), floor(v)); }
    piezaEn(x, y) {
      for (const p of this.piezas) if (!p.muerta && p.med && Math.hypot(x - p.med[0], y - p.med[1]) < Math.max(p.med[2] * 1.25, 11)) return p;   // el emblema se ve siempre: manda
      let r = null, mejor = -1;
      for (const p of this.piezas) {
        if (p.muerta) continue;
        const [u, v] = this.uv(p.c), [px, py, s] = this.pos(u + 0.5, v + 0.72), k = this.k * s * ALTO[p.t];
        if (abs(x - px) < this.celda * s * 0.33 && y < py + 6 && y > py - k * 1010 && v > mejor) { mejor = v; r = p; }
      }
      return r;
    }

    // ---- Estado ----
    pon(juego) {
      this.piezas = [];
      for (let c = 0; c < 128; c++) if (!(c & 136) && juego.b[c]) this.piezas.push({ c, t: LET[abs(juego.b[c])], b: juego.b[c] > 0 ? 'w' : 'b', f: hash(c) });
      this.anim = []; this.humo = []; this.restos = [];
    }
    vista(b) { return (b === 'w') !== this.gira ? 'back' : 'front'; }
    en(c) { return this.piezas.find((p) => p.c === c && !p.muerta); }

    // Mueve con animación; devuelve la duración en segundos.
    mueve(p, a, ahora, op) {
      op = op || {};
      const [u0, v0] = this.uv(p.c), [u1, v1] = this.uv(a), d = Math.hypot(u1 - u0, v1 - v0);
      const dur = this.reducido ? 0.16 : p.t === 'N' ? 0.5 : min(0.62, 0.24 + d * 0.055);
      const du = u1 - u0, dv = v1 - v0;
      this.anim.push({ p, u0, v0, u1, v1, t0: ahora + (op.retraso || 0), dur, salto: p.t === 'N' ? 0.75 : 0.1, vista: abs(du) > abs(dv) * 0.8 ? 'side' : dv < 0 ? 'back' : 'front', espejo: du < 0 });
      p.c = a; p.anim = this.anim[this.anim.length - 1];
      return dur + (op.retraso || 0);
    }

    // ---- Dibujo ----
    pintaFondo() {
      const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height;
      const g = c.getContext('2d'), w = this.w, h = this.h; g.scale(this.dpr, this.dpr);
      const lejos = this.gira ? 'w' : 'b';                                   // el cielo es del ejército de enfrente
      const cielo = lejos === 'b' ? ['#180d38', '#3b1f6e', '#8a4f9c', '#f0a27c'] : ['#14256e', '#3f6fd0', '#94c6f2', '#fff0d2'];
      const hz = this.y0 + this.celda * 0.1;
      let gr = g.createLinearGradient(0, 0, 0, hz + 20);
      cielo.forEach((q, i) => gr.addColorStop([0, 0.42, 0.78, 1][i], q));
      g.fillStyle = gr; g.fillRect(0, 0, w, hz + 24);
      // astro
      const ax = this.margen.i + (w - this.margen.i - this.margen.d) * (w > h ? 0.9 : 0.74), ay = max(this.margen.a > 40 ? 118 : 46, hz * 0.42), R = min(w, h) * (w > h ? 0.045 : 0.085);
      g.fillStyle = lejos === 'b' ? 'rgba(255,214,190,.16)' : 'rgba(255,255,240,.22)';
      for (const q of [2.1, 1.55, 1.2]) { g.beginPath(); g.arc(ax, ay, R * q, 0, 7); g.fill(); }
      g.fillStyle = lejos === 'b' ? '#ffe3cf' : '#fffbe8'; g.beginPath(); g.arc(ax, ay, R, 0, 7); g.fill();
      // sierras en tres planos
      const sierra = (y, a, n, col, sem) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 30); for (let i = 0; i <= n; i++) { const x = (w * i) / n, k = hash(i * 3.1 + sem); g.lineTo(x, y - a * (i % 2 ? 0.35 + 0.65 * k : 0.25 * k)); } g.lineTo(w, hz + 30); g.fill(); };
      const M = lejos === 'b' ? ['#74448f', '#4b2b74', '#2b1850'] : ['#7fa9dc', '#4f7cc0', '#2d5299'];
      sierra(hz, h * 0.15, 14, M[0], 1); sierra(hz + 6, h * 0.1, 22, M[1], 7);
      // castillo lejano
      const bx = w * 0.2, u = min(min(w, h) * 0.017, hz / 17.5), by = hz + 4;
      g.fillStyle = M[2];
      const torre = (x, a, al) => { g.fillRect(bx + x * u, by - al * u, a * u, al * u + 20); for (let i = 0; i < a; i += 1.6) g.fillRect(bx + (x + i) * u, by - (al + 0.9) * u, 0.9 * u, u); };
      torre(-7, 14, 3.4); torre(-8, 3.4, 6); torre(5, 3.4, 6); torre(-3.4, 6.8, 7); torre(-1.7, 3.4, 11);
      g.beginPath(); g.moveTo(bx - 2.2 * u, by - 11.6 * u); g.lineTo(bx, by - 16 * u); g.lineTo(bx + 2.2 * u, by - 11.6 * u); g.fill();
      sierra(hz + 14, h * 0.035, 40, M[2], 13);
      // explanada de piedra
      gr = g.createLinearGradient(0, hz, 0, h);
      const S = lejos === 'b' ? ['#3a2a5c', '#23204a', '#121433'] : ['#3a5490', '#26305f', '#17142f'];
      S.forEach((q, i) => gr.addColorStop(i / 2, q));
      g.fillStyle = gr; g.fillRect(0, hz + 14, w, h - hz);
      g.strokeStyle = 'rgba(255,255,255,.055)'; g.lineWidth = 1.2;
      for (let i = -14; i <= 22; i += 2) { const a = this.pos(i, -0.5), b = this.pos(i, 11); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      for (let v = 0; v <= 12; v += 2) { const y = this.pos(0, v)[1]; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      this.losas(g);
      this.fondo = c;
    }

    cuad(g, u0, v0, u1, v1) { const a = this.pos(u0, v0), b = this.pos(u1, v0), c = this.pos(u1, v1), d = this.pos(u0, v1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); }

    losas(g) {
      const e = this.celda;
      // sombra, canto y marco
      g.save(); g.translate(0, e * 0.3); this.cuad(g, -0.5, -0.4, 8.5, 8.45); g.fillStyle = 'rgba(6,4,20,.5)'; g.fill(); g.restore();
      const a = this.pos(-0.42, 8.38), b = this.pos(8.42, 8.38), gr = g.createLinearGradient(0, a[1], 0, a[1] + e * 0.24);
      gr.addColorStop(0, '#8b6a3a'); gr.addColorStop(1, '#3e2b1c'); g.fillStyle = gr; g.fillRect(a[0], a[1] - 1, b[0] - a[0], e * 0.24);
      this.cuad(g, -0.42, -0.38, 8.42, 8.38); g.fillStyle = '#c9a565'; g.fill();
      this.cuad(g, -0.34, -0.3, 8.34, 8.3); g.fillStyle = '#232a4d'; g.fill();
      this.cuad(g, -0.06, -0.06, 8.06, 8.06); g.fillStyle = '#c9a565'; g.fill();
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
        const osc = (u + v) & 1;
        this.cuad(g, u, v, u + 1, v + 1);
        const n = hash(u * 7 + v * 13) * 0.5;
        g.fillStyle = osc ? `rgb(${108 + n * 14},${122 + n * 14},${160 + n * 14})` : `rgb(${236 + n * 8},${228 + n * 8},${210 + n * 8})`; g.fill();
        // veta de mármol, una por losa
        const p = this.pos(u + 0.1 + 0.3 * hash(u + v * 9), v + 0.02), q = this.pos(u + 0.5 + 0.4 * hash(u * 5 + v), v + 0.98);
        g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo((p[0] + q[0]) / 2 + (hash(u * 3 + v * 2) - 0.5) * e * 0.5, (p[1] + q[1]) / 2, q[0], q[1]);
        g.strokeStyle = osc ? 'rgba(255,255,255,.10)' : 'rgba(120,100,70,.13)'; g.lineWidth = max(1, e * 0.02); g.stroke();
      }
      // coordenadas en el marco
      g.fillStyle = '#e8d5a6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 8; i++) {
        const f = this.gira ? 7 - i : i, r = this.gira ? i + 1 : 8 - i;
        let p = this.pos(i + 0.5, 8.18); g.font = `700 ${max(9, e * 0.17)}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.fillText('abcdefgh'[f], p[0], p[1]);
        p = this.pos(-0.19, i + 0.5); g.font = `700 ${max(8, e * 0.16 * p[2])}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.fillText(r, p[0], p[1]);
      }
    }

    nubes(g, t) {
      const hz = this.y0, w = this.w, lejos = this.gira ? 'w' : 'b';
      for (let i = 0; i < 5; i++) {
        const v = 3 + hash(i) * 5, L = min(w, 620) * (0.24 + 0.2 * hash(i + 9)), x = ((hash(i + 3) * (w + L) + (this.reducido ? 0 : t * v)) % (w + L * 2)) - L, y = hz * (0.16 + 0.6 * hash(i + 21));
        g.fillStyle = lejos === 'b' ? `rgba(255,190,190,${0.12 + 0.1 * hash(i + 5)})` : `rgba(255,255,255,${0.35 + 0.25 * hash(i + 5)})`;
        g.beginPath();
        for (let j = 0; j < 6; j++) { const r = L * (0.07 + 0.075 * hash(i * 9 + j)); g.moveTo(x + L * j / 6 + r, y); g.arc(x + L * j / 6, y - r * 0.35, r, 0, 7); }
        g.rect(x - L * 0.05, y - L * 0.03, L * 0.95, L * 0.07); g.fill();
      }
    }

    marca(g, c, color, borde) { const [u, v] = this.uv(c); this.cuad(g, u + 0.03, v + 0.03, u + 0.97, v + 0.97); if (color) { g.fillStyle = color; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = max(2, this.celda * 0.05); g.stroke(); } }

    pinta(ahora) {
      const g = this.g, t = ahora, e = this.celda;
      if (!this.fondo) this.pintaFondo();
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.fondo, 0, 0);
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.save(); g.beginPath(); g.rect(0, 0, this.w, this.y0 - e * 0.42 * this.esc(0)); g.clip(); this.nubes(g, t); g.restore();
      // marcas
      if (this.ultima) { this.marca(g, this.ultima[0], 'rgba(240,190,60,.34)'); this.marca(g, this.ultima[1], 'rgba(240,190,60,.52)'); }
      if (this.jaque >= 0) this.marca(g, this.jaque, `rgba(214,38,48,${0.5 + 0.22 * sin(t * 6)})`, '#ff5a4e');
      if (this.sel >= 0) this.marca(g, this.sel, 'rgba(60,220,190,.45)', '#c9fff1');
      if (this.sobre >= 0) this.marca(g, this.sobre, null, 'rgba(255,255,255,.75)');
      if (this.cursor >= 0) this.marca(g, this.cursor, null, '#ffd34d');
      for (const m of this.destinos) {
        const [u, v] = this.uv(m.a);
        if (m.cap) { this.marca(g, m.a, 'rgba(216,44,56,.42)', '#ff8f7d'); }
        else { const [x, y, s] = this.pos(u + 0.5, v + 0.5); g.beginPath(); g.ellipse(x, y, e * s * 0.17, e * s * 0.115, 0, 0, 7); g.fillStyle = 'rgba(18,150,130,.9)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(235,255,250,.9)'; g.stroke(); }
      }
      // piezas de atrás hacia delante
      this.anim = this.anim.filter((a) => { if (t >= a.t0 + a.dur) { if (a.p.anim === a) a.p.anim = null; if (!this.reducido) this.polvo(a.u1 + 0.5, a.v1 + 0.72, t, a.p.t === 'N' || a.p.t === 'R' ? 1.3 : 0.7); return false; } return true; });
      const L = this.piezas.filter((p) => !p.muerta).map((p) => {
        let [u, v] = this.uv(p.c), alto = 0, vista = this.vista(p.b), esp = false;
        const a = p.anim;
        if (a) { const q = Figura.lim((t - a.t0) / a.dur, 0, 1), w = ambos(q); u = lerp(a.u0, a.u1, w); v = lerp(a.v0, a.v1, w); alto = sin(PI * q) * a.salto; if (q > 0 && q < 1) { vista = a.vista; esp = a.espejo; } }
        if (this.arrastre && this.arrastre.p === p) { const [iu, iv] = this.inversa(this.arrastre.x, this.arrastre.y); u = Figura.lim(iu - 0.5, -0.4, 7.4); v = Figura.lim(iv - 0.5, -0.4, 7.4); alto = 0.16; }
        return { p, u, v, alto, vista, esp };
      }).sort((a, b) => a.v - b.v || a.u - b.u);
      for (const q of L) {
        const { p } = q, [x, y, s] = this.pos(q.u + 0.5, q.v + 0.72), sel = this.sel === p.c, r = e * s;
        g.beginPath(); g.ellipse(x, y, r * 0.36 * (1 - q.alto * 0.3), r * 0.2 * (1 - q.alto * 0.3), 0, 0, 7); g.fillStyle = 'rgba(16,10,34,.42)'; g.fill();
        g.beginPath(); g.ellipse(x, y, r * 0.35, r * 0.19, 0, 0, 7); g.lineWidth = max(1.5, r * 0.035); g.strokeStyle = p.b === 'w' ? 'rgba(74,116,240,.95)' : 'rgba(70,214,198,.95)'; g.stroke();
        let vista = q.vista;
        if (sel && !p.anim && vista === 'back' && Trazos.VISTAS[p.b + p.t + '.q']) vista = 'q';    // al elegirla mira a cámara
        let sp = Sprites.pide(p.b, p.t, vista);
        if (!sp) { q.esp = false; sp = Sprites.pide(p.b, p.t, this.vista(p.b)); }
        if (!sp) continue;
        const salto = sel && !this.reducido ? abs(sin(t * 4)) * 0.05 : 0;
        Sprites.dibuja(g, sp, this.reducido ? 0 : t / Figura.PERIODO[p.t] + p.f, x, y - (q.alto + salto) * r + r * 0.05, this.k * s * ALTO[p.t], q.esp);
        p.med = q.m = [x + r * 0.27, y + r * 0.1 - q.alto * r, r * 0.145];
      }
      // los emblemas van encima de todo: el tipo de pieza se lee aunque otra la tape
      if (this.emblemas) for (const q of L) if (q.m) Emblemas.medalla(g, q.p.t, q.p.b, q.m[0], q.m[1], q.m[2]);
      this.humo = this.humo.filter((h) => t < h.t0 + 0.5);
      for (const h of this.humo) for (let i = 0; i < 7; i++) {
        const q = (t - h.t0) / 0.5, a = PI * (i / 6), [x, y, s] = this.pos(h.u, h.v), d = e * s * (0.15 + 0.38 * sale(q)) * h.k;
        g.beginPath(); g.arc(x + cos(a) * d, y - sin(a) * d * 0.28, e * s * 0.07 * h.k * (1 - q), 0, 7); g.fillStyle = 'rgba(240,232,220,.75)'; g.fill();
      }
      this.pintaRestos(g, t);
      Sprites.trabaja(this.ocupado ? 0 : 7);
    }
    polvo(u, v, t, k) { this.humo.push({ u, v, t0: t, k }); }
    // Cristales de la pieza caída y destello de coronación, sobre la casilla.
    estalla(c, b, t) { const [u, v] = this.uv(c); this.restos.push({ u: u + 0.5, v: v + 0.55, b, t0: t, s: (c * 7) % 31 }); }
    brilla(c, t) { const [u, v] = this.uv(c); this.restos.push({ u: u + 0.5, v: v + 0.55, luz: true, t0: t }); }
    pintaRestos(g, t) {
      this.restos = this.restos.filter((h) => t < h.t0 + 1);
      for (const h of this.restos) {
        const [x, y, s] = this.pos(h.u, h.v), r = this.celda * s, q = t - h.t0;
        if (h.luz) { FX.onda(g, x, y, r * 1.2, q / 0.6, '#fff', r * 0.12, 0.45); FX.estrella(g, x, y - r * 0.7, r * 1.1 * Math.max(0, 1 - q), 4, '#fff', q * 2, 0.12, 1); continue; }
        g.save(); g.translate(x, y - r * 0.45); g.scale(r / 330, r / 330); FX.esquirlas(g, 0, 0, q, this.reducido ? 8 : 20, 620, DueloKit.CRISTAL[h.b], h.s, null, 26); g.restore();
        FX.onda(g, x, y, r * 0.9, q / 0.45, 'rgba(255,255,255,.9)', r * 0.08, 0.4);
      }
    }
  }

  // ---- Coronas y emblemas para la interfaz ----
  window.Tablero = Tablero;
})();
