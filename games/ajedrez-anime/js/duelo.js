// Duelos: cada captura es una escena de anime de unos tres segundos. Hay un ataque por tipo de pieza, que se dibuja con el estilo de
// su reparto (estilos.js), y un remate especial por reparto. Los personajes no giran: miran siempre como en el tablero.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math;
  const { E, u01, lerp, hash, pista, velocidad, foco, estrella, choque, chispas, onda, polvo, grietas, letra } = FX;
  const { ESTILO, cae, texto, llama, garra, puno, explota, trama } = Estilos;
  const SUELO = 250, ESC = 0.72;
  const NOMBRE = { es: { P: 'PEÓN', N: 'CABALLO', B: 'ALFIL', R: 'TORRE', Q: 'DAMA', K: 'REY' }, en: { P: 'PAWN', N: 'KNIGHT', B: 'BISHOP', R: 'ROOK', Q: 'QUEEN', K: 'KING' } };
  const CRISTAL = { w: ['#ffffff', '#f3ecda', '#d8d2e0', '#f2c14e'], b: ['#5a5568', '#2f2b3a', '#7df3e6', '#a35bff'] };
  const CARA = { P: 300, N: 300, B: 300, R: 340, Q: 340, K: 330 };                    // altura de la cara sobre los pies
  // Pinta a un personaje con los pies en (x, y). P: pose (expresión y movimiento rígido); q: colocación.
  const pj = (e, a, x, y, P, q) => { const o = Object.assign({ x, y: SUELO + (y || 0), e: ESC, res: e.res, flip: a.flip }, a.b === 'b' && !(q && (q.tinte || q.alfa)) ? { halo: 'rgb(214,200,255)', anchoHalo: 5 } : {}, q); Reparto.pinta(e.g, a.f, a.b, a.t, P, o); return o; };
  const vive = (e, a, t) => (e.reducido ? {} : Object.assign(Reparto.reposo(a.t, t + 3, a === e.A ? 0.2 : 0.6, 0.8), { cierra: false }));
  // Sacudida elástica corta tras un golpe en t0.
  const golpea = (t, t0, f) => (t < t0 ? 0 : f * Math.exp(-9 * (t - t0)) * cos(30 * (t - t0)));
  const eco = (e, a, P, puntos, col, alfa) => { puntos.forEach(([x, y], i) => pj(e, a, x, y, P, { alfa: alfa * (i + 1) / puntos.length, tinte: col })); };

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


  const camara = (e, x, y, z, s) => { const g = e.g; g.translate(s ? s[0] : 0, (s ? s[1] : 0) + 18); g.scale(z, z); g.translate(-x, -y); };
  // Víctima de reserva: vive hasta tg, encaja y cae a los `ret` segundos.
  function victima(e, t, x, y, tg, ret, P, q) {
    const s = t - tg; if (s >= ret) { cae(e.g, e.A.f, e.V, Object.assign({ x, y: SUELO + (y || 0), e: ESC, res: e.res, flip: e.V.flip }, q), s - ret, e.C, CRISTAL[e.V.b], e.X, e.Y); return null; }
    return pj(e, e.V, x, y, s > -0.2 ? Object.assign({ cara: 'g' }, P) : Object.assign(vive(e, e.V, t), P), Object.assign(s > 0 && s < 0.12 ? { brillo: 0.85 } : {}, q));
  }

  // ---- Presentación VS ----
  function presenta(e, t, dur) {
    const { g, X, Y } = e, k = E.saleF(u01(t, 0, 0.26)), fin = u01(t, dur - 0.12, dur), dr = t * 26;
    for (const [m, a, C] of [[1, e.A, e.CA], [-1, e.V, e.CV]]) {
      g.save(); g.translate(m * (1 - k) * -X * 2.3, 0); FX.poli(g, m > 0 ? [-X * 1.1, -Y * 1.1, X * 0.34, -Y * 1.1, -X * 0.34, Y * 1.1, -X * 1.1, Y * 1.1] : [X * 1.1, -Y * 1.1, X * 0.34, -Y * 1.1, -X * 0.34, Y * 1.1, X * 1.1, Y * 1.1]); g.clip();
      const gr = g.createLinearGradient(-m * X, -Y, 0, Y); gr.addColorStop(0, C.fondo[0]); gr.addColorStop(1, C.fondo[1]); g.fillStyle = gr; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2);
      velocidad(g, X, Y, t * m, 'rgba(255,255,255,.26)', 30, 3400, 8, -0.1 * m, m + 3);
      const esc = min(1.75, X / 250), x = -m * X * 0.52 + m * dr * 0.7, z = 1 + 0.05 * E.sale(t / dur); pj(e, a, x, CARA[a.t] * esc * z - SUELO + 30, { cara: t > 0.3 ? 'a' : 'r', luz: 1.2 }, { e: esc * z, res: e.resCerca, flip: a.flip }); g.restore();
    }
    const w = 7 + 26 * (1 - k) + fin * 90; g.save(); g.globalAlpha = k; FX.poli(g, [X * 0.374 - w, -Y * 1.21, X * 0.374 + w, -Y * 1.21, -X * 0.374 + w, Y * 1.21, -X * 0.374 - w, Y * 1.21]); g.fillStyle = '#fff'; g.fill(); g.restore();
    if (fin > 0 && !e.reducido) { g.fillStyle = `rgba(255,255,255,${fin * 0.9})`; g.fillRect(-X * 1.1, -Y * 1.1, X * 2.2, Y * 2.2); }
  }
  function rotulos(e, t, dur) {                    // texto sin espejo, sobre los paneles
    const { g, X, Y } = e, k = E.saleF(u01(t, 0.08, 0.34)), a = 1 - u01(t, dur - 0.1, dur), N = NOMBRE[e.idioma], m = e.espejo ? -1 : 1, f = min(96, X * 0.23);
    g.save(); g.globalAlpha = a; g.font = `400 ${f}px "Dela Gothic One",sans-serif`; g.lineJoin = 'round'; g.textBaseline = 'middle';
    const pon = (txt, x, y, al, b) => { g.save(); g.translate(x, y); g.transform(1, 0, -0.16, 1, 0, 0); g.textAlign = al; g.lineWidth = f * 0.2; g.strokeStyle = b; g.strokeText(txt, 0, 0); g.fillStyle = '#fff'; g.fillText(txt, 0, 0); g.restore(); };
    pon(N[e.tA], m * (-X * 0.93 - (1 - k) * X), min(Y, 640) * 0.66, m > 0 ? 'left' : 'right', e.CA.fondo[0]); pon(N[e.tV], m * (X * 0.93 + (1 - k) * X), -min(Y, 640) * 0.66, m > 0 ? 'right' : 'left', e.CV.fondo[0]); g.restore();
  }

  // ---- Ataques: uno por tipo de pieza ----
  // e.K es el estilo del atacante; sonidos: 'carga', 'bala', 'corte', 'golpe' y 'cae' se cambian por los suyos.
  const COREO = {
    P: {
      kanji: '跳', nombre: { es: 'Salto temerario', en: 'Reckless Leap' }, dur: 2.7, golpe: 1.42,
      sonidos: [[0.3, 'carga', 0.7], [0.55, 'whoosh1', 0.6, 1.2], [0.68, 'whoosh2', 0.7, 1.3], [0.84, 'whoosh1', 0.7, 1.4], [1.0, 'riser8', 0.7], [1.42, 'golpe'], [1.42, 'hit5', 0.9], [1.56, 'cae'], [2.02, 'thud', 0.7]],
      pinta(e, t) {
        const { g, A, K, C } = e, xv = 215, L = [[-320, 0], [-150, 0], [-265, 0], [-40, 0]], s0 = 0.5, d = 0.15, aire = pista(t, [[0.95, 0], [1.24, -900, 'sale'], [1.25, -900], [1.42, -(Reparto.alto(e.V.f, e.V.b, e.V.t) - 40) * ESC, 'entra']]);
        let x, y = 0, P = { cara: 'r' }, rot = 0; const pasos = t - s0;
        if (t < s0) { const c = u01(t, 0, s0); x = L[0][0]; P = { cara: c > 0.45 ? 'a' : 'r', dy: 16 * E.sale(c), sy: 1 - 0.05 * c, luz: 1.4 * c }; }
        else if (t < s0 + 3 * d) { const i = floor(pasos / d), k = (pasos - i * d) / d; x = lerp(L[i][0], L[i + 1][0], E.ambos(k)); y = -120 * sin(PI * k); rot = 0.22 * (L[i + 1][0] > L[i][0] ? 1 : -1) * sin(PI * k); P = { cara: 'a', luz: 1 }; }
        else if (t < 1.42) { x = lerp(L[3][0], xv, u01(t, 0.95, 1.24)); y = aire; P = { cara: 'a', luz: 1.3 }; }
        else { const k = u01(t, 1.46, 2.02); x = lerp(xv, -95, E.sale(k)); y = lerp(aire, 0, k * k) - 170 * sin(PI * k); rot = -2 * PI * E.ambos(k) * (e.reducido ? 0 : 1); P = { cara: 'a', luz: 0.9, sy: 1 - golpea(t, 2.02, 0.1) }; }
        camara(e, pista(t, [[0, -120], [0.9, 0], [1.42, 120], [2.2, 60]]), pista(t, [[0.95, 0], [1.24, -150, 'sale'], [1.42, 0, 'entra']]), pista(t, [[0, 1.16], [0.5, 1.26], [0.95, 1.05, 'sale'], [1.42, 1.28, 'entra'], [2, 1.05, 'sale']]), FX.temblor(t, 1.42, 40, 0.5));
        fondo(e, t, { vel: t > 0.95 && t < 1.42 ? 5200 : 1800, ang: t > 0.95 && t < 1.42 ? -1.2 : 0, oscuro: 0.3 * u01(t, 0, 0.4) * (1 - u01(t, 1.4, 1.6)) }); sombra(e, x, 0.8 * (1 - min(0.7, -y / 900))); if (t < 1.56) sombra(e, xv, 1 + 0.35 * u01(t, 1.2, 1.4));
        const ch = t > 1.42 ? 0.5 * E.saleF(u01(t, 1.42, 1.5)) : 0; victima(e, t, xv, 0, 1.42, 0.16, t > 1.05 && t < 1.42 ? { cara: 'g' } : {}, { sy: 1 - ch, sx: 1 + ch * 0.4 });
        if (t < s0) K.carga(g, x, SUELO - 150, 130, t, u01(t, 0, 0.3), C);
        if (t > s0 && t < 1.42) eco(e, A, P, [3, 2, 1].map((i) => { const q = t - i * 0.035; if (q < s0 + 3 * d) { const j = max(0, min(2, floor((q - s0) / d))), k = max(0, min(1, (q - s0 - j * d) / d)); return [lerp(L[j][0], L[j + 1][0], E.ambos(k)), -120 * sin(PI * k)]; } return [x, y + i * 70]; }), C[0], 0.4);
        pj(e, A, x, y, P, { rot, eje: 150 });
        impacto(e, t, 1.42, 0.13, xv, SUELO - 260, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c, sy: 0.7, sx: 1.2 }); pj(e, A, x, y, { cara: 'a' }, { tinte: c }); });
        K.golpe(g, xv, SUELO - 200, 230, (t - 1.5) / 0.55, C, 2); grietas(g, xv, SUELO + 4, u01(t, 1.42, 1.6) * (1 - u01(t, 2.4, 2.7)), 330, 'rgba(8,4,20,.7)', 3); polvo(g, x, SUELO, (t - 2.02) / 0.5, 10, 170, 'rgba(255,255,255,.6)', 3);
      },
    },
    N: {
      kanji: '駆', nombre: { es: 'Carga imparable', en: 'Unstoppable Charge' }, dur: 2.85, golpe: 1.86,
      sonidos: [[0.24, 'carga', 0.8], [0.5, 'whoosh2', 0.8], [0.6, 'corte', 0.8], [0.82, 'whoosh1', 0.8, 1.1], [0.92, 'corte', 0.8, 1.1], [1.14, 'whoosh2', 0.8, 1.2], [1.24, 'corte', 0.8, 1.2], [1.62, 'thud', 0.8], [1.86, 'golpe'], [1.92, 'cae'], [1.86, 'hit2', 0.8]],
      pinta(e, t) {
        const { g, A, K, C } = e, xv = 60, T0 = [0.48, 0.8, 1.12], D = 0.24, R = e.X + 380; let x = -330, P = { cara: 'r' }, rot = 0, y = 0, vivo = true; const i = T0.findIndex((a) => t >= a && t < a + 0.32);
        if (t < 0.48) { const k = u01(t, 0.08, 0.34); rot = -0.24 * E.sale(k) + 0.24 * E.entra(u01(t, 0.38, 0.48)); y = -34 * sin(PI * min(1, k * 0.8)); P = { cara: k > 0.4 ? 'a' : 'r', rot: 0.08 * k, luz: 1.3 * k }; }
        else if (i >= 0) { const k = (t - T0[i]) / D; x = i ? lerp(-R, R, k) : lerp(-330, R, k); y = -60 * abs(sin(k * PI * 2)); rot = 0.12; P = { cara: 'a', luz: 1 }; vivo = k < 1; }
        else { const k = E.saleF(u01(t, 1.42, 1.62)); x = lerp(-R, 330, k); rot = 0.16 * (1 - k); P = { cara: t < 2.1 ? 'a' : 'r', luz: 1.2, rot: -0.05 * u01(t, 2.1, 2.4) }; }
        const golpe = T0.reduce((s, a) => s + golpea(t, a + 0.11, 0.13), 0), lento = t > 1.44 && t < 1.86;
        camara(e, pista(t, [[0, -150], [0.48, 0], [1.42, 30], [1.62, 110, 'sale'], [2.6, 130, 'lin']]), 0, pista(t, [[0, 1.2], [0.48, 1.04, 'sale'], [1.42, 1.08], [1.62, 1.2, 'sale'], [1.86, 1.24, 'lin'], [2.1, 1.05, 'sale']]), FX.temblor(t, i >= 0 ? T0[i] + 0.1 : 1.86, i >= 0 ? 24 : 42, 0.4));
        fondo(e, t, { vel: lento ? 60 : 6200, piso: lento ? 0 : 1900, oscuro: lento ? 0.55 : 0 }); if (vivo) sombra(e, x); if (t < 1.92) sombra(e, xv);
        victima(e, t, xv, 0, 1.86, 0.06, t > 0.58 ? { cara: 'g', rot: golpe } : {}, { rot: golpe * 0.6 });
        if (t < 0.5) K.carga(g, x, SUELO - 200, 190, t, u01(t, 0, 0.3), C);
        if (vivo) { if (t > 0.48 && t < 1.6) eco(e, A, P, [[x - 270, y], [x - 180, y], [x - 90, y]], C[0], 0.45); pj(e, A, x, y, P, { rot, eje: 20 }); }
        T0.forEach((a, j) => { const h = [-60, -210, 70][j]; K.corte(g, -R * 0.7, h + (j - 1) * 120, R * 0.7, h - (j - 1) * 90, 40, (t - a - 0.04) / 0.34, C); choque(g, xv, SUELO - 170 + (j - 1) * 80, 120, (t - a - 0.09) / 0.26, C[0], j); polvo(g, xv, SUELO, (t - a) / 0.45, 10, 330, 'rgba(255,255,255,.5)', j); });
        if (lento) K.corte(g, -300, 90, 420, -160, 26, 0.3 + 0.1 * u01(t, 1.6, 1.86), C);
        impacto(e, t, 1.86, 0.12, xv, 30, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c }); pj(e, A, x, 0, P, { tinte: c }); }); K.golpe(g, xv, SUELO - 180, 250, (t - 1.93) / 0.55, C, 5);
      },
    },
    B: {
      kanji: '斜', nombre: { es: 'Lluvia en diagonal', en: 'Diagonal Rain' }, dur: 2.8, golpe: 1.82,
      sonidos: [[0.4, 'carga', 0.9], [1.0, 'bala', 0.7, 1.1], [1.11, 'hit5', 0.6, 1.2], [1.2, 'bala', 0.7, 1.2], [1.31, 'hit5', 0.6, 1.3], [1.4, 'bala', 0.7, 1.3], [1.51, 'hit5', 0.7, 1.1], [1.62, 'riser8', 0.7], [1.82, 'golpe'], [1.9, 'cae']],
      pinta(e, t) {
        const { g, A, K, C } = e, xa = -285, xv = 225, sube = E.ambos(u01(t, 0.1, 0.6)) * (1 - E.ambos(u01(t, 2.1, 2.5))), y = -70 * sube + 5 * sin(t * 3) * sube, n = 5, B = (i) => { const a = -2.6 + i * 0.5; return [xa + 60 + cos(a) * 230, SUELO - 250 + sin(a) * 190 - 60]; };
        const tiro = (i) => 1.0 + i * 0.1, golpes = [0, 1, 2, 3, 4].reduce((s, i) => s + golpea(t, tiro(i) + 0.13, 0.09), 0), P = t < 0.62 ? { cierra: t > 0.12, rot: 0.05 * sube, luz: 0 } : { cara: t < 2.3 ? 'a' : 'r', luz: 1.4, rot: -0.05 };
        camara(e, pista(t, [[0, -200], [0.6, -180], [1.0, 20, 'sale'], [1.6, 60], [1.82, 170, 'entra'], [2.3, 20, 'sale']]), pista(t, [[0, -40], [1, 0]]), pista(t, [[0, 1.2], [0.6, 1.3], [1.0, 1, 'sale'], [1.82, 1.26, 'entra'], [2.3, 1.03, 'sale']]), FX.temblor(t, 1.82, 44, 0.5));
        fondo(e, t, { vel: t > 1 && t < 1.9 ? 4600 : 900, ang: 0.35, oscuro: 0.5 * sube }); sombra(e, xa, 1 - 0.3 * sube); if (t < 1.9) sombra(e, xv);
        victima(e, t, xv, 0, 1.82, 0.08, t > 1.12 ? { cara: 'g', rot: golpes } : {}, {});
        if (t < 1.2) K.carga(g, xa, SUELO - 180 + y, 190, t, sube * (1 - u01(t, 1, 1.2)), C); pj(e, A, xa, y, P);
        for (let i = 0; i < n; i++) { const [bx, by] = B(i), k0 = E.pasa(u01(t, 0.45 + i * 0.07, 0.7 + i * 0.07)), k = u01(t, tiro(i), tiro(i) + 0.13), dx = xv - bx, dy = SUELO - 170 + (i - 2) * 26 - by, an = Math.atan2(dy, dx); if (k0 <= 0 || k >= 1) { choque(g, xv - 30, SUELO - 170 + (i - 2) * 30, 95, (t - tiro(i) - 0.13) / 0.24, C[0], i); continue; } K.bala(g, bx + dx * E.entra(k), by + dy * E.entra(k), max(1, 30 * k0), lerp(-0.6, an, u01(t, 0.8, 0.95)), t, C, i, A.b); }
        const gk = u01(t, 1.7, 1.82), gr = E.sale(u01(t, 1.46, 1.68)); if (gr > 0 && t < 1.82) { const bx = lerp(-60, xv, E.entra(gk)), by = lerp(-250, SUELO - 180, E.entra(gk)); K.bala(g, bx, by, 95 * gr, 0.95, t, C, 9, A.b); }
        impacto(e, t, 1.82, 0.13, xv, 60, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c }); }); K.golpe(g, xv, SUELO - 180, 280, (t - 1.88) / 0.6, C, 7);
      },
    },
    R: {
      kanji: '砕', nombre: { es: 'Derrumbe', en: 'Collapse' }, dur: 2.9, golpe: 1.78,
      sonidos: [[0.2, 'carga', 0.6], [0.72, 'thud', 1, 0.8], [0.72, 'impact7', 0.8], [0.9, 'crack', 0.8], [1.02, 'explosion', 0.7], [1.2, 'whoosh1', 0.8], [1.58, 'hit5', 1], [1.78, 'boom', 1], [1.78, 'golpe'], [1.84, 'cae']],
      pinta(e, t) {
        const { g, A, K, C } = e, x0 = -270, xv = 200, vy = pista(t, [[1.02, 0], [1.4, -330, 'sale'], [1.58, -340, 'lin'], [1.78, 0, 'entra']]);
        const ya = pista(t, [[0.12, 0], [0.42, -230, 'sale'], [0.52, -230], [0.72, 0, 'entra'], [1.16, 0], [1.5, -650, 'sale'], [1.58, -590, 'entra'], [1.78, -(Reparto.alto(e.V.f, e.V.b, e.V.t) * 0.55) * ESC, 'entra'], [1.98, -300, 'sale'], [2.2, 0, 'entra']]), xa = pista(t, [[1.16, x0], [1.5, xv - 20], [1.78, xv], [2.2, -60, 'lin']]);
        const P = { cara: t > 0.3 ? 'a' : 'r', luz: 1.2, sy: 1 - golpea(t, 0.72, 0.13) - golpea(t, 2.2, 0.1), sx: 1 + golpea(t, 0.72, 0.09) };
        camara(e, pista(t, [[0, -170], [0.72, -150], [1.02, 80, 'sale'], [2.4, 60]]), pista(t, [[0.12, 0], [0.42, -90, 'sale'], [0.72, 0, 'entra'], [1.02, 0], [1.4, -230, 'sale'], [1.6, -230], [1.78, 0, 'entra']]), pista(t, [[0, 1.15], [0.72, 1.22], [1.02, 1.05, 'sale'], [1.5, 1.05], [1.78, 1.2, 'entra'], [2.3, 1.02, 'sale']]), FX.temblor(t, t < 1.5 ? 0.72 : 1.78, t < 1.5 ? 46 : 60, 0.6));
        fondo(e, t, { vel: t > 1.05 && t < 1.8 ? 5600 : 500, ang: t > 1.05 && t < 1.8 ? -PI / 2 : 0, oscuro: 0.25 }); grietas(g, x0, SUELO + 4, u01(t, 0.72, 0.86), 260, 'rgba(8,4,20,.75)', 2);
        // la grieta corre por el suelo hasta los pies de la víctima
        const kc = E.ambos(u01(t, 0.78, 1.02)); if (kc > 0) { g.strokeStyle = 'rgba(8,4,20,.8)'; g.lineJoin = 'round'; g.lineWidth = 12; g.beginPath(); for (let i = 0; i <= 12 * kc; i++) g.lineTo(lerp(x0 + 90, xv, i / 12), SUELO + 8 + (i % 2 ? 12 : -9)); g.stroke(); g.strokeStyle = C[1]; g.lineWidth = 4; g.stroke(); if (kc < 1) chispas(g, lerp(x0 + 90, xv, kc), SUELO, 0.3, 9, 130, C[1], floor(t * 30), -PI / 2, 2); }
        sombra(e, xa, 1 - min(0.6, -ya / 700)); if (t < 1.84) sombra(e, xv, 1 - min(0.5, -vy / 600));
        if (t > 1.02 && t < 1.5) { const h = 420 * E.saleF(u01(t, 1.02, 1.16)) * (1 - E.entra(u01(t, 1.24, 1.5))); for (let i = -2; i < 3; i++) { const w = 34 - abs(i) * 6, hh = h * (1 - abs(i) * 0.24); FX.poli(g, [xv + i * 44 - w, SUELO + 10, xv + i * 50, SUELO - hh, xv + i * 44 + w, SUELO + 10]); g.fillStyle = i % 2 ? C[0] : C[1]; g.fill(); } polvo(g, xv, SUELO, (t - 1.02) / 0.5, 14, 280, 'rgba(255,255,255,.6)', 2); }
        const ch = 0.4 * E.saleF(u01(t, 1.78, 1.83)); victima(e, t, xv, t < 1.78 ? vy : 0, 1.78, 0.06, t > 1.0 ? { cara: 'g' } : {}, { rot: 0.5 * sin(PI * u01(t, 1.02, 1.78)), eje: 200, sy: 1 - ch, sx: 1 + ch * 0.5 });
        if (t < 0.45) K.carga(g, x0, SUELO - 180, 180, t, u01(t, 0, 0.2), C); if (t > 1.2 && t < 1.78) eco(e, A, P, [[xa, ya + (t < 1.5 ? 130 : -130)], [xa, ya + (t < 1.5 ? 65 : -65)]], C[0], 0.4); pj(e, A, xa, ya, P, { rot: t > 1.95 && t < 2.2 ? 0.06 : 0 });
        onda(g, x0, SUELO, 420, (t - 0.72) / 0.45, '#fff', 24, 0.2); choque(g, xv, SUELO - 560, 150, (t - 1.58) / 0.2, C[0], 3);
        impacto(e, t, 1.78, 0.13, xv, SUELO - 90, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c, sy: 0.6, sx: 1.25 }); pj(e, A, xa, ya, P, { tinte: c }); }); K.golpe(g, xv, SUELO - 120, 270, (t - 1.86) / 0.6, C, 4); grietas(g, xv, SUELO + 4, u01(t, 1.78, 1.9), 420, 'rgba(8,4,20,.75)', 8); polvo(g, xa, SUELO, (t - 2.2) / 0.5, 12, 230, 'rgba(255,255,255,.6)', 6);
      },
    },
    Q: {
      kanji: '舞', nombre: { es: 'Danza de seis filos', en: 'Dance of Six Blades' }, dur: 3.05, golpe: 1.98,
      sonidos: [[0.28, 'carga', 0.8], [0.56, 'whoosh1', 0.6, 1.3], ...[0, 1, 2, 3, 4, 5].map((i) => [0.68 + i * 0.11, i % 2 ? 'corte' : 'sword4', 0.75, 1 + i * 0.06]), [1.5, 'reverse4', 0.5], [1.98, 'katana'], [1.98, 'golpe', 0.9], [2.06, 'cae']],
      pinta(e, t) {
        const { g, A, K, C, X, Y } = e, xv = 70, N = 6, T0 = 0.66, D = 0.11, i = floor((t - T0) / D), lugar = (j) => { const a = -PI / 2 + j * 2.3; return [xv + cos(a) * 270, -80 + sin(a) * 110]; }, heridas = [0, 1, 2, 3, 4, 5].reduce((s, j) => s + golpea(t, T0 + j * D + 0.03, j % 2 ? 0.11 : -0.11), 0);
        if (t < 0.5) {                                                                // primer plano: la mirada
          const k = E.saleF(u01(t, 0, 0.2)); fondo(e, t, { vel: 2600, oscuro: 0.25 }); g.save(); FX.poli(g, [-X * 1.2, -150 * k - 34, X * 1.2, -150 * k + 34, X * 1.2, 150 * k + 34, -X * 1.2, 150 * k - 34]); g.clip(); g.fillStyle = e.CA.fondo[0]; g.fillRect(-X * 1.2, -Y, X * 2.4, Y * 2); velocidad(g, X, Y, t, C[0], 26, 4200, 9, 0, 4); const z = 1.95 + t * 0.25; pj(e, A, 0, 338 * z - SUELO, { cara: t > 0.24 ? 'a' : 'r', luz: 1.8 * u01(t, 0.2, 0.3) }, { e: z, res: e.resCerca }); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-X * 1.2, s * 150 * k - 34); g.lineTo(X * 1.2, s * 150 * k + 34); g.stroke(); } return;
        }
        const quieta = t > 1.36, negro = t > 1.4 && t < 1.98 ? 0.72 : 0.35;
        camara(e, pista(t, [[0.5, 0], [1.36, 60], [1.6, 190, 'sale'], [1.98, 200, 'lin'], [2.3, 90, 'sale']]), 0, pista(t, [[0.5, 1.02], [1.3, 1.1], [1.6, 1.24, 'sale'], [1.98, 1.28, 'lin'], [2.3, 1.03, 'sale']]), FX.temblor(t, i >= 0 && i < N ? T0 + i * D : 1.98, i < N ? 16 : 34, 0.3));
        fondo(e, t, { vel: quieta ? 40 : 3800, oscuro: negro }); sombra(e, xv, t < 2.06 ? 1 : 0);
        for (let j = 0; j < N; j++) { const [x, y] = lugar(j), q = t - T0 - j * D; if (q > -0.02 && q < 0.2 && y < 0) pj(e, A, x, y, { cara: 'a' }, { alfa: 1 - max(0, q) / 0.2, tinte: q > 0.06 ? C[0] : null }); }
        victima(e, t, xv, 0, 1.98, 0.08, t > T0 ? { cara: 'g', rot: heridas } : {}, {});
        for (let j = 0; j < N; j++) { const a = j * 1.05 + 0.4, q = (t - T0 - j * D) / 0.36; K.corte(g, xv - cos(a) * 330, SUELO - 180 - sin(a) * 330, xv + cos(a) * 330, SUELO - 180 + sin(a) * 330, 30, q, C); }
        if (quieta) { const k = E.saleF(u01(t, 1.36, 1.56)), x = lerp(-120, 345, k); if (k < 0.98) eco(e, A, { cara: 'a' }, [[x - 160, 0], [x - 80, 0]], C[0], 0.4); sombra(e, x); pj(e, A, x, 0, { cierra: t > 1.6 && t < 2.35, cara: t > 2.35 ? 'a' : 'r', rot: 0.03, luz: t > 2.35 ? 1.2 : 0 }); }
        if (t > 1.5 && t < 1.98) estrella(g, xv, SUELO - 180, 170 * sin(PI * u01(t, 1.72, 1.98)), 4, '#fff', t * 2, 0.08, 1);
        impacto(e, t, 1.98, 0.12, xv, 60, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c }); }); K.golpe(g, xv, SUELO - 180, 250, (t - 2.05) / 0.55, C, 9);
      },
    },
    K: {
      kanji: '王', nombre: { es: 'Decreto real', en: 'Royal Decree' }, dur: 3.1, golpe: 1.9,
      sonidos: [[0.36, 'carga', 1], [0.5, 'riser2', 0.6], [0.95, 'boom', 0.7], [1.42, 'gong', 0.6], [1.62, 'bala', 0.9, 0.8], [1.9, 'golpe'], [1.9, 'boom', 1], [1.98, 'cae'], [1.98, 'thunder', 0.5]],
      pinta(e, t) {
        const { g, A, K, C, X, Y } = e, xa = -270, xv = 230, cerca = t < 0.72, ruge = t > 0.32 && t < 0.72;
        if (cerca) { const z = 1.45 + 0.35 * E.sale(t / 0.72), v = ruge ? 7 : 0; fondo(e, t, { vel: 2200, oscuro: 0.35 }); foco(g, 0, 0, 250, (X + Y) * 1.6, 44, C[0], floor(t * 14), 0.02); if (ruge) for (let i = 0; i < 3; i++) onda(g, 0, 20, 760, ((t - 0.32) * 2.2 + i / 3) % 1, C[1], 30); K.carga(g, 0, 60, 330, t, u01(t, 0, 0.3), C); pj(e, A, (hash(floor(t * 30)) - 0.5) * v * 2, 330 * z - SUELO + 26, { cara: ruge ? 'a' : 'r', luz: ruge ? 2 : 0.6, dy: ruge ? -10 : 8 * u01(t, 0, 0.3) }, { e: z, res: e.resCerca }); return; }
        const k = E.sale(u01(t, 0.8, 1.35)), gig = 2.15, baja = E.entra(u01(t, 1.66, 1.9));
        camara(e, 0, pista(t, [[0.72, -60], [1.35, -40], [1.9, 20, 'entra']]), pista(t, [[0.72, 1.12], [1.35, 0.92, 'sale'], [1.66, 0.92], [1.9, 1.16, 'entra'], [2.4, 1.02, 'sale']]), FX.temblor(t, 1.9, 64, 0.7));
        fondo(e, t, { vel: 1400, ancho: 1.5, oscuro: 0.45 * k * (1 - u01(t, 2.3, 2.7)) }); foco(g, 0, -120, 330, (X + Y) * 1.6, 40, 'rgba(255,255,255,.14)', floor(t * 10), 0.02);
        // el rey gigante de energía se alza detrás
        const ag = k * (1 - u01(t, 2.15, 2.6)); if (ag > 0) { pj(e, A, -20, 190 + (1 - k) * 420, { cara: 'a' }, { e: ESC * gig, alfa: 0.75 * ag, tinte: C[0], res: e.res }); pj(e, A, -20, 190 + (1 - k) * 420, { cara: 'a', luz: 2 }, { e: ESC * gig, alfa: 0.5 * ag, res: e.resCerca }); }
        sombra(e, xa); if (t < 1.98) sombra(e, xv, 1 + baja * 0.6); const tem = t > 1 && t < 1.9 ? (hash(floor(t * 30)) - 0.5) * 9 : 0, ch = 0.45 * E.saleF(u01(t, 1.9, 1.95));
        victima(e, t, xv + tem, 0, 1.9, 0.08, t > 1 ? { cara: 'g' } : {}, { sy: 1 - ch, sx: 1 + ch * 0.45 }); K.carga(g, xa, SUELO - 190, 190, t, 1 - u01(t, 1.6, 1.9), C); pj(e, A, xa, 0, { cara: t < 2.3 ? 'a' : 'r', luz: 1.4, dy: -8 * k });
        if (t > 1.4 && t < 1.9) { const q = E.pasa(u01(t, 1.4, 1.62)); K.bala(g, xv, lerp(-Y - 60 + 150 * q, SUELO - 200, baja), 150 * q, PI / 2, t, C, 4, A.b); }
        impacto(e, t, 1.9, 0.15, xv, SUELO - 120, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c, sy: 0.6, sx: 1.3 }); pj(e, A, xa, 0, { cara: 'a' }, { tinte: c }); });
        if (t > 1.9 && t < 2.5) { const q = u01(t, 1.9, 2.5), w = 190 * (1 - E.ambos(q)); g.globalAlpha = 1 - q; for (const [m, c] of [[1, C[0]], [0.65, C[1]], [0.32, '#fff']]) { g.fillStyle = c; g.fillRect(xv - w * m, -Y * 2, w * m * 2, Y * 2 + SUELO + 10); } g.globalAlpha = 1; }
        K.golpe(g, xv, SUELO - 150, 320, (t - 1.98) / 0.65, C, 6); grietas(g, xv, SUELO + 4, u01(t, 1.9, 2.05), 480, 'rgba(8,4,20,.8)', 5); onda(g, xv, SUELO, 760, (t - 1.9) / 0.6, '#fff', 34, 0.22);
      },
    },
  };

  // ---- Remate especial de cada reparto: lo puede hacer cualquier pieza ----
  const ESPECIAL = {
    yokai: {
      kanji: '魂', nombre: { es: 'Puerta de los espíritus', en: 'Gate of Spirits' }, dur: 3.3, golpe: 2.1,
      sonidos: [[0.2, 'gong', 0.8], [0.7, 'espiritu', 1], [1.0, 'boom', 0.5], [1.25, 'llama', 0.8], [1.5, 'llama', 0.8, 1.2], [1.75, 'llama', 0.9, 1.3], [2.1, 'impact7'], [2.1, 'katana', 0.8], [2.18, 'magic']],
      pinta(e, t) {
        const { g, A, K, C, X, Y } = e, xa = -300, xv = 170, k = E.pasa(u01(t, 0.3, 0.8)), ab = E.ambos(u01(t, 0.85, 1.25)) * (1 - E.entra(u01(t, 2.3, 2.6))), hz = 96;
        camara(e, pista(t, [[0, -160], [0.6, 0], [1.3, 90], [2.1, 150, 'entra'], [2.6, 20, 'sale']]), 0, pista(t, [[0, 1.2], [0.6, 1, 'sale'], [2.1, 1.22, 'entra'], [2.6, 1.02, 'sale']]), FX.temblor(t, 2.1, 46, 0.5)); fondo(e, t, { vel: 300, oscuro: 0.68 });
        // luna y torii
        g.fillStyle = '#ffe9c9'; g.globalAlpha = 0.9 * k; g.beginPath(); g.arc(xv, -190, 170, 0, 7); g.fill(); g.globalAlpha = 1; const T = (x, y, w, h) => { g.fillStyle = '#150a1e'; g.fillRect(x - 7, y - 7, w + 14, h + 14); g.fillStyle = '#c4242f'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, w, h * 0.18); }; g.save(); g.translate(xv, SUELO - 6); g.scale(1, max(0.01, k)); T(-215, -470, 42, 470); T(173, -470, 42, 470); T(-245, -400, 490, 34); g.beginPath(); g.moveTo(-320, -545); g.quadraticCurveTo(0, -490, 320, -545); g.lineTo(296, -478); g.quadraticCurveTo(0, -432, -296, -478); g.closePath(); g.fillStyle = '#150a1e'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd97a'; g.stroke(); g.restore();
        if (ab > 0) { const w = 170 * ab, gr = g.createRadialGradient(xv, SUELO - 190, 10, xv, SUELO - 190, 230); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, C[1]); gr.addColorStop(1, 'rgba(20,8,40,.9)'); g.fillStyle = gr; g.fillRect(xv - w, SUELO - 366, w * 2, 360); for (let i = 0; i < 7; i++) { g.globalAlpha = 0.6 * ab; llama(g, xv + (hash(i) - 0.5) * 2 * w, SUELO - 10, 34 + 20 * hash(i + 4), t, C, i); } g.globalAlpha = 1; }
        sombra(e, xa); if (t < 2.18) sombra(e, xv); const tira = E.entra(u01(t, 1.9, 2.1));
        // máscaras espectrales: el propio reparto, en energía
        const M = 'QBRNPK'.replace(A.t, '').split(''); const esp = (i) => { const q = (t - 1.05 - i * 0.12) / 0.95, a = i * 1.26 + q * 5.2, R = lerp(330, 40, E.entra(max(0, min(1, q)))); return [q, xv + cos(a) * R * 1.15, -40 + sin(a) * R * 0.45, sin(a)]; };
        const capa = (del) => M.forEach((m, i) => { const [q, x, y, z] = esp(i); if (q <= 0 || q >= 1 || z > 0 !== del) return; pj(e, { f: A.f, b: A.b, t: m }, x, y, { cara: 'a' }, { e: ESC * (0.5 + 0.12 * z), alfa: 0.9 * min(1, q * 6), tinte: C[0] }); pj(e, { f: A.f, b: A.b, t: m }, x, y, { cara: 'a', luz: 2 }, { e: ESC * (0.5 + 0.12 * z), alfa: 0.55 * min(1, q * 6) }); });
        capa(false); victima(e, t, xv, 0, 2.1, 0.08, t > 1 ? { cara: 'g', rot: 0.05 * sin(t * 30) } : {}, { sx: 1 - 0.25 * tira, sy: 1 + 0.12 * tira }); capa(true); K.carga(g, xa, SUELO - 190, 180, t, 1 - u01(t, 1.9, 2.1), C); pj(e, A, xa, -30 * ab, { cara: t > 0.7 && t < 2.6 ? 'a' : 'r', cierra: t > 0.12 && t < 0.6, luz: 1.5 });
        impacto(e, t, 2.1, 0.14, xv, 50, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c }); }); K.golpe(g, xv, SUELO - 190, 300, (t - 2.17) / 0.65, C, 4); void X; void Y;
      },
    },
    vivas: {
      kanji: '重', nombre: { es: 'Yunque de cien toneladas', en: 'Hundred-Ton Anvil' }, dur: 3.2, golpe: 1.75,
      sonidos: [[0.3, 'muelle', 0.8], [0.62, 'tik'], [0.86, 'tik'], [1.05, 'riser8', 0.8, 0.8], [1.75, 'boom'], [1.75, 'animepunch'], [1.75, 'thud'], [2.18, 'muelle'], [2.3, 'boing'], [2.86, 'dabell', 0.7]],
      pinta(e, t) {
        const { g, A, C, Y } = e, xa = -260, xv = 210, cy = pista(t, [[1.05, -Y - 420], [1.75, SUELO, 'entra'], [2.1, SUELO], [2.3, -Y - 420, 'entra']]), ch = t < 1.75 ? 0 : t < 2.18 ? 0.84 : 0.84 * (1 - E.pasa(u01(t, 2.18, 2.3))), rie = t > 2.35 ? abs(sin(t * 13)) : 0;
        camara(e, pista(t, [[0, -120], [0.7, 0], [1.75, 110, 'entra'], [2.4, 0, 'sale']]), pista(t, [[1, 0], [1.4, -70], [1.75, 20, 'entra']]), pista(t, [[0, 1.2], [0.7, 1.02, 'sale'], [1.75, 1.2, 'entra'], [2.3, 1, 'sale']]), FX.temblor(t, 1.75, 70, 0.6)); fondo(e, t, { vel: 500 }); sombra(e, xa); sombra(e, xv, t < 1.75 ? lerp(1, 1.8, u01(t, 0.6, 1.7)) : 1.6);
        if (t > 2.3) victima(e, t, xv, 0, 1.75, 0.55, { cara: 'g' }, {}); else victima(e, t, xv, 0, 1.75, 9, t > 0.8 ? { cara: 'g' } : {}, { sy: 1 - ch, sx: 1 + ch * 0.75 });
        pj(e, A, xa, -26 * rie, { cara: t < 0.3 ? 'r' : t < 1.75 ? (floor(t * 6) % 2 ? 'a' : 'r') : 'a', rot: -0.06 * u01(t, 0.4, 0.7) * (1 - u01(t, 1.75, 1.9)), luz: t > 1.7 ? 1 : 0 });
        if (t > 0.55 && t < 1.7) texto(g, '!', xv, -170, 150, 0.05 * sin(t * 40), C[0], '#131c3c', E.pasa(u01(t, 0.55, 0.75)));
        if (cy > -Y - 400) { const w = 190; g.save(); g.translate(xv, cy); g.rotate(t < 1.75 ? 0.07 * sin(t * 18) : 0); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#10142c'; g.fillStyle = '#4c5470'; g.beginPath(); g.moveTo(-w * 0.75, 0); g.lineTo(w * 0.75, 0); g.lineTo(w * 0.62, -50); g.quadraticCurveTo(w * 0.3, -80, w * 0.34, -130); g.lineTo(w, -140); g.lineTo(w, -250); g.lineTo(-w * 0.75, -250); g.quadraticCurveTo(-w * 1.3, -240, -w * 1.55, -215); g.quadraticCurveTo(-w * 1.1, -140, -w * 0.34, -130); g.quadraticCurveTo(-w * 0.3, -80, -w * 0.62, -50); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-w * 0.72, -240, w * 1.66, 20); g.scale(e.espejo ? -1 : 1, 1); texto(g, '100 t', (e.espejo ? -1 : 1) * w * 0.12, -190, 70, 0, '#fff', '#10142c'); g.restore(); }
        impacto(e, t, 1.75, 0.13, xv, SUELO - 60, (c) => { pj(e, A, xa, 0, { cara: 'a' }, { tinte: c }); }); ESTILO.vivas.golpe(g, xv, SUELO - 120, 260, (t - 1.82) / 0.45, C, 2); grietas(g, xv, SUELO + 4, u01(t, 1.75, 1.85), 420, 'rgba(8,4,20,.7)', 3); polvo(g, xv, SUELO, (t - 1.75) / 0.6, 16, 420, 'rgba(255,255,255,.8)', 5); if (t > 2.35) for (let i = 0; i < 3; i++) { const u = ((t - 2.35) * 1.4 + i / 3) % 1; g.globalAlpha = 1 - u; g.save(); g.translate(xa + 150 + u * 70, SUELO - 300 - u * 130 - i * 20); g.scale(e.espejo ? -1 : 1, 1); texto(g, 'JA', 0, 0, 56, 0.1, '#fff', '#131c3c'); g.restore(); g.globalAlpha = 1; }
      },
    },
    bestias: {
      kanji: '狩', nombre: { es: 'La hora de la jauría', en: 'Hour of the Pack' }, dur: 3.1, golpe: 2.0,
      sonidos: [[0.3, 'boom', 0.5], [1.02, 'rugido', 1], [1.3, 'sword1'], [1.48, 'sword1', 1, 1.15], [1.66, 'sword1', 1, 1.3], [2.0, 'impact5'], [2.0, 'hit2'], [2.08, 'crack']],
      pinta(e, t) {
        const { g, A, K, C, X, Y } = e, xa = -290, xv = 190, osc = E.ambos(u01(t, 0, 0.3)) * (1 - E.ambos(u01(t, 2.0, 2.2))), Z = [1.28, 1.46, 1.64], her = Z.reduce((s, z, i) => s + golpea(t, z + 0.05, i % 2 ? 0.14 : -0.14), 0), x = t < 1.95 ? xa : lerp(xa, -140, E.sale(u01(t, 1.95, 2.15)));
        camara(e, pista(t, [[0, -120], [0.7, 0], [1.28, 90], [2.0, 160, 'entra'], [2.5, 20, 'sale']]), 0, pista(t, [[0, 1.14], [0.9, 1.02], [2.0, 1.25, 'entra'], [2.5, 1.02, 'sale']]), FX.temblor(t, t < 1.9 ? 1.02 : 2, t < 1.9 ? 26 : 52, 0.55)); fondo(e, t, { vel: 200, oscuro: 0.86 * osc });
        // ojos en la oscuridad: se abren de dos en dos, y son de este mismo reparto
        for (let i = 0; i < 9; i++) { const k = u01(t, 0.32 + i * 0.07, 0.42 + i * 0.07) * (1 - u01(t, 1.95, 2.05)); if (k <= 0) continue; const px = lerp(-X * 0.92, X * 0.92, (i + 0.5) / 9), py = -70 - 190 * hash(i + 2) * min(1, Y / 420), r = 17 + 15 * hash(i + 6), cie = ((t * 0.9 + hash(i)) % 1) < 0.08 ? 0.1 : 1; for (const m of [-1, 1]) { g.save(); g.translate(px + m * r * 1.5, py); g.rotate(m * 0.35); g.scale(1, k * cie); g.fillStyle = e.CA.ojo; g.beginPath(); g.ellipse(0, 0, r, r * 0.55, 0, 0, 7); g.fill(); g.fillStyle = '#0b0716'; g.beginPath(); g.ellipse(0, 0, r * 0.2, r * 0.5, 0, 0, 7); g.fill(); g.restore(); } }
        sombra(e, x); if (t < 2.08) sombra(e, xv); victima(e, t, xv, 0, 2.0, 0.08, t > 0.7 ? { cara: 'g', rot: her, dx: t < 1.2 ? (hash(floor(t * 30)) - 0.5) * 8 : 0 } : {}, {}); if (t > 0.9 && t < 1.3) for (let i = 0; i < 3; i++) onda(g, xa, SUELO - 230, 620, ((t - 0.9) * 2.5 + i / 3) % 1, C[1], 26); pj(e, A, x, 0, { cara: t > 0.95 && t < 2.6 ? 'a' : 'r', luz: 2 * u01(t, 0.3, 0.6), dy: t > 0.95 && t < 1.3 ? -16 : 0, sy: t > 0.95 && t < 1.3 ? 1.04 : 1 });
        Z.forEach((z, i) => garra(g, xv, SUELO - 190, 640, [-0.75, 0.75, 0.05][i], (t - z) / 0.4, C, 4));
        impacto(e, t, 2.0, 0.14, xv, 50, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c }); pj(e, A, x, 0, { cara: 'a' }, { tinte: c }); }); K.golpe(g, xv, SUELO - 190, 270, (t - 2.07) / 0.55, C, 3);
      },
    },
    mechas: {
      kanji: '砲', nombre: { es: 'Cañón orbital', en: 'Orbital Cannon' }, dur: 3.2, golpe: 1.95,
      sonidos: [[0.25, 'glitch', 0.8], [0.6, 'tik', 1, 1.3], [0.78, 'tik', 1, 1.3], [0.96, 'tik', 1, 1.5], [1.5, 'riser5'], [1.95, 'rayo'], [1.95, 'boom'], [1.95, 'explosion', 0.8], [2.5, 'glitch', 0.6]],
      pinta(e, t) {
        const { g, A, C, X, Y } = e, xa = -290, xv = 190, L = E.saleF(u01(t, 0.3, 1.0)), q = u01(t, 1.95, 2.7), W = 230 * E.saleF(u01(t, 1.95, 2.02)) * (1 - E.ambos(u01(t, 2.4, 2.75)));
        camara(e, pista(t, [[0, -140], [0.5, 60], [1.95, 110], [2.6, 20]]), pista(t, [[1.1, 0], [1.5, -70], [1.95, 0, 'entra']]), pista(t, [[0, 1.2], [0.5, 1.05, 'sale'], [1.5, 0.96], [1.95, 1.12, 'entra'], [2.7, 1.02]]), t > 1.95 && t < 2.55 ? FX.temblor(1.95 + ((t - 1.95) % 0.2), 1.95, 26, 0.4) : null); fondo(e, t, { vel: 700, oscuro: 0.5 });
        g.strokeStyle = C[1]; g.globalAlpha = 0.22; g.lineWidth = 2; g.beginPath(); for (let i = -9; i <= 9; i++) { g.moveTo(i * 90, -Y * 1.3); g.lineTo(i * 90, 96); g.moveTo(-X * 1.3, i * 90); g.lineTo(X * 1.3, i * 90); } g.stroke(); g.globalAlpha = 1;
        sombra(e, xa); if (t < 2.02) sombra(e, xv); victima(e, t, xv, 0, 1.95, 0.1, t > 0.9 ? { cara: 'g' } : {}, {}); ESTILO.mechas.carga(g, xa, SUELO - 190, 180, t, 1 - u01(t, 1.8, 1.95), C); pj(e, A, xa, 0, { cara: t > 0.45 && t < 2.6 ? 'a' : 'r', luz: 1.6 });
        if (t < 1.95) { const s = lerp(420, 185, L), p = floor(t * 8) % 2; g.save(); g.translate(xv, SUELO - 180); g.rotate((1 - L) * 1.4); g.strokeStyle = t > 1.0 ? '#ff3b4e' : C[1]; g.lineWidth = 8; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(a * s, b * s * 0.6); g.lineTo(a * s, b * s); g.lineTo(a * s * 0.6, b * s); } g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, s * 0.6, 0, 7); g.moveTo(-s * 0.75, 0); g.lineTo(s * 0.75, 0); g.moveTo(0, -s * 0.75); g.lineTo(0, s * 0.75); g.stroke(); g.restore(); if (t > 1.05 && p) { g.save(); g.translate(xv, SUELO - 420); g.scale(e.espejo ? -1 : 1, 1); texto(g, 'LOCK ON', 0, 0, 54, 0, '#ff3b4e', '#0d1a33'); g.restore(); } const f = u01(t, 1.3, 1.95); if (f > 0) { g.globalAlpha = 0.7; g.fillStyle = '#ff3b4e'; g.fillRect(xv - 3, -Y * 1.6, 6, Y * 1.6 + SUELO); g.globalAlpha = 1; estrella(g, xv, -min(Y * 0.86, 470), 190 * f, 8, '#fff', t * 3, 0.2, 2); estrella(g, xv, -min(Y * 0.86, 470), 120 * f, 6, C[1], -t * 4, 0.25, 4); } }
        if (W > 1) { for (const [m, c] of [[1.35, C[0]], [1, C[1]], [0.62, '#fff']]) { const w = W * m * (0.94 + 0.06 * sin(t * 70)); g.globalAlpha = m > 1 ? 0.55 : 1; g.fillStyle = c; g.fillRect(xv - w, -Y * 2, w * 2, Y * 2 + SUELO + 6); g.beginPath(); g.ellipse(xv, SUELO + 6, w * 1.25, w * 0.2, 0, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 3; i++) onda(g, xv, SUELO + 6, 620, (q * 3 + i / 3) % 1, C[1], 22, 0.2); }
        if (!e.reducido && t > 1.95 && t < 2.03) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-X * 2, -Y * 2, X * 4, Y * 4); } explota(g, xv, SUELO - 90, 300, (t - 2.35) / 0.7, C, 6); grietas(g, xv, SUELO + 6, u01(t, 2.3, 2.5), 400, C[0], 4);
      },
    },
    banda: {
      kanji: '拳', nombre: { es: 'Cien puñetazos', en: 'Hundred Fists' }, dur: 3.2, golpe: 2.05,
      sonidos: [[0.25, 'scratch', 0.9], [0.5, 'whoosh1', 0.8], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [0.72 + i * 0.1, i % 3 ? 'hit5' : 'animepunch', 0.62 + i * 0.03, 1 + 0.03 * i]), [2.05, 'hit1'], [2.05, 'boom', 0.8], [2.13, 'glass59'], [2.5, 'cheer', 0.4]],
      pinta(e, t) {
        const { g, A, C, X, Y } = e, xa = pista(t, [[0.4, -330], [0.66, -210, 'sale'], [1.75, -190], [1.95, -270], [2.05, -40, 'entra'], [2.6, -60]]), xv = 180, raf = t > 0.66 && t < 1.78, tem = raf ? (hash(floor(t * 30)) - 0.5) * 0.18 : 0, piel = A.b === 'w' ? '#ffd9b8' : '#d99a6c';
        camara(e, pista(t, [[0, -160], [0.66, 60, 'sale'], [1.78, 90], [2.05, 150, 'entra'], [2.6, 20, 'sale']]), 0, pista(t, [[0, 1.2], [0.66, 1.08, 'sale'], [1.78, 1.18, 'lin'], [2.05, 1.3, 'entra'], [2.6, 1.02, 'sale']]), raf ? [(hash(floor(t * 30)) - 0.5) * 14, (hash(floor(t * 30) + 9) - 0.5) * 14] : FX.temblor(t, 2.05, 60, 0.6)); fondo(e, t, { vel: 5200, oscuro: 0.1 }); g.save(); trama(g, X * 0.7, -Y * 0.6, min(X, 420), 'rgba(10,7,19,.35)', 34); trama(g, -X * 0.8, Y * 0.35, min(X, 360), 'rgba(10,7,19,.3)', 30); g.restore();
        sombra(e, xa); if (t < 2.13) sombra(e, xv); victima(e, t, xv, t > 1.78 && t < 2.05 ? -10 : 0, 2.05, 0.08, t > 0.7 ? { cara: 'g', rot: tem, dx: tem * 90 } : {}, { rot: tem * 0.4 }); if (t < 0.66) ESTILO.banda.carga(g, xa, SUELO - 190, 190, t, u01(t, 0, 0.2), C); pj(e, A, xa, 0, { cara: t > 0.3 ? 'a' : 'r', rot: raf ? 0.05 * sin(t * 55) : 0, luz: 0.8 });
        if (raf) { const n = floor(t * 30); for (let i = 0; i < 12; i++) { const s = n * 13 + i, u = hash(s), x = lerp(xa + 60, xv + 20, 0.25 + 0.75 * u), y = SUELO - 60 - 330 * hash(s + 3), r = 30 + 24 * hash(s + 5); g.globalAlpha = 0.45 + 0.55 * u; puno(g, x, y, r, (hash(s + 7) - 0.5) * 0.5, piel, '#14101f'); } g.globalAlpha = 1; for (let i = 0; i < 3; i++) estrella(g, xv - 30 + (hash(n + i) - 0.5) * 170, SUELO - 180 + (hash(n + i + 5) - 0.5) * 300, 70 + 40 * hash(n + i + 8), 9, i ? '#fff' : C[1], hash(n + i), 0.4, i + n); for (let i = 0; i < 4; i++) { const a = 0.72 + i * 0.26; if (t < a) continue; g.save(); g.translate(xa - 40 + i * 120, -190 - (i % 2) * 90); g.scale(e.espejo ? -1 : 1, 1); texto(g, 'オラ', 0, 0, 74, i % 2 ? 0.14 : -0.12, C[1], '#0a0713', 1.5 - 0.5 * E.saleF(u01(t, a, a + 0.14))); g.restore(); } }
        if (t > 1.8 && t < 2.2) { const k = E.entra(u01(t, 1.85, 2.05)), z = E.pasa(u01(t, 1.8, 1.95)); if (t < 2.05) puno(g, lerp(xa + 70, xv - 70, k), SUELO - 170, 120 * z, -0.12, piel, '#14101f'); }
        impacto(e, t, 2.05, 0.15, xv, 60, (c) => { pj(e, e.V, xv, 0, { cara: 'g' }, { tinte: c, rot: 0.3 }); pj(e, A, xa, 0, { cara: 'a' }, { tinte: c }); }); ESTILO.banda.golpe(g, xv, SUELO - 180, 320, (t - 2.12) / 0.6, C, 4);
      },
    },
  };

  class Duelo {
    // v: 'S' = remate especial del reparto; si no, el ataque propio de la pieza.
    constructor(o) {
      Object.assign(this, { tA: o.tA, bA: o.bA, tV: o.tV, bV: o.bV, idioma: o.idioma || 'es', reducido: !!o.reducido });
      const f = o.fA || Reparto.puesta[o.bA], fv = o.fV || Reparto.puesta[o.bV]; this.espejo = o.bA === 'b';
      // el caballo está dibujado de perfil hacia la izquierda: se coloca mirando al rival desde el primer cuadro y ya no cambia
      const act = (fa, b, t, ataca) => ({ f: fa, b, t, v: Reparto.vista(fa, b, t), flip: t === 'N' && ataca }); this.A = act(f, o.bA, o.tA, true); this.V = act(fv, o.bV, o.tV, false);
      this.CA = Reparto.bando(o.bA, f); this.CV = Reparto.bando(o.bV, fv); this.C = Reparto.fuego(o.bA, f); this.K = ESTILO[f]; this.especial = o.v === 'S'; this.co = this.especial ? ESPECIAL[f] : COREO[o.tA];
      this.intro = o.corto ? 0 : 0.74; this.dur = this.intro + this.co.dur + 0.12; this.mide(o.W, o.H, o.dpr);
      const S = []; if (this.intro) S.push([0, 'whoosh2', 0.9, 1.2], [0.14, 'hit5', 0.7, 0.9], [this.intro - 0.06, 'simple9', 0.8]);
      for (const [t, n, v, r] of this.co.sonidos) S.push([t + this.intro, this.K.son[n] || n, v == null ? 1 : v, r || 1]);
      // Voces: gritan los que tienen garganta humana; las bestias rugen y los mechas no hablan.
      const grita = { yokai: 1, vivas: 1.25, banda: 1.05 }, voz = (a, t, h, v) => { if (o.voces && grita[a.f]) S.push([t, a.t === 'N' ? 'relincho' : 'v' + a.b + a.t + (h ? 'h' : 'a'), v, grita[a.f]]); }; voz(this.A, this.intro + max(0.12, this.co.golpe - 0.34), 0, 1); voz(this.V, this.intro + this.co.golpe + 0.07, 1, 1);
      this.sacude = o.vibra ? [[this.intro + this.co.golpe, [45, 40, 70]]] : []; this.iv = 0; this.sonidos = S.sort((a, b) => a[0] - b[0]); this.is = 0; this.golpe = this.intro + this.co.golpe;
    }
    mide(W, H, dpr) { this.W = W; this.H = H; this.dpr = dpr; this.S = min(W / (W < H ? 850 : 1080), H / 730); this.X = W / 2 / this.S; this.Y = H / 2 / this.S; const r = min(1.5, ESC * this.S * dpr * 1.12); if (this.res !== r) { this.res = r; this.resCerca = min(2, 1.7 * this.S * dpr); this.A.foto = this.V.foto = null; } }
    // Dibuja de antemano lo que va a salir, para que el primer golpe no dé un tirón.
    calienta() { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); for (const a of [this.A, this.V]) { for (const cara of ['r', 'a', 'g']) Reparto.pinta(g, a.f, a.b, a.t, { cara, cierra: true }, { x: 0, y: 0, e: 1, res: this.res }); if (this.intro) for (const cara of ['r', 'a']) Reparto.pinta(g, a.f, a.b, a.t, { cara }, { x: 0, y: 0, e: 1, res: this.resCerca }); } Estilos.foto(this.V, this.res); }
    suena(t) { while (this.iv < this.sacude.length && this.sacude[this.iv][0] <= t) { try { navigator.vibrate(this.sacude[this.iv][1]); } catch (e) { /* sin vibración */ } this.iv++; }
      while (this.is < this.sonidos.length && this.sonidos[this.is][0] <= t + 0.1) { const [t0, n, v, r] = this.sonidos[this.is++]; Sonido.toca(n, { v, r, retraso: max(0, t0 - t), golpe: true }); } }
    pinta(g, t) {
      this.g = g; const { S, dpr, X, Y } = this, m = this.espejo ? -1 : 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.save(); g.translate(this.W / 2, this.H / 2); g.scale(S, S); g.save(); g.scale(m, 1);
      if (t < this.intro) presenta(this, t, this.intro); else this.co.pinta(this, min(this.co.dur, t - this.intro));
      g.restore(); g.globalAlpha = 1;
      if (t < this.intro) rotulos(this, t, this.intro);
      const k = (t - this.golpe - 0.2) / 0.95; letra(g, this.co.kanji, -0.5 * m * X, -min(Y, 560) * 0.46, min(330, X * 0.62), k, '#fff', this.CA.fondo[0], -0.1 * m);
      if (k > 0.04 && k < 1) { const q = E.saleF(u01(k, 0.04, 0.2)), f = min(40, X * 0.085); g.save(); g.globalAlpha = q * (k > 0.8 ? (1 - k) * 5 : 1); g.font = `900 ${f}px "Zen Kaku Gothic New",sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center'; const s = this.co.nombre[this.idioma], y = min(Y - 84, 330); g.lineJoin = 'round'; g.lineWidth = f * 0.32; g.strokeStyle = this.CA.fondo[0]; g.strokeText(s, (1 - q) * -60 * m, y); g.fillStyle = '#fff'; g.fillText(s, (1 - q) * -60 * m, y); g.restore(); }
      const b = 46 * E.saleF(u01(t, this.intro, this.intro + 0.2)) + max(0, Y - 640); g.fillStyle = '#05030c'; g.fillRect(-X, -Y, X * 2, b); g.fillRect(-X, Y - b, X * 2, b);
      const f = u01(t, this.dur - 0.22, this.dur); if (f) { g.fillStyle = `rgba(5,3,12,${f})`; g.fillRect(-X, -Y, X * 2, Y * 2); }
      g.restore();
    }
  }
  const KANJI = Object.values(COREO).concat(Object.values(ESPECIAL)).map((c) => c.kanji).join('') + 'ゴドンバキカオラ¡PUMZSBNKLF!JACTR100t.';
  window.Duelo = Duelo; window.DueloKit = { fondo, sombra, camara, CRISTAL, NOMBRE, CARA, SUELO, ESC, COREO, ESPECIAL, impacto, KANJI }; void lerp;
})();
