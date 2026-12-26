// Duelos de captura: aquí, el primer remate de cada atacante; los otros dos, en remates.js. Todo se calcula a partir de t (s).
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math;
  const { E, lim, u01, lerp, hash, pista, pistaPose, velocidad, foco, estrella, choque, estela, tajo, onda, polvo, esquirlas, grietas, Actor, letra, temblor } = FX;
  const SUELO = 250, ESC = 0.5;
  const NOMBRE = { es: { P: 'PEÓN', N: 'CABALLO', B: 'ALFIL', R: 'TORRE', Q: 'DAMA', K: 'REY' }, en: { P: 'PAWN', N: 'KNIGHT', B: 'BISHOP', R: 'ROOK', Q: 'QUEEN', K: 'KING' } };
  const CRISTAL = { w: ['#e8f3ff', '#9fd0ff', '#3f63d8', '#d8343c'], b: ['#58e6dc', '#8d5bd0', '#31204f', '#cbb4ff'] };
  const CARA = { P: [408, 262], N: [388, 282], B: [420, 236], R: [408, 112], Q: [420, 246], K: [416, 226] };

  // Pose con el arma apuntando a un ángulo absoluto (0 = derecha, negativo = arriba).
  const pose = (t, p, ang) => Object.assign({}, p, { arma: ang == null ? p.arma || 0 : ang - Figura.EJE[t] - (p.torso || 0) - (p.brazo || 0) });
  const GUARDIA = {
    P: pose('P', { torso: 0.14, brazo: -0.05, pN: [0.3, 0.12], pF: [-0.34, 0.25], cabeza: -0.1, capa: 0.2 }, -0.22),
    N: pose('N', { torso: 0.08, pelo: 0.25, cola: 0.2 }, -0.75),
    B: pose('B', { torso: 0.05, brazo: -0.3, pN: [0.18, 0.1], pF: [-0.2, 0.15], capa: 0.25 }, -1.05),
    R: pose('R', { torso: 0.16, brazo: -0.15, pN: [0.3, 0.15], pF: [-0.3, 0.3], capa: 0.25 }, 1.42),
    Q: pose('Q', { torso: 0.06, brazo: -0.25, pN: [0.2, 0.1], pF: [-0.24, 0.15], capa: 0.3, pelo: 0.3 }, -0.62),
    K: pose('K', { torso: 0.08, brazo: -0.35, pN: [0.2, 0.1], pF: [-0.24, 0.15], capa: 0.25 }, -0.6),
  };
  const HERIDO = {
    P: { torso: -0.4, cabeza: -0.3, brazo: -0.6, arma: 0.2, pN: [-0.15, 0.35], pF: [-0.5, 0.2] },
    N: { torso: -0.42, cabeza: -0.2, cuello: -0.35, arma: -0.35, FF: [-0.8, 1], FN: [-0.6, 0.9], HF: [0.1, 0.2], HN: [0.05, 0.1], pelo: -0.5, cola: -0.4 },
    B: { torso: -0.38, cabeza: -0.3, brazo: -0.8, arma: -0.2, pN: [-0.1, 0.3], pF: [-0.4, 0.2], capa: -0.4 },
    R: { torso: -0.36, cabeza: -0.3, brazo: -0.25, arma: 0.25, pN: [-0.1, 0.3], pF: [-0.4, 0.2], capa: -0.4 },
    Q: { torso: -0.4, cabeza: -0.3, brazo: -0.8, arma: -0.3, pN: [-0.1, 0.3], pF: [-0.4, 0.2], capa: -0.4, pelo: -0.6 },
    K: { torso: -0.36, cabeza: -0.28, brazo: -0.8, arma: -0.4, pN: [-0.1, 0.3], pF: [-0.4, 0.2], capa: -0.4 },
  };
  function carrera(t, f, x, ang) {
    const s = sin(f), c = cos(f);
    return pose(t, Object.assign({ torso: 0.42, cabeza: -0.24, brazo: -0.12, pN: [0.72 * s, 0.35 + 0.65 * max(0, c)], pF: [-0.72 * s, 0.35 + 0.65 * max(0, -c)], capa: 0.75 + 0.12 * s, pelo: 0.9 }, x), ang);
  }
  function galope(f, x, ang) {
    const a = 0.72;
    return pose('N', Object.assign({ torso: 0.32 + 0.05 * sin(f), cuello: 0.14 + 0.1 * sin(f + 0.6), pelo: 1, cola: 0.95 + 0.15 * sin(f), capa: 0.6 + 0.15 * sin(f + 1),
      HN: [a * sin(f), 0.2 + 0.5 * max(0, cos(f))], HF: [a * sin(f + 0.55), 0.2 + 0.5 * max(0, cos(f + 0.55))], FN: [-0.15 + a * sin(f + PI * 0.95), 0.15 + 0.95 * max(0, cos(f + PI * 0.95))], FF: [-0.15 + a * sin(f + PI * 1.15), 0.15 + 0.95 * max(0, cos(f + PI * 1.15))] }, x), ang);
  }

  // ---- Fondos ----
  function fondo(e, t, o) {
    o = o || {};
    const { g, X, Y } = e, C = (o.c || e.CA).fondo, d = o.oscuro || 0, hz = o.hz == null ? 96 : o.hz, x = X * (o.ancho || 1.25), y = Y * 1.25;
    let gr = g.createLinearGradient(0, -y, 0, hz);
    gr.addColorStop(0, C[0]); gr.addColorStop(0.72, C[1]); gr.addColorStop(1, C[2]);
    g.fillStyle = gr; g.fillRect(-x, -y * 3, x * 2, y * 3 + hz + 1);
    if (o.vel !== 0) { const fz = min(1, abs(o.vel || 2600) / 4500); velocidad(g, x, y, t, C[2], 22, o.vel || 2600, 4 + 7 * fz, o.ang || 0, 1); velocidad(g, x, y, t, `rgba(255,255,255,${0.16 + 0.34 * fz})`, 30, (o.vel || 2600) * 1.3, 4 + 5 * fz, o.ang || 0, 2); }
    // suelo ajedrezado en fuga
    gr = g.createLinearGradient(0, hz, 0, y); gr.addColorStop(0, C[1]); gr.addColorStop(1, C[0]);
    g.fillStyle = gr; g.fillRect(-x, hz, x * 2, y * 1.6);
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath();
    const n = 7, w = 190, off = (((o.piso || 0) * t) / w) % 2;
    for (let j = 0; j < n; j++) {
      const k0 = Math.pow(j / n, 1.7), k1 = Math.pow((j + 1) / n, 1.7), y0 = lerp(hz, y, k0), y1 = lerp(hz, y, k1), s0 = 0.3 + 1.9 * k0, s1 = 0.3 + 1.9 * k1, m = Math.ceil(x / (w * s0)) + 3;
      for (let i = -m; i < m; i++) if (((i + j) % 2 + 2) % 2 === 0) { const a = i - off; g.moveTo(a * w * s0, y0); g.lineTo((a + 1) * w * s0, y0); g.lineTo((a + 1) * w * s1, y1); g.lineTo(a * w * s1, y1); g.closePath(); }
    }
    g.fill();
    if (d) { g.fillStyle = `rgba(4,2,14,${d})`; g.fillRect(-x, -y * 3, x * 2, y * 4); }
  }
  const sombra = (e, x, k) => { const g = e.g; g.beginPath(); g.ellipse(x, SUELO + 6, 150 * (k == null ? 1 : k), 20 * (k == null ? 1 : k), 0, 0, 7); g.fillStyle = 'rgba(5,3,16,.45)'; g.fill(); };

  // Cuadro de impacto en alto contraste: siluetas planas y líneas de foco.
  function impacto(e, t, t0, dur, cx, cy, figuras) {
    if (e.reducido || t < t0 || t >= t0 + dur) return false;
    const { g, X, Y } = e, b = t - t0 < dur * 0.45, R = (X + Y) * 1.6;
    g.fillStyle = b ? '#ffffff' : '#07040f'; g.fillRect(-X * 2, -Y * 2, X * 4, Y * 4);
    foco(g, cx, cy, 190, R, 64, b ? '#07040f' : '#ffffff', b ? 1 : 2, 0.022);
    if (!b) foco(g, cx, cy, 300, R, 26, e.CA.acento, 5, 0.02);
    figuras(b ? '#07040f' : '#ffffff');
    estrella(g, cx, cy, b ? 150 : 210, 8, b ? e.CA.acento : '#ffffff', 0.3, 0.3, 2); estrella(g, cx, cy, b ? 80 : 120, 7, b ? '#ffffff' : e.CA.acento, 0.9, 0.34, 4);
    return true;
  }

  // ---- Presentación VS ----
  function presenta(e, t, dur) {
    const { g, X, Y } = e, k = E.saleF(u01(t, 0, 0.26)), fin = u01(t, dur - 0.12, dur), dr = t * 26;
    const lado = (m, act, C, tipo) => {
      g.save(); g.translate(m * (1 - k) * -X * 2.3, 0);
      g.beginPath();
      if (m > 0) { g.moveTo(-X * 1.1, -Y * 1.1); g.lineTo(X * 0.34, -Y * 1.1); g.lineTo(-X * 0.34, Y * 1.1); g.lineTo(-X * 1.1, Y * 1.1); } else { g.moveTo(X * 1.1, -Y * 1.1); g.lineTo(X * 0.34, -Y * 1.1); g.lineTo(-X * 0.34, Y * 1.1); g.lineTo(X * 1.1, Y * 1.1); }
      g.closePath(); g.clip();
      const gr = g.createLinearGradient(-m * X, 0, 0, 0); gr.addColorStop(0, C.fondo[0]); gr.addColorStop(1, C.fondo[1]); g.fillStyle = gr; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2);
      velocidad(g, X, Y, t * m, 'rgba(255,255,255,.26)', 30, 3400, 8, -0.1 * m, m + 3);
      const esc = min(1.32, X / 300), cara = CARA[tipo], xx = -m * (X * 0.5) + m * dr * 0.7, yy = 24;
      g.translate(xx, yy); g.scale(m * esc, esc); g.translate(-cara[0] - (tipo === 'N' ? 0 : 10), -cara[1]);
      const cl = act.r, R = [-360, -520, 1640, 1860]; g.drawImage(act.c, R[0], R[1], R[2], R[3]); void cl;
      g.restore();
    };
    // las figuras llegan en guardia y con más resolución para el primer plano
    lado(1, e.RA, e.CA, e.tA); lado(-1, e.RV, e.CV, e.tV);
    // filo que separa los paneles
    const w = 7 + 26 * (1 - k) + fin * 90; g.save(); g.globalAlpha = k; FX.poli(g, [X * 0.34 * 1.1 - w, -Y * 1.21, X * 0.34 * 1.1 + w, -Y * 1.21, -X * 0.34 * 1.1 + w, Y * 1.21, -X * 0.34 * 1.1 - w, Y * 1.21]); g.fillStyle = '#fff'; g.fill(); g.restore();
    if (fin > 0 && !e.reducido) { g.fillStyle = `rgba(255,255,255,${fin * 0.9})`; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2); }
  }
  function rotulos(e, t, dur) {                    // texto sin espejo, sobre los paneles
    const { g, X, Y } = e, k = E.saleF(u01(t, 0.08, 0.34)), a = 1 - u01(t, dur - 0.1, dur), N = NOMBRE[e.idioma], m = e.espejo ? -1 : 1, f = min(96, X * 0.23);
    g.save(); g.globalAlpha = a; g.font = `400 ${f}px "Dela Gothic One",sans-serif`; g.lineJoin = 'round'; g.textBaseline = 'middle';
    const pon = (txt, x, y, al, C, b) => { g.save(); g.translate(x, y); g.transform(1, 0, -0.16, 1, 0, 0); g.textAlign = al; g.lineWidth = f * 0.2; g.strokeStyle = b; g.strokeText(txt, 0, 0); g.fillStyle = '#fff'; g.fillText(txt, 0, 0); g.restore(); };
    pon(N[e.tA], m * (-X * 0.93 - (1 - k) * X), min(Y, 640) * 0.66, m > 0 ? 'left' : 'right', 0, e.CA.fondo[0]);
    pon(N[e.tV], m * (X * 0.93 + (1 - k) * X), -min(Y, 640) * 0.66, m > 0 ? 'right' : 'left', 0, e.CV.fondo[0]);
    g.restore();
  }

  // Cámara: zoom hacia un punto + temblor.
  const camara = (e, x, y, z, s) => { const g = e.g; g.translate(s ? s[0] : 0, (s ? s[1] : 0) + 18); g.scale(z, z); g.translate(-x, -y); };
  const TAM = { R: 0.465 }, tv = (e) => TAM[e.tV] || ESC;
  // Nadie se queda congelado: cada pose es una función del tiempo y cabeza, brazo, tela y pelo la siguen con retraso.
  // El ritmo de dibujo (FX.hz) baja solo en equipos lentos.
  const anima = (e, act, fn, t, k, hz) => { hz = hz || FX.hz; const n = floor(t * hz + 1e-6), q = n / hz; return act.pose(e.reducido ? fn(q) : Figura.suelta(fn, q, k == null ? 1 : k), 's' + hz + ':' + n); };
  const mz = Figura.mezcla;
  // Víctima: se mece en guardia, se encoge al ver venir el golpe (tg) y sale despedida pasándose de largo.
  const sufre = (e, tg) => (t) => { const s = t - tg, k = s < 0 ? 0.2 * E.sale(u01(t, tg - 0.32, tg)) : 1 - 0.8 * Math.exp(-13 * s) * cos(24 * s); return k ? mz(GUARDIA[e.tV], HERIDO[e.tV], k) : GUARDIA[e.tV]; };

  // ---- Coreografías ----
  const COREO = {
    // Peón: ráfaga de estocadas y lanzada que atraviesa.
    P: [{
      kanji: '突', nombre: { es: 'Ráfaga de estocadas', en: 'Thrust Flurry' },
      dur: 2.35, golpe: 1.46,
      sonidos: [[0.02, 'whoosh2'], [0.5, 'sword4', 0.7], [0.62, 'hit5', 0.8, 1.15], [0.72, 'sword5', 0.7, 1.1], [0.82, 'hit5', 0.8, 1.3], [0.92, 'sword4', 0.7, 1.2], [1.02, 'hit2', 0.9, 1.1], [1.2, 'tik', 1], [1.46, 'katana', 1], [1.46, 'impact5', 1], [1.6, 'glass59', 0.9], [1.66, 'explosion', 0.6]],
      pinta(e, t) {
        const { g, A, V } = e, xa = pista(t, [[0, -760], [0.46, -258, 'lin'], [1.08, -240], [1.32, -350, 'sale'], [1.4, -350], [1.47, 40, 'entra'], [1.6, 70, 'lin'], [1.95, 330, 'sale'], [2.5, 344, 'lin']]);
        const xv = pista(t, [[0, 240], [0.56, 240], [1.1, 285, 'lin']]), rit = (x) => ((x - 0.46) / 0.1), emb = (x) => { const u = rit(x) - floor(rit(x)); return u < 0.4 ? E.sale(u / 0.4) : 1 - E.ambos((u - 0.4) / 0.6); };
        const atras = pose('P', { torso: -0.12, brazo: 0.35, pN: [0.45, 0.2], pF: [-0.45, 0.45], capa: 0.4 }, 0.02), fuera = pose('P', { torso: 0.48, brazo: -0.34, pN: [0.62, 0.1], pF: [-0.72, 0.55], cabeza: -0.3, capa: 0.6 }, 0.03), agacha = pose('P', { torso: 0.06, brazo: 0.5, pN: [0.75, 0.35], pF: [-0.9, 1.15], cabeza: -0.15, capa: 0.3 }, 0.04), fin = pose('P', { torso: -0.06, brazo: -0.3, pN: [0.2, 0.05], pF: [-0.25, 0.1], capa: 0.15 }, -1.15);
        const pasos = (x) => {
          if (x < 0.46) return carrera('P', x * 24, { brazo: 0.1 }, 0.02);
          if (x < 1.08) { const k = emb(x), d = (hash(floor(rit(x)) * 3) - 0.5) * 0.34, a = mz(atras, fuera, k); a.torso += d * 0.5 * k; a.arma += d * k; return a; }   // cada estocada va a una altura
          return pistaPose(x, [[1.08, atras], [1.3, agacha, 'sale'], [1.4, agacha], [1.45, fuera, 'lin'], [1.95, fuera], [2.25, fin, 'ambos']]);
        };
        const roto = t > 1.6, sac = t > 0.5 && t < 1.1 ? emb(t) * 15 : 0, y = SUELO + (t < 0.46 ? -abs(sin(t * 24)) * 16 : 0);
        const oa = { x: xa + (t > 0.46 && t < 1.08 ? emb(t) * 26 : 0), y, e: ESC }, ov = { x: xv + sac, y: SUELO, e: tv(e), flip: true, rot: t > 0.5 && t < 1.46 ? emb(t) * 0.035 * (t < 1.1 ? 1 : 0) : 0 };
        anima(e, A, pasos, t, 0.8, t < 1.6 ? FX.hz2 : FX.hz); anima(e, V, sufre(e, 0.52), t);
        const z = pista(t, [[0, 1.08], [1.08, 1.12], [1.4, 1.32, 'sale'], [1.6, 1.32], [1.9, 1.02, 'sale'], [2.5, 1.06, 'lin']]), cx = pista(t, [[0, -60], [1.08, 30], [1.4, 0], [1.9, 110, 'sale']]);
        camara(e, cx, 0, z, FX.temblor(t, 1.46, 34, 0.5));
        fondo(e, t, { vel: t > 1.6 && t < 1.95 ? 5200 : 3000, piso: t < 0.46 || (t > 1.4 && t < 1.9) ? 1500 : 0, oscuro: t > 1.1 && t < 1.46 ? 0.45 * u01(t, 1.1, 1.3) : 0 });
        sombra(e, xa); if (!roto) sombra(e, xv);
        if (!roto) V.pinta(g, Object.assign(ov, { brillo: t > 1.46 ? 0.8 : 0 })); else V.rompe(g, ov, t - 1.6, 420, 560, { fuerza: 1.15, vx: -900, sem: 3, cristal: 0.35, luz: e.CV.luz });
        if (t > 1.4 && t < 1.6) for (let i = 3; i > 0; i--) A.pinta(g, Object.assign({}, oa, { x: xa - i * 70, alfa: 0.24, tinte: e.CA.luz }));
        A.pinta(g, oa);
        // ráfaga: cada estocada deja un filo distinto
        for (let i = 0; i < 6; i++) { const t0 = 0.5 + i * 0.1, k = (t - t0) / 0.2, yy = -40 + (hash(i * 3) - 0.5) * 230; tajo(g, xa + 60, yy * 0.55 + 10, xv + 70, yy, 13, k, e.CA.luz); choque(g, xv - 24, yy, 72, (t - t0 - 0.03) / 0.22, e.CA.acento, i); }
        if (t > 1.22 && t < 1.46) { const s = A.punta(oa), k = u01(t, 1.22, 1.34); estrella(g, s[0], s[1], 90 * sin(PI * u01(t, 1.2, 1.44)), 4, '#fff', k * 2, 0.12, 1); }
        if (t > 1.44) tajo(g, -520, 12, 900, 4, 40, (t - 1.44) / 0.4, e.CA.luz);
        esquirlas(g, xv, -10, t - 1.6, 34, 900, CRISTAL[e.bV], 2, 0, 24); onda(g, xv, 0, 420, (t - 1.6) / 0.5, '#fff', 26);
        polvo(g, xa - 60, SUELO, (t - 1.7) / 0.7, 14, 260, 'rgba(255,255,255,.55)', 4);
        impacto(e, t, 1.46, 0.14, xv - 20, 0, (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c, brillo: 0 })); A.pinta(g, Object.assign({}, oa, { tinte: c })); });
      },
    }],

    // Caballo: carga de lanza, silencio y corte que llega después.
    N: [{
      kanji: '疾', nombre: { es: 'Carga del viento', en: 'Wind Charge' },
      dur: 2.75, golpe: 1.58,
      sonidos: [[0, 'whoosh5', 0.8], [0.06, 'thud', 0.8], [0.22, 'thud', 0.8, 1.1], [0.38, 'thud', 0.9], [0.54, 'thud', 0.9, 1.1], [0.7, 'anime3', 0.9], [0.8, 'sword1', 1], [0.84, 'whoosh1', 1, 1.3], [1.2, 'tik', 0.7], [1.58, 'anime1', 1], [1.58, 'impact7', 1], [1.66, 'glass21', 1], [1.72, 'explosion', 0.6]],
      pinta(e, t) {
        const { g, A, V } = e, paso = t > 0.95; void paso;
        const parado = pose('N', { torso: -0.1, cuello: -0.2, pelo: 0.5, cola: 0.4, capa: 0.4, FF: [-0.2, 0.2], FN: [-0.1, 0.1], HF: [-0.2, 0.25], HN: [-0.25, 0.3] }, 0.1), alza = pose('N', { torso: 0.05, cuello: 0.05, pelo: 0.2, cola: 0.2, capa: 0.15 }, -0.9);
        if (t < 0.95) {
          const f = t * 19, y = SUELO + 40 - abs(sin(f)) * 22, x = pista(t, [[0, -560], [0.35, -70, 'sale'], [0.7, 0, 'lin'], [0.82, 620, 'entra'], [0.95, 1500, 'lin']]), oa = { x, y, e: 0.55, rot: 0.05 * sin(f + 0.8), eje: 200 };
          anima(e, A, (x) => galope(x * 19, null, 0.06), t, 0.7); anima(e, V, sufre(e, 0.95), t);
          const xv = pista(t, [[0, 1500], [0.55, 1500], [0.8, 360, 'sale'], [0.95, 120, 'lin']]);
          camara(e, 40, 10, pista(t, [[0, 1.08], [0.95, 1]]), [sin(f * 2) * 5, cos(f * 2) * 6]);
          fondo(e, t, { vel: 5200, piso: 2600 });
          V.pinta(g, { x: xv, y: SUELO, e: tv(e), flip: true });
          sombra(e, x, 1.5);
          for (let i = 3; i > 0; i--) A.pinta(g, Object.assign({}, oa, { x: x - i * 60, alfa: 0.18, tinte: e.CA.luz }));
          A.pinta(g, oa);
          for (let i = 0; i < 5; i++) polvo(g, x - 260 - 40 * hash(i), SUELO + 40, ((t * 3 + i / 5) % 1), 6, 170, 'rgba(255,255,255,.4)', i, 0.5);
          velocidad(g, e.X, e.Y, t, 'rgba(255,255,255,.7)', 9, 7000, 7, 0, 5);
          if (t > 0.72) tajo(g, -1100, -30, 1300, -20, 46, (t - 0.72) / 0.42, e.CA.luz);
          const bl = u01(t, 0.8, 0.88) * (1 - u01(t, 0.88, 0.98)); if (bl && !e.reducido) { g.fillStyle = `rgba(255,255,255,${bl * 0.85})`; g.fillRect(-2000, -2000, 4000, 4000); }
          return;
        }
        const xa = pista(t, [[0.95, 260], [1.3, 400, 'sale'], [2.75, 415, 'lin']]), xv = -190, oa = { x: xa, y: SUELO, e: ESC, rot: pista(t, [[0.95, -0.05], [1.12, -0.24, 'sale'], [1.42, 0, 'ambos']]), eje: 20 }, ov = { x: xv, y: SUELO, e: tv(e), flip: true }, roto = t > 1.72;
        anima(e, A, (x) => pistaPose(max(0.95, x), [[0.95, galope(3)], [1.12, Object.assign({}, parado, { FF: [-0.9, 1.1], FN: [-0.7, 1] })], [1.4, parado], [1.9, parado], [2.3, alza]]), t); anima(e, V, sufre(e, 1.58), t);
        camara(e, pista(t, [[0.95, 60], [1.5, 40], [1.75, -10, 'sale'], [2.75, 80]]), 0, pista(t, [[0.95, 1.04], [1.55, 1.12, 'lin'], [1.75, 1.0, 'sale']]), temblor(t, 1.58, 32, 0.5));
        fondo(e, t, { vel: t > 1.58 ? 2400 : 0, oscuro: t < 1.58 ? 0.55 : 0.55 * (1 - u01(t, 1.58, 1.8)) });
        sombra(e, xa, 1.5); if (!roto) sombra(e, xv);
        if (!roto) V.pinta(g, ov); else V.rompe(g, ov, t - 1.72, 415, 560, { sem: 5, fuerza: 1.05, cristal: 0.35, luz: e.CV.luz });
        A.pinta(g, oa); polvo(g, xa - 150, SUELO, (t - 0.98) / 0.75, 16, 330, 'rgba(255,255,255,.5)', 2);
        // el corte se revela con retraso
        if (t > 1.02 && t < 1.56) { const k = u01(t, 1.02, 1.56); g.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * k})`; g.fillRect(xv - 150, -36, 300 * E.sale(k), 2 + k * 2); }
        tajo(g, xv - 520, -80, xv + 560, 10, 44, (t - 1.56) / 0.5, e.CA.luz); tajo(g, xv - 380, 190, xv + 420, -250, 36, (t - 1.62) / 0.5, e.CA.acento);
        esquirlas(g, xv, -10, t - 1.72, 34, 860, CRISTAL[e.bV], 6, null, 24); onda(g, xv, 0, 460, (t - 1.72) / 0.5, '#fff', 24);
        impacto(e, t, 1.58, 0.14, xv, -10, (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c })); A.pinta(g, Object.assign({}, oa, { tinte: c })); });
      },
      mano: true,
    }],

    // Torre: salto y martillazo con el escudo.
    R: [{
      kanji: '砕', nombre: { es: 'Martillo del castillo', en: 'Castle Hammer' },
      dur: 2.75, golpe: 1.14,
      sonidos: [[0.1, 'riser8', 0.7], [0.4, 'whoosh3', 1], [0.42, 'hit2', 0.7], [0.72, 'whoosh4', 0.9], [1.14, 'boom', 1], [1.14, 'impact6', 1], [1.16, 'explosion', 1], [1.24, 'crack', 1], [1.32, 'glass59', 0.8], [1.6, 'thud', 0.6]],
      pinta(e, t) {
        const { g, A, V } = e, xv = 170, roto = t > 1.28;
        const agacha = pose('R', { torso: 0.5, brazo: -0.2, pN: [0.75, 0.7], pF: [-0.9, 1.35], cabeza: -0.35, capa: 0.2 }, 1.2), sube = pose('R', { torso: 0.05, brazo: -1.9, pN: [0.4, 0.5], pF: [-0.3, 0.9], cabeza: -0.1, capa: -0.5 }, -1.9), cae = pose('R', { torso: 0.25, brazo: -1.7, pN: [0.5, 0.9], pF: [-0.6, 1.2], cabeza: -0.1, capa: 1.1 }, -1.5), pega = pose('R', { torso: 0.62, brazo: 0.05, pN: [0.8, 0.5], pF: [-0.95, 1.4], cabeza: -0.45, capa: 0.9 }, 1.0), fin = pose('R', { torso: 0.05, brazo: 0, pN: [0.12, 0.05], pF: [-0.15, 0.1], capa: 0.1 }, 1.5);
        const xa = pista(t, [[0, -470], [0.2, -240, 'sale'], [0.4, -240], [0.6, -40, 'lin'], [0.98, 60, 'lin'], [1.14, -40, 'lin']]), ya = pista(t, [[0, SUELO], [0.4, SUELO], [0.58, -1150, 'entra'], [0.98, -1150], [1.14, SUELO, 'entra']]);
        const oa = { x: xa, y: ya + (t > 1.14 && t < 1.3 ? 0 : 0), e: 0.465, sy: pista(t, [[0, 1], [0.24, 0.95, 'sale'], [0.4, 0.93], [0.48, 1.14, 'lin'], [0.7, 1], [1.14, 1.08, 'lin'], [1.19, 0.88, 'sale'], [1.4, 1.02, 'ambos'], [1.55, 1]]) }, ov = { x: xv, y: SUELO, e: tv(e), flip: true };
        anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.R], [0.24, agacha, 'sale'], [0.4, agacha], [0.5, sube, 'lin'], [0.98, cae], [1.08, cae], [1.14, pega, 'lin'], [1.9, pega], [2.4, fin, 'ambos']]), t, 0.8, t < 1.3 ? FX.hz2 : FX.hz);
        anima(e, V, (x) => pistaPose(x, [[0, GUARDIA[e.tV]], [0.6, GUARDIA[e.tV]], [0.8, Object.assign({}, GUARDIA[e.tV], { torso: -0.22, cabeza: -0.5, cuello: -0.3 }), 'sale'], [1.1, Object.assign({}, GUARDIA[e.tV], { torso: -0.3, cabeza: -0.42, cuello: -0.3, brazo: -0.9 }), 'entra']]), t);
        const cy = pista(t, [[0, 0], [0.42, 0], [0.62, -260, 'sale'], [0.95, -180], [1.12, 0, 'entra']]);
        camara(e, pista(t, [[0, -60], [0.6, 60], [1.14, 60]]), cy, pista(t, [[0, 1.06], [0.4, 1.14], [0.62, 0.92, 'sale'], [1.14, 1.22, 'entra'], [1.6, 1.02, 'sale'], [2.75, 1.05, 'lin']]), temblor(t, 1.14, 64, 0.85));
        fondo(e, t, { vel: t > 0.45 && t < 1.14 ? 5200 : 900, ang: t > 0.45 && t < 1.14 ? PI / 2 : 0, oscuro: t > 0.6 && t < 1.14 ? 0.3 : 0 });
        if (t > 1.14) { g.save(); grietas(g, 90, SUELO + 20, (t - 1.14) / 0.12, 620, '#07040f', 3, 0.28); grietas(g, 90, SUELO + 18, (t - 1.14) / 0.12, 600, e.CA.luz, 3, 0.28); g.restore(); }
        if (t > 0.55 && t < 1.14) sombra(e, xv - 20, 0.4 + 1.5 * u01(t, 0.6, 1.1)); else sombra(e, xa);
        if (!roto) V.pinta(g, Object.assign(ov, { sy: t > 1.14 ? 0.5 : 1, sx: t > 1.14 ? 1.3 : 1 })); else V.rompe(g, ov, t - 1.28, 415, 400, { sem: 9, fuerza: 1.25, cristal: 0.4, luz: e.CV.luz });
        if (t > 0.98 && t < 1.16) for (let i = 4; i > 0; i--) A.pinta(g, Object.assign({}, oa, { y: ya - i * 110, alfa: 0.2, tinte: e.CA.luz }));
        A.pinta(g, oa);
        polvo(g, -240, SUELO, (t - 0.4) / 0.6, 16, 300, 'rgba(255,255,255,.55)', 1);
        if (t > 1.14) {
          const s = t - 1.14; onda(g, 110, SUELO, 900, s / 0.7, '#fff', 40, 0.22); onda(g, 110, SUELO, 640, (s - 0.08) / 0.6, e.CA.luz, 30, 0.24); polvo(g, 110, SUELO + 10, s / 1.2, 26, 620, 'rgba(255,255,255,.6)', 8, 0.5);
          for (let i = 0; i < 16; i++) { const v = 500 + 700 * hash(i), a = -PI / 2 + (hash(i + 4) - 0.5) * 1.9, px = 110 + cos(a) * v * s, py = SUELO + sin(a) * v * s + 1500 * s * s, r = 14 + 30 * hash(i + 8); if (py < SUELO + 40) { g.save(); g.translate(px, py); g.rotate(s * 9 * (hash(i) - 0.5)); FX.poli(g, [-r, -r * 0.5, r * 0.2, -r, r, 0, r * 0.4, r * 0.8, -r * 0.7, r * 0.6]); g.fillStyle = e.CA.fondo[0]; g.fill(); g.lineWidth = 3; g.strokeStyle = e.CA.luz; g.stroke(); g.restore(); } }
        }
        esquirlas(g, xv, 40, t - 1.28, 34, 950, CRISTAL[e.bV], 12, null, 24);
        impacto(e, t, 1.14, 0.14, 130, 60, (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c })); A.pinta(g, Object.assign({}, oa, { tinte: c })); });
      },
    }],

    // Alfil: círculo sagrado, carga de cristales y rayo.
    B: [{
      kanji: '滅', nombre: { es: 'Rayo sagrado', en: 'Sacred Beam' },
      dur: 2.8, golpe: 1.2, letra: [1.78, 0.02],
      sonidos: [[0.02, 'bell', 0.7], [0.12, 'magic', 1], [0.35, 'buildup', 0.9], [1.2, 'anime2', 1], [1.2, 'bassdrop', 1], [1.24, 'thunder', 0.7], [1.86, 'glass21', 0.8], [1.9, 'healing', 0.7]],
      pinta(e, t) {
        const { g, A, V } = e, xa = -300, xv = 270, flota = -46 * E.ambos(u01(t, 0.1, 0.6)) * (1 - E.ambos(u01(t, 2.2, 2.6))) + sin(t * 5) * 4;
        const alza = pose('B', { torso: -0.12, brazo: -0.95, cabeza: -0.12, capa: 0.5, pelo: 0.6, pN: [0.1, 0.1], pF: [-0.12, 0.25] }, -1.42), lanza = pose('B', { torso: 0.22, brazo: -0.42, cabeza: -0.12, capa: 0.85, pelo: 1, pN: [0.35, 0.2], pF: [-0.3, 0.35] }, -0.05), fin = pose('B', { torso: 0, brazo: -0.05, capa: 0.12, pelo: 0.1 }, -1.45);
        const oa = { x: xa, y: SUELO + flota, e: ESC }, ov = { x: xv + (t > 1.2 && t < 1.86 ? (hash(floor(t * 30)) - 0.5) * 12 : 0), y: SUELO, e: tv(e), flip: true }, roto = t > 1.86;
        const temb = (x, a) => (x > 1.2 && x < 1.9 ? a * sin(x * 47) : 0);
        anima(e, A, (x) => { const p = pistaPose(x, [[0, GUARDIA.B], [0.12, mz(GUARDIA.B, alza, -0.25), 'sale'], [0.35, alza, 'ambos'], [1.05, mz(alza, lanza, -0.12), 'lin'], [1.17, lanza, 'sale'], [1.95, mz(lanza, alza, -0.1), 'lin'], [2.45, fin, 'ambos']]); p.brazo = (p.brazo || 0) + temb(x, 0.03); p.capa = (p.capa || 0) + 0.16 * sin(x * 9) * u01(x, 0.2, 0.6); p.pelo = (p.pelo || 0) + 0.2 * sin(x * 9 - 1) * u01(x, 0.2, 0.6); return p; }, t);
        anima(e, V, (x) => { const p = Object.assign({}, sufre(e, 1.2)(x)); p.torso = (p.torso || 0) + temb(x, 0.05); p.cabeza = (p.cabeza || 0) - temb(x, 0.07); p.capa = (p.capa || 0) - (x > 1.2 ? 0.5 + temb(x, 0.2) : 0); p.pelo = (p.pelo || 0) - (x > 1.2 ? 0.5 + temb(x, 0.25) : 0); return p; }, t);
        camara(e, pista(t, [[0, -120], [1.1, -160], [1.24, 40, 'sale']]), pista(t, [[0, 0], [1.1, -70], [1.24, 0, 'sale']]), pista(t, [[0, 0.98], [1.1, 1.04, 'lin'], [1.24, 1.0, 'sale'], [2.85, 1.06, 'lin']]), t > 1.2 && t < 1.86 ? [(hash(floor(t * 30)) - 0.5) * 16, (hash(floor(t * 30) + 9) - 0.5) * 16] : temblor(t, 1.86, 20, 0.3));
        fondo(e, t, { vel: t > 1.2 && t < 1.86 ? 6000 : 500, oscuro: t < 1.2 ? 0.6 * u01(t, 0, 0.5) : 0.6 * (1 - u01(t, 1.86, 2.3)) });
        const circulo = (x, y, r, k, ap, gi) => {                                // círculo mágico con peones y rombos
          if (k <= 0) return; g.save(); g.translate(x, y); g.scale(1, ap); g.globalAlpha *= k; g.strokeStyle = e.CA.luz; g.lineWidth = 5;
          for (const q of [1, 0.86, 0.5]) { g.beginPath(); g.arc(0, 0, r * q * E.saleF(k), 0, 7); g.stroke(); }
          g.rotate(gi); g.lineWidth = 4; for (const o of [0, PI / 4]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = o + (i * PI) / 2; g.lineTo(cos(a) * r * 0.86 * k, sin(a) * r * 0.86 * k); } g.closePath(); g.stroke(); }
          for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; Emblemas.icono(g, 'PNBRQKBN'[i], cos(a) * r * 0.68 * k, sin(a) * r * 0.68 * k, r * 0.17, e.CA.luz); } g.restore();
        };
        const kc = E.sale(u01(t, 0.05, 0.5)) * (1 - u01(t, 2.0, 2.4)); circulo(xa, SUELO + 6, 250, kc, 0.24, t * 1.2); circulo(xv, SUELO + 6, 230, E.sale(u01(t, 0.55, 0.95)) * (1 - u01(t, 1.9, 2.2)), 0.24, -t * 1.6);
        if (t < 1.86) sombra(e, xv);
        g.save(); g.globalAlpha = 0.55; circulo(xa + 40, -90, 260, kc * 0.9, 1, -t * 0.7); g.restore();
        if (!roto) V.pinta(g, Object.assign(ov, { brillo: t > 1.2 ? 0.55 + 0.35 * sin(t * 60) : 0 }));
        else V.rompe(g, ov, t - 1.86, 415, 600, { sem: 4, sube: true, nx: 6, ny: 10, vida: 0.55, cristal: 0.7, previo: 0.7, luz: e.CA.luz, ret: (cx, cy) => (780 - cx) * 0.0005 + (1200 - cy) * 0.00022 });
        A.pinta(g, oa);
        const s = A.punta(oa), carga = u01(t, 0.4, 1.12);
        if (t > 0.38 && t < 1.2) {                                                // los cristales convergen en la punta
          for (let i = 0; i < 26; i++) { const f = (carga * 2.4 + hash(i)) % 1, a = hash(i + 7) * 7 + t * 3, r = 420 * (1 - E.entra(f)) + 8; if (carga * 2.4 + hash(i) < 0.35) continue; estrella(g, s[0] + cos(a) * r, s[1] + sin(a) * r * 0.8, 15 * f + 4, 4, i % 3 ? e.CA.luz : '#fff', a, 0.35, i); }
          g.save(); g.globalAlpha = 0.5; g.beginPath(); g.arc(s[0], s[1], max(0, 80 * carga + 6 * sin(t * 40)), 0, 7); g.fillStyle = e.CA.luz; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(s[0], s[1], 40 * carga, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
        }
        if (t > 1.2 && t < 2.02) {                                               // rayo
          const k = E.saleF(u01(t, 1.2, 1.3)), a = 1 - E.entra(u01(t, 1.8, 2.02)), w = (96 + 14 * sin(t * 70)) * a, x1 = s[0] + (e.X * 2 + 600) * k;
          for (const [m, c, al] of [[1.55, e.CA.luz, 0.35], [1, e.CA.luz, 0.85], [0.56, '#fff', 1]]) { g.save(); g.globalAlpha = al; g.beginPath(); g.moveTo(s[0] - 20, s[1]); g.quadraticCurveTo(s[0] + 30, s[1] - w * m, s[0] + 190, s[1] - w * m); g.lineTo(x1, s[1] - w * m * 1.12); g.lineTo(x1, s[1] + w * m * 1.12); g.lineTo(s[0] + 190, s[1] + w * m); g.quadraticCurveTo(s[0] + 30, s[1] + w * m, s[0] - 20, s[1]); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); }
          for (let i = 0; i < 12; i++) { const f = (t * 5 + hash(i)) % 1; estrella(g, lerp(s[0], xv + 500, f), s[1] + (hash(i * 3) - 0.5) * w * 3.2, 16 * a, 4, '#fff', f * 5, 0.3, i); }
          choque(g, xv - 40, s[1], 130, ((t - 1.2) * 4.5) % 1, e.CA.fondo[1], floor((t - 1.2) * 4.5));
        }
        onda(g, xv, 0, 420, (t - 1.86) / 0.6, e.CA.luz, 24);
        impacto(e, t, 1.2, 0.12, xv - 20, s[1], (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c, brillo: 0 })); A.pinta(g, Object.assign({}, oa, { tinte: c })); });
      },
    }],

    // Dama: desaparece, seis tajos en un parpadeo y la víctima cae al apoyar el cetro.
    Q: [{
      kanji: '閃', nombre: { es: 'Seis destellos', en: 'Six Flashes' },
      dur: 2.65, golpe: 1.68,
      sonidos: [[0.02, 'dabell', 0.7], [0.24, 'whoosh1', 0.9, 1.4], [0.36, 'sword2', 0.9, 1.1], [0.46, 'sword5', 0.9, 1.2], [0.56, 'katana', 0.8, 1.1], [0.66, 'sword2', 0.9, 1.3], [0.76, 'sword5', 0.9], [0.86, 'katana', 1], [1.06, 'reverse4', 0.35, 2.4], [1.64, 'bamboo', 1], [1.68, 'anime4', 1], [1.7, 'impact9', 1], [1.72, 'glass59', 1], [1.78, 'glass21', 0.8]],
      pinta(e, t) {
        const { g, A, V } = e, xv = -110, roto = t > 1.8;
        const cortes = [[-420, -210, 330, 170], [360, -190, -430, 130], [-400, 40, 380, -60], [-60, -380, 60, 330], [-380, 210, 330, -240], [390, 120, -420, -120]];
        const tajea = pose('Q', { torso: 0.42, brazo: -0.35, cabeza: -0.2, pN: [0.6, 0.45], pF: [-0.65, 0.55], capa: 1, pelo: 1 }, 0.1), gira = pose('Q', { torso: -0.25, brazo: -1.1, pN: [0.35, 0.6], pF: [-0.4, 0.8], capa: 0.9, pelo: 1 }, -2.2), quieta = pose('Q', { torso: 0.02, brazo: -0.45, capa: 0.7, pelo: 0.9, pN: [0.2, 0.05], pF: [-0.2, 0.1] }, -1.5), apoya = pose('Q', { torso: 0, brazo: 0, capa: 0.2, pelo: 0.3 }, -1.505);
        // cada tajo la sacude hacia el lado contrario; después queda suspendida hasta que se rompe
        const sac = (x) => { const n = floor((x - 0.36) / 0.1), s = x - 0.36 - n * 0.1; return x < 0.36 || x > 1.3 ? 0 : (min(n, 5) % 2 ? -1 : 1) * Math.exp(-(n > 5 ? x - 0.86 : s) * 14); };
        anima(e, V, (x) => { const p = Object.assign({}, sufre(e, 0.36)(x)), k = sac(x); p.torso = (p.torso || 0) + 0.2 * k; p.cabeza = (p.cabeza || 0) - 0.22 * k; p.brazo = (p.brazo || 0) + 0.3 * k; return p; }, t, 1, t < 1.05 ? FX.hz2 : FX.hz);
        const ov = { x: xv + 16 * sac(t), y: SUELO, e: tv(e), flip: true, rot: 0.04 * sac(t) };
        camara(e, pista(t, [[0, -120], [0.3, -110], [1.0, -90], [1.12, 90, 'sale'], [1.62, 110, 'lin'], [1.84, 40, 'sale']]), 0, pista(t, [[0, 1.08], [0.3, 1.2, 'sale'], [0.98, 1.3, 'lin'], [1.12, 1.04, 'sale'], [1.62, 1.12, 'lin'], [1.84, 1, 'sale'], [2.85, 1.05, 'lin']]), t > 0.36 && t < 0.98 ? [(hash(floor(t * 20)) - 0.5) * 18, (hash(floor(t * 20) + 3) - 0.5) * 18] : temblor(t, 1.68, 36, 0.55));
        fondo(e, t, { vel: t > 0.3 && t < 1 ? 6500 : t > 1.68 ? 2600 : 0, ang: t > 0.3 && t < 1 ? floor(t * 10) * 0.7 : 0, oscuro: t < 1.68 ? 0.72 * u01(t, 0.1, 0.32) : 0.72 * (1 - u01(t, 1.7, 1.95)) });
        if (!roto) { sombra(e, xv); V.pinta(g, Object.assign(ov, { brillo: t > 0.36 && t < 1 ? (floor(t * 20) % 2) * 0.35 : 0 })); }
        else V.rompe(g, ov, t - 1.8, 415, 540, { sem: 11, nx: 6, ny: 9, fuerza: 1.1, cristal: 0.45, luz: e.CV.luz });
        if (t < 0.32) {                                                           // se desvanece en franjas
          const k = u01(t, 0.18, 0.32); if (t < 0.18) anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.Q], [0.18, mz(GUARDIA.Q, tajea, -0.3), 'sale']]), t); else A.pose(tajea, 't'); const oa = { x: lerp(-430, -390, u01(t, 0, 0.18)), y: SUELO, e: ESC };
          if (k <= 0) { sombra(e, oa.x); A.pinta(g, oa); } else for (let i = 0; i < 12; i++) { g.save(); g.beginPath(); g.rect(-2000, SUELO - 600 + i * 50, 4000, 50 * (1 - k)); g.clip(); A.pinta(g, Object.assign({}, oa, { x: oa.x + (i % 2 ? 1 : -0.4) * 520 * k, alfa: 1 - k * 0.6 })); g.restore(); }
        } else if (t < 1.0) {                                                    // apariciones: una pose congelada por tajo
          const i = min(5, floor((t - 0.34) / 0.1)); if (i >= 0) for (let j = max(0, i - 1); j <= i; j++) { const c = cortes[j], iz = c[2] < c[0]; A.pose(j % 2 ? gira : tajea, j % 2 ? 'gi' : 't'); A.pinta(g, { x: xv + c[2] * 0.72, y: SUELO + c[3] * 0.4 - 40, e: ESC, flip: iz, rot: (iz ? -1 : 1) * 0.12, alfa: j === i ? 1 : 0.35, tinte: j === i ? null : e.CA.luz }); }
        } else {
          const xa = pista(t, [[1.0, 250], [1.3, 330, 'sale']]), oa = { x: xa, y: SUELO, e: ESC }; anima(e, A, (x) => pistaPose(max(1, x), [[1.0, tajea], [1.24, quieta, 'sale'], [1.54, mz(quieta, apoya, -0.35), 'ambos'], [1.66, apoya, 'entra']]), t); sombra(e, xa); if (t < 1.16) for (let i = 3; i > 0; i--) A.pinta(g, Object.assign({}, oa, { x: xa - i * 90, alfa: 0.2, tinte: e.CA.luz })); A.pinta(g, oa); polvo(g, xa - 40, SUELO, (t - 1.02) / 0.6, 12, 240, 'rgba(255,255,255,.45)', 3); onda(g, xa + 92, SUELO, 260, (t - 1.66) / 0.4, '#fff', 14, 0.22);
        }
        cortes.forEach((c, i) => {
          const t0 = 0.34 + i * 0.1; tajo(g, xv + c[0] * 1.5, c[1] * 1.3 - 20, xv + c[2] * 1.5, c[3] * 1.3 - 20, 26, (t - t0) / 0.26, i % 2 ? e.CA.acento : e.CA.luz);
          if (t > t0 + 0.12 && t < 1.68) { g.save(); g.globalAlpha = 0.75 * u01(t, t0 + 0.12, t0 + 0.3); g.beginPath(); g.moveTo(xv + c[0] * 0.42, c[1] * 0.75 - 20); g.lineTo(xv + c[2] * 0.42, c[3] * 0.75 - 20); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
          choque(g, xv + (hash(i) - 0.5) * 90, (hash(i + 4) - 0.5) * 200 - 20, 60, (t - t0 - 0.03) / 0.2, '#fff', i);
        });
        if (t > 1.68) cortes.forEach((c, i) => tajo(g, xv + c[0] * 1.8, c[1] * 1.6 - 20, xv + c[2] * 1.8, c[3] * 1.6 - 20, 30, (t - 1.68) / 0.36, i % 2 ? e.CA.acento : e.CA.luz));
        esquirlas(g, xv, -20, t - 1.8, 40, 980, CRISTAL[e.bV], 15, null, 24); onda(g, xv, -10, 520, (t - 1.8) / 0.5, '#fff', 26);
        impacto(e, t, 1.68, 0.13, xv, -20, (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c, brillo: 0 })); A.pinta(g, { x: 330, y: SUELO, e: ESC, tinte: c }); });
      },
    }],

    // Rey: silencio, un solo tajo que parte la pantalla.
    K: [{
      kanji: '斬', nombre: { es: 'Corte del reino', en: 'Realm Cleaver' },
      dur: 2.7, golpe: 1.3,
      sonidos: [[0.02, 'gong', 0.8], [0.2, 'riser2', 0.9], [0.3, 'thud', 0.6], [0.55, 'thud', 0.6], [1.0, 'tik', 0.8], [1.3, 'sword3', 1], [1.3, 'boom', 1], [1.32, 'impact5', 1], [1.62, 'crack', 0.9], [1.7, 'glass59', 0.9], [1.76, 'explosion', 0.7]],
      pinta(e, t) {
        const { g, A, V } = e, xv = 190, ang = -0.62;
        const camina = (f) => pose('K', { torso: 0.05, brazo: -0.15, pN: [0.32 * sin(f), 0.12 + 0.2 * max(0, cos(f))], pF: [-0.32 * sin(f), 0.12 + 0.2 * max(0, -cos(f))], capa: 0.3 }, 0.9), alza = pose('K', { torso: -0.16, brazo: -1.95, cabeza: 0.06, pN: [0.25, 0.1], pF: [-0.3, 0.2], capa: 0.7 }, -1.72), corta = pose('K', { torso: 0.55, brazo: 0.05, cabeza: -0.35, pN: [0.7, 0.3], pF: [-0.8, 0.85], capa: 1.1 }, 0.62), fin = pose('K', { torso: 0.04, brazo: 0, pN: [0.12, 0.05], pF: [-0.15, 0.1], capa: 0.15 }, 1.5);
        const xa = pista(t, [[0, -420], [0.6, -290, 'lin'], [1.22, -290], [1.3, -120, 'entra'], [1.6, -96, 'sale']]);
        const oa = { x: xa, y: SUELO, e: ESC * 1.04 }, ov = { x: xv + (t > 0.7 && t < 1.3 ? (hash(floor(t * 30)) - 0.5) * 5 : 0), y: SUELO, e: tv(e), flip: true };
        anima(e, A, (x) => (x < 0.55 ? camina(x * 9) : pistaPose(x, [[0.55, camina(0.55 * 9)], [0.95, alza, 'ambos'], [1.22, mz(alza, corta, -0.1), 'ambos'], [1.3, corta, 'lin'], [1.42, mz(alza, corta, 1.05), 'sale'], [2.05, corta], [2.45, fin, 'ambos']])), t, 1, t > 1.2 && t < 1.5 ? FX.hz2 : FX.hz);
        anima(e, V, (x) => { const p = Object.assign({}, sufre(e, 1.3)(x)), m = u01(x, 0.6, 1.2) * (x < 1.3 ? 1 : 0); p.torso = (p.torso || 0) - 0.1 * m + 0.012 * m * sin(x * 60); p.cabeza = (p.cabeza || 0) - 0.16 * m; return p; }, t);
        g.save(); camara(e, pista(t, [[0, -40], [1.2, -90], [1.34, 40, 'sale']]), pista(t, [[0, 0], [0.55, 0], [1.2, -215], [1.34, 0, 'sale']]), pista(t, [[0, 1.04], [0.55, 1.04], [1.2, 0.9], [1.34, 1.08, 'sale'], [3, 1.1, 'lin']]), temblor(t, 1.3, 46, 0.7));
        fondo(e, t, { vel: t > 1.3 ? 1800 : 0, oscuro: t < 1.3 ? 0.78 * u01(t, 0.1, 0.9) : 0.78 * (1 - u01(t, 1.7, 2.2)) });
        const s0 = (A.pose(A.p, A.k), A.punta(oa)), h0 = A.mano(oa);
        if (t > 0.76 && t < 1.32) {                                                // columna de luz sobre la espada
          const k = E.sale(u01(t, 0.76, 1.06)), w = 70 * k + 6 * sin(t * 30); for (const [m, a] of [[2.4, 0.16], [1.3, 0.3], [0.5, 0.9]]) { g.fillStyle = m > 1 ? e.CA.luz : '#fff'; g.globalAlpha = a * k; g.beginPath(); g.moveTo(h0[0] - w * m * 0.35, h0[1]); g.lineTo(s0[0] - w * m, -e.Y * 1.4 - 420); g.lineTo(s0[0] + w * m, -e.Y * 1.4 - 420); g.lineTo(h0[0] + w * m * 0.35, h0[1]); g.fill(); } g.globalAlpha = 1;
          for (let i = 0; i < 22; i++) { const f = (t * (0.7 + hash(i)) + hash(i + 3)) % 1; g.fillStyle = i % 2 ? e.CA.luz : '#fff'; const r = 5 * k * (1 - f); g.beginPath(); g.arc(xa + (hash(i + 8) - 0.5) * 620, SUELO - f * 620, r, 0, 7); g.fill(); }
        }
        sombra(e, xa);
        const d = t > 1.6 ? 150 * E.sale(u01(t, 1.6, 2.2)) : t > 1.44 ? 9 : 0;
        if (t < 1.44) { sombra(e, xv); V.pinta(g, ov); } else if (t < 2.25) V.parte(g, ov, 415, 560, -ang, d / tv(e), 1 - u01(t, 1.95, 2.25), 0.75 * (1 - u01(t, 1.5, 1.9)) + 0.6 * u01(t, 1.85, 2.2));
        A.pinta(g, oa);
        if (t > 1.26) estela(g, xa + 70, -20, 470, -1.9, lerp(-1.9, 0.62, E.saleF(u01(t, 1.26, 1.34))), 170, e.CA.luz, 1 - u01(t, 1.36, 1.72));
        esquirlas(g, xv, -20, t - 1.7, 36, 760, CRISTAL[e.bV], 21, null, 24); onda(g, xv, 0, 480, (t - 1.7) / 0.6, '#fff', 22);
        polvo(g, xa, SUELO, (t - 1.32) / 0.9, 18, 420, 'rgba(255,255,255,.45)', 6);
        impacto(e, t, 1.3, 0.16, xv - 10, -10, (c) => { V.pinta(g, Object.assign({}, ov, { tinte: c })); A.pinta(g, Object.assign({}, oa, { tinte: c })); });
        g.restore();
        // la pantalla entera se parte en diagonal y vuelve a unirse
        const q = u01(t, 1.46, 1.66) * (1 - E.ambos(u01(t, 1.72, 2.0)));
        if (q > 0 && !e.reducido) e.parte(ang, 46 * E.saleF(q));
        if (t > 1.44 && t < 2.0) { const L = e.X * 1.6, c = cos(ang), s = sin(ang), k = 1 - u01(t, 1.6, 2.0), w = 9 * k; FX.poli(g, [-c * L + s * w, -s * L - c * w, c * L + s * w, s * L - c * w, c * L - s * w, s * L + c * w, -c * L - s * w, -s * L + c * w]); g.fillStyle = '#fff'; g.fill(); }
      },
    }],
  };

  class Duelo {
    constructor(o) {
      Object.assign(this, { tA: o.tA, bA: o.bA, tV: o.tV, bV: o.bV, idioma: o.idioma || 'es', reducido: !!o.reducido });
      this.CA = Figura.BANDO[o.bA]; this.CV = Figura.BANDO[o.bV]; this.espejo = o.bA === 'b';
      this.intro = o.corto ? 0 : 0.74; this.variante = (o.v || 0) % COREO[o.tA].length; this.skin = window.Skins && Skins.REMATE[o.skin] ? o.skin : null; this.co = this.skin ? Skins.REMATE[this.skin] : COREO[o.tA][this.variante]; this.dur = this.intro + this.co.dur + 0.12;
      this.mide(o.W, o.H, o.dpr);
      const S = [];
      if (this.intro) S.push([0, 'whoosh2', 0.9, 1.2], [0.14, 'hit5', 0.7, 0.9], [this.intro - 0.06, 'simple9', 0.8]);
      for (const [t, n, v, r] of this.co.sonidos) S.push([t + this.intro, n, v == null ? 1 : v, r || 1]);
      // Voces: el atacante grita al lanzarse y la víctima, al recibir el golpe final.
      const lt = this.co.letra ? this.co.letra[0] : this.co.golpe + 0.15, caballo = (t, dx) => (t === 'N' ? [[dx, 'relincho', 0.8]] : []);
      if (o.voces) { const n = (b, t, h) => 'v' + b + t + (h ? 'h' : 'a'), g = max(0.12, this.co.golpe - 0.34); S.push([this.intro + g, n(o.bA, o.tA), 1], [this.intro + this.co.golpe + 0.07, n(o.bV, o.tV, 1), 1]); if (lt - this.co.golpe > 0.45) S.push([this.intro + lt - 0.2, n(o.bA, o.tA), 0.9, 1.08]); S.push(...caballo(o.tV, this.intro + this.co.golpe + 0.3)); if (this.intro) S.push(...caballo(o.tA, 0.1)); }
      this.sacude = o.vibra ? [[this.intro + this.co.golpe, 45], [this.intro + lt, [30, 40, 70]]] : []; this.iv = 0;
      this.sonidos = S.sort((a, b) => a[0] - b[0]); this.is = 0; this.golpe = this.intro + this.co.golpe;
    }
    mide(W, H, dpr) {
      this.W = W; this.H = H; this.dpr = dpr; this.S = min(W / (W < H ? 850 : 1080), H / 730); this.X = W / 2 / this.S; this.Y = H / 2 / this.S;
      const res = min(0.92, max(0.3, ESC * this.S * dpr * 1.2));
      if (!this.A || abs(this.A.r - res) > 0.05) {
        this.A = new Actor(this.tA, this.bA, res); this.V = new Actor(this.tV, this.bV, res);
        const r2 = min(1.15, 1.32 * this.S * dpr);
        const retrato = (t, b) => { const a = new Actor(t, b, min(0.95, r2)); a.pose(GUARDIA[t], 'g'); return a; };
        this.RA = this.intro ? retrato(this.tA, this.bA) : null; this.RV = this.intro ? retrato(this.tV, this.bV) : null;
      }
    }
    // Copia el cuadro y desplaza sus dos mitades a lo largo del corte.
    parte(ang, d) {
      const g = this.g, k = (this.copia = this.copia || document.createElement('canvas')); k.width = g.canvas.width; k.height = g.canvas.height; k.getContext('2d').drawImage(g.canvas, 0, 0);
      const L = this.X * 3, m = this.espejo ? -1 : 1, co = cos(ang), si = sin(ang);
      for (const s of [-1, 1]) { g.save(); FX.poli(g, [-co * L, -si * L, co * L, si * L, co * L - si * s * L, si * L + co * s * L, -co * L - si * s * L, -si * L + co * s * L]); g.clip(); g.setTransform(1, 0, 0, 1, m * co * d * s * this.S * this.dpr, si * d * s * this.S * this.dpr); g.drawImage(k, 0, 0); g.restore(); }
    }
    suena(t) { while (this.iv < this.sacude.length && this.sacude[this.iv][0] <= t) { try { navigator.vibrate(this.sacude[this.iv][1]); } catch (e) { /* sin vibración */ } this.iv++; }
      while (this.is < this.sonidos.length && this.sonidos[this.is][0] <= t + 0.1) { const [t0, n, v, r] = this.sonidos[this.is++]; Sonido.toca(n, { v, r, retraso: max(0, t0 - t), golpe: true }); } }
    pinta(g, t) {
      this.g = g; const { S, dpr, X, Y } = this;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
      g.save(); g.translate(this.W / 2, this.H / 2); g.scale(S, S);
      const m = this.espejo ? -1 : 1;
      g.save(); g.scale(m, 1);
      if (t < this.intro) presenta(this, t, this.intro); else this.co.pinta(this, min(this.co.dur, t - this.intro));
      g.restore();
      if (t < this.intro) rotulos(this, t, this.intro);
      const lt = this.co.letra, k = (t - (lt ? this.intro + lt[0] : this.golpe + 0.15)) / 0.85, tam = min(330, X * 0.62);
      letra(g, this.co.kanji, m * (lt ? lt[1] : -0.51) * X, -min(Y, 560) * 0.46, tam, k, '#fff', this.CA.fondo[0], -0.1 * m);
      // bandas de cine y salida
      const b = 46 * E.saleF(u01(t, this.intro, this.intro + 0.2)) + max(0, Y - 640); g.fillStyle = '#05030c'; g.fillRect(-X, -Y, X * 2, b); g.fillRect(-X, Y - b, X * 2, b);
      const f = u01(t, this.dur - 0.22, this.dur); if (f) { g.fillStyle = `rgba(5,3,12,${f})`; g.fillRect(-X, -Y, X * 2, Y * 2); }
      g.restore();
    }
  }
  window.Duelo = Duelo; window.DueloKit = { GUARDIA, HERIDO, carrera, galope, pose, fondo, sombra, camara, CRISTAL, NOMBRE, CARA, SUELO, ESC, COREO, tv, anima, sufre, impacto, mz };
})();
