// Final épico: cae el rey vencido, desfila el ejército ganador al compás y foto de grupo en bucle.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math;
  const { E, u01, lerp, hash, pista, pistaPose, velocidad, foco, estrella, tajo, onda, polvo, esquirlas, Actor, letra, temblor } = FX;
  const { GUARDIA, HERIDO, galope, pose, fondo, sombra, camara, CRISTAL, NOMBRE, SUELO, ESC } = DueloKit;
  const CAIDA = 2.4, CORTE = 0.8, ORDEN = 'PNBRQK', DESFILE = CAIDA + CORTE * 6;
  const T = {
    es: { mate: 'JAQUE MATE', abandono: 'RENDICIÓN', ausencia: 'ABANDONO', tiempo: 'TIEMPO', victoria: 'VICTORIA', w: 'EL REINO BLANCO CONQUISTA EL TABLERO', b: 'EL REINO NEGRO CONQUISTA EL TABLERO' },
    en: { mate: 'CHECKMATE', abandono: 'RESIGNATION', ausencia: 'FORFEIT', tiempo: 'TIME OUT', victoria: 'VICTORY', w: 'THE WHITE REALM CONQUERS THE BOARD', b: 'THE BLACK REALM CONQUERS THE BOARD' },
  };
  const HEROE = {
    P: (q) => pose('P', { torso: -0.06 + 0.03 * sin(q * 5), brazo: -0.75, cabeza: -0.06, pN: [0.4, 0.15], pF: [-0.45, 0.35], capa: 0.5 }, -0.95 + 0.04 * sin(q * 6)),
    N: (q) => pose('N', { torso: 0.18, cuello: -0.18 + 0.05 * sin(q * 7), pelo: 0.9 + 0.1 * sin(q * 9), cola: 0.8 + 0.2 * sin(q * 8), capa: 0.7 + 0.1 * sin(q * 7), FF: [-1.05 + 0.18 * sin(q * 9), 1.35], FN: [-0.75 + 0.18 * sin(q * 9 + 1), 1.2], HF: [0.22, 0.05], HN: [0.12, 0.1] }, -0.95),
    B: (q) => pose('B', { torso: -0.12, brazo: -0.95, cabeza: -0.1, capa: 0.7 + 0.12 * sin(q * 6), pelo: 0.8 + 0.2 * sin(q * 7), pN: [0.2, 0.1], pF: [-0.25, 0.25] }, -1.4),
    R: (q) => pose('R', { torso: 0.1, brazo: -0.35, cabeza: -0.1, capa: 0.8 + 0.1 * sin(q * 6), pN: [0.45, 0.2], pF: [-0.45, 0.45] }, 0.95),
    Q: (q) => pose('Q', { torso: 0.05, brazo: -0.55, cabeza: -0.04, capa: 0.85 + 0.1 * sin(q * 6), pelo: 1 + 0.18 * sin(q * 7), pN: [0.3, 0.15], pF: [-0.35, 0.3] }, -0.45),
    K: (q) => pose('K', { torso: -0.14, brazo: -1.95, cabeza: 0.02, capa: 0.75 + 0.12 * sin(q * 5), pN: [0.28, 0.1], pF: [-0.32, 0.2] }, -1.66),
  };
  // Formación final: [tipo, vista, x, y, escala, espejo]
  const FILA = [
    ['P', 'front', -405, 196, 0.36, false], ['P', 'front', 405, 196, 0.36, true], ['N', 'q', -262, 226, 0.4, false], ['R', 'q', 268, 226, 0.4, true], ['B', 'front', -138, 246, 0.41, false], ['Q', 'q', 142, 246, 0.42, true],
  ];
  const NF = 14;
  const anima = (e, act, fn, t, k) => { const n = floor(t * FX.hz + 1e-6), q = n / FX.hz; return act.pose(e.reducido ? fn(q) : Figura.suelta(fn, q, k), 's' + FX.hz + ':' + n); };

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
      this.r = r; this.A = {}; this.V = new Actor('K', this.p, min(0.8, r)); this.horno = {}; this.cola = [];
      for (const f of FILA) { const k = f[0] + f[1]; if (!this.horno[k]) { this.horno[k] = []; for (let i = 0; i < NF; i++) this.cola.push([k, f, i]); } }
      this.cola.sort((a, b) => a[2] - b[2]);
    }
    actor(t) { return this.A[t] || (this.A[t] = new Actor(t, this.b, this.r)); }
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
      const { g, X, Y } = this, V = this.V, roto = t > 1.72, ov = { x: 0, y: SUELO, e: ESC, flip: this.p === 'b' };
      const vencido = pose('K', { torso: 0.42, cabeza: 0.32, brazo: 0.35, pN: [0.55, 1.25], pF: [-0.75, 1.0], capa: 0.1 }, 1.9);
      const golpes = (x) => { let d = 0; for (let i = 0; i < 3; i++) { const s = x - 0.5 - i * 0.18; if (s > 0) d += (i % 2 ? -1 : 1) * Math.exp(-11 * s) * cos(17 * s); } return d; };
      anima(this, V, (x) => { const p = pistaPose(x, [[0, GUARDIA.K], [0.46, GUARDIA.K], [0.56, HERIDO.K, 'sale'], [1.05, HERIDO.K], [1.42, Figura.mezcla(HERIDO.K, vencido, 1.08), 'ambos'], [1.6, vencido, 'ambos']]), d = golpes(x); p.torso = (p.torso || 0) - 0.16 * d; p.cabeza = (p.cabeza || 0) + 0.2 * d; p.brazo = (p.brazo || 0) - 0.25 * d; return p; }, t);
      camara(this, 0, 0, pista(t, [[0, 1.2], [0.46, 1.3, 'lin'], [1.0, 1.36], [1.16, 1.02, 'sale'], [CAIDA, 1.1, 'lin']]), t < 1 ? temblor(t, 0.5, 22, 0.5) : temblor(t, 1.02, 50, 0.6));
      fondo(this, t, { c: this.CV, vel: t > 1.02 ? 2200 : 300, oscuro: 0.5 });
      if (!roto) { sombra(this, 0); V.pinta(g, ov); } else V.rompe(g, ov, t - 1.72, 415, 640, { sem: 8, nx: 6, ny: 9, fuerza: 0.95, cristal: 0.5, luz: this.CV.luz });
      [[-620, -260, 560, 190], [600, -300, -560, 220], [-660, 60, 640, -40]].forEach((c, i) => tajo(g, c[0], c[1], c[2], c[3], 40, (t - 0.48 - i * 0.18) / 0.3, i % 2 ? this.CA.acento : this.CA.luz));
      if (roto) { esquirlas(g, 0, 20, t - 1.72, 46, 1000, CRISTAL[this.p], 4, null, 26); onda(g, 0, 20, 700, (t - 1.72) / 0.6, '#fff', 34); }
      if (!this.reducido && t > 1.02 && t < 1.16) { const b = t < 1.08; g.fillStyle = b ? '#fff' : '#07040f'; g.fillRect(-X * 2, -Y * 2, X * 4, Y * 4); foco(g, 0, 0, 210, (X + Y) * 1.6, 70, b ? '#07040f' : '#fff', b ? 1 : 2, 0.022); V.pinta(g, Object.assign({}, ov, { tinte: b ? '#07040f' : '#fff' })); }
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.translate(this.W / 2, this.H / 2); g.scale(this.S, this.S);
      if (t > 1.1) { g.save(); g.rotate(-0.05); this.titulo(T[this.idioma][this.motivo] || T[this.idioma].mate, min(Y, 640) * 0.02 + 40, min(190, X * 0.36), t - 1.1, '#fff', '#b3151f'); g.restore(); }
    }

    corte(i, q) {
      const { g, X, Y, CA } = this, tp = ORDEN[i], A = this.actor(tp), m = i % 2 ? -1 : 1, k = E.saleF(u01(q, 0, 0.2)), lanza = (x) => 1 - Math.exp(-9 * max(0, x)) * cos(11 * max(0, x));       // entra en pose, se pasa un poco y se asienta
      anima(this, A, (x) => Figura.mezcla(tp === 'N' ? galope(2 + x * 6) : GUARDIA[tp], HEROE[tp](x + i), lanza(x - 0.04)), q);
      const C = CA.fondo, gr = g.createLinearGradient(-X * m, -Y, X * m, Y); gr.addColorStop(0, C[0]); gr.addColorStop(0.6, C[1]); gr.addColorStop(1, C[2]); g.fillStyle = gr; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2);
      foco(g, m * 60, 0, 260, (X + Y) * 1.5, 46, 'rgba(255,255,255,.3)', floor(q * 12) + i * 9, 0.022);
      // nombre gigante detrás, en sentido contrario al personaje
      g.save(); g.rotate(-0.12 * m); g.font = `400 ${min(270, X * 0.5)}px "Dela Gothic One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.95)'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = C[0]; const tx = -m * (40 + q * 90) + m * (1 - k) * X * 2, ty = -min(Y, 640) * 0.5 + (tp === 'K' ? 60 : 0), n = NOMBRE[this.idioma][tp]; g.strokeText(n, tx, ty); g.fillText(n, tx, ty); g.restore();
      const o = { x: m * (60 + q * 34) - m * (1 - k) * X * 1.6 + (tp === 'N' ? -40 * m : 0), y: SUELO + (tp === 'K' ? 60 : 96), e: tp === 'K' ? 0.5 : tp === 'R' ? 0.55 : 0.6, flip: m < 0, rot: tp === 'N' ? -0.42 * m : 0, eje: 0 };
      for (let j = 2; j > 0; j--) if (q < 0.25) A.pinta(g, Object.assign({}, o, { x: o.x - m * j * 90, alfa: 0.25, tinte: CA.luz }));
      const st = A.silueta(C[0]); g.save(); g.globalAlpha = 0.85; for (const [dx, dy] of [[-9, 6], [9, 6], [0, -8]]) { g.save(); g.translate(dx, dy); A.pinta(g, Object.assign({}, o, { tinte: C[0] })); g.restore(); } g.restore(); void st;
      A.pinta(g, o);
      if (tp === 'B' || tp === 'Q' || tp === 'K') { const s = A.punta(o); estrella(g, s[0], s[1], 110 * (0.7 + 0.3 * sin(q * 20)), 4, '#fff', q * 2, 0.12, 1); }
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
      const cielo = cl ? ['#15307f', '#3f74d8', '#a9d6ff', '#fff3cf'] : ['#10062a', '#3a1670', '#7a3fb0', '#4fe0d2'];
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
      FILA.forEach((f, i) => {
        const k = u01(t, 0.05 + i * 0.09, 0.4 + i * 0.09); if (k <= 0) return; const H = this.horno[f[0] + f[1]], fq = ((q / 2.9 + hash(i)) % 1) * NF, fr = H[floor(fq)] || H.find(Boolean), fs = H[floor(fq)] && H[(floor(fq) + 1) % NF], w = (q / 2.9 + hash(i)) * PI * 2; if (!fr) return;
        const z = t - 0.4 - i * 0.09, gol = z > 0 && !this.reducido ? Math.exp(-6 * z) * cos(18 * z) : 0;
        const y = f[3] - (1 - E.sale(k)) * 520, e = f[4], pie = Sprites.PIE[f[0]]; som(f[2], f[3], 280 * e * k); g.save(); g.translate(f[2], y); if (!this.reducido) { g.rotate(0.014 * sin(w / 2)); g.scale((1 - 0.007 * sin(w)) * (1 + 0.1 * gol), (1 + 0.013 * sin(w)) * (1 - 0.16 * gol)); } g.scale(f[5] ? -e : e, e); g.drawImage(fr.c, fr.x - 415, fr.y - pie, fr.w, fr.h); if (fs && fq % 1 > 0.08) { g.globalAlpha *= fq % 1; g.drawImage(fs.c, fs.x - 415, fs.y - pie, fs.w, fs.h); } g.restore(); polvo(g, f[2], f[3], (t - 0.36 - i * 0.09) / 0.6, 8, 120, 'rgba(255,255,255,.55)', i);
      });
      const A = this.actor('K'), kk = u01(t, 0.55, 0.9);
      if (kk > 0) {
        if (this.reducido) A.pose(HEROE.K(q), 'f'); else anima(this, A, HEROE.K, q, 0.9); const zk = t - 0.9, gk = zk > 0 && !this.reducido ? Math.exp(-6 * zk) * cos(18 * zk) : 0, o = { x: -6, y: 274 - (1 - E.sale(kk)) * 560, e: 0.5, sy: 1 - 0.12 * gk, sx: 1 + 0.07 * gk }, s = A.punta(o), h = A.mano(o), l = u01(t, 1.0, 1.4), w = (46 + 8 * sin(q * 9)) * l;
        if (l > 0) for (const [m, a] of [[3, 0.16], [1.5, 0.3], [0.5, 0.95]]) { g.globalAlpha = a; g.fillStyle = m > 1 ? CA.luz : '#fff'; g.beginPath(); g.moveTo(h[0] - 8 * m, h[1]); g.lineTo(s[0] - w * m, -Y * 2.4); g.lineTo(s[0] + w * m, -Y * 2.4); g.lineTo(h[0] + 8 * m, h[1]); g.fill(); g.globalAlpha = 1; }
        som(-6, 274, 150 * kk); A.pinta(g, o); polvo(g, -6, 274, (t - 0.88) / 0.8, 16, 300, 'rgba(255,255,255,.6)', 9); onda(g, -6, 274, 520, (t - 0.88) / 0.7, '#fff', 26, 0.2);
        if (l > 0) estrella(g, s[0], s[1], 120 * l * (0.8 + 0.2 * sin(q * 11)), 4, '#fff', q * 0.6, 0.1, 1);
      }
      g.restore();
      // pétalos (blancas) o brasas (negras)
      for (let i = 0; i < 46; i++) { const v = 0.05 + 0.07 * hash(i), f = (hash(i + 9) + q * v) % 1, x = ((hash(i + 2) * 2 - 1) * X * 1.2) + sin(q * 1.3 + i) * 40, y = cl ? lerp(-Y * 1.1, Y * 1.1, f) : lerp(Y * 1.1, -Y * 1.1, f), r = 5 + 8 * hash(i + 4); g.save(); g.translate(x, y); g.rotate(q * 1.5 + i); g.globalAlpha = min(1, 5 * f, 5 * (1 - f)) * 0.9; g.beginPath(); if (cl) g.ellipse(0, 0, r, r * 0.5, 0, 0, 7); else FX.poli(g, [0, -r, r * 0.5, 0, 0, r, -r * 0.5, 0]); g.fillStyle = cl ? ['#ffd9e2', '#ffffff', '#f7b6c4'][i % 3] : ['#58e6dc', '#c79bff', '#ffffff'][i % 3]; g.fill(); g.restore(); }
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
