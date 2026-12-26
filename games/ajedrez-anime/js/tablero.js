// Tablero en perspectiva: escenario, casillas, piezas en reposo, movimiento y selección.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, round, abs } = Math;
  const LET = ' PNBRQK';
  const lerp = (a, b, t) => a + (b - a) * t;
  const sale = (t) => 1 - Math.pow(1 - t, 3), ambos = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const { lim } = Figura, suelo = (x) => x - floor(x);
  const PESO = { P: 0.85, N: 1.25, B: 0.95, R: 1.35, Q: 0.95, K: 1.1 };
  // Carrera de cada personaje vista de lado: inclinación del torso, ángulo del arma y energía.
  const CARRERA = { P: [0.34, -0.3, 1], B: [0.26, -0.95, 0.85], R: [0.24, 1.3, 0.8], Q: [0.3, -0.8, 0.95], K: [0.18, 0.95, 0.75] };
  const ALTO = { P: 0.86, N: 1, B: 0.97, R: 1.02, Q: 1, K: 1.06 };   // tamaño relativo en el tablero

  class Tablero {
    constructor(canvas) {
      this.c = canvas; this.g = canvas.getContext('2d');
      this.piezas = []; this.gira = false; this.sel = -1; this.destinos = []; this.ultima = null; this.jaque = -1; this.cursor = -1; this.sobre = -1;
      this.anim = []; this.fondo = null; this.emblemas = true; this.reducido = false; this.arrastre = null; this.humo = []; this.restos = []; this.turno = null; this.animo = { w: 0, b: 0 }; this.antes = 0;
      this.margen = { a: 60, b: 60, i: 0, d: 0 };
      this.vistaT = 'auto'; this.arriba = false; this.escena = 'reino'; this.fase = 0; this.flecha = null; this.cambio = null; this.tema = 'marmol'; this.vidaT = { w: 0, b: 0 };
      this.zoom = { k: 1, x: 0, y: 0 }; this.nitida = null; this.quietoZ = 0; this.viaje = null;   // zoom: pantalla = base · k + (x, y)
    }

    // ---- Geometría ----
    mide(w, h, dpr) {
      this.w = w; this.h = h; this.dpr = dpr;
      this.c.width = round(w * dpr); this.c.height = round(h * dpr);
      const M = this.margen, aw = w - M.i - M.d, ah = h - M.a - M.b;
      // y total = tablero + cabezas de la última fila; se busca el mayor ancho que cabe
      // Vista desde arriba: casillas cuadradas a todo el ancho, para acertar con el dedo. En automático, solo en pantallas estrechas.
      const N = (this.arriba = this.vistaT === 'arriba' || (this.vistaT !== 'perspectiva' && aw < 560 && aw / ah < 1.1)), cab = N ? 0.26 : 1.02;
      const incl = N ? 1 : aw / ah < 0.9 ? 1 : 0.72;
      let W = min(N ? aw - (aw < 560 ? 0 : 60) : (aw - 8) / 1.115, 1000);
      const sobra = (W0) => ah - (W0 * incl + W0 / 8 * cab + W0 / 8 * 0.42);
      if (sobra(W) < 0) W = (ah) / (incl + cab / 8 + 0.42 / 8);
      this.W = W; this.H = W * incl; this.p = N ? 0 : 0.29; this.celda = W / 8; this.pie = N ? 0.88 : 0.72;
      this.cx = M.i + aw / 2; this.y1 = M.a + ah - this.celda * 0.4 - max(0, sobra(W)) * 0.42;
      this.y0 = this.y1 - this.H;
      this.k = this.celda * (N ? 1.1 : 1.2) / 1100;                     // px css por px de lámina en primera fila
      this.viaje = null; this.acerca(this.zoom.k, this.zoom.x, this.zoom.y); Sprites.escala(this.k * this.zoom.k * dpr * 1.02);
      this.fondo = null; this.losa = null;
    }
    // ---- Zoom con los dedos ----
    acerca(k, x, y) { const Z = this.zoom; Z.k = lim(k, 1, 3); if (Z.k < 1.02) Z.k = 1; Z.x = lim(x, this.w * (1 - Z.k), 0); Z.y = lim(y, this.h * (1 - Z.k), 0); this.nitida = null; this.quietoZ = 0; }
    base(x, y) { const Z = this.zoom; return [(x - Z.x) / Z.k, (y - Z.y) / Z.k]; }
    // Zoom k dejando el punto base (bx, by) en (x, y) de la pantalla; con ahora, llega con un movimiento suave.
    enfoca(k, bx, by, x, y, ahora) { k = lim(k, 1, 3); const a = [k, x - bx * k, y - by * k]; if (ahora == null || this.reducido) { this.viaje = null; this.acerca(...a); } else { a[1] = lim(a[1], this.w * (1 - k), 0); a[2] = lim(a[2], this.h * (1 - k), 0); this.viaje = { de: [this.zoom.k, this.zoom.x, this.zoom.y], a, t: ahora }; } }
    // Con el tablero acercado, sigue la jugada si alguna de sus casillas queda fuera de la vista.
    sigueA(L, ahora) {
      const Z = this.zoom, M = this.margen; if (Z.k === 1) return; const P = L.map((c) => { const [u, v] = this.uv(c); return this.pos(u + 0.5, v + 0.5); }), e = this.celda * 0.5 * Z.k;
      if (P.every(([x, y]) => { x = x * Z.k + Z.x; y = y * Z.k + Z.y; return x > M.i + e && x < this.w - M.d - e && y > M.a + e && y < this.h - M.b - e; })) return;
      const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), an = max(...X) - min(...X) + this.celda * 1.4, al = max(...Y) - min(...Y) + this.celda * 1.8, aw = this.w - M.i - M.d, ah = this.h - M.a - M.b;
      this.enfoca(min(Z.k, aw / an, ah / al), (max(...X) + min(...X)) / 2, (max(...Y) + min(...Y)) / 2, M.i + aw / 2, M.a + ah / 2, ahora);
    }
    lamina(g, c) { const Z = this.zoom, d = this.dpr; g.setTransform(Z.k, 0, 0, Z.k, Z.x * d, Z.y * d); g.drawImage(c, 0, 0); }
    esc(v) { return 1 / (1 + this.p * (8 - v) / 8); }
    pos(u, v) { const s = this.esc(v), f = (8 - v) / 8; return [this.cx + (u - 4) * this.celda * s, this.y1 - this.H * f * (1 + this.p) * s, s]; }
    inversa(x, y) {
      const q = (this.y1 - y) / this.H, f = q / (1 + this.p - q * this.p), v = 8 - f * 8, s = this.esc(v);
      return [(x - this.cx) / (this.celda * s) + 4, v];
    }
    // casilla 0x88 <-> coordenadas de pantalla (columna, fila visibles)
    uv(c) { const f = c & 7, r = c >> 4; return this.gira ? [7 - f, 7 - r] : [f, r]; }
    de(u, v) { return this.gira ? (7 - v) * 16 + (7 - u) : v * 16 + u; }
    casillaEn(x, y) { const [u, v] = this.inversa(...this.base(x, y)); if (u < 0 || v < 0 || u >= 8 || v >= 8 || !(v === v)) return -1; return this.de(floor(u), floor(v)); }
    piezaEn(x, y) {
      if (this.arriba) { const c = this.casillaEn(x, y); return c < 0 ? null : this.en(c) || null; }
      [x, y] = this.base(x, y);
      for (const p of this.piezas) if (!p.muerta && p.med && Math.hypot(x - p.med[0], y - p.med[1]) < Math.max(p.med[2] * 1.25, 11)) return p;   // el emblema se ve siempre: manda
      let r = null, mejor = -1;
      for (const p of this.piezas) {
        if (p.muerta) continue;
        const [u, v] = this.uv(p.c), [px, py, s] = this.pos(u + 0.5, v + this.pie), k = this.k * s * ALTO[p.t];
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

    // Mueve con animación: toma impulso, corre (o salta) y aterriza. Devuelve los segundos hasta que pisa la casilla.
    // op.asalto: solo se lanza hacia la víctima; el duelo sigue desde ahí.
    mueve(p, a, ahora, op) {
      op = op || {};
      const [u0, v0] = this.uv(p.c); let [u1, v1] = this.uv(a); const du = u1 - u0, dv = v1 - v0, d = Math.hypot(du, dv), quieto = this.reducido, caballo = p.t === 'N';
      if (op.asalto) { u1 = u0 + du * 0.66; v1 = v0 + dv * 0.66; }
      const pre = quieto ? 0 : op.asalto ? 0.12 : 0.15, dur = quieto ? 0.16 : op.asalto ? 0.17 : caballo ? 0.48 : min(0.82, 0.21 + d * 0.085), lado = !quieto && abs(du) > abs(dv) * 0.4;
      p.anim = { p, u0, v0, u1, v1, t0: ahora + (op.retraso || 0), pre, dur, d: op.asalto ? d * 0.66 : d, salto: caballo ? 0.8 : d < 1.2 ? 0.15 : 0.05, lado, vista: lado ? 'side' : dv < 0 ? 'back' : 'front', dir: Math.sign(du), espejo: du < 0, queda: !!op.asalto, paso: 0 };
      this.anim.push(p.anim); p.c = a; p.cae = null;
      return pre + dur + (op.retraso || 0);
    }
    // Aterrizaje: se aplasta, rebota y levanta polvo; los de alrededor lo notan.
    pisa(p, t, k) {
      const [u, v] = this.uv(p.c); p.anim = null; this.anim = this.anim.filter((a) => a.p !== p); if (this.reducido) return;
      k = (k || 1) * PESO[p.t]; p.cae = { t, k }; if (Skins.puesta[p.b]) p.halo = { t, x: u, y: v }; this.polvo(u + 0.5, v + this.pie, t, 0.5 + 0.6 * k);
      if (k > 0.9) for (const o of this.piezas) { if (o === p || o.muerta || o.anim) continue; const [x, y] = this.uv(o.c), d = Math.hypot(x - u, y - v); if (d < 2.4) o.brinco = { t: t + d * 0.05, k: k * (1 - d / 2.7) }; }
    }

    // ---- Dibujo ----
    pintaFondo(zoom) {
      const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height;
      const g = c.getContext('2d'), w = this.w, h = this.h, Z = this.zoom; g.scale(this.dpr, this.dpr); if (zoom) { g.translate(Z.x, Z.y); g.scale(Z.k, Z.k); } else this.nitida = null;
      const lejos = this.gira ? 'w' : 'b';                                   // el cielo es del ejército de enfrente
      const hz = this.y0 + this.celda * 0.1, M = this.margen;
      Escenas.pinta(g, { w, h, hz, lejos, escena: this.escena, fase: this.fase, ax: M.i + (w - M.i - M.d) * (w > h ? 0.9 : 0.74), ay: max(M.a > 40 ? 118 : 46, hz * 0.3), R: min(w, h) * (w > h ? 0.045 : 0.085) });
      g.strokeStyle = 'rgba(255,255,255,.055)'; g.lineWidth = 1.2;
      for (let i = -14; i <= 22; i += 2) { const a = this.pos(i, -0.5), b = this.pos(i, 11); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      for (let v = 0; v <= 12; v += 2) { const y = this.pos(0, v)[1]; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      this.losas(g);
      if (zoom) this.nitida = c; else this.fondo = c;
    }

    cuad(g, u0, v0, u1, v1) { const a = this.pos(u0, v0), b = this.pos(u1, v0), c = this.pos(u1, v1), d = this.pos(u0, v1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); }

    losas(g) {
      const e = this.celda, T = Temas.tema(this.tema);
      // sombra, canto y marco
      g.save(); g.translate(0, e * 0.3); this.cuad(g, -0.5, -0.4, 8.5, 8.45); g.fillStyle = 'rgba(6,4,20,.5)'; g.fill(); g.restore();
      const a = this.pos(-0.42, 8.38), b = this.pos(8.42, 8.38), gr = g.createLinearGradient(0, a[1], 0, a[1] + e * 0.24);
      gr.addColorStop(0, T.canto[0]); gr.addColorStop(1, T.canto[1]); g.fillStyle = gr; g.fillRect(a[0], a[1] - 1, b[0] - a[0], e * 0.24);
      this.cuad(g, -0.42, -0.38, 8.42, 8.38); g.fillStyle = T.marco; g.fill();
      this.cuad(g, -0.34, -0.3, 8.34, 8.3); g.fillStyle = T.banda; g.fill();
      this.cuad(g, -0.06, -0.06, 8.06, 8.06); g.fillStyle = T.marco; g.fill();
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) Temas.losa(g, T, () => this.cuad(g, u, v, u + 1, v + 1), (a, b) => this.pos(u + a, v + b), (u + v) & 1, u * 7 + v * 13 + 3, e * this.esc(v));
      // coordenadas en el marco
      g.fillStyle = T.letra; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 8; i++) {
        const f = this.gira ? 7 - i : i, r = this.gira ? i + 1 : 8 - i;
        if (this.arriba) {
          g.font = `900 ${max(9, e * 0.2)}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.textAlign = 'left';
          let q = this.pos(i, 7); g.fillStyle = (i + 7) & 1 ? T.claro : T.oscuro; g.fillText('abcdefgh'[f], q[0] + e * 0.06, q[1] + e * 0.87);
          q = this.pos(0, i); g.fillStyle = i & 1 ? T.claro : T.oscuro; g.fillText(r, q[0] + e * 0.06, q[1] + e * 0.15); continue;
        }
        let p = this.pos(i + 0.5, 8.18); g.font = `700 ${max(9, e * 0.17)}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.fillText('abcdefgh'[f], p[0], p[1]);
        p = this.pos(-0.19, i + 0.5); g.font = `700 ${max(8, e * 0.16 * p[2])}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.fillText(r, p[0], p[1]);
      }
    }

    // Cambio de mapa al deslizar: el nuevo entra con un corte en diagonal desde el lado del gesto.
    ponMapa(n, esc, fase, ahora, dir) { const c = this.fondo; this.cambio = c && !this.reducido ? { c, t: ahora, dir } : null; this.tema = n; this.escena = esc; this.fase = fase; this.fondo = null; }
    ponTema(n, ahora) { if (n === this.tema) return; if (this.fondo && ahora != null) this.cambio = { c: this.fondo, t: ahora }; this.tema = n; this.fondo = null; }
    // Cambia de escenario o de fase con un fundido.
    ponEscena(n, f, ahora) { if (n === this.escena && f === this.fase) return; if (this.fondo && ahora != null) this.cambio = { c: this.fondo, t: ahora }; this.escena = n; this.fase = f; this.fondo = null; }

    // Flecha de una casilla a otra (pistas y repaso), con sus colores.
    pintaFlecha(g, t) {
      const F = this.flecha; if (!F) return; const a = this.uv(F[0]), b = this.uv(F[1]), p = this.pos(a[0] + 0.5, a[1] + 0.5), q = this.pos(b[0] + 0.5, b[1] + 0.5), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, e = this.celda * q[2], w = e * 0.1, c = e * 0.34, la = this.reducido ? 0 : sin(t * 4) * e * 0.03;
      const L = d - e * 0.05 + la, P = [[e * 0.12, -w], [L - c, -w], [L - c, -w * 2.6], [L, 0], [L - c, w * 2.6], [L - c, w], [e * 0.12, w]]; g.beginPath(); for (const [x, y] of P) g.lineTo(p[0] + ux * x - uy * y, p[1] + uy * x + ux * y); g.closePath(); g.lineJoin = 'round'; g.globalAlpha = 0.9; g.lineWidth = max(3, e * 0.09); g.strokeStyle = '#13122e'; g.stroke(); g.fillStyle = F[2] || '#3fe0bd'; g.fill(); g.globalAlpha = 1;
    }

    marca(g, c, color, borde) { const [u, v] = this.uv(c); this.cuad(g, u + 0.03, v + 0.03, u + 0.97, v + 0.97); if (color) { g.fillStyle = color; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = max(2, this.celda * 0.05); g.stroke(); } }

    pinta(ahora) {
      const g = this.g, t = ahora, e = this.celda;
      const V = this.viaje; if (V) { const n = lim((t - V.t) / 0.32, 0, 1), q = sale(n); this.acerca(...V.a.map((z, i) => lerp(V.de[i], z, q))); if (n >= 1) this.viaje = null; }
      if (!this.fondo) this.pintaFondo();
      // al acercar se estira la lámina; cuando el gesto para, tablero y figuras se redibujan nítidos
      const Z = this.zoom; if (!this.quietoZ) this.quietoZ = t; if (!this.viaje && !this.cambio && t - this.quietoZ > 0.16) { if (Z.k > 1 && !this.nitida) this.pintaFondo(true); Sprites.escala(this.k * Z.k * this.dpr * 1.02); }
      if (Z.k > 1 && this.nitida && !this.cambio) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.nitida, 0, 0); } else this.lamina(g, this.fondo);
      if (this.cambio) { const dir = this.cambio.dir, k = (t - this.cambio.t) / (dir ? 0.5 : 1.6); if (k >= 1 || k < 0 || this.cambio.c.width !== this.c.width || this.cambio.c.height !== this.c.height) this.cambio = null; else if (dir) {
        const s = this.h * 0.18, X = this.w + s * 2, x = dir > 0 ? this.w + s - X * sale(k) : -s + X * sale(k), L = dir > 0 ? 0 : this.w, w = 7 * dir; g.save(); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        g.beginPath(); g.moveTo(L, 0); g.lineTo(x + s, 0); g.lineTo(x - s, this.h); g.lineTo(L, this.h); g.clip(); this.lamina(g, this.cambio.c); g.restore();
        g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + s, 0); g.lineTo(x + s + w, 0); g.lineTo(x - s + w, this.h); g.lineTo(x - s, this.h); g.fill();
      } else { g.globalAlpha = 1 - ambos(k); this.lamina(g, this.cambio.c); g.globalAlpha = 1; } }
      g.setTransform(this.dpr * Z.k, 0, 0, this.dpr * Z.k, Z.x * this.dpr, Z.y * this.dpr);
      g.save(); g.beginPath(); g.rect(0, 0, this.w, this.y0 - e * 0.42 * this.esc(0)); g.clip(); Escenas.ambiente(g, { w: this.w, hz: this.y0, lejos: this.gira ? 'w' : 'b', escena: this.escena, fase: this.fase, quieto: this.reducido }, t); g.restore();
      // marcas
      if (this.ultima) { this.marca(g, this.ultima[0], 'rgba(240,190,60,.34)'); this.marca(g, this.ultima[1], 'rgba(240,190,60,.52)'); }
      if (this.jaque >= 0) this.marca(g, this.jaque, `rgba(214,38,48,${0.5 + 0.22 * sin(t * 6)})`, '#ff5a4e');
      if (this.sel >= 0) this.marca(g, this.sel, 'rgba(60,220,190,.45)', '#c9fff1');
      if (this.sobre >= 0) this.marca(g, this.sobre, null, 'rgba(255,255,255,.75)');
      if (this.cursor >= 0) this.marca(g, this.cursor, null, '#ffd34d');
      for (const m of this.destinos) {
        const [u, v] = this.uv(m.a);
        if (m.cap) { this.marca(g, m.a, 'rgba(216,44,56,.42)', '#ff8f7d'); }
        else { const [x, y, s] = this.pos(u + 0.5, v + 0.5); g.beginPath(); g.ellipse(x, y, e * s * 0.17, e * s * (this.arriba ? 0.17 : 0.115), 0, 0, 7); g.fillStyle = 'rgba(18,150,130,.9)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(235,255,250,.9)'; g.stroke(); }
      }
      // piezas de atrás hacia delante
      for (const a of this.anim.slice()) if (t >= a.t0 + a.pre + a.dur && !a.queda) { if (a.p.anim === a) this.pisa(a.p, t, a.p.t === 'N' ? 1.15 : 0.85); else this.anim = this.anim.filter((x) => x !== a); }
      const dt = min(0.05, max(0.001, t - this.antes)); this.antes = t; this.balancea(dt);
      // solo se mueve el ejército al que le toca: el otro se queda quieto, y así se ve de quién es el turno
      for (const b of 'wb') { const v = this.turno === b && !this.reducido ? 1 : 0; this.animo[b] += (v - this.animo[b]) * min(1, dt * 5); if (abs(v - this.animo[b]) < 0.004) this.animo[b] = v; this.vidaT[b] += dt * this.animo[b]; }
      const L = this.piezas.filter((p) => !p.muerta).map((p) => this.gesto(p, t)).sort((a, b) => a.v - b.v || a.u - b.u);
      this.lote(L, t); this.nubecillas(g, t, true);
      for (const q of L) {
        const { p } = q, [x, y, s] = this.pos(q.u + 0.5, q.v + this.pie), r = e * s, aire = lim(q.alto, 0, 1);
        g.beginPath(); g.ellipse(x, y, r * 0.36 * (1 - aire * 0.35), r * 0.2 * (1 - aire * 0.35), 0, 0, 7); g.fillStyle = `rgba(16,10,34,${0.42 - aire * 0.14})`; g.fill();
        g.beginPath(); g.ellipse(x, y, r * 0.35, r * 0.19, 0, 0, 7); g.lineWidth = max(1.5, r * 0.035); g.strokeStyle = p.b === 'w' ? 'rgba(74,116,240,.95)' : 'rgba(70,214,198,.95)'; g.stroke();
        const viste = Skins.puesta[p.b], ra = r * (p.t === 'P' ? 0.86 : 1), ya = y - q.alto * r; if (viste) { if (q.vivo) Skins.rastro(g, p.b, t, (s) => this.estela(p, t - s)); g.save(); g.translate(x, ya); g.globalAlpha = 0.45 + 0.55 * this.animo[p.b]; Skins.aura(g, p.b, this.vidaT[p.b], p.f, ra, 0); g.restore(); }
        this.figura(g, q, t, x, ya + r * 0.05, this.k * s * ALTO[p.t]);
        if (viste) { g.save(); g.translate(x, ya); g.globalAlpha = 0.45 + 0.55 * this.animo[p.b]; Skins.aura(g, p.b, this.vidaT[p.b], p.f, ra, 1); g.restore(); if (p.halo) { const k = (t - p.halo.t) / 0.7; if (k >= 1 || k < 0) p.halo = null; else Skins.llega(g, viste, x, y, r, k, p.f * 9); } }
        p.med = q.m = [x + r * (this.arriba ? 0.31 : 0.27), y + r * (this.arriba ? -0.07 : 0.1) - q.alto * r, r * 0.145];
      }
      // los emblemas van encima de todo: el tipo de pieza se lee aunque otra la tape
      if (this.emblemas) for (const q of L) if (q.m) Emblemas.medalla(g, q.p.t, q.p.b, q.m[0], q.m[1], q.m[2]);
      this.nubecillas(g, t, false);
      this.pintaRestos(g, t); this.pintaFlecha(g, t);
      Sprites.trabaja(this.ocupado ? 0 : 7);
    }

    // Dónde estaba en el instante t una pieza que camina (para el rastro de su skin): [x, y, tamaño] o nada si aún no había salido.
    estela(p, t) { const a = p.anim; if (!a) return null; const n = (t - a.t0 - a.pre) / a.dur; if (n < 0) return null; const k = min(1, n), w = a.p.t === 'N' ? k : k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), [x, y, s] = this.pos(lerp(a.u0, a.u1, w) + 0.5, lerp(a.v0, a.v1, w) + this.pie), r = this.celda * s; return [x, y - (p.t === 'N' ? sin(PI * k) * a.salto * r : 0), r]; }

    // Nubecillas de polvo: las de los pasos van bajo los pies; las del aterrizaje, delante.
    nubecillas(g, t, chicas) {
      const e = this.celda;
      this.humo = this.humo.filter((h) => t < h.t0 + 0.5);
      for (const h of this.humo) {
        if ((h.k < 0.5) !== chicas) continue;                                 // nubecillas que se abren a ras de suelo y se deshacen
        const q = (t - h.t0) / 0.5, [x, y, s] = this.pos(h.u, h.v), r = e * s * h.k, chico = chicas, n = chico ? 3 : 8, a = 0.5 * (1 - q) * (1 - q); g.fillStyle = `rgba(244,236,224,${a})`; g.beginPath();
        for (let i = 0; i < n; i++) { const m = hash(i * 3.3 + h.t0 * 7), d = chico ? (i - 1) * 0.22 : cos(PI * (i + 0.5) / n) * (0.3 + 0.32 * sale(q)), R = r * (chico ? 0.13 : 0.11) * (0.7 + 0.6 * m) * (0.6 + 0.7 * sale(q)), px = x + r * d, py = y - r * (0.05 + 0.2 * m * sale(q)); g.moveTo(px + R, py); g.ellipse(px, py, R, R * 0.72, 0, 0, 7); } g.fill();
      }
    }
    // ---- Vida de cada pieza ----
    // Dónde está, hacia dónde mira y cómo se deforma en este instante. Función del tiempo, salvo el arrastre con el dedo.
    gesto(p, t) {
      let [u, v] = this.uv(p.c); const q = { p, u, v, alto: 0, vista: this.vista(p.b), esp: false, tr: null }, a = p.anim, tr = { sx: 1, sy: 1, rot: 0, inc: 0 }, quieto = this.reducido;
      if (a && t >= a.t0) {
        const s = t - a.t0, n = lim((s - a.pre) / a.dur, 0, 1), w = quieto ? ambos(n) : a.p.t === 'N' ? n : n < 0.5 ? 2 * n * n : 1 - 2 * (1 - n) * (1 - n);
        q.u = lerp(a.u0, a.u1, w); q.v = lerp(a.v0, a.v1, w); if (quieto) return q;
        if (s < a.pre) { const k = sin((s / a.pre) * PI / 2); tr.sy = 1 - 0.15 * k; tr.sx = 1 + 0.08 * k; tr.inc = 0.13 * a.dir * k; q.tr = tr; return q; }
        q.vista = a.vista; q.esp = a.espejo; q.vivo = true;
        const fin = a.queda ? 1 : lim((1 - n) / 0.2, 0, 1), en = lim(n / 0.16, 0, 1) * fin, f = 2 * PI * (w * a.d) / 1.3 + 0.5;
        if (p.t === 'N') {                                          // salto: se encabrita, vuela estirado y cae de manos
          q.alto = sin(PI * n) * a.salto; tr.rot = -a.dir * 0.3 * cos(PI * n); const e = sin(PI * n);
          q.pose = Figura.mezcla({ FF: [-0.85, 1.35], FN: [-0.6, 1.2], HF: [0.45, 0.1], HN: [0.55, 0.15], cola: 0.5, pelo: 0.5, capa: 0.4 }, { torso: 0.3, cuello: 0.2, FF: [-0.95, 0.25], FN: [-0.75, 0.3], HF: [0.85, 0.35], HN: [0.7, 0.4], cola: 1, pelo: 1, capa: 0.9 }, e);
          if (n > 0.6) q.pose = Figura.mezcla(q.pose, { torso: -0.1, FF: [-0.35, 0.1], FN: [-0.2, 0.15], HF: [0.1, 0.5], HN: [0.05, 0.6], cola: -0.2, pelo: -0.3, capa: 1.1 }, (n - 0.6) / 0.4);
        } else if (a.lado) {
          const [to, an, en1] = CARRERA[p.t], K = DueloKit.carrera(p.t, f, { torso: to }, an), k = en * en1; q.pose = Figura.mezcla({}, K, k); for (const m of ['pN', 'pF']) q.pose[m] = [K[m][0] * k, K[m][1] * k];
          if (n > 0.78) { const z = sin(PI * (n - 0.78) / 0.22); q.pose.torso -= 0.2 * z * fin; q.pose.capa = (q.pose.capa || 0) - 0.5 * z; }
          q.alto = abs(sin(f)) * 0.06 * en + sin(PI * n) * a.salto; tr.rot = a.dir * 0.05 * en;
        } else {
          q.fn = Figura.marcha(p.t, a.vista, f, en); q.alto = abs(cos(f)) * 0.05 * en + sin(PI * n) * a.salto; tr.rot = 0.045 * sin(f) * en; tr.sy = 1 + 0.05 * sin(PI * n); tr.sx = 1 - 0.03 * sin(PI * n);
        }
        const z = floor(f / PI); if (p.t !== 'N' && z > a.paso) { a.paso = z; this.polvo(q.u + 0.5, q.v + this.pie + 0.02, t, 0.34); }
        q.tr = tr; return q;
      }
      if (this.arrastre && this.arrastre.p === p) {
        const [iu, iv] = this.inversa(...this.base(this.arrastre.x, this.arrastre.y)); q.u = lim(iu - 0.5, -0.4, 7.4); q.v = lim(iv - 0.5, -0.4, 7.4); q.alto = 0.2; if (quieto) return q;
        tr.inc = this.vaiven || 0; tr.sy = 1.05; tr.sx = 0.97; q.vista = this.deFrente(p, q.vista); q.tr = tr; return q;
      }
      const sel = this.sel === p.c; if (sel) q.vista = this.deFrente(p, q.vista); if (quieto) return q;
      // respira y se balancea (el cuerpo lo mueve la malla); el ejército que espera está quieto
      const m = this.animo[p.b], T = this.vidaT[p.b], w = 2 * PI * (T / Figura.PERIODO[p.t] + p.f), g = w * 0.5 + p.f * 20;
      tr.sy += 0.014 * m * sin(w - 0.3); tr.sx -= 0.007 * m * sin(w - 0.3); tr.rot = 0.01 * m * sin(g); tr.inc = 0.018 * m * sin(g - 0.9);
      if (sel) { const h = abs(sin(t * 5)), c = (1 - h) * (1 - h); q.alto = 0.11 * h; tr.sy *= 1.04 - 0.15 * c; tr.sx *= 0.98 + 0.09 * c; }
      else if (this.jaque === p.c) { tr.rot += 0.02 * sin(t * 33); tr.sy *= 0.97 + 0.02 * sin(t * 9); }
      else if (!p.cae && !p.brinco && m > 0.5) this.ocurrencia(p, T, q, tr);
      if (p.cae) { const s = t - p.cae.t, k = p.cae.k * Math.exp(-6.5 * s); if (s > 0.75) p.cae = null; else { const z = k * cos(19 * s); tr.sy *= 1 - 0.2 * z; tr.sx *= 1 + 0.13 * z; } }
      if (p.brinco) { const s = (t - p.brinco.t) / 0.3; if (s > 1.5) p.brinco = null; else if (s > 0) { const k = p.brinco.k; if (s < 1) { q.alto += 0.12 * k * sin(PI * s); tr.sy *= 1 + 0.05 * k * sin(PI * s); } else { const z = sin(PI * (s - 1) * 2); tr.sy *= 1 - 0.08 * k * z; tr.sx *= 1 + 0.05 * k * z; } } }
      q.tr = tr; return q;
    }
    deFrente(p, vista) { return vista === 'back' && Trazos.VISTAS[p.b + p.t + '.q'] ? 'q' : vista; }        // al elegirla mira a cámara
    // De vez en cuando alguien da un brinco, mira atrás, se estira o piafa: nunca todos a la vez.
    ocurrencia(p, t, q, tr) {
      const C = 12 + 14 * hash(p.f * 91 + 3), T = t / C + hash(p.f * 57 + 1), n = floor(T), s = suelo(T) * C, D = 1.25; if (s > D) return;
      const h = hash(n * 3.7 + p.f * 31), z = s / D, k = sin(PI * z);
      if (p.t === 'N') { const c = sin(PI * min(1, z * 1.15)); tr.rot += (h > 0.5 ? 0.13 : -0.13) * c; q.alto += 0.05 * abs(sin(z * PI * 3)) * k; return; }
      if (h < 0.4 && q.vista === 'back') { if (z > 0.06 && z < 0.94) q.vista = this.deFrente(p, q.vista); tr.sy *= 1 + 0.02 * k; return; }
      if (h < 0.72) { const y = z < 0.25 ? -sin(PI * z * 2) : z < 0.62 ? 0 : sin(PI * (z - 0.62) / 0.38) * -0.8 * (1 - z); if (z >= 0.25 && z < 0.62) q.alto += 0.13 * sin(PI * (z - 0.25) / 0.37); tr.sy *= 1 + 0.13 * y; tr.sx *= 1 - 0.07 * y; return; }
      tr.rot += 0.075 * sin(z * PI * 4) * k; tr.inc += 0.06 * sin(z * PI * 4 - 0.8) * k;
    }
    // Péndulo de la pieza que cuelga del dedo.
    balancea(dt) {
      const A = this.arrastre; if (!A) { this.vaiven = this.empuje = 0; this.xArr = null; return; }
      const vx = this.xArr == null ? 0 : (A.x - this.xArr) / dt; this.xArr = A.x; const meta = lim(-vx * 0.00055, -0.4, 0.4);
      this.empuje = ((this.empuje || 0) + (meta - (this.vaiven || 0)) * 190 * dt) * Math.exp(-9 * dt); this.vaiven = lim((this.vaiven || 0) + this.empuje * dt, -0.45, 0.45);
    }
    // Prepara de una vez todas las figuras que se mueven: reposo de quien juega y giros con volumen (malla.js).
    // Al cambiar de vista el cuerpo da la vuelta de verdad, pasando por las vistas intermedias: la cabeza va delante, la capa llega tarde.
    lote(L, t) {
      const V = [], Q = [], malla = Malla.prepara();
      for (const q of L) {
        const { p } = q, cara = q.vista + (q.esp ? '-' : ''); q.s = null;
        if (p.cara !== cara) {
          const a = Malla.angulo(p.t, q.vista, q.esp), de = p.giro ? this.angulo(p, t) : p.th;
          if (p.cara && !this.reducido && malla && p.vuelta === this.gira) { let d = (a - de) % (2 * PI); if (d > PI + 0.01) d -= 2 * PI; if (d < -PI - 0.01) d += 2 * PI; p.giro = { de, d, t, G: 0.17 + 0.075 * abs(d) }; } else p.giro = null;
          p.cara = cara; p.th = a; p.vuelta = this.gira;
        }
        let th = p.th, vel = 0; if (p.giro) { const s = (t - p.giro.t) / p.giro.G; if (s >= 1.6 || s < 0) p.giro = null; else { th = this.angulo(p, t); vel = s < 1 ? sin(PI * s) * Math.sign(p.giro.d) : -0.22 * sin(PI * (s - 1) / 0.6) * Math.sign(p.giro.d); } }
        const m = this.animo[p.b], corre = q.vivo && (!p.giro || t - p.giro.t > p.giro.G * 0.8); if (corre || !malla || (!p.giro && m < 0.01)) continue;
        V.push(q); Q.push({ b: p.b, t: p.t, th, e: Sprites.e, anillo: true, tuerce: 0.42 * vel, vuela: 0.2 * abs(vel), fn: m < 0.01 ? null : (v) => Figura.vida(p.t, v, this.vidaT[p.b], p.f, m * (this.arriba ? 1.25 : 1.1)) });
      }
      const S = Malla.lote(Q); if (S) S.forEach((s, i) => { V[i].s = s; });
    }
    angulo(p, t) { const s = lim((t - p.giro.t) / p.giro.G, 0, 1), k = s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) * (1 - s); return p.giro.de + p.giro.d * k; }
    figura(g, q, t, x, y, k) {
      const { p } = q, tr = q.tr || { sx: 1, sy: 1, rot: 0, inc: 0 }; if (q.s) { Sprites.dibuja(g, q.s, 0, x, y, k, false, tr); return; }
      const v = q.vista, lado = v === 'side', m = this.animo[p.b]; let s = null;
      if (q.vivo) s = Sprites.vivo('v' + (this.piezas.indexOf(p) % 3) + (lado ? 'l' : 'f'), p.b, p.t, v, q.pose && lado ? q.pose : {}, q.fn && !lado ? q.fn : null);
      if (!s) s = (!Malla.activa && !lado && m > 0.01 && Sprites.pide(p.b, p.t, v)) || Sprites.quieta(p.b, p.t, v) || Sprites.quieta(p.b, p.t, this.vista(p.b)); if (!s) return;
      Sprites.dibuja(g, s, this.vidaT[p.b] / Figura.PERIODO[p.t] + p.f, x, y, k, q.esp, tr);
    }
    polvo(u, v, t, k) { this.humo.push({ u, v, t0: t, k }); }
    // Cristales de la pieza caída y destello de coronación, sobre la casilla.
    estalla(c, b, t) { const [u, v] = this.uv(c); this.restos.push({ u: u + 0.5, v: v + 0.6, b, t0: t, s: (c * 7) % 31 }); }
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
