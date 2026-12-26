// El remate propio de cada skin. Sirve para las seis piezas: la figura cambia, la coreografía es la de su skin.
// Misma gramática que duelo.js: todo sale de t (s), sin azar.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math, TAU = PI * 2;
  const { E, u01, lerp, hash, pista, pistaPose, foco, estrella, choque, tajo, onda, polvo, esquirlas, grietas, temblor, poli } = FX;
  const { GUARDIA, carrera, pose, fondo, sombra, camara, CRISTAL, SUELO, ESC, tv, anima, sufre, impacto, mz } = DueloKit, { mota, rayo, REMATE } = Skins;
  const con = (a, b) => Object.assign({}, a, b), vibra = (t, k, s) => (hash(floor(t * 30) + (s || 0)) - 0.5) * k;
  // Poses comunes a las seis piezas: el caballo va a cuatro patas.
  const arma = (t) => (t === 'N' ? pose('N', { torso: -0.34, cuello: -0.12, FF: [-0.95, 1.3], FN: [-0.7, 1.15], HF: [0.3, 0.2], HN: [0.4, 0.25], pelo: 0.4, cola: 0.4, capa: 0.3 }, -1.5) : pose(t, { torso: -0.16, brazo: -0.75, pN: [0.45, 0.35], pF: [-0.35, 0.3], cabeza: 0.05, capa: 0.35, pelo: 0.3 }, t === 'R' ? -1.2 : -1.75));
  const baja = (t) => (t === 'N' ? pose('N', { torso: 0.22, cuello: 0.2, FF: [-0.5, 0.1], FN: [-0.25, 0.1], HF: [0.35, 0.3], HN: [0.45, 0.3], pelo: 1, cola: 0.9, capa: 0.9 }, 0.25) : pose(t, { torso: 0.46, brazo: 0.05, pN: [0.72, 0.55], pF: [-0.75, 0.7], cabeza: -0.28, capa: 0.9, pelo: 0.9 }, t === 'R' ? 1 : 0.35));
  const alto = (t) => (t === 'N' ? pose('N', { torso: -0.08, cuello: -0.05, pelo: 0.3, cola: 0.3, capa: 0.3 }, -1.1) : pose(t, { torso: -0.05, brazo: -0.2, pN: [0.14, 0.05], pF: [-0.18, 0.08], capa: 0.25, pelo: 0.25 }, t === 'R' ? 1.42 : -1.15));
  const pinta2 = (e, oa, ov) => (c) => { if (ov) e.V.pinta(e.g, con(ov, { tinte: c, brillo: 0 })); if (oa) e.A.pinta(e.g, con(oa, { tinte: c, brillo: 0 })); };
  const lleva = (e, id, x, y, R, q, n, sem, vx) => { if (q <= 0 || q >= 1) return; const k = E.sale(q); for (let i = 0; i < n; i++) { const a = hash(i + sem) * TAU, d = R * (0.25 + 0.85 * hash(i * 1.7 + sem)) * k; mota(e.g, id, x + cos(a) * d + (vx || 0) * q, y + sin(a) * d * 0.85 - 60 * q, 13 + 20 * hash(i * 2.3 + sem), i, q * 2 + i, 1 - E.entra(q)); } };

  // ---- Ronin del Cerezo: el silencio, una línea, y la víctima florece ----
  REMATE.sakura = {
    kanji: '散', nombre: { es: 'Corte de los mil pétalos', en: 'Thousand Petal Cut' }, dur: 3.3, golpe: 1.02, letra: [2.12, -0.42],
    sonidos: [[0.02, 'bamboo', 0.9], [0.25, 'whoosh4', 0.7], [0.72, 'tik', 1], [1.02, 'katana', 1], [1.06, 'sword2', 0.8, 1.2], [1.95, 'dabell', 0.9], [2.08, 'glass21', 0.8], [2.1, 'magic', 0.9], [2.1, 'impact6', 0.8]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, xv = 150, xa = pista(t, [[0, -390], [0.72, -370, 'lin'], [0.98, -370], [1.06, 385, 'entra'], [3.3, 405, 'lin']]), roto = t > 2.08, pausa = u01(t, 1.06, 1.3) * (1 - u01(t, 2.02, 2.1));
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv, y: SUELO, e: tv(e), flip: true };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA[e.tA]], [0.5, arma(e.tA), 'ambos'], [0.98, arma(e.tA)], [1.04, baja(e.tA), 'lin'], [1.45, baja(e.tA)], [1.95, alto(e.tA), 'ambos'], [3.3, alto(e.tA)]]), t, 0.8, t > 0.9 && t < 1.3 ? FX.hz2 : FX.hz); anima(e, V, sufre(e, 2.02), t);
      camara(e, pista(t, [[0, -120], [0.98, -170, 'lin'], [1.1, 180, 'sale'], [3.3, 205, 'lin']]), 0, pista(t, [[0, 1.05], [0.95, 1.28, 'ambos'], [1.1, 1.02, 'sale'], [2, 1.1, 'lin'], [2.12, 1, 'sale'], [3.3, 1.05, 'lin']]), temblor(t, 2.08, 24, 0.5));
      fondo(e, t, { ancho: 1.9, vel: t > 0.98 && t < 1.2 ? 7000 : 0, oscuro: 0.5 * u01(t, 0.4, 0.9) * (1 - u01(t, 1, 1.05)) + 0.6 * pausa });
      const sol = min(230, X * 0.5); g.save(); g.globalAlpha = 0.85; g.fillStyle = '#ffdbe6'; g.beginPath(); g.arc(120, -150, sol, 0, 7); g.fill(); g.restore();
      Skins.lluvia(g, 'sakura', t * (t < 1 || t > 2.08 ? 2.2 : 0.7), X * 1.2, Y * 1.1, 34, 13, 0.16);
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (t > 1 && t < 1.2) for (let i = 5; i > 0; i--) A.pinta(g, con(oa, { x: xa - i * 105, alfa: 0.2 * (1 - u01(t, 1.06, 1.2)), tinte: e.CA.luz }));
      if (!roto) V.pinta(g, con(ov, { x: xv + (t > 1.95 ? vibra(t, 8) : 0) })); else { V.parte(g, ov, 415, 560, -0.55, 170 * E.sale(u01(t, 2.08, 2.75)), 1 - u01(t, 2.25, 2.75), 0.5 * (1 - u01(t, 2.08, 2.4))); for (let k = 0; k < 3; k++) lleva(e, 'sakura', xv, -20, 380 + 190 * k, (t - 2.08 - k * 0.05) / 1.15, 30, 5 + k * 40, 160); }
      A.pinta(g, oa);
      if (t > 0.6 && t < 0.98) { const p = A.punta(oa); estrella(g, p[0], p[1], 120 * sin(PI * u01(t, 0.66, 0.96)), 4, '#fff', t * 3, 0.1, 1); }
      tajo(g, -X * 1.3, 130, X * 1.5, -150, 46, (t - 1.02) / 0.5, e.CA.luz);
      if (t > 1.3 && t < 2.08) { g.save(); g.globalAlpha = u01(t, 1.3, 1.9); g.strokeStyle = '#fff'; g.lineWidth = 3 + 6 * u01(t, 1.9, 2.08); g.beginPath(); g.moveTo(xv - 150, 75); g.lineTo(xv + 150, -110); g.stroke(); g.restore(); }
      onda(g, xv, -10, 540, (t - 2.08) / 0.6, '#fff', 26);
      impacto(e, t, 1.02, 0.12, xv, -10, pinta2(e, oa, ov));
    },
  };

  // ---- Señores del Magma: un dragón de fuego sale de la grieta y se traga a la víctima ----
  function dragon(e, t, k0) {
    const { g } = e, q = u01(t, k0, k0 + 1.12), n = 26, via = (s) => [pista(s, [[-0.2, -230], [0, -230], [0.3, -330, 'sale'], [0.62, -40, 'ambos'], [1, 190, 'entra'], [1.7, 560, 'lin']]), pista(s, [[-0.2, 520], [0, 330], [0.3, -60, 'sale'], [0.62, -330, 'ambos'], [1, -10, 'entra'], [1.7, 420, 'lin']])];
    const s0 = 0.12 + (t - k0) * 0.94, P = []; let s = s0, a0 = via(s);                                // anillos a la misma distancia a lo largo del camino
    for (let i = 0; i < n; i++) { const o = sin(i * 0.62 - t * 11) * (4 + i * 0.9); P.push([a0[0] + o * 0.4, a0[1] + o, 66 * (i < 3 ? 0.72 + i * 0.12 : 1 - i / n)]); let d = 0; while (d < 27 && s > -0.2) { s -= 0.004; const b = via(s); d += Math.hypot(b[0] - a0[0], b[1] - a0[1]); a0 = b; } if (s <= 0) break; }
    if (P.length < 3) return null;
    for (const [m, c] of [[1.75, 'rgba(255,61,18,.35)'], [1.2, '#c92a08'], [0.86, '#ff6a1a'], [0.45, '#ffc34d']]) { g.fillStyle = c; for (let i = P.length - 1; i >= 0; i--) { g.beginPath(); g.arc(P[i][0], P[i][1], P[i][2] * m, 0, 7); g.fill(); } }
    for (let i = 2; i < P.length - 2; i += 2) { const a = Math.atan2(P[i - 1][1] - P[i + 1][1], P[i - 1][0] - P[i + 1][0]), r = P[i][2]; g.save(); g.translate(P[i][0], P[i][1]); g.rotate(a); poli(g, [r * 0.2, -r * 1.05, -r * 1.1, -r * 1.95, -r * 0.55, -r * 0.95]); g.fillStyle = '#ffe08a'; g.fill(); g.restore(); }
    const h = P[0], a = Math.atan2(h[1] - P[2][1], h[0] - P[2][0]), ab = 0.16 + 0.42 * u01(q, 0.35, 0.62) * (1 - u01(q, 0.66, 0.72)), r = 104;                        // cabeza: cuernos, fauces y ojo
    g.save(); g.translate(h[0], h[1]); g.rotate(a); if (abs(a) > PI / 2) g.scale(1, -1);
    for (const y of [-0.3, 0.02]) { poli(g, [-r * 0.1, -r * (0.55 + y * 0.3), -r * 1.35, -r * (1.15 + y), -r * 0.6, -r * 0.35]); g.fillStyle = '#ffe9c2'; g.fill(); }
    g.save(); g.rotate(ab); poli(g, [-r * 0.6, r * 0.05, r * 1.15, r * 0.1, r * 1.3, r * 0.3, r * 0.5, r * 0.52, -r * 0.6, r * 0.6]); g.fillStyle = '#c92a08'; g.fill(); for (let i = 0; i < 4; i++) { poli(g, [r * (0.35 + i * 0.22), r * 0.12, r * (0.45 + i * 0.22), -r * 0.16, r * (0.53 + i * 0.22), r * 0.12]); g.fillStyle = '#fff6df'; g.fill(); } g.restore();
    g.save(); g.rotate(-ab * 0.55); poli(g, [-r * 0.75, r * 0.1, -r * 0.65, -r * 0.62, r * 0.05, -r * 0.78, r * 0.55, -r * 0.45, r * 1.3, -r * 0.42, r * 1.5, -r * 0.12, r * 1.3, r * 0.08]); g.fillStyle = '#ff5a14'; g.fill(); poli(g, [-r * 0.5, -r * 0.5, r * 0.05, -r * 0.66, r * 0.5, -r * 0.36, r * 1.2, -r * 0.34, r * 0.4, -r * 0.2]); g.fillStyle = '#ffb02e'; g.fill();
    for (let i = 0; i < 4; i++) { poli(g, [r * (0.45 + i * 0.22), r * 0.06, r * (0.55 + i * 0.22), r * 0.34, r * (0.63 + i * 0.22), r * 0.06]); g.fillStyle = '#fff6df'; g.fill(); } poli(g, [r * 0.02, -r * 0.42, r * 0.42, -r * 0.24, r * 0.08, -r * 0.2]); g.fillStyle = '#fff'; g.fill(); g.restore(); g.restore(); return h;
  }
  REMATE.magma = {
    kanji: '龍', nombre: { es: 'Fauces del dragón', en: 'Dragon Maw' }, dur: 3.25, golpe: 1.58, letra: [1.95, 0.42],
    sonidos: [[0.02, 'riser8', 0.7], [0.42, 'thud', 1], [0.44, 'crack', 1], [0.5, 'explosion', 0.6], [0.72, 'whoosh3', 1], [1.05, 'riser2', 0.8], [1.58, 'impact7', 1], [1.6, 'boom', 0.9], [1.62, 'explosion', 1], [2.05, 'impact6', 0.6]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, xa = pista(t, [[0, -430], [0.4, -330, 'sale'], [3.3, -330]]), xv = 190, roto = t > 1.62;
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv + (t > 0.5 && !roto ? vibra(t, 10) : 0), y: SUELO, e: tv(e), flip: true };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA[e.tA]], [0.26, arma(e.tA), 'sale'], [0.36, arma(e.tA)], [0.43, baja(e.tA), 'entra'], [1.0, baja(e.tA)], [1.4, alto(e.tA), 'ambos'], [3.3, alto(e.tA)]]), t, 0.8); anima(e, V, sufre(e, 1.56), t);
      camara(e, pista(t, [[0, -200], [0.5, -160], [1, 0, 'ambos'], [1.55, 90, 'ambos'], [3.3, 40, 'lin']]), pista(t, [[0, 0], [0.9, -70, 'ambos'], [1.55, 0, 'ambos']]), pista(t, [[0, 1.2], [0.45, 1.25], [1.05, 0.92, 'ambos'], [1.56, 1.14, 'entra'], [2, 0.98, 'sale'], [3.3, 1.03, 'lin']]), t < 1.5 ? temblor(t, 0.43, 26, 0.5) : temblor(t, 1.58, 44, 0.7));
      fondo(e, t, { ancho: 1.9, vel: t > 1.4 && t < 2 ? 4200 : 0, oscuro: 0.45 * u01(t, 0.4, 0.8) * (1 - u01(t, 1.55, 1.62)) });
      if (t > 0.43) { const k = u01(t, 0.43, 0.75); grietas(g, xa + 100, SUELO + 10, k, 620, '#ff5a1a', 3, 0.22); g.save(); g.globalAlpha = 0.85; for (let i = 0; i < 9; i++) { const x = xa + 40 + i * 74, u = u01(t, 0.45 + i * 0.03, 0.7 + i * 0.03) * (1 - 0.65 * u01(t, 1.2, 1.7)), h = (150 + 130 * hash(i)) * u * (0.85 + 0.15 * sin(t * 14 + i * 2)); if (h < 4) continue; for (const [m, c] of [[1, '#e8380f'], [0.6, '#ffb02e']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 40 * m, SUELO + 8); g.quadraticCurveTo(x - 34 * m, SUELO - h * 0.5 * m, x + 16 * sin(t * 6 + i), SUELO - h * m); g.quadraticCurveTo(x + 38 * m, SUELO - h * 0.45 * m, x + 40 * m, SUELO + 8); g.fill(); } } g.restore(); }
      Skins.lluvia(g, 'magma', t * 2.4, X * 1.1, Y, 26, 9);
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (!roto) V.pinta(g, ov); else { V.rompe(g, ov, t - 1.62, 415, 560, { sube: true, sem: 4, vida: 1.1, luz: '#ff7a1f', previo: 0.4 }); esquirlas(g, xv, -10, t - 1.6, 30, 900, ['#ffe08a', '#ff7a1f', '#ff3d12', '#3a1512'], 6, null, 24); }
      A.pinta(g, oa); if (t < 0.6) polvo(g, xa + 90, SUELO, (t - 0.43) / 0.5, 12, 260, 'rgba(255,180,90,.7)', 3);
      if (t > 0.62 && t < 1.9) dragon(e, t, 0.62);
      if (t > 1.58) { for (let i = 0; i < 3; i++) lleva(e, 'magma', xv, 20, 330 + 170 * i, (t - 1.58 - i * 0.06) / 1.1, 24, 9 + i * 31); onda(g, xv, 0, 620, (t - 1.58) / 0.6, '#ffe08a', 44); }
      impacto(e, t, 1.56, 0.13, xv, -10, pinta2(e, oa, ov));
    },
  };

  // ---- Corte Glacial: la escarcha corre por el suelo, encierra a la víctima y se quiebra con un toque ----
  function bloque(g, x, k, t, roto) {
    if (k <= 0) return; const C = ['#eafaff', '#a9e4fb', '#5fb9e8', '#cdf2ff']; g.save(); g.translate(x, SUELO + 14); g.globalAlpha *= 0.46 * (1 - roto);
    for (const [dx, w, h, i] of [[-112, 62, 300, 0], [118, 66, 330, 1], [-52, 92, 470, 2], [60, 88, 430, 3], [2, 118, 540, 1]]) { const H = h * E.saleF(u01(k, i * 0.1, 0.6 + i * 0.1)), s = dx * 0.18; poli(g, [dx - w, 0, dx - w * 0.86 + s, -H * 0.72, dx + s * 1.5, -H, dx + w * 0.8 + s, -H * 0.66, dx + w, 0]); g.fillStyle = C[i]; g.fill(); poli(g, [dx - w, 0, dx - w * 0.86 + s, -H * 0.72, dx + s * 1.5, -H, dx - w * 0.2, 0]); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }
    g.restore();
  }
  REMATE.hielo = {
    kanji: '凍', nombre: { es: 'Tumba de cristal', en: 'Crystal Tomb' }, dur: 3.4, golpe: 2.12, letra: [2.4, 0.46],
    sonidos: [[0.02, 'whoosh1', 0.7], [0.42, 'sword1', 0.8, 1.1], [0.5, 'reverse4', 0.5], [0.62, 'crack', 0.8, 1.2], [0.86, 'glass59', 0.6, 0.8], [1.02, 'impact9', 0.9], [1.55, 'whoosh4', 0.5], [2.1, 'dabell', 1], [2.14, 'glass59', 1], [2.16, 'glass21', 1], [2.16, 'impact5', 1]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, xv = 185, xa = pista(t, [[0, -430], [0.4, -340, 'sale'], [1.35, -340], [2.05, -65, 'ambos'], [2.2, -65], [3.4, -120, 'ambos']]), ola = pista(t, [[0.42, -230], [0.92, xv, 'entra'], [3.4, xv]]), roto = t > 2.14;
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv, y: SUELO, e: tv(e), flip: true }, k = u01(t, 0.9, 1.32);
      anima(e, A, (x) => (x > 1.35 && x < 2.02 && e.tA !== 'N' ? mz(alto(e.tA), carrera(e.tA, x * 7, { torso: 0.05, brazo: -0.2, capa: 0.3 }, null), 0.45) : pistaPose(x, [[0, GUARDIA[e.tA]], [0.3, arma(e.tA), 'sale'], [0.38, arma(e.tA)], [0.46, baja(e.tA), 'entra'], [0.95, baja(e.tA)], [1.35, alto(e.tA), 'ambos'], [2.02, alto(e.tA)], [2.12, baja(e.tA), 'entra'], [2.4, baja(e.tA)], [2.9, alto(e.tA), 'ambos']])), t, 0.8);
      if (t < 1.02) anima(e, V, sufre(e, 0.95), t);                                              // al helarse, la pose queda congelada
      camara(e, pista(t, [[0, -190], [0.45, -170], [0.95, 90, 'ambos'], [2.1, 130, 'lin'], [3.4, 60, 'ambos']]), 0, pista(t, [[0, 1.12], [0.95, 1.06, 'ambos'], [2.08, 1.3, 'lin'], [2.2, 1, 'sale'], [3.4, 1.04, 'lin']]), t < 2 ? temblor(t, 0.98, 14, 0.4) : temblor(t, 2.12, 34, 0.5));
      fondo(e, t, { ancho: 1.9, vel: t > 0.42 && t < 0.95 ? 1600 : 0, oscuro: 0.42 * u01(t, 1.1, 1.5) * (1 - u01(t, 2.1, 2.14)) });
      g.save(); g.globalAlpha = 0.6 * u01(t, 0.45, 0.95); g.fillStyle = '#dff6ff'; g.beginPath(); g.ellipse((ola - 230) / 2, SUELO + 26, max(1, (ola + 330) / 2 + 60), 44, 0, 0, 7); g.fill(); g.restore();
      Skins.lluvia(g, 'hielo', t * 1.4, X * 1.15, Y, 32, 11, 0.1);
      sombra(e, xa); if (!roto) sombra(e, xv, 1.3);
      if (t > 0.42) for (let i = 0; i < 11; i++) { const x = -225 + i * 34, u = u01(ola, x - 10, x + 70) * (1 - 0.6 * u01(t, 2.14, 2.6)), h = (70 + 90 * hash(i + 2) + i * 6) * E.saleF(u); if (h < 3) continue; const y = SUELO + 14 + (i % 2) * 14; poli(g, [x - 24, y, x + 26, y - h, x + 26, y]); g.fillStyle = '#7accf2'; g.fill(); poli(g, [x - 24, y, x + 26, y - h, x + 4, y]); g.fillStyle = '#f2fcff'; g.fill(); }
      if (!roto) { V.pinta(g, ov); if (k > 0) V.pinta(g, con(ov, { tinte: '#9fe0ff', alfa: 0.62 * k })); bloque(g, xv, k, t, 0); }
      else { V.rompe(g, ov, t - 2.14, 415, 560, { fuerza: 1.25, vx: -700, sem: 5, cristal: 0.7, luz: '#c9f0ff' }); for (let i = 0; i < 2; i++) esquirlas(g, xv, -60 + i * 130, t - 2.14, 44, 1150, ['#ffffff', '#c9f0ff', '#79c8ef', '#3f8fc4'], 3 + i * 9, null, 34); lleva(e, 'hielo', xv, -10, 560, (t - 2.14) / 1.15, 30, 12); }
      A.pinta(g, oa);
      if (k > 0.5 && !roto) { const q = u01(t, 1.5, 2.05); g.save(); g.globalAlpha = 0.8 * sin(PI * q); poli(g, [xv - 170 + q * 260, -270, xv - 120 + q * 260, -270, xv - 190 + q * 260, SUELO, xv - 240 + q * 260, SUELO]); g.fillStyle = '#fff'; g.fill(); g.restore(); }
      if (t > 1.98 && t < 2.14) grietas(g, xv - 70, 10, u01(t, 1.98, 2.12), 230, '#ffffff', 8, 1);
      choque(g, xv - 90, 0, 130, (t - 2.12) / 0.3, '#a9e8ff', 4); onda(g, xv, 0, 600, (t - 2.14) / 0.55, '#fff', 30);
      impacto(e, t, 2.11, 0.12, xv - 40, 0, pinta2(e, oa, ov));
    },
  };

  // ---- Protocolo Neón: fija el blanco, corta desde cuatro sitios a la vez y lo borra píxel a píxel ----
  REMATE.neon = {
    kanji: '消', nombre: { es: 'Borrado total', en: 'Total Erase' }, dur: 3.1, golpe: 1.72, letra: [1.98, -0.42],
    sonidos: [[0.05, 'tik', 1], [0.17, 'tik', 1, 1.2], [0.29, 'tik', 1, 1.4], [0.45, 'simple7', 0.9], [0.7, 'sword4', 0.9], [0.88, 'sword5', 0.9, 1.2], [1.06, 'sword4', 0.9, 1.3], [1.24, 'sword5', 1, 1.4], [1.45, 'riser8', 0.7, 1.3], [1.72, 'bassdrop', 0.9], [1.72, 'katana', 1], [1.78, 'glass21', 0.8]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, xv = 60, S = [[-330, 0], [-250, 0], [330, 1], [-190, 0], [290, 1]], T0 = [0, 0.66, 0.84, 1.02, 1.2], T1 = 1.42, borra = u01(t, 1.76, 2.5);
      let i = 0; while (i < 4 && t >= T0[i + 1]) i++; const fin = t >= T1, x0 = fin ? pista(t, [[T1, -430], [1.7, -400, 'lin'], [1.78, 390, 'entra'], [3.1, 400, 'lin']]) : S[i][0], salto = fin ? 1 : (t - T0[i]) / 0.18, oa = { x: x0, y: SUELO, e: ESC, flip: !fin && !!S[i][1] }, ov = { x: xv + (t > 0.7 && t < 1.72 ? vibra(t, 14) : 0), y: SUELO, e: tv(e), flip: true };
      anima(e, A, (x) => { if (x < 0.66) return GUARDIA[e.tA]; if (x < T1) { const q = ((x - 0.66) % 0.18) / 0.18; return mz(arma(e.tA), baja(e.tA), E.sale(u01(q, 0.05, 0.55))); } return pistaPose(x, [[T1, arma(e.tA)], [1.69, arma(e.tA)], [1.75, baja(e.tA), 'lin'], [2.1, baja(e.tA)], [2.6, alto(e.tA), 'ambos']]); }, t, 0.6, FX.hz2); anima(e, V, sufre(e, 0.72), t);
      camara(e, pista(t, [[0, 0], [0.45, 40, 'ambos'], [1.6, 20], [1.8, 120, 'sale'], [3.1, 130, 'lin']]), 0, pista(t, [[0, 1], [0.45, 1.16, 'ambos'], [1.65, 1.2, 'lin'], [1.8, 1, 'sale'], [3.1, 1.04, 'lin']]), t < 1.6 ? temblor(t, T0[max(1, i)] + 0.02, t > 0.66 ? 12 : 0, 0.15) : temblor(t, 1.72, 32, 0.5));
      fondo(e, t, { ancho: 1.9, vel: t > 1.7 && t < 1.95 ? 7000 : 0, oscuro: 0.35 });
      g.save(); g.strokeStyle = '#ff2fb3'; g.lineWidth = 3; g.globalAlpha = 0.75; for (let j = 0; j < 8; j++) { const y = 96 + 520 * (((j / 8 + t * 0.35) % 1) ** 2); g.beginPath(); g.moveTo(-X * 1.6, y); g.lineTo(X * 1.6, y); g.stroke(); } for (let j = -9; j <= 9; j++) { g.beginPath(); g.moveTo(j * 60, 96); g.lineTo(j * 330, 620); g.stroke(); } g.strokeStyle = '#2ff3ff'; g.lineWidth = 6; g.beginPath(); g.moveTo(-X * 1.6, 96); g.lineTo(X * 1.6, 96); g.stroke(); g.restore();
      sombra(e, x0); if (borra < 0.9) sombra(e, xv, 1 - borra);
      const rgbA = (o, d) => { A.pinta(g, con(o, { x: o.x - d, tinte: '#ff2fb3', alfa: 0.6 })); A.pinta(g, con(o, { x: o.x + d, tinte: '#2ff3ff', alfa: 0.6 })); };
      if (t < 1.76) { const d = t > 0.66 ? 16 * (1 - u01(salto, 0, 0.8)) + 4 : 0; if (d) { V.pinta(g, con(ov, { x: ov.x - d, tinte: '#ff2fb3', alfa: 0.55 })); V.pinta(g, con(ov, { x: ov.x + d, tinte: '#2ff3ff', alfa: 0.55 })); } V.pinta(g, ov); }
      else { const n = 15, y0 = -330, al = 600 / n, d = 1 - u01(t, 1.76, 2.05); for (let j = 0; j < n; j++) { const u = u01(borra, (j / n) * 0.6, (j / n) * 0.6 + 0.35); if (u >= 1) continue; g.save(); g.beginPath(); g.rect(-X * 2, y0 + j * al, X * 4, al + 0.5); g.clip(); V.pinta(g, con(ov, { x: xv + (hash(j * 3) - 0.5) * (150 * d + 260 * u), alfa: 1 - u, tinte: u > 0.25 ? (j % 2 ? '#2ff3ff' : '#ff2fb3') : undefined })); g.restore(); }
        for (let j = 0; j < 90; j++) { const q = (t - 1.8 - 0.5 * hash(j)) / 0.8; if (q <= 0 || q >= 1) continue; mota(g, 'neon', xv + (hash(j + 5) - 0.5) * 240 + (hash(j + 9) - 0.5) * 420 * q, y0 + 560 * hash(j) - 300 * q * q, 8 + 9 * hash(j + 2), j, t, 1 - q); } }
      if (!fin && t > 0.6) { for (let j = 1; j <= i; j++) A.pinta(g, { x: S[j][0], y: SUELO, e: ESC, flip: !!S[j][1], tinte: j % 2 ? '#2ff3ff' : '#ff2fb3', alfa: 0.26 }); rgbA(oa, 30 * (1 - u01(salto, 0, 0.6))); }
      if (fin && t > 1.7 && t < 1.95) for (let j = 5; j > 0; j--) A.pinta(g, con(oa, { x: x0 - j * 95, tinte: j % 2 ? '#2ff3ff' : '#ff2fb3', alfa: 0.3 }));
      A.pinta(g, oa);
      for (let j = 1; j < 5; j++) { const a = [0.5, -0.5, 0.1, -1.1][j - 1], c = cos(a) * 340, s = sin(a) * 340; tajo(g, xv - c, -20 - s, xv + c, -20 + s, 26, (t - T0[j] - 0.05) / 0.3, j % 2 ? '#2ff3ff' : '#ff2fb3'); }
      tajo(g, -X * 1.4, 10, X * 1.6, -10, 52, (t - 1.72) / 0.45, '#2ff3ff');
      if (t < 1.72) { const k = E.saleF(u01(t, 0.02, 0.4)), r = lerp(520, 215, k), al = min(1, t * 6) * (1 - u01(t, 1.6, 1.72)); g.save(); g.translate(xv, -25); g.globalAlpha = al; g.lineWidth = 8; g.strokeStyle = t > 0.44 ? '#ff2fb3' : '#2ff3ff'; for (let j = 0; j < 4; j++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(r, r * 0.55); g.lineTo(r, r); g.lineTo(r * 0.55, r); g.stroke(); } g.rotate(t * 1.6); g.lineWidth = 4; g.setLineDash([40, 26]); g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.stroke(); g.restore(); }
      if (t > 1.7) onda(g, xv, -10, 560, (t - 1.74) / 0.5, '#2ff3ff', 28);
      impacto(e, t, 1.72, 0.11, xv, -10, pinta2(e, oa, ov));
    },
  };

  // ---- Hijos del Vacío: abre un agujero negro, la víctima se estira hacia él y nace una estrella ----
  REMATE.cosmos = {
    kanji: '無', nombre: { es: 'Horizonte de sucesos', en: 'Event Horizon' }, dur: 3.45, golpe: 2.02, letra: [2.3, 0.42],
    sonidos: [[0.02, 'whoosh1', 0.8], [0.35, 'magic', 0.9], [0.6, 'reverse4', 0.8], [0.95, 'riser5', 0.9], [1.2, 'riser2', 0.8], [2.02, 'boom', 1], [2.04, 'impact7', 1], [2.1, 'glass59', 0.7], [2.3, 'healing', 0.6]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, hx = 215, hy = -95, xa = pista(t, [[0, -420], [0.4, -320, 'sale'], [3.45, -310, 'lin']]), k = E.saleF(u01(t, 0.4, 0.85)) * (1 - E.entra(u01(t, 1.88, 2.02))), traga = E.entra(u01(t, 0.95, 1.95)), nova = t > 2.02;
      const oa = { x: xa, y: SUELO - 30 * sin(PI * u01(t, 0.5, 2.3)), e: ESC };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA[e.tA]], [0.36, arma(e.tA), 'sale'], [1.8, arma(e.tA)], [2.0, baja(e.tA), 'entra'], [2.4, baja(e.tA)], [2.9, alto(e.tA), 'ambos']]), t, 1); anima(e, V, sufre(e, 0.9), t);
      camara(e, pista(t, [[0, -160], [0.8, 20, 'ambos'], [1.95, 130, 'ambos'], [2.2, 0, 'sale'], [3.45, 0]]), pista(t, [[0, 0], [1.95, -50, 'ambos'], [2.2, 0, 'sale']]), pista(t, [[0, 1.1], [0.8, 1, 'ambos'], [1.95, 1.28, 'entra'], [2.08, 0.94, 'sale'], [3.45, 1, 'lin']]), t < 2 ? [vibra(t, 12 * traga), vibra(t, 12 * traga, 7)] : temblor(t, 2.02, 44, 0.7));
      fondo(e, t, { ancho: 1.9, vel: 0, oscuro: 0.72 * u01(t, 0.3, 0.8) * (1 - 0.6 * u01(t, 2.02, 2.5)) });
      for (let i = 0; i < 60; i++) { const s = hash(i + 5), y = -Y * 1.1 + Y * 1.55 * hash(i + 90); mota(g, 'cosmos', (s * 2 - 1) * X * 1.35, min(80, y), 3 + 7 * hash(i + 33), i, t + i, 0.9); }
      sombra(e, xa);
      if (k > 0) { g.save(); g.translate(hx, hy); for (let i = 0; i < 3; i++) { g.save(); g.rotate(-0.35); g.scale(1, 0.36); g.lineWidth = 34 - i * 8; g.strokeStyle = ['#8a2fd0', '#ff7ad9', '#ffe6a8'][i]; const a = t * (7 - i) + i; g.beginPath(); g.arc(0, 0, (250 - i * 38) * k, a, a + 5.2); g.stroke(); g.restore(); }
        const h = g.createRadialGradient(0, 0, 60 * k, 0, 0, 190 * k + 1); h.addColorStop(0, '#000'); h.addColorStop(0.62, '#05020f'); h.addColorStop(0.72, '#c9a8ff'); h.addColorStop(1, 'rgba(138,47,208,0)'); g.fillStyle = h; g.beginPath(); g.arc(0, 0, 190 * k + 1, 0, 7); g.fill(); g.restore();
        for (let i = 0; i < 44; i++) { const q = (hash(i) + t * 1.3) % 1, a = hash(i + 8) * TAU + q * 3.4, r = (1 - q) * 620 + 60; mota(g, 'cosmos', hx + cos(a) * r, hy + sin(a) * r * 0.75, 12 * (1 - q) + 3, i, t, k * min(1, q * 4)); } }
      if (!nova && traga < 0.995) { const x = lerp(150, hx, traga), y = lerp(SUELO, hy + 40, traga); V.pinta(g, { x: x + vibra(t, 10 * u01(t, 0.6, 1)), y, e: tv(e) * (1 - 0.86 * traga), flip: true, rot: -5.5 * traga * traga, eje: 250 * (1 - traga), sx: 1 - 0.55 * sin(PI * min(1, traga * 1.1)) * (traga < 0.9 ? 1 : 0.3), sy: 1 + 0.75 * sin(PI * traga), brillo: 0.5 * traga }); }
      if (k > 0) { g.save(); g.translate(hx, hy); g.rotate(-0.35); g.scale(1, 0.36); g.lineWidth = 20; g.strokeStyle = '#ffe6a8'; g.beginPath(); g.arc(0, 0, 205 * k, 0.2, PI - 0.2); g.stroke(); g.restore(); }
      if (t > 0.36 && t < 1.95) { const p = A.punta(oa), a = u01(t, 0.36, 0.6) * (1 - u01(t, 1.85, 1.95)); g.save(); g.globalAlpha = a; g.lineWidth = 7; g.strokeStyle = '#c9a8ff'; g.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; g.lineTo(lerp(p[0], hx, u), lerp(p[1], hy, u) - 90 * sin(PI * u) + 16 * sin(u * 16 - t * 16)); } g.stroke(); g.restore(); }
      A.pinta(g, oa); if (t > 0.36 && t < 2) { const p = A.punta(oa); estrella(g, p[0], p[1], 60 + 14 * sin(t * 18), 4, '#fff', t * 2, 0.12, 1); }
      if (nova) { const q = t - 2.02, r = 900 * E.saleF(u01(q, 0, 0.5)), a = 1 - u01(q, 0.1, 0.85); g.save(); g.globalAlpha = a; foco(g, hx, hy, r * 0.12, r * 1.6, 34, '#e8d6ff', 4, 0.03); const h = g.createRadialGradient(hx, hy, 0, hx, hy, r * 0.5 + 1); h.addColorStop(0, '#fff'); h.addColorStop(0.35, '#ffe6ff'); h.addColorStop(1, 'rgba(163,92,255,0)'); g.fillStyle = h; g.fillRect(hx - r, hy - r, r * 2, r * 2); g.restore();
        onda(g, hx, hy, 760, q / 0.8, '#fff', 40); onda(g, hx, hy, 520, (q - 0.1) / 0.8, '#8fe9ff', 26, 0.36); esquirlas(g, hx, hy, q, 34, 950, CRISTAL[e.bV], 4, null, 22); for (let i = 0; i < 2; i++) lleva(e, 'cosmos', hx, hy, 460 + 260 * i, (q - i * 0.08) / 1.3, 30, 21 + i * 50); }
      impacto(e, t, 2.0, 0.12, hx, hy, pinta2(e, oa, null));
    },
  };

  // ---- Juicio del Olimpo: el cielo se abre, el rayo baja y la víctima acaba en estatua de oro ----
  function lanza(g, x, y, l) { for (const [m, c] of [[1.7, 'rgba(255,214,102,.45)'], [1, '#ffd24a'], [0.45, '#fffbe6']]) { const w = 30 * m; poli(g, [x, y, x - w * 1.5, y - 130, x - w * 0.55, y - 120, x - w * 0.4, y - l, x + w * 0.4, y - l, x + w * 0.55, y - 120, x + w * 1.5, y - 130]); g.fillStyle = c; g.fill(); } }
  REMATE.olimpo = {
    kanji: '裁', nombre: { es: 'Sentencia del cielo', en: 'Heaven\'s Verdict' }, dur: 3.45, golpe: 1.5, letra: [2.52, 0.42],
    sonidos: [[0.02, 'gong', 0.5, 1.2], [0.36, 'thunder', 0.8], [0.4, 'magic', 0.6], [0.95, 'riser8', 0.9], [1.5, 'thunder', 1, 1.1], [1.5, 'impact5', 1], [1.52, 'boom', 1], [1.9, 'bell', 0.8], [2.42, 'crack', 1], [2.5, 'glass59', 0.8], [2.5, 'impact6', 0.8]],
    pinta(e, t) {
      const { g, A, V, X, Y } = e, xa = pista(t, [[0, -420], [0.34, -320, 'sale'], [3.45, -320]]), xv = 175, oro = E.sale(u01(t, 1.58, 1.95)), roto = t > 2.46;
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv + (roto ? 0 : t > 2.3 ? vibra(t, 9) : 0), y: SUELO, e: tv(e), flip: true }, cielo = -min(Y, 900) * 1.15;
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA[e.tA]], [0.34, arma(e.tA), 'sale'], [1.36, arma(e.tA)], [1.48, baja(e.tA), 'entra'], [1.95, baja(e.tA)], [2.4, alto(e.tA), 'ambos'], [3.45, alto(e.tA)]]), t, 0.8); if (t < 1.66) anima(e, V, sufre(e, 1.5), t);
      camara(e, pista(t, [[0, -200], [0.9, -120, 'ambos'], [1.45, 90, 'ambos'], [2.4, 130, 'lin'], [3.45, 60, 'ambos']]), pista(t, [[0, 0], [0.9, -40, 'ambos'], [1.48, 0, 'entra']]), pista(t, [[0, 1.12], [0.9, 0.95, 'ambos'], [1.48, 1.08, 'entra'], [2.4, 1.24, 'lin'], [2.54, 1, 'sale'], [3.45, 1.04, 'lin']]), t < 1.4 ? temblor(t, 0.38, 16, 0.4) : t < 2.4 ? temblor(t, 1.5, 46, 0.6) : temblor(t, 2.46, 22, 0.4));
      fondo(e, t, { ancho: 1.9, vel: 0, oscuro: 0.6 * u01(t, 0.05, 0.4) * (1 - u01(t, 1.5, 1.56)) });
      const luz = u01(t, 0.3, 0.8) * (1 - 0.5 * u01(t, 2, 2.8)); g.save(); g.globalAlpha = 0.5 * luz; for (let i = 0; i < 5; i++) { const x = xv + (i - 2) * 120, w = 22 + 26 * hash(i); poli(g, [x * 0.4 - w * 0.4, cielo * 1.3, x * 0.4 + w * 0.4, cielo * 1.3, x + w * 2, SUELO + 40, x - w * 2, SUELO + 40]); g.fillStyle = i % 2 ? '#fff3cc' : '#ffd766'; g.fill(); } g.restore();
      Skins.lluvia(g, 'olimpo', t * 1.3, X * 1.1, Y, 22, 13, 0.06);
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (!roto) { V.pinta(g, con(ov, { brillo: t > 1.5 ? 0.85 * (1 - u01(t, 1.5, 1.8)) : 0 })); if (oro > 0) V.pinta(g, con(ov, { tinte: '#e8a91f', alfa: 0.8 * oro })); }
      else { V.rompe(g, ov, t - 2.46, 415, 560, { fuerza: 0.55, sem: 6, vida: 1, cristal: 0.75, previo: 0.85, luz: '#ffd24a' }); esquirlas(g, xv, 0, t - 2.46, 34, 620, ['#fff0b8', '#ffd24a', '#e0a11f', '#b57b12'], 5, null, 24); polvo(g, xv, SUELO, (t - 2.5) / 0.8, 16, 330, 'rgba(255,226,138,.7)', 5); }
      A.pinta(g, oa);
      const p = A.punta(oa); if (t > 0.36 && t < 1.4) { rayo(g, p[0] + 90, cielo * 1.2, p[0], p[1], floor(t * 18), 8, t < 0.5 ? 1 : 0.35 + 0.65 * (floor(t * 18) % 3 === 0), '#ffd24a', 130, t < 0.5); estrella(g, p[0], p[1], 90 + 30 * sin(t * 30), 6, '#fff3cc', t * 4, 0.2, 2); }
      if (t > 0.95 && t < 1.9) { const y = pista(t, [[0.95, cielo - 120], [1.3, cielo * 0.55, 'sale'], [1.42, cielo * 0.55], [1.5, SUELO + 20, 'entra'], [2, SUELO + 20]]); g.save(); g.globalAlpha = 1 - u01(t, 1.62, 1.88); lanza(g, xv, y, 900); g.restore(); }
      if (t > 1.5 && t < 1.95) for (let i = 0; i < 4; i++) rayo(g, xv + (i - 1.5) * 190, cielo * 1.2, xv + (i - 1.5) * 70, SUELO, floor(t * 20) + i * 7, 11, (1 - u01(t, 1.5, 1.95)) * (floor(t * 20 + i) % 2 ? 1 : 0.4), '#ffd24a', 150, true);
      if (t > 1.5) { grietas(g, xv, SUELO + 12, u01(t, 1.5, 1.75) * (1 - 0 * t), 420, '#ffd24a', 5, 0.24); onda(g, xv, SUELO, 700, (t - 1.5) / 0.6, '#fff', 40, 0.3); lleva(e, 'olimpo', xv, -20, 520, (t - 1.5) / 1.1, 24, 14); }
      if (oro > 0.9 && !roto) { const q = u01(t, 1.95, 2.3); estrella(g, xv - 60 + 120 * q, -190 + 120 * q, 80 * sin(PI * q), 4, '#fff', 0.4, 0.1, 1); }
      if (roto) onda(g, xv, 0, 420, (t - 2.46) / 0.5, '#ffe28a', 24);
      impacto(e, t, 1.49, 0.13, xv, 0, pinta2(e, oa, ov));
    },
  };
})();
