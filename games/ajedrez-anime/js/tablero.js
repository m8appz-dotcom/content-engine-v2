// Tablero en perspectiva: escenario, casillas, piezas en reposo, movimiento y selección.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, round, abs } = Math;
  const LET = ' PNBRQK', COLOR_AYUDA = { b: ['#2fcf6c', 'rgba(70,225,120,.3)'], n: ['#f1eefb', ''], l: ['#ffb42a', 'rgba(255,180,42,.28)'], m: ['#e02b38', 'rgba(224,43,56,.24)'] };
  const lerp = (a, b, t) => a + (b - a) * t;
  const sale = (t) => 1 - Math.pow(1 - t, 3), ambos = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
  const PESO = { P: 0.85, N: 1.25, B: 0.95, R: 1.35, Q: 0.95, K: 1.1 };
  const SALTO = { yokai: 0.16, vivas: 0.34, bestias: 0.3, mechas: 0.1, banda: 0.08 };         // cuánto se levanta cada reparto al moverse

  class Tablero {
    constructor(canvas) {
      this.c = canvas; this.g = canvas.getContext('2d');
      this.piezas = []; this.gira = false; this.sel = this.guia = -1; this.destinos = []; this.ultima = null; this.jaque = -1; this.cursor = -1; this.sobre = -1;
      this.anim = []; this.fondo = null; this.medallas = false; this.nombres = null; this.res = 0.1; this.reducido = false; this.arrastre = null; this.humo = []; this.restos = []; this.turno = null; this.animo = { w: 0, b: 0 }; this.antes = 0;
      this.margen = { a: 60, b: 60, i: 0, d: 0 };
      this.vistaT = 'auto'; this.arriba = false; this.escena = 'reino'; this.fase = 0; this.flecha = null; this.cambio = null; this.tema = 'marmol'; this.vidaT = { w: 0, b: 0 };
      this.zoom = { k: 1, x: 0, y: 0 }; this.nitida = null; this.quietoZ = 0; this.viaje = null; this.niebla = null;   // zoom: pantalla = base · k + (x, y)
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
      this.k = this.celda * (N ? 1.2 : 1.42) / 660;                       // px css por unidad de lámina en primera fila
      this.viaje = null; this.acerca(this.zoom.k, this.zoom.x, this.zoom.y); this.nitidez();
      this.fondo = null; this.losa = null;
    }
    // Fija el tamaño de las láminas y las prepara poco a poco.
    nitidez() { const r = Reparto.nivel(this.k * this.zoom.k * this.dpr); if (r === this.res && this.listas === Reparto.puesta.w + Reparto.puesta.b) return; this.res = r; this.listas = Reparto.puesta.w + Reparto.puesta.b; for (const b of 'wb') Reparto.prepara(Reparto.puesta[b], b, r); }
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
    // Una pieza alta tapa a la de detrás: si la de delante no `vale` (no puede mover), se elige la que asoma.
    piezaEn(x, y, vale) {
      if (this.arriba) { const c = this.casillaEn(x, y); return c < 0 ? null : this.en(c) || null; }
      [x, y] = this.base(x, y);
      for (const p of this.piezas) if (!p.muerta && p.med && Math.hypot(x - p.med[0], y - p.med[1]) < Math.max(p.med[2] * 1.25, 11)) return p;   // el emblema se ve siempre: manda
      let r = null, mejor = -1, r2 = null, mejor2 = -1;
      for (const p of this.piezas) {
        if (p.muerta) continue;
        const [u, v] = this.uv(p.c), [px, py, s] = this.pos(u + 0.5, v + this.pie), k = this.k * s;
        if (abs(x - px) < this.celda * s * 0.33 && y < py + 6 && y > py - k * Reparto.alto(Reparto.puesta[p.b], p.b, p.t)) { if (v > mejor) { mejor = v; r = p; } if (vale && v > mejor2 && vale(p)) { mejor2 = v; r2 = p; } }
      }
      return r2 || r;
    }

    // ---- Estado ----
    pon(juego) {
      this.piezas = [];
      for (let c = 0; c < 128; c++) if (!(c & 136) && juego.b[c]) this.piezas.push({ c, t: LET[abs(juego.b[c])], b: juego.b[c] > 0 ? 'w' : 'b', f: hash(c) });
      this.anim = []; this.humo = []; this.restos = [];
    }
    // Pieza rival escondida en la niebla.
    oculta(p, c) { const N = this.niebla; return !!N && (p ? p.b !== N.b && !N.v[p.c] : !N.v[c]); }
    en(c) { return this.piezas.find((p) => p.c === c && !p.muerta); }

    // Mueve con animación: toma impulso, corre (o salta) y aterriza. Devuelve los segundos hasta que pisa la casilla.
    // op.asalto: solo se lanza hacia la víctima; el duelo sigue desde ahí.
    mueve(p, a, ahora, op) {
      op = op || {};
      const [u0, v0] = this.uv(p.c); let [u1, v1] = this.uv(a); const du = u1 - u0, dv = v1 - v0, d = Math.hypot(du, dv), quieto = this.reducido, caballo = p.t === 'N';
      if (op.asalto) { u1 = u0 + du * 0.66; v1 = v0 + dv * 0.66; }
      const f = Reparto.puesta[p.b], pre = quieto ? 0 : op.asalto ? 0.14 : 0.16, dur = quieto ? 0.16 : op.asalto ? 0.17 : caballo ? 0.5 : min(0.8, 0.24 + d * 0.08), ataca = !!op.asalto || !!this.piezas.find((q) => q !== p && q.c === a && !q.muerta);
      p.anim = { p, f, u0, v0, u1, v1, t0: ahora + (op.retraso || 0), pre, dur, d: op.asalto ? d * 0.66 : d, salto: caballo ? 0.85 : SALTO[f] * (0.75 + 0.1 * min(d, 4)), dir: Math.sign(du) || (dv > 0 ? 0.35 : -0.35), ataca, queda: !!op.asalto };
      this.anim.push(p.anim); p.c = a; p.cae = null;
      return pre + dur + (op.retraso || 0);
    }
    // Aterrizaje: se aplasta, rebota y levanta polvo; los de alrededor lo notan.
    pisa(p, t, k) {
      const [u, v] = this.uv(p.c); p.anim = null; this.anim = this.anim.filter((a) => a.p !== p); if (this.reducido || this.oculta(p)) return;
      k = (k || 1) * PESO[p.t]; p.cae = { t, k }; p.halo = t; this.polvo(u + 0.5, v + this.pie, t, 0.5 + 0.6 * k);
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

    // Medio tablero: la mitad que mueve queda enmarcada (dorada si es la mía) y la otra, en penumbra.
    pintaMitad(g, t) {
      const M = this.mitad, u = (M.m === 1) !== this.gira ? 4 : 0, o = 4 - u, e = this.celda; this.cuad(g, o, 0, o + 4, 8); g.fillStyle = 'rgba(14,12,38,.42)'; g.fill();
      this.cuad(g, u + 0.05, 0.05, u + 3.95, 7.95); g.lineJoin = 'round'; g.lineWidth = max(3, e * 0.09); g.globalAlpha = this.reducido ? 1 : 0.8 + 0.2 * sin(t * 4); g.strokeStyle = M.mia ? '#ffd34d' : M.equipo ? '#5fd0ff' : '#c58bff'; g.stroke(); g.globalAlpha = 1;
    }

    // Ayuda: b buena (punto verde), n normal (punto claro), l la menos mala (ámbar), m mala (aspa roja). La forma también cambia, para quien no distingue los colores.
    punto(g, m, u, v) {
      const C = COLOR_AYUDA[m.cl], e = this.celda, [x, y, s] = this.pos(u + 0.5, v + 0.5), k = this.arriba ? 1 : 0.68; if (m.cl !== 'n') { this.cuad(g, u + 0.03, v + 0.03, u + 0.97, v + 0.97); g.fillStyle = C[1]; g.fill(); }
      if (m.cap) { this.marca(g, m.a, null, C[0]); return; } this.aspa(g, m.cl, x, y, e * s, k);
    }
    aspa(g, cl, x, y, r, k) {
      const C = COLOR_AYUDA[cl]; if (cl !== 'm') { const q = cl === 'n' ? 0.11 : 0.16; g.beginPath(); g.ellipse(x, y, r * q, r * q * k, 0, 0, 7); g.fillStyle = C[0]; g.fill(); g.lineWidth = max(1.5, r * 0.028); g.strokeStyle = cl === 'n' ? 'rgba(19,18,46,.75)' : '#fff'; g.stroke(); return; }
      const d = r * 0.12; g.lineCap = 'round'; for (const [w, c] of [[r * 0.115, '#fff'], [r * 0.065, C[0]]]) { g.beginPath(); g.moveTo(x - d, y - d * k); g.lineTo(x + d, y + d * k); g.moveTo(x + d, y - d * k); g.lineTo(x - d, y + d * k); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
    }
    // Sobre una pieza que se puede comer, la señal va en la esquina para que se vea.
    sello(g, m) { const [u, v] = this.uv(m.a), [x, y, s] = this.pos(u + 0.82, v + 0.82), r = this.celda * s; g.beginPath(); g.arc(x, y, r * 0.17, 0, 7); g.fillStyle = '#13122e'; g.fill(); this.aspa(g, m.cl, x, y, r * 0.72, 1); }

    marca(g, c, color, borde) { const [u, v] = this.uv(c); this.cuad(g, u + 0.03, v + 0.03, u + 0.97, v + 0.97); if (color) { g.fillStyle = color; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = max(2, this.celda * 0.05); g.stroke(); } }

    pinta(ahora) {
      const g = this.g, t = ahora, e = this.celda;
      const V = this.viaje; if (V) { const n = lim((t - V.t) / 0.32, 0, 1), q = sale(n); this.acerca(...V.a.map((z, i) => lerp(V.de[i], z, q))); if (n >= 1) this.viaje = null; }
      if (!this.fondo) this.pintaFondo();
      // al acercar se estira la lámina; cuando el gesto para, tablero y figuras se redibujan nítidos
      const Z = this.zoom; if (!this.quietoZ) this.quietoZ = t; if (!this.viaje && !this.cambio && t - this.quietoZ > 0.16) { if (Z.k > 1 && !this.nitida) this.pintaFondo(true); this.nitidez(); }
      if (Z.k > 1 && this.nitida && !this.cambio) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.nitida, 0, 0); } else this.lamina(g, this.fondo);
      if (this.cambio) { const dir = this.cambio.dir, k = (t - this.cambio.t) / (dir ? 0.5 : 1.6); if (k >= 1 || k < 0 || this.cambio.c.width !== this.c.width || this.cambio.c.height !== this.c.height) this.cambio = null; else if (dir) {
        const s = this.h * 0.18, X = this.w + s * 2, x = dir > 0 ? this.w + s - X * sale(k) : -s + X * sale(k), L = dir > 0 ? 0 : this.w, w = 7 * dir; g.save(); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        g.beginPath(); g.moveTo(L, 0); g.lineTo(x + s, 0); g.lineTo(x - s, this.h); g.lineTo(L, this.h); g.clip(); this.lamina(g, this.cambio.c); g.restore();
        g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + s, 0); g.lineTo(x + s + w, 0); g.lineTo(x - s + w, this.h); g.lineTo(x - s, this.h); g.fill();
      } else { g.globalAlpha = 1 - ambos(k); this.lamina(g, this.cambio.c); g.globalAlpha = 1; } }
      g.setTransform(this.dpr * Z.k, 0, 0, this.dpr * Z.k, Z.x * this.dpr, Z.y * this.dpr);
      g.save(); g.beginPath(); g.rect(0, 0, this.w, this.y0 - e * 0.42 * this.esc(0)); g.clip(); Escenas.ambiente(g, { w: this.w, hz: this.y0, lejos: this.gira ? 'w' : 'b', escena: this.escena, fase: this.fase, quieto: this.reducido }, t); g.restore();
      if (this.mitad) this.pintaMitad(g, t);
      // marcas
      if (this.ultima) { this.marca(g, this.ultima[0], 'rgba(240,190,60,.34)'); this.marca(g, this.ultima[1], 'rgba(240,190,60,.52)'); }
      if (this.jaque >= 0) this.marca(g, this.jaque, `rgba(214,38,48,${0.5 + 0.22 * sin(t * 6)})`, '#ff5a4e');
      if (this.guia >= 0) this.marca(g, this.guia, `rgba(90,230,130,${0.36 + 0.16 * sin(t * 4)})`, '#c4ffd2');
      if (this.sel >= 0) this.marca(g, this.sel, 'rgba(60,220,190,.45)', '#c9fff1');
      if (this.sobre >= 0) this.marca(g, this.sobre, null, 'rgba(255,255,255,.75)');
      if (this.cursor >= 0) this.marca(g, this.cursor, null, '#ffd34d');
      for (const m of this.destinos) {
        const [u, v] = this.uv(m.a);
        if (m.cl) { this.punto(g, m, u, v); continue; }
        if (m.poder) { this.marca(g, m.a, `rgba(255,196,60,${0.4 + 0.14 * sin(t * 5)})`, '#ffe08a'); } else if (m.cap) { this.marca(g, m.a, 'rgba(216,44,56,.42)', '#ff8f7d'); }
        else { const [x, y, s] = this.pos(u + 0.5, v + 0.5); g.beginPath(); g.ellipse(x, y, e * s * 0.17, e * s * (this.arriba ? 0.17 : 0.115), 0, 0, 7); g.fillStyle = 'rgba(18,150,130,.9)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(235,255,250,.9)'; g.stroke(); }
      }
      if (this.niebla) this.pintaNiebla(g, t);
      // piezas de atrás hacia delante
      for (const a of this.anim.slice()) if (t >= a.t0 + a.pre + a.dur && !a.queda) { if (a.p.anim === a) this.pisa(a.p, t, a.p.t === 'N' ? 1.15 : 0.85); else this.anim = this.anim.filter((x) => x !== a); }
      const dt = min(0.05, max(0.001, t - this.antes)); this.antes = t; this.balancea(dt);
      // solo se mueve el ejército al que le toca: el otro se queda quieto, y así se ve de quién es el turno
      for (const b of 'wb') { const v = this.turno === b && !this.reducido ? 1 : 0; this.animo[b] += (v - this.animo[b]) * min(1, dt * 5); if (abs(v - this.animo[b]) < 0.004) this.animo[b] = v; this.vidaT[b] += dt * this.animo[b]; }
      const L = this.piezas.filter((p) => !p.muerta && !this.oculta(p)).map((p) => this.gesto(p, t)).sort((a, b) => a.v - b.v || a.u - b.u);
      this.nubecillas(g, t, true);
      for (const q of L) {
        const { p } = q, F = Reparto.puesta[p.b], C = Reparto.fuego(p.b), [x, y, s] = this.pos(q.u + 0.5, q.v + this.pie), r = e * s, aire = lim(q.alto, 0, 1), ya = y - q.alto * r + r * 0.05, k = this.k * s * (q.gr || 1), negra = p.b === 'b';
        g.beginPath(); g.ellipse(x, y, r * 0.36 * (1 - aire * 0.35), r * 0.17 * (1 - aire * 0.35), 0, 0, 7); g.fillStyle = `rgba(16,10,34,${0.45 - aire * 0.16})`; g.fill();
        const o = { x, y: ya, e: k, res: this.res * (q.gr || 1), rot: q.rot, sx: q.sx, sy: q.sy };
        if (q.elegida) { g.globalAlpha = 0.9; FX.foco(g, x, y - r * 0.5, r * 0.42, r * 0.5, 10, C[1], 3, 0.05); g.globalAlpha = 1; }
        if (q.vivo && !this.reducido) this.rastro(g, p, F, t, o, C);
        const ma = q.elegida ? 1 : (p.t === 'K' || p.t === 'Q') && !this.reducido ? 0.75 * this.animo[p.b] : 0; if (ma > 0.03) { g.save(); g.translate(x, ya); Reparto.aura(g, F, p.b, q.elegida ? t : this.vidaT[p.b], p.f, r * 1.15, ma); g.restore(); }
        // las negras llevan un filo claro para que se lean en las casillas oscuras
        if (negra || q.elegida) { o.halo = q.elegida ? '#ffffff' : '#d9cfff'; o.anchoHalo = q.elegida ? 16 : 9; o.fuerzaHalo = 1; }
        Reparto.pinta(g, F, p.b, p.t, q.P, o);
        if (p.halo != null) { const z = (t - p.halo) / 0.55; if (z >= 1 || z < 0) p.halo = null; else { FX.onda(g, x, y, r * 0.95, z, C[0], r * 0.09, 0.42); FX.chispas(g, x, y - r * 0.1, z, 7, r * 0.8, C[1], p.f * 9, -PI / 2, 2.4); } }
        p.med = this.medallas ? [x + r * (this.arriba ? 0.31 : 0.27), y + r * (this.arriba ? -0.07 : 0.1) - q.alto * r, r * 0.145] : null; q.m = p.med; q.techo = ya - Reparto.alto(F, p.b, p.t) * k; q.x = x; q.r = r;
      }
      // las medallas, si están activadas, van encima de todo
      if (this.medallas) for (const q of L) if (q.m) Emblemas.medalla(g, q.p.t, q.p.b, q.m[0], q.m[1], q.m[2]);
      this.nubecillas(g, t, false);
      this.pintaRestos(g, t); this.pintaFlecha(g, t);
      for (const m of this.destinos) if (m.cl && m.cap) this.sello(g, m);
      for (const q of L) if ((q.elegida || this.sobre === q.p.c) && this.nombres) this.rotulo(g, q);
      Reparto.trabaja(this.ocupado ? 0 : 6);
    }

    // Niebla: las casillas que no se ven quedan bajo un velo con nubes que derivan despacio.
    pintaNiebla(g, t) {
      const e = this.celda, V = this.niebla.v, T = this.reducido ? 0 : t; for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { if (V[this.de(u, v)]) continue; this.cuad(g, u, v, u + 1, v + 1); g.fillStyle = 'rgba(20,18,48,.74)'; g.fill(); }
      g.fillStyle = 'rgba(190,196,236,.13)'; for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { if (V[this.de(u, v)]) continue; const n = hash(u * 7 + v * 31), [x, y, s] = this.pos(u + 0.5 + 0.16 * sin(T * 0.5 + n * 9), v + 0.5 + 0.1 * cos(T * 0.4 + n * 7)), r = e * s; g.beginPath(); g.ellipse(x, y, r * (0.42 + 0.1 * n), r * 0.24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + r * 0.2 * (n - 0.5), y - r * 0.12, r * 0.26, r * 0.17, 0, 0, 7); g.fill(); }
    }
    // Un poder sobre el tablero: portal, rayo, refuerzo o ascenso.
    poder(m, b, t) {
      const f = Ajedrez.FL(m), a = Ajedrez.A(m), de = Ajedrez.DE(m); let p = this.en(f === 4 ? de : a);
      if (f === 5) { if (p) p.muerta = true; const [u, v] = this.uv(a); this.restos.push({ u: u + 0.5, v: v + 0.6, rayo: true, t0: t, s: a }); this.estalla(a, b === 'w' ? 'b' : 'w', t); return; }
      if (f === 4) { this.brilla(de, t); if (p) p.c = a; } else if (f === 6 || f === 8) { p = { c: a, t: f === 8 ? Ajedrez.LETRA[Ajedrez.PRO(m)] : 'N', b, f: hash(a) }; this.piezas.push(p); } else if (p) p.t = 'N';
      if (p) { this.pisa(p, t, 0.9); if (!this.oculta(p)) this.brilla(a, t); }
    }

    // Nombre de la pieza sobre su cabeza.
    rotulo(g, q) {
      const s = this.nombres[q.p.t], tam = max(12, min(20, q.r * 0.27)); g.save(); g.font = `900 ${tam}px "Zen Kaku Gothic New",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const an = g.measureText(s).width + tam * 1.3, al = tam * 1.65, x = lim(q.x, an / 2 + 4, this.w - an / 2 - 4), y = max(al / 2 + 4, q.techo - al * 0.6), C = Reparto.bando(q.p.b);
      FX.poli(g, [x - an / 2 + 6, y - al / 2, x + an / 2, y - al / 2, x + an / 2 - 6, y + al / 2, x - an / 2, y + al / 2]); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = C.fondo[0]; g.fill(); g.fillStyle = '#fff'; g.fillText(s, x, y + 1); g.restore();
    }
    // Estela de cada reparto al moverse: fuego fatuo, líneas de dibujos, polvo de zarpa, propulsores o trazo de tinta.
    rastro(g, p, F, t, o, C) {
      const mia = this.estelas && this.estelas[p.b], P = [1, 2, 3, 4].map((i) => this.estela(p, t - i * (mia ? 0.05 : 0.032))).filter(Boolean); if (!P.length) return; if (mia) { g.save(); Pase.estela(g, mia, P); g.restore(); return; } const r = P[0][2]; g.save();
      if (F === 'yokai') P.forEach(([x, y], i) => { g.globalAlpha = 0.6 - i * 0.12; Estilos.llama(g, x, y - r * 0.1, r * (0.2 - i * 0.03), t, C, i); });
      else if (F === 'mechas') P.forEach(([x, y], i) => { g.globalAlpha = 0.75 - i * 0.16; g.fillStyle = i ? C[0] : C[1]; g.beginPath(); g.ellipse(x, y + r * 0.02, r * (0.26 - i * 0.045), r * 0.1, 0, 0, 7); g.fill(); });
      else if (F === 'vivas') P.forEach(([x, y], i) => { g.globalAlpha = 0.8 - i * 0.18; g.lineWidth = r * 0.05; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); for (const m of [-0.24, 0, 0.24]) { g.moveTo(x + m * r, y - r * 0.5); g.lineTo(x + m * r, y - r * 0.15); } g.stroke(); });
      else for (const i of [2, 1]) if (P[i]) Reparto.pinta(g, F, p.b, p.t, { cara: 'a' }, Object.assign({}, o, { x: P[i][0], y: P[i][1], alfa: i === 1 ? 0.4 : 0.22, tinte: C[F === 'banda' ? 0 : 1] }));
      g.restore();
    }
    // Dónde estaba en el instante t una pieza que se mueve: [x, y, tamaño] o nada si aún no había salido.
    estela(p, t) { const a = p.anim; if (!a) return null; const n = (t - a.t0 - a.pre) / a.dur; if (n < 0) return null; const k = min(1, n), w = this.avance(a, k), [x, y, s] = this.pos(lerp(a.u0, a.u1, w) + 0.5, lerp(a.v0, a.v1, w) + this.pie), r = this.celda * s; return [x, y - this.vuelo(a, k) * r, r]; }
    avance(a, n) { return a.p.t === 'N' || a.f === 'vivas' ? n : a.f === 'banda' ? sale(n) : ambos(n); }
    // Altura durante el movimiento, en casillas.
    vuelo(a, n) { if (a.queda) return a.salto * 0.5 * sin(PI * 0.5 * n); if (a.p.t === 'N' || a.f === 'bestias' || a.f === 'banda') return a.salto * sin(PI * n); if (a.f === 'vivas') { const m = max(1, round(a.d / 1.4)); return a.salto * abs(sin(PI * n * m)); } return a.salto * min(1, n / 0.22, (1 - n) / 0.22); }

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
    // Dónde está y qué hace en este instante. Las figuras miran siempre de frente y se mueven enteras: sin giros ni deformaciones.
    gesto(p, t) {
      const [u, v] = this.uv(p.c), q = { p, u, v, alto: 0, rot: 0, sx: 1, sy: 1, P: {} }, a = p.anim, quieto = this.reducido;
      if (a && t >= a.t0) {
        const s = t - a.t0, n = lim((s - a.pre) / a.dur, 0, 1), w = quieto ? ambos(n) : this.avance(a, n); q.u = lerp(a.u0, a.u1, w); q.v = lerp(a.v0, a.v1, w); if (quieto) return q;
        const cara = a.ataca && (s > a.pre * 0.5) ? 'a' : 'r';
        if (s < a.pre) { const k = sin((s / a.pre) * PI / 2); q.sy = 1 - 0.08 * k; q.sx = 1 + 0.04 * k; q.rot = -0.07 * a.dir * k; q.P = { cara, dy: 14 * k, luz: k }; return q; }
        q.vivo = true; q.alto = this.vuelo(a, n); const en = min(1, n / 0.15), fr = a.queda ? 1 : lim((1 - n) / 0.25, 0, 1);
        q.rot = a.dir * (a.f === 'banda' ? 0.2 : a.f === 'mechas' ? 0.13 : 0.1) * en * fr; if (p.t === 'N') q.rot = a.dir * 0.16 * cos(PI * n); if (a.f === 'vivas' && p.t !== 'N') q.rot = 0.09 * sin(PI * 2 * n * max(1, round(a.d / 1.4)));
        q.sy = 1 + 0.05 * sin(PI * n); q.sx = 1 - 0.03 * sin(PI * n); q.P = { cara, luz: 1, borla: -0.16 * a.dir * en * fr, dy: -5 * sin(PI * n) }; return q;
      }
      if (this.arrastre && this.arrastre.p === p) {
        const [iu, iv] = this.inversa(...this.base(this.arrastre.x, this.arrastre.y)); q.u = lim(iu - 0.5, -0.4, 7.4); q.v = lim(iv - 0.5, -0.4, 7.4); q.alto = 0.22; q.gr = 1.2; q.elegida = true; if (!quieto) { q.rot = this.vaiven || 0; q.P = { borla: -(this.vaiven || 0) * 1.4, luz: 0.8 }; }
        return q;
      }
      const sel = this.sel === p.c; if (sel) { q.elegida = true; q.gr = 1.22; if (this.selDe !== p) { this.selDe = p; this.selT = t; } } else if (this.selDe === p) this.selDe = null;
      if (quieto) return q;
      const m = this.animo[p.b], T = this.vidaT[p.b];
      if (sel) { const s = t - this.selT; q.gr = 1 + 0.22 * FX.E.pasa(lim(s / 0.24, 0, 1)); q.alto = 0.1 * sin(PI * lim(s / 0.26, 0, 1)) + 0.05; q.P = Object.assign(Reparto.reposo(p.t, t, p.f, 1), { luz: 0.9 }); }
      else if (this.jaque === p.c) q.P = { cara: 'g', dx: 3 * sin(t * 34), dy: 4, rot: 0.012 * sin(t * 29) };
      else {
        const z = this.protagonista(p, T); q.P = z >= 0 && m > 0.5 ? Reparto.acto(p.t, z, 0.9) : Reparto.reposo(p.t, T, p.f, m); q.alto = q.P.alto || 0;
      }
      if (p.cae) { const s = t - p.cae.t, k = p.cae.k * Math.exp(-7.5 * s); if (s > 0.6) p.cae = null; else { const z = k * cos(19 * s); q.sy *= 1 - 0.11 * z; q.sx *= 1 + 0.07 * z; if (!q.P.cierra) q.P.borla = 0.12 * k * sin(17 * s); } }
      if (p.brinco) { const s = (t - p.brinco.t) / 0.3; if (s > 1) p.brinco = null; else if (s > 0) q.alto += 0.11 * p.brinco.k * sin(PI * s); }
      return q;
    }
    // Cada pocos segundos una sola pieza del ejército que juega hace su gesto. Devuelve los segundos que lleva, o -1.
    protagonista(p, T) {
      const C = 3.4, n = floor(T / C), z = T - n * C - 0.9; if (z < 0 || z >= Reparto.D_ACTO) return -1;
      const M = this.elenco || (this.elenco = {}), e = M[p.b]; if (!e || e.n !== n) { const L = this.piezas.filter((x) => x.b === p.b && !x.muerta && !x.anim); M[p.b] = { n, p: L[floor(hash(n * 7.3 + (p.b === 'w' ? 1 : 5)) * L.length)] }; }
      return M[p.b].p === p ? z : -1;
    }
    // Péndulo de la pieza que cuelga del dedo.
    balancea(dt) {
      const A = this.arrastre; if (!A) { this.vaiven = this.empuje = 0; this.xArr = null; return; }
      const vx = this.xArr == null ? 0 : (A.x - this.xArr) / dt; this.xArr = A.x; const meta = lim(-vx * 0.00055, -0.4, 0.4);
      this.empuje = ((this.empuje || 0) + (meta - (this.vaiven || 0)) * 190 * dt) * Math.exp(-9 * dt); this.vaiven = lim((this.vaiven || 0) + this.empuje * dt, -0.45, 0.45);
    }
    polvo(u, v, t, k) { this.humo.push({ u, v, t0: t, k }); }
    // Cristales de la pieza caída y destello de coronación, sobre la casilla.
    estalla(c, b, t) { const [u, v] = this.uv(c); this.restos.push({ u: u + 0.5, v: v + 0.6, b, t0: t, s: (c * 7) % 31 }); }
    brilla(c, t) { const [u, v] = this.uv(c); this.restos.push({ u: u + 0.5, v: v + 0.55, luz: true, t0: t }); }
    pintaRestos(g, t) {
      this.restos = this.restos.filter((h) => t < h.t0 + 1);
      for (const h of this.restos) {
        const [x, y, s] = this.pos(h.u, h.v), r = this.celda * s, q = t - h.t0;
        if (h.rayo) { if (q < 0.45) { g.globalAlpha = 1 - q / 0.45; g.lineJoin = 'round'; for (const [col, w] of [['#7a4dff', 0.3], ['#ffe08a', 0.16], ['#fff', 0.06]]) { g.beginPath(); for (let i = 0; i <= 7; i++) g.lineTo(x + (i === 7 ? 0 : (hash(h.s + i) - 0.5) * r * 0.9), y - r * 5 * (1 - i / 7)); g.strokeStyle = col; g.lineWidth = r * w; g.stroke(); } g.globalAlpha = 1; } continue; }
        if (h.luz) { FX.onda(g, x, y, r * 1.2, q / 0.6, '#fff', r * 0.12, 0.45); FX.estrella(g, x, y - r * 0.7, r * 1.1 * Math.max(0, 1 - q), 4, '#fff', q * 2, 0.12, 1); continue; }
        g.save(); g.translate(x, y - r * 0.45); g.scale(r / 330, r / 330); FX.esquirlas(g, 0, 0, q, this.reducido ? 8 : 20, 620, DueloKit.CRISTAL[h.b], h.s, null, 26); g.restore();
        FX.onda(g, x, y, r * 0.9, q / 0.45, 'rgba(255,255,255,.9)', r * 0.08, 0.4);
      }
    }
  }

  // ---- Coronas y emblemas para la interfaz ----
  window.Tablero = Tablero;
})();
