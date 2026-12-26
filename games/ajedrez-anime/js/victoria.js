// Final épico: cae el rey vencido, desfila el ejército ganador al compás y foto de grupo en bucle.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math;
  const { E, u01, lerp, hash, pista, velocidad, foco, estrella, tajo, onda, polvo, esquirlas, Actor, letra, temblor } = FX;
  const { fondo, sombra, camara, CRISTAL, NOMBRE, SUELO, ESC } = DueloKit;
  const CAIDA = 2.4, CORTE = 0.8, ORDEN = 'PNBRQK', DESFILE = CAIDA + CORTE * 6;
  const T = {
    es: { mate: 'CHECK M8', abandono: 'RENDICIÓN', ausencia: 'ABANDONO', tiempo: 'TIEMPO', victoria: 'VICTORIA', w: 'EL REINO BLANCO CONQUISTA EL TABLERO', b: 'EL REINO NEGRO CONQUISTA EL TABLERO' },
    en: { mate: 'CHECK M8', abandono: 'RESIGNATION', ausencia: 'FORFEIT', tiempo: 'TIME OUT', victoria: 'VICTORY', w: 'THE WHITE REALM CONQUERS THE BOARD', b: 'THE BLACK REALM CONQUERS THE BOARD' },
  };
  // Entrada de cada pieza, siempre de frente: cae agachada, se levanta, alza el arma y la clava.
  const muelle = (x) => (x <= 0 ? 0 : 1 - Math.exp(-9 * x) * cos(12 * x)), GOLPE = 0.34;
  const heroe = (q, calma) => (calma ? {} : { baja: 95 * (1 - muelle(q)), vuelo: 0.35 + 0.75 * Math.exp(-3.2 * max(0, q - 0.05)), alza: 46 * E.saleF(u01(q, 0.04, 0.22)) * (1 - u01(q, 0.26, GOLPE)), ladea: 0.07 * Math.exp(-5 * q) * sin(16 * q) });
  const CIMA = { P: [172, 96], N: [165, 38], B: [180, 92], R: [165, 480], Q: [167, 38], K: [418, 104] };             // donde brilla cada uno: la punta del arma o la corona
  // Actor visto de frente. Usa la misma lámina y el mismo dibujo que el tablero.
  class Frente extends Actor {
    constructor(t, b, r) { super(t, b, r); this.pie = Sprites.PIE[t]; }
    de(T, s, o, clave) {
      if (clave === this.k) return this; this.k = clave; this.sil = {}; const g = this.g;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(this.r, 0, 0, this.r, -FX.RX * this.r, -FX.RY * this.r); Trazos.pinta(g, Trazos.VISTAS[this.b + this.t + '.front'], Figura.heroe(this.t, T, s, o)); return this;
    }
    cima(o, alza) { return this.a(o, CIMA[this.t][0], CIMA[this.t][1] - (alza || 0)); }
  }
  // Formación final: [tipo, vista, x, y, escala, espejo]
  const FILA = [
    ['P', 'front', -418, 190, 0.36, false], ['P', 'front', 436, 190, 0.36, false], ['N', 'front', -272, 222, 0.41, false], ['R', 'front', 262, 222, 0.41, true], ['B', 'front', -150, 248, 0.42, false], ['Q', 'front', 150, 248, 0.42, true],
  ];
  const NF = 14;
  const anima = (e, A, fn, t, s) => { const n = floor(t * FX.hz + 1e-6), q = n / FX.hz; return A.de(e.reducido ? 0.6 : q, s || 0, fn(q), 's' + FX.hz + ':' + n); };

  class Victoria {
    constructor(o) {
      Object.assign(this, { b: o.bando, motivo: o.motivo || 'mate', idioma: o.idioma || 'es', reducido: !!o.reducido });
      this.p = this.b === 'w' ? 'b' : 'w'; this.CA = Figura.BANDO[this.b]; this.CV = Figura.BANDO[this.p]; this.bV = this.p;
      this.desfile = CAIDA; this.grupo = DESFILE; this.menu = DESFILE + 1.7;
      this.horno = {}; this.cola = []; this.is = 0;
      this.mide(o.W, o.H, o.dpr);
      this.sonidos = [[0.1, 'riser2', 0.8, 1], [0.5, 'sword2', 0.9, 1], [0.68, 'sword5', 0.9, 1.1], [0.86, 'katana', 1, 1], [1.02, 'boom', 1, 1], [1.02, 'impact7', 1, 1], [1.7, 'glass59', 1, 1], [1.72, 'explosion', 0.9, 1], [1.8, 'glass21', 0.8, 1], ...[...ORDEN].map((_, i) => [CAIDA + i * CORTE, ['whoosh1', 'whoosh5', 'magic', 'impact6', 'sword1', 'sword3'][i], 0.75, 1.1]), [DESFILE, 'bassdrop', 0.9, 1], [DESFILE + 0.35, 'cheer', 0.8, 1], [DESFILE + 0.6, 'cine2', 0.9, 1]];
    }
    mide(W, H, dpr) {
      this.W = W; this.H = H; this.dpr = dpr; this.S = min(W / (W < H ? 850 : 1080), H / 730); this.X = W / 2 / this.S; this.Y = H / 2 / this.S;
      const r = min(0.9, max(0.3, 0.62 * this.S * dpr));
      if (this.A && abs(this.r - r) < 0.05) return;
      this.r = r; this.A = {}; this.V = new Frente('K', this.p, min(0.8, r)); this.horno = {}; this.cola = [];
      for (const f of FILA) { const k = f[0] + f[1]; if (!this.horno[k]) { this.horno[k] = []; for (let i = 0; i < NF; i++) this.cola.push([k, f, i]); } }
      this.cola.sort((a, b) => a[2] - b[2]);
    }
    actor(t) { return this.A[t] || (this.A[t] = new Frente(t, this.b, this.r)); }
    hornea(ms) {
      const fin = performance.now() + ms;
      while (this.cola.length && performance.now() < fin) {
        const [k, f, i] = this.cola[0], v = Trazos.VISTAS[this.b + f[0] + '.' + f[1]]; this.cola.shift(); if (!v) continue;
        const e = min(0.8, f[4] * this.S * this.dpr * 1.05), [x0, y0, x1, y1] = v.caja, m = 30, c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0 + 2 * m) * e); c.height = Math.ceil((y1 - y0 + 2 * m) * e);
        const g = c.getContext('2d'); g.setTransform(e, 0, 0, e, (m - x0) * e, (m - y0) * e); Trazos.pinta(g, v, Figura.reposo(f[0], f[1], i / NF, 4, 8)); this.horno[k][i] = { c, x: x0 - m, y: y0 - m, w: c.width / e, h: c.height / e };
      }
    }
    suena(t) { while (this.is < this.sonidos.length && this.sonidos[this.is][0] <= t + 0.1) { const [t0, n, v, r] = this.sonidos[this.is++]; if (t - t0 < 0.4) Sonido.toca(n, { v, r, retraso: max(0, t0 - t), golpe: true }); } }

    pinta(g, t) {
      this.g = g; const { S, dpr, X, Y } = this;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.save(); g.translate(this.W / 2, this.H / 2); g.scale(S, S);
      if (t < CAIDA) this.caida(t); else if (t < DESFILE) this.corte(floor((t - CAIDA) / CORTE), (t - CAIDA) % CORTE); else this.foto(t - DESFILE);
      if (t < DESFILE) { const b = 46 + max(0, Y - 640); g.fillStyle = '#05030c'; g.fillRect(-X, -Y, X * 2, b); g.fillRect(-X, Y - b, X * 2, b); }
      g.restore(); this.hornea(t < DESFILE ? 9 : 5);
    }

    titulo(txt, y, tam, q, col, borde, ancho) {
      const { g, X } = this; g.font = `400 ${tam}px "Dela Gothic One",sans-serif`; const w = g.measureText(txt).width, k = min(1, (ancho || X * 1.84) / w), px = tam * k;
      g.font = `400 ${px}px "Dela Gothic One",sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round'; let x = -w * k / 2;
      [...txt].forEach((c, i) => { const a = g.measureText(c).width, s = u01(q, i * 0.035, i * 0.035 + 0.16); if (s > 0) { const z = lerp(2.2, 1, E.saleF(s)); g.save(); g.globalAlpha = min(1, s * 3); g.translate(x + a / 2, y); g.scale(z, z); g.lineWidth = px * 0.17; g.strokeStyle = borde; g.strokeText(c, -a / 2, 0); g.fillStyle = col; g.fillText(c, -a / 2, 0); g.restore(); } x += a; });
      return px;
    }

    caida(t) {
      const { g, X, Y } = this, V = this.V, roto = t > 1.72, ov = { x: 0, y: SUELO, e: ESC, flip: false };
      const golpes = (x) => { let d = 0; for (let i = 0; i < 3; i++) { const s = x - 0.5 - i * 0.18; if (s > 0) d += (i % 2 ? -1 : 1) * Math.exp(-11 * s) * cos(17 * s); } return d; };
      anima(this, V, (x) => { const baja = this.reducido ? 0 : pista(x, [[0, 0], [0.46, 0], [0.56, 26, 'sale'], [1.05, 34], [1.42, 135, 'ambos'], [1.6, 122, 'ambos']]); return { baja, alza: -0.85 * baja, ladea: this.reducido ? 0 : 0.24 * golpes(x), vuelo: 0.12 + 0.5 * u01(x, 0.46, 0.6) * (1 - u01(x, 1.0, 1.4)) }; }, t, 0.3);
      const zc = Y < 480 ? 0.84 : 1; camara(this, 0, 0, pista(t, [[0, 1.2 * zc], [0.46, 1.3 * zc, 'lin'], [1.0, 1.36 * zc], [1.16, 1.02, 'sale'], [CAIDA, 1.1, 'lin']]), t < 1 ? temblor(t, 0.5, 22, 0.5) : temblor(t, 1.02, 50, 0.6));
      fondo(this, t, { c: this.CV, vel: t > 1.02 ? 2200 : 300, oscuro: 0.5 });
      if (!roto) { sombra(this, 0); V.pinta(g, ov); } else V.rompe(g, ov, t - 1.72, 415, 640, { sem: 8, nx: 6, ny: 9, fuerza: 0.95, cristal: 0.5, luz: this.CV.luz });
      [[-620, -260, 560, 190], [600, -300, -560, 220], [-660, 60, 640, -40]].forEach((c, i) => tajo(g, c[0], c[1], c[2], c[3], 40, (t - 0.48 - i * 0.18) / 0.3, i % 2 ? this.CA.acento : this.CA.luz));
      if (roto) { esquirlas(g, 0, 20, t - 1.72, 46, 1000, CRISTAL[this.p], 4, null, 26); onda(g, 0, 20, 700, (t - 1.72) / 0.6, '#fff', 34); }
      if (!this.reducido && t > 1.02 && t < 1.16) { const b = t < 1.08; g.fillStyle = b ? '#fff' : '#07040f'; g.fillRect(-X * 2, -Y * 2, X * 4, Y * 4); foco(g, 0, 0, 210, (X + Y) * 1.6, 70, b ? '#07040f' : '#fff', b ? 1 : 2, 0.022); V.pinta(g, Object.assign({}, ov, { tinte: b ? '#07040f' : '#fff' })); }
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.translate(this.W / 2, this.H / 2); g.scale(this.S, this.S);
      if (t > 1.1) { g.save(); g.rotate(-0.05); this.titulo(T[this.idioma][this.motivo] || T[this.idioma].mate, min(SUELO - 30, Y - 150), min(190, X * 0.36), t - 1.1, '#fff', '#b3151f'); g.restore(); }
    }

    corte(i, q) {
      const { g, X, Y, CA } = this, tp = ORDEN[i], A = this.actor(tp), m = i % 2 ? -1 : 1, k = E.saleF(u01(q, 0, 0.2)), H = heroe(q, this.reducido);
      anima(this, A, (x) => heroe(x, this.reducido), q, i * 0.17);
      const C = CA.fondo, gr = g.createLinearGradient(-X * m, -Y, X * m, Y); gr.addColorStop(0, C[0]); gr.addColorStop(0.6, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2);
      foco(g, m * 60, 0, 260, (X + Y) * 1.5, 46, 'rgba(255,255,255,.3)', floor(q * 12) + i * 9, 0.022);
      // nombre gigante detrás, en sentido contrario al personaje
      g.save(); g.rotate((Y > X ? -0.06 : -0.12) * m); const n = NOMBRE[this.idioma][tp], alto = Y > X; g.font = '400 100px "Dela Gothic One",sans-serif'; const tam = min(270, ((Y > X ? 145 : 170) * X) / g.measureText(n).width); g.font = `400 ${tam}px "Dela Gothic One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.95)'; g.lineJoin = 'round'; g.lineWidth = tam * 0.1; g.strokeStyle = C[0]; const tx = m * (0.4 - q) * 60 + m * (1 - k) * X * 2, ty = alto ? 125 - min(Y - 46, 594) : -Y * 0.42; g.strokeText(n, tx, ty); g.fillText(n, tx, ty); g.restore();
      const zg = q - GOLPE, gol = zg > 0 && !this.reducido ? Math.exp(-9 * zg) * cos(20 * zg) : 0, e0 = { P: 0.58, N: 0.48, B: 0.58, R: 0.47, Q: 0.56, K: 0.53 }[tp] * max(1, min(1.22, Y / 480)), z = this.reducido ? 1 : 0.94 + 0.1 * E.sale(q / CORTE);          // avanza hacia la cámara
      const o = { x: m * 40 - m * (1 - k) * X * 1.6, y: SUELO + 54 + (Y > X ? 60 : 0), e: e0 * z, flip: m < 0, rot: 0.1 * m * (1 - k), sy: 1 - 0.05 * gol, sx: 1 + 0.03 * gol };
      for (let j = 2; j > 0; j--) if (q < 0.25) A.pinta(g, Object.assign({}, o, { x: o.x - m * j * 90, alfa: 0.25, tinte: CA.luz }));
      const st = A.silueta(C[0]); g.save(); g.globalAlpha = 0.85; for (const [dx, dy] of [[-9, 6], [9, 6], [0, -8]]) { g.save(); g.translate(dx, dy); A.pinta(g, Object.assign({}, o, { tinte: C[0] })); g.restore(); } g.restore(); void st;
      A.pinta(g, o);
      if (zg > 0) { onda(g, o.x, o.y, 460, zg / 0.4, '#fff', 20, 0.16); polvo(g, o.x, o.y, zg / 0.6, 10, 240, 'rgba(255,255,255,.6)', i); }
      { const s = A.cima(o, H.alza); estrella(g, s[0], s[1], 105 * (0.7 + 0.3 * sin(q * 20)) * u01(q, 0.1, 0.24), 4, '#fff', q * 2, 0.12, 1); }
      velocidad(g, X, Y, q * m + i, 'rgba(255,255,255,.75)', 8, 5200, 7, -0.12 * m, i + 3);
      if (!this.reducido) { const f = 1 - u01(q, 0, 0.12); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f * 0.6})`; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2); } }
    }

    estandarte(x, y, h, t, s) {
      const { g, CA } = this, w = h * 0.36; g.strokeStyle = '#d8b56a'; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); estrella(g, x, y - h - 8 * s, 15 * s, 4, '#ffe9b0', PI / 4, 0.5, 1);
      const n = 8, a = [], b = []; for (let i = 0; i <= n; i++) { const u = i / n, o = sin(t * 3.4 - u * 5 + x) * 13 * s * u; a.push([x + w * u, y - h + 10 * s + o]); b.push([x + w * u, y - h * 0.42 + o * 1.3 + (i % 2 ? 0 : 0)]); }
      g.beginPath(); a.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(b[n][0] - w * 0.2, (a[n][1] + b[n][1]) / 2); b.slice().reverse().forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = CA.tela; g.fill(); g.lineWidth = 4 * s; g.strokeStyle = CA.tinta; g.stroke();
      Emblemas.icono(g, 'K', x + w * 0.42, (a[3][1] + b[3][1]) / 2, w * 0.62, '#ffe9b0');
    }

    foto(t) {
      const { g, X, Y, CA } = this, cl = this.b === 'w', q = this.reducido ? 0.2 : t, hz = 90;
      const z = lerp(1.42, 1, E.saleF(u01(t, 0, 1.5))) + 0.012 * sin(q * 0.5);
      g.save(); g.translate(0, 24 + 6 * sin(q * 0.4)); g.scale(z, z);
      const sk = Skins.puesta[this.b], cielo = sk ? [...CA.fondo, '#ffffff'] : cl ? ['#15307f', '#3f74d8', '#a9d6ff', '#fff3cf'] : ['#10062a', '#3a1670', '#7a3fb0', '#4fe0d2'];
      let gr = g.createLinearGradient(0, -Y * 1.3, 0, hz + 60); cielo.forEach((c, i) => gr.addColorStop([0, 0.45, 0.8, 1][i], c)); g.fillStyle = gr; g.fillRect(-X * 1.3, -Y * 1.6, X * 2.6, Y * 3.2);
      // astro y rayos que giran despacio
      const sy = -40; g.fillStyle = cl ? 'rgba(255,250,220,.26)' : 'rgba(110,240,225,.17)'; g.beginPath(); const R = (X + Y) * 1.7; for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2 + q * 0.06, w = 0.085; g.moveTo(0, sy); g.lineTo(cos(a - w) * R, sy + sin(a - w) * R); g.lineTo(cos(a + w) * R, sy + sin(a + w) * R); } g.fill();
      for (const [r, a] of [[330, 0.2], [255, 0.35], [190, 1]]) { g.globalAlpha = a; g.beginPath(); g.arc(0, sy, r * E.sale(u01(t, 0, 0.7)), 0, 7); g.fillStyle = cl ? '#fff8dc' : '#c8fff6'; g.fill(); } g.globalAlpha = 1;
      // nubes bajas
      for (let i = 0; i < 9; i++) { const w = 220 + 160 * hash(i), x = ((((hash(i + 3) * 2 - 1) * X * 1.5 + q * (8 + 10 * hash(i + 1)) + X * 1.6) % (X * 3.2)) - X * 1.6), y = 10 + 70 * hash(i + 6); g.fillStyle = cl ? 'rgba(255,255,255,.55)' : 'rgba(150,90,210,.4)'; g.beginPath(); for (let j = 0; j < 5; j++) { const r = w * (0.13 + 0.1 * hash(i * 5 + j)); g.moveTo(x + j * w / 5 + r, y); g.arc(x + j * w / 5, y, r, 0, 7); } g.fill(); }
      // ejército lejano en silueta
      const col = cl ? '#24469c' : '#1d0f3e', gn = this.horno.Pfront && this.horno.Pfront[0];
      g.fillStyle = col; g.beginPath(); g.moveTo(-X * 1.4, Y * 1.6); g.lineTo(-X * 1.4, hz + 30); g.quadraticCurveTo(0, hz - 46, X * 1.4, hz + 30); g.lineTo(X * 1.4, Y * 1.6); g.fill();
      if (gn) { if (!this.masa || this.masaC !== gn) { const c = document.createElement('canvas'); c.width = gn.c.width; c.height = gn.c.height; const h = c.getContext('2d'); h.drawImage(gn.c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, c.width, c.height); this.masa = c; this.masaC = gn; }
        const e = 0.17, n = Math.ceil((X * 2.6) / 52); for (let i = 0; i < n; i++) { const x = -X * 1.3 + i * 52, y = hz + 30 - 76 * (1 - (x / (X * 1.4)) ** 2) + 26, s = abs(sin(q * 3.77 + i * 1.3)) * 7 * (hash(i) > 0.35 ? 1 : 0); g.drawImage(this.masa, x - gn.w * e / 2, y - 1060 * e + 6 - s, gn.w * e, gn.h * e); } }
      for (const [x, h, s] of [[-X * 0.93, 330, 1], [X * 0.8, 330, 1], [-X * 0.62, 250, 0.75], [X * 0.52, 250, 0.75]]) this.estandarte(x, hz + 80, h, q, s);
      // colina
      gr = g.createLinearGradient(0, 130, 0, Y * 1.2); gr.addColorStop(0, cl ? '#3c62c4' : '#38206c'); gr.addColorStop(1, cl ? '#0f1c52' : '#0b0620'); g.fillStyle = gr; g.beginPath(); g.moveTo(-X * 1.4, Y * 1.7); g.lineTo(-X * 1.4, 250); g.quadraticCurveTo(0, 96, X * 1.4, 250); g.lineTo(X * 1.4, Y * 1.7); g.fill();
      // formación: cada pieza aterriza con su golpe
      const esc = min(1, X / 480, max(0.76, Y / 480)); g.save(); g.translate(0, 300 * (1 - esc) + (esc < 0.9 ? 14 : 0)); g.scale(esc, esc);
      const som = (x, y, r) => { g.fillStyle = 'rgba(8,4,28,.4)'; g.beginPath(); g.ellipse(x, y - 2, r, r * 0.17, 0, 0, 7); g.fill(); };
      if (sk && t > 0.9) { g.save(); g.translate(0, 280); g.globalAlpha = min(1, (t - 0.9) * 3); Skins.aura(g, this.b, q, 0.3, 480, 0); g.restore(); }   // detrás de todos
      FILA.forEach((f, i) => {
        const k = u01(t, 0.05 + i * 0.09, 0.4 + i * 0.09); if (k <= 0) return; const H = this.horno[f[0] + f[1]], fq = ((q / 2.9 + hash(i)) % 1) * NF, fr = H[floor(fq)] || H.find(Boolean), fs = H[floor(fq)] && H[(floor(fq) + 1) % NF], w = (q / 2.9 + hash(i)) * PI * 2; if (!fr) return;
        const z = t - 0.4 - i * 0.09, gol = z > 0 && !this.reducido ? Math.exp(-6 * z) * cos(18 * z) : 0;
        const y = f[3] - (1 - E.sale(k)) * 520, e = f[4], pie = Sprites.PIE[f[0]]; som(f[2], f[3], 280 * e * k); g.save(); g.translate(f[2], y); if (!this.reducido) { g.rotate(0.014 * sin(w / 2)); g.scale((1 - 0.007 * sin(w)) * (1 + 0.1 * gol), (1 + 0.013 * sin(w)) * (1 - 0.16 * gol)); } g.scale(f[5] ? -e : e, e); g.drawImage(fr.c, fr.x - 415, fr.y - pie, fr.w, fr.h); if (fs && fq % 1 > 0.08) { g.globalAlpha *= fq % 1; g.drawImage(fs.c, fs.x - 415, fs.y - pie, fs.w, fs.h); } g.restore(); polvo(g, f[2], f[3], (t - 0.36 - i * 0.09) / 0.6, 8, 120, 'rgba(255,255,255,.55)', i);
      });
      const A = this.actor('K'), kk = u01(t, 0.55, 0.9);
      if (kk > 0) {
        const zk = t - 0.9, gk = zk > 0 && !this.reducido ? Math.exp(-6 * zk) * cos(18 * zk) : 0, o = { x: 0, y: 280 - (1 - E.sale(kk)) * 560, e: 0.5, sy: 1 - 0.12 * gk, sx: 1 + 0.07 * gk }, l = u01(t, 1.0, 1.4), w = (46 + 8 * sin(q * 9)) * l;
        anima(this, A, () => (this.reducido ? {} : { vuelo: 0.3 + 0.1 * sin(q * 1.1) + 0.6 * Math.exp(-3 * max(0, zk)) }), q, 0.6); const s = A.cima(o), h = [s[0], o.y - 120];
        if (l > 0) for (const [m, a] of [[3, 0.16], [1.5, 0.3], [0.5, 0.95]]) { g.globalAlpha = a; g.fillStyle = m > 1 ? CA.luz : '#fff'; g.beginPath(); g.moveTo(h[0] - 8 * m, h[1]); g.lineTo(s[0] - w * m, -Y * 2.4); g.lineTo(s[0] + w * m, -Y * 2.4); g.lineTo(h[0] + 8 * m, h[1]); g.fill(); g.globalAlpha = 1; }
        som(0, 280, 150 * kk); A.pinta(g, o); polvo(g, 0, 280, (t - 0.88) / 0.8, 16, 300, 'rgba(255,255,255,.6)', 9); onda(g, 0, 280, 520, (t - 0.88) / 0.7, '#fff', 26, 0.2);
        if (l > 0) estrella(g, s[0], s[1], 84 * l * (0.8 + 0.2 * sin(q * 11)), 4, '#fff', q * 0.6, 0.1, 1);
      }
      g.restore();
      // pétalos (blancas) o brasas (negras)
      if (sk) Skins.lluvia(g, sk, q * 0.8, X, Y, 46, 12); else for (let i = 0; i < 46; i++) { const v = 0.05 + 0.07 * hash(i), f = (hash(i + 9) + q * v) % 1, x = ((hash(i + 2) * 2 - 1) * X * 1.2) + sin(q * 1.3 + i) * 40, y = cl ? lerp(-Y * 1.1, Y * 1.1, f) : lerp(Y * 1.1, -Y * 1.1, f), r = 5 + 8 * hash(i + 4); g.save(); g.translate(x, y); g.rotate(q * 1.5 + i); g.globalAlpha = min(1, 5 * f, 5 * (1 - f)) * 0.9; g.beginPath(); if (cl) g.ellipse(0, 0, r, r * 0.5, 0, 0, 7); else FX.poli(g, [0, -r, r * 0.5, 0, 0, r, -r * 0.5, 0]); g.fillStyle = cl ? ['#ffd9e2', '#ffffff', '#f7b6c4'][i % 3] : ['#58e6dc', '#c79bff', '#ffffff'][i % 3]; g.fill(); g.restore(); }
      g.restore();
      if (!this.reducido) { const f = 1 - u01(t, 0, 0.3); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(-X, -Y, X * 2, Y * 2); } }
      if (t > 1.1) {
        const yb = -min(Y * 0.8, 560) + (Y < 420 ? 34 : 0), px = this.titulo(T[this.idioma].victoria, yb, min(Y < 420 ? 112 : 150, X * 0.36), t - 1.1, '#ffffff', cl ? '#1a2f86' : '#3b1470', X * 1.5);
        const k = E.sale(u01(t, 1.55, 1.95)); g.save(); g.globalAlpha = k; const f = min(26, X * 0.046); g.font = `900 ${f}px "Zen Kaku Gothic New",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = f * 0.36; g.strokeStyle = cl ? '#1a2f86' : '#1c0838'; const s = T[this.idioma][this.b]; g.strokeText(s, 0, yb + px * 0.78); g.fillStyle = '#ffeebf'; g.fillText(s, 0, yb + px * 0.78); g.restore();
      }
    }
  }
  window.Victoria = Victoria;
})();
