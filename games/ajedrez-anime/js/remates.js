// Segundo y tercer remate de cada pieza. Misma gramática que duelo.js: todo sale de t (s), sin azar.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor } = Math;
  const { E, u01, lerp, hash, pista, pistaPose, velocidad, estrella, choque, estela, tajo, onda, polvo, esquirlas, grietas, temblor, poli } = FX;
  const { GUARDIA, HERIDO, carrera, galope, pose, fondo, sombra, camara, CRISTAL, SUELO, ESC, COREO, tv, anima, sufre, impacto, mz } = DueloKit;
  const con = (a, b) => Object.assign({}, a, b), vibra = (t, k, s) => (hash(floor(t * 30) + (s || 0)) - 0.5) * k;

  // Estela de copias teñidas detrás de quien se mueve deprisa.
  const copias = (e, act, o, n, dx, dy, a) => { for (let i = n; i > 0; i--) act.pinta(e.g, con(o, { x: o.x - i * dx, y: o.y - i * (dy || 0), alfa: a || 0.2, tinte: e.CA.luz })); };
  const siluetas = (e, oa, ov) => (c) => { e.V.pinta(e.g, con(ov, { tinte: c, brillo: 0 })); if (oa) e.A.pinta(e.g, con(oa, { tinte: c, brillo: 0 })); };
  // Rotura en cristales con su onda, igual en todos los remates.
  function rompe(e, ov, s, op, y) {
    e.V.rompe(e.g, ov, s, 415, 560, Object.assign({ sem: 7, fuerza: 1.1, cristal: 0.38, luz: e.CV.luz }, op));
    esquirlas(e.g, ov.x, y == null ? -10 : y, s, 34, 900, CRISTAL[e.bV], 9, null, 24); onda(e.g, ov.x, y == null ? 0 : y, 460, s / 0.5, '#fff', 24);
  }
  // Cristal alargado: cuerpo de color, cara clara y arista.
  function cristal(g, x, y, r, l, a, C, alfa) {
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha *= alfa == null ? 1 : alfa;
    poli(g, [0, -l, r, -l * 0.62, r * 0.8, l * 0.7, 0, l, -r * 0.8, l * 0.7, -r, -l * 0.62]); g.fillStyle = C[1]; g.fill(); g.lineWidth = 3; g.strokeStyle = C[2]; g.stroke();
    poli(g, [0, -l, -r, -l * 0.62, -r * 0.8, l * 0.7, -r * 0.2, l * 0.5]); g.fillStyle = C[0]; g.fill(); poli(g, [0, -l, r * 0.28, -l * 0.5, 0, l * 0.86, -r * 0.2, -l * 0.5]); g.fillStyle = '#fff'; g.fill(); g.restore();
  }
  function circulo(e, x, y, r, k, ap, gi) {
    if (k <= 0) return; const g = e.g; g.save(); g.translate(x, y); g.scale(1, ap); g.globalAlpha *= k; g.strokeStyle = e.CA.luz; g.lineWidth = 5;
    for (const q of [1, 0.84, 0.46]) { g.beginPath(); g.arc(0, 0, r * q * E.saleF(k), 0, 7); g.stroke(); }
    g.rotate(gi); for (const o of [0, PI / 4]) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = o + (i * PI) / 2; g.lineTo(cos(a) * r * 0.84 * k, sin(a) * r * 0.84 * k); } g.closePath(); g.stroke(); } g.restore();
  }

  // ---- PEÓN ----
  // Salto por encima de la cámara y lanzada en picado.
  COREO.P.push({
    kanji: '落', nombre: { es: 'Lanza del cielo', en: 'Falling Spear' }, dur: 2.45, golpe: 1.2, letra: [1.5, 0.5],
    sonidos: [[0.02, 'whoosh2', 0.8], [0.34, 'hit2', 0.6, 1.2], [0.36, 'whoosh3', 1, 1.15], [0.7, 'tik', 0.9], [0.84, 'riser8', 0.7, 1.2], [1.2, 'katana', 1], [1.2, 'impact5', 1], [1.24, 'crack', 0.9], [1.42, 'glass59', 0.9], [1.46, 'explosion', 0.6]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 190, roto = t > 1.42;
      const agacha = pose('P', { torso: 0.5, brazo: 0.3, pN: [0.8, 0.9], pF: [-0.85, 1.4], cabeza: -0.3, capa: 0.2 }, -0.5), sube = pose('P', { torso: -0.1, brazo: -0.9, pN: [0.5, 1.1], pF: [-0.2, 1.4], capa: -0.4 }, -1.1), apunta = pose('P', { torso: 0.55, brazo: 0.35, pN: [0.6, 1.2], pF: [-0.4, 1.3], cabeza: -0.2, capa: 0.8 }, 1.2), clava = pose('P', { torso: 0.6, brazo: 0.1, pN: [0.75, 0.8], pF: [-0.9, 1.2], cabeza: -0.35, capa: 0.9 }, 1.02), fin = pose('P', { torso: 0, brazo: -0.25, pN: [0.15, 0.05], pF: [-0.2, 0.1], capa: 0.15 }, -1.2);
      const xa = pista(t, [[0, -640], [0.22, -330, 'sale'], [0.36, -320], [0.7, -40, 'lin'], [1.04, 10], [1.2, 60, 'entra'], [1.5, 60], [1.86, -190, 'sale']]), ya = pista(t, [[0, SUELO], [0.36, SUELO], [0.72, -150, 'sale'], [1.04, -180, 'lin'], [1.2, SUELO - 30, 'entra'], [1.5, SUELO - 30], [1.68, SUELO - 190, 'sale'], [1.86, SUELO, 'entra']]);
      const oa = { x: xa, y: ya, e: ESC }, ov = { x: xv + (t > 1.2 ? vibra(t, 12) : 0), y: SUELO, e: tv(e), flip: true, sy: t > 1.2 ? 0.9 : 1 };
      anima(e, A, (x) => (x < 0.22 ? carrera('P', x * 25, null, -0.1) : pistaPose(x, [[0.22, carrera('P', 5.5, null, -0.1)], [0.32, agacha, 'sale'], [0.37, agacha], [0.5, sube, 'sale'], [0.78, sube], [0.96, apunta, 'ambos'], [1.12, apunta], [1.2, clava, 'lin'], [1.5, clava], [1.68, sube, 'sale'], [1.9, agacha, 'entra'], [2.25, fin, 'ambos']])), t, 0.8, t < 1.4 ? FX.hz2 : FX.hz);
      anima(e, V, (x) => mz(sufre(e, 1.2)(x), con(GUARDIA[e.tV], { cabeza: -0.45, cuello: -0.3, torso: -0.18 }), x < 1.2 ? E.ambos(u01(x, 0.5, 0.75)) : 0), t);
      camara(e, pista(t, [[0, -60], [0.7, 40], [1.2, 90, 'entra'], [1.7, 20, 'ambos']]), pista(t, [[0, 0], [0.38, 0], [0.7, -250, 'sale'], [1.02, -260], [1.2, 0, 'entra']]), pista(t, [[0, 1.08], [0.7, 0.8, 'sale'], [1.02, 0.82], [1.2, 1.24, 'entra'], [1.6, 1.02, 'sale'], [2.5, 1.06, 'lin']]), temblor(t, 1.2, 44, 0.6));
      fondo(e, t, { ancho: 1.8, vel: t > 0.4 && t < 1.2 ? 4200 : 1400, ang: t > 0.4 && t < 1.2 ? PI / 2 : 0, oscuro: t > 0.6 && t < 1.2 ? 0.35 : 0 });
      sombra(e, t < 1.2 ? lerp(xa, xv, u01(t, 0.6, 1.1)) : xa, t < 1.2 ? 0.7 : 1); if (!roto) sombra(e, xv);
      if (t > 0.72 && t < 1.04) { const s = A.punta(oa), k = sin(PI * u01(t, 0.72, 1.04)); estrella(g, s[0], s[1], 130 * k, 4, '#fff', t * 5, 0.1, 1); }
      if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.42);
      if (t > 1.06 && t < 1.24) copias(e, A, oa, 4, 14, 120);
      A.pinta(g, oa);
      if (t > 1.16) tajo(g, xa - 330, -1050, xv + 50, SUELO - 40, 54, (t - 1.16) / 0.42, e.CA.luz);
      if (t > 1.2) { grietas(g, xv, SUELO + 16, (t - 1.2) / 0.1, 420, e.CA.luz, 5, 0.28); polvo(g, xv, SUELO, (t - 1.2) / 0.9, 18, 420, 'rgba(255,255,255,.55)', 4); }
      polvo(g, -320, SUELO, (t - 0.36) / 0.5, 12, 240, 'rgba(255,255,255,.5)', 1);
      impacto(e, t, 1.2, 0.13, xv - 30, 0, siluetas(e, oa, ov));
    },
  });
  // Molinete: la lanza gira como un aspa, levanta al rival y lo remata en el aire.
  COREO.P.push({
    kanji: '旋', nombre: { es: 'Molinete', en: 'Whirlwind' }, dur: 2.6, golpe: 1.56, letra: [1.7, -0.6],
    sonidos: [[0.02, 'whoosh2', 0.8], [0.3, 'whoosh1', 0.8, 1.5], [0.46, 'sword4', 0.8], [0.6, 'sword5', 0.8, 1.2], [0.74, 'sword4', 0.8, 1.3], [0.9, 'animepunch', 0.8], [1.2, 'tik', 0.8], [1.56, 'sword3', 1], [1.56, 'impact7', 1], [1.7, 'glass21', 1], [1.74, 'explosion', 0.6]],
    pinta(e, t) {
      const { g, A, V } = e, roto = t > 1.7, giro = (x) => -1.2 + (x - 0.26) * 21;
      const base = { torso: 0.2, brazo: -0.55, pN: [0.5, 0.3], pF: [-0.6, 0.6], cabeza: -0.15, capa: 0.6 }, listo = pose('P', { torso: -0.2, brazo: 0.35, pN: [0.6, 0.5], pF: [-0.7, 0.9], capa: 0.3 }, 0.6), alza = pose('P', { torso: 0.05, brazo: -1.35, pN: [0.45, 0.25], pF: [-0.6, 0.35], cabeza: -0.35, capa: 0.9 }, -1.05), fin = pose('P', { torso: 0.02, brazo: 0.1, pN: [0.15, 0.05], pF: [-0.2, 0.1], capa: 0.1 }, -1.5);
      const xa = pista(t, [[0, -720], [0.26, -330, 'lin'], [0.9, -110, 'lin'], [1.3, -90], [1.56, 10, 'entra']]), yv = pista(t, [[0, SUELO], [0.9, SUELO], [1.22, -40, 'sale'], [1.5, -60, 'lin'], [1.56, -70, 'lin']]), xv = pista(t, [[0, 220], [0.46, 220], [0.9, 250, 'lin'], [1.3, 210, 'sale']]);
      const golpes = [0.46, 0.6, 0.74], sac = (x) => golpes.reduce((s, q) => s + (x > q ? Math.exp(-(x - q) * 16) : 0), 0);
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv + 16 * sac(t), y: yv, e: tv(e), flip: true, rot: pista(t, [[0, 0], [0.9, 0], [1.5, 0.95, 'sale']]), eje: 220 };
      anima(e, A, (x) => (x < 0.26 ? carrera('P', x * 25, null, -0.4) : x < 0.88 ? pose('P', con(base, { torso: 0.2 + 0.08 * sin(x * 21), brazo: -0.55 + 0.25 * sin(x * 21) }), giro(x) % (2 * PI)) : pistaPose(x, [[0.88, pose('P', base, 0.9)], [0.98, alza, 'sale'], [1.2, alza], [1.44, listo, 'ambos'], [1.52, listo], [1.57, alza, 'lin'], [1.95, alza], [2.3, fin, 'ambos']])), t, 0.6, FX.hz2);
      anima(e, V, (x) => { const p = con(sufre(e, 0.46)(x), {}); p.torso = (p.torso || 0) - 0.16 * sac(x); return x > 0.9 ? mz(p, con(HERIDO[e.tV], { torso: -0.55 }), u01(x, 0.9, 1.1)) : p; }, t);
      camara(e, pista(t, [[0, -60], [0.9, 40], [1.4, 60]]), pista(t, [[0, 0], [0.9, 0], [1.3, -110, 'sale'], [1.56, -100], [1.8, 0, 'ambos']]), pista(t, [[0, 1.08], [0.9, 1.16], [1.4, 1.28, 'sale'], [1.7, 1, 'sale'], [2.6, 1.05, 'lin']]), t < 1 ? [8 * sac(t), 0] : temblor(t, 1.56, 36, 0.5));
      fondo(e, t, { vel: t > 1.56 ? 3600 : 2600, piso: t < 0.9 ? 700 : 0, oscuro: 0.42 * u01(t, 1.0, 1.3) * (1 - u01(t, 1.56, 1.7)) });
      sombra(e, xa); if (!roto) sombra(e, xv, t > 0.9 ? 0.6 : 1);
      if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.7, { fuerza: 1.2 }, -150);
      A.pinta(g, oa);
      if (t > 0.28 && t < 0.96) { const m = A.mano(oa), a = giro(t), al = 1 - u01(t, 0.86, 0.96); g.save(); g.globalAlpha = 0.8 * al; estela(g, m[0], m[1], 262, a - 1.7, a, 60, e.CA.luz, 1); estela(g, m[0], m[1], 262, a - 1.7 + PI, a + PI, 46, e.CA.acento, 0.8); g.restore(); }
      golpes.forEach((q, i) => choque(g, xv - 40, -60 + i * 70, 84, (t - q) / 0.22, e.CA.acento, i + 1));
      if (t > 0.86) estela(g, xa + 60, 40, 420, 1.0, lerp(1.0, -1.35, E.saleF(u01(t, 0.86, 1.0))), 130, e.CA.luz, 1 - u01(t, 1.0, 1.3));
      if (t > 1.53) { estela(g, xa + 40, 20, 480, 0.8, lerp(0.8, -1.7, E.saleF(u01(t, 1.53, 1.62))), 170, e.CA.luz, 1 - u01(t, 1.66, 2)); tajo(g, xv - 420, 260, xv + 380, -480, 40, (t - 1.55) / 0.4, '#fff'); }
      polvo(g, xa, SUELO, (t - 0.9) / 0.7, 14, 280, 'rgba(255,255,255,.45)', 4);
      impacto(e, t, 1.56, 0.13, xv, -150, siluetas(e, oa, ov));
    },
  });

  // ---- CABALLO ----
  // El caballo se encabrita y aplasta con los cascos.
  COREO.N.push({
    kanji: '蹄', nombre: { es: 'Pisotón', en: 'Trample' }, dur: 2.5, golpe: 1.26, letra: [1.46, 0.62],
    sonidos: [[0, 'thud', 0.7], [0.12, 'thud', 0.7, 1.1], [0.26, 'thud', 0.8], [0.4, 'whoosh5', 0.9], [0.66, 'riser8', 0.7], [1.26, 'boom', 1], [1.26, 'impact6', 1], [1.3, 'crack', 1], [1.42, 'glass59', 0.9], [1.46, 'explosion', 0.8]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 215, roto = t > 1.42;
      const alza = pose('N', { torso: 0.25, cuello: -0.3, pelo: 0.4, cola: -0.5, capa: 0.7, FF: [-1.3, 1.5], FN: [-1.05, 1.3], HF: [0.35, -0.2], HN: [0.3, -0.15] }, -1.15), cae = pose('N', { torso: 0.55, cuello: 0.3, pelo: 1.1, cola: 1.1, capa: 1, FF: [-0.55, 0.2], FN: [-0.35, 0.15], HF: [-0.3, 0.4], HN: [-0.35, 0.45] }, 0.35), fin = pose('N', { torso: 0.03, cuello: 0, pelo: 0.2, cola: 0.2, capa: 0.15 }, -1.0);
      const rot = pista(t, [[0, 0], [0.42, 0], [0.74, -0.62, 'sale'], [1.1, -0.7], [1.26, 0.06, 'entra'], [1.5, 0, 'ambos']]), xa = pista(t, [[0, -760], [0.42, -190, 'lin'], [0.8, -90, 'sale'], [1.1, -80], [1.26, 20, 'entra'], [2.5, 26, 'lin']]);
      const oa = { x: xa, y: SUELO + (t < 0.42 ? 20 - Math.abs(sin(t * 20)) * 20 : 0) - (t > 0.74 && t < 1.26 ? 18 : 0), e: 0.53, rot, eje: 30 }, ov = { x: xv, y: SUELO, e: tv(e), flip: true, sy: t > 1.26 ? 0.52 : 1, sx: t > 1.26 ? 1.28 : 1 };
      anima(e, A, (x) => (x < 0.42 ? galope(x * 20, null, 0.1) : pistaPose(x, [[0.42, galope(8.4, null, 0.1)], [0.74, alza, 'sale'], [1.1, con(alza, { FF: [-1.45, 1.1], FN: [-1.2, 0.95] }), 'ambos'], [1.26, cae, 'entra'], [1.75, cae], [2.2, fin, 'ambos']])), t, 0.9);
      anima(e, V, (x) => mz(GUARDIA[e.tV], con(GUARDIA[e.tV], { torso: -0.32, cabeza: -0.4, brazo: -0.8, cuello: -0.3 }), E.ambos(u01(x, 0.5, 0.95))), t);
      camara(e, pista(t, [[0, -80], [0.8, 10], [1.26, 80, 'entra']]), pista(t, [[0, 0], [0.8, -90, 'sale'], [1.1, -100], [1.26, 20, 'entra'], [1.6, 0]]), pista(t, [[0, 1], [0.8, 0.92, 'sale'], [1.26, 1.22, 'entra'], [1.65, 1, 'sale'], [2.5, 1.04, 'lin']]), temblor(t, 1.26, 60, 0.8));
      fondo(e, t, { vel: t < 0.45 ? 4600 : 700, piso: t < 0.42 ? 2200 : 0, oscuro: 0.5 * u01(t, 0.5, 0.8) * (1 - u01(t, 1.26, 1.4)) });
      if (t > 1.26) { grietas(g, xv - 20, SUELO + 20, (t - 1.26) / 0.1, 620, '#07040f', 3, 0.28); grietas(g, xv - 20, SUELO + 18, (t - 1.26) / 0.1, 600, e.CA.luz, 3, 0.28); }
      sombra(e, xa, 1.5); if (!roto) sombra(e, xv);
      if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.42, { fuerza: 1.25 }, 60);
      if (t < 0.42) copias(e, A, oa, 3, 60, 0, 0.16);
      A.pinta(g, oa);
      if (t > 0.76 && t < 1.12) { const k = u01(t, 0.76, 1.12); g.save(); g.globalAlpha = 0.9 * (1 - k); for (let i = 0; i < 9; i++) { const a = -PI + (i / 8) * PI, r0 = 330 + 60 * k, r1 = r0 + 120 * hash(i + 2); poli(g, [xa + 120 + cos(a - 0.02) * r0, -150 + sin(a - 0.02) * r0, xa + 120 + cos(a) * r1, -150 + sin(a) * r1, xa + 120 + cos(a + 0.02) * r0, -150 + sin(a + 0.02) * r0]); g.fillStyle = '#fff'; g.fill(); } g.restore(); }
      if (t > 1.26) { const s = t - 1.26; onda(g, xv, SUELO, 860, s / 0.7, '#fff', 40, 0.22); onda(g, xv, SUELO, 620, (s - 0.08) / 0.6, e.CA.luz, 28, 0.24); polvo(g, xv, SUELO + 10, s / 1.1, 26, 560, 'rgba(255,255,255,.6)', 8, 0.5); }
      for (let i = 0; i < 4; i++) if (t < 0.46) polvo(g, xa - 240, SUELO + 20, (t * 4 + i / 4) % 1, 6, 150, 'rgba(255,255,255,.4)', i, 0.5);
      impacto(e, t, 1.26, 0.14, xv - 10, 70, siluetas(e, oa, ov));
    },
  });
  // Dos pasos y uno al lado: desaparece y reaparece dibujando la L.
  COREO.N.push({
    kanji: '影', nombre: { es: 'Salto en L', en: 'Shadow Leap' }, dur: 2.65, golpe: 1.5, letra: [1.66, 0.45],
    sonidos: [[0.02, 'dabell', 0.6], [0.18, 'whoosh1', 0.9, 1.4], [0.42, 'whoosh1', 0.9, 1.6], [0.66, 'whoosh1', 0.9, 1.8], [0.68, 'thud', 0.6], [0.92, 'tik', 0.9], [1.2, 'whoosh3', 1, 1.2], [1.5, 'sword1', 1], [1.5, 'impact9', 1], [1.64, 'glass21', 1], [1.68, 'explosion', 0.6]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 60, roto = t > 1.64, C = Math.min(1, e.X / 520), P = [[-400 * C, SUELO + 40, 0.5], [-130 * C, -120, 0.36], [330 * C, -120, 0.36], [430 * C, SUELO, 0.52]];
      const quieto = pose('N', { torso: 0.02, cuello: -0.05, pelo: 0.3, cola: 0.3, capa: 0.3 }, -0.9), carga = pose('N', { torso: 0.3, cuello: 0.15, pelo: 0.8, cola: 0.8, capa: 0.7, FF: [-0.9, 1.2], FN: [-0.6, 1], HF: [0.2, 0.1], HN: [0.1, 0.2] }, 0.05);
      const paso = [0.18, 0.42, 0.66], n = t < 0.18 ? 0 : t < 0.42 ? 1 : t < 0.66 ? 2 : 3;
      const xa = pista(t, [[1.2, P[3][0]], [1.36, P[3][0] + 60, 'sale'], [1.5, xv - 60, 'entra'], [1.62, -380 * C, 'lin'], [2.65, -440 * C, 'sale']]), oa = n < 3 ? { x: P[n][0], y: P[n][1], e: P[n][2], flip: false } : { x: xa, y: SUELO, e: P[3][2], flip: true };
      anima(e, A, (x) => pistaPose(x, [[0, quieto], [1.18, quieto], [1.36, con(carga, { torso: -0.1 }), 'ambos'], [1.46, carga, 'lin'], [1.8, carga], [2.25, quieto, 'ambos']]), t);
      anima(e, V, sufre(e, 1.5), t); const ov = { x: xv, y: SUELO, e: tv(e), flip: t < 0.86 };
      camara(e, pista(t, [[0, -60], [0.66, 40], [0.9, 90], [1.5, 20, 'entra'], [2.6, -40]]), pista(t, [[0, 0], [0.42, -60], [0.66, -40], [0.9, 0]]), pista(t, [[0, 1.02], [0.66, 0.98], [1.2, 1.1], [1.5, 1.2, 'entra'], [1.8, 1, 'sale'], [2.65, 1.04, 'lin']]), temblor(t, 1.5, 40, 0.55));
      fondo(e, t, { vel: t > 1.36 && t < 1.9 ? -5200 : 300, oscuro: t < 1.5 ? 0.62 : 0.62 * (1 - u01(t, 1.5, 1.8)) });
      // el camino de la L queda marcado en el aire
      const al = 1 - u01(t, 1.0, 1.3); if (al > 0) { g.save(); g.globalAlpha = al; for (let i = 0; i < 3; i++) { const q = u01(t, paso[i] - 0.02, paso[i] + 0.1); if (!q) continue; const a = P[i], b = P[i + 1], x1 = lerp(a[0], b[0], q), y0 = a[1] - 130 * a[2] * 2, y1 = lerp(y0, b[1] - 130 * b[2] * 2, q); g.lineCap = 'round'; for (const [w, c] of [[26, e.CA.luz], [9, '#fff']]) { g.beginPath(); g.moveTo(a[0], y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } } g.restore(); }
      if (!roto) { sombra(e, xv); V.pinta(g, ov); } else rompe(e, ov, t - 1.64, { sem: 13 });
      for (let i = 0; i < 3; i++) { const s = t - paso[i]; if (s > 0 && s < 0.3) A.pinta(g, { x: P[i][0], y: P[i][1], e: P[i][2], alfa: 0.7 * (1 - s / 0.3), tinte: e.CA.luz, sx: 1 - s * 2 }); onda(g, P[i + 1][0], P[i + 1][1], 200, s / 0.4, '#fff', 16, 0.3); }
      const nace = n ? t - paso[n - 1] : 1; if (n === 3) sombra(e, xa, 1.4);
      if (t > 1.42 && t < 1.7) copias(e, A, oa, 4, -80, 0);
      A.pinta(g, con(oa, { brillo: 1 - u01(nace, 0, 0.14), sx: 0.6 + 0.4 * E.saleF(u01(nace, 0, 0.1)) }));
      tajo(g, xv + 620, 40, xv - 640, -60, 48, (t - 1.48) / 0.44, e.CA.luz); tajo(g, xv + 340, -300, xv - 320, 240, 34, (t - 1.54) / 0.44, e.CA.acento);
      polvo(g, P[3][0], SUELO, (t - 1.36) / 0.6, 14, 280, 'rgba(255,255,255,.5)', 2);
      impacto(e, t, 1.5, 0.13, xv, -10, siluetas(e, oa, ov));
    },
  });

  // ---- ALFIL ----
  // Lluvia de cristales: caen uno a uno y el último lo rompe todo.
  COREO.B.push({
    kanji: '雨', nombre: { es: 'Lluvia de cristal', en: 'Crystal Rain' }, dur: 2.75, golpe: 1.7, letra: [1.86, 0.06],
    sonidos: [[0.02, 'magic', 0.9], [0.3, 'riser5', 0.7], [0.82, 'glass59', 0.45, 1.5], [0.96, 'hit5', 0.7, 1.3], [1.08, 'glass59', 0.45, 1.7], [1.2, 'hit5', 0.7, 1.4], [1.32, 'glass59', 0.5, 1.6], [1.7, 'anime2', 0.9], [1.7, 'boom', 1], [1.74, 'glass21', 1], [1.82, 'explosion', 0.6]],
    pinta(e, t) {
      const { g, A, V } = e, xa = -290, xv = 230, roto = t > 1.82, col = [e.CA.luz === '#fff' ? CRISTAL[e.bA][0] : CRISTAL[e.bA][0], CRISTAL[e.bA][1], CRISTAL[e.bA][2]];
      const alza = pose('B', { torso: -0.15, brazo: -1.1, cabeza: -0.2, capa: 0.5, pelo: 0.6, pN: [0.12, 0.1], pF: [-0.15, 0.25] }, -1.5), baja = pose('B', { torso: 0.3, brazo: -0.15, cabeza: -0.2, capa: 0.9, pelo: 1, pN: [0.35, 0.2], pF: [-0.35, 0.4] }, 0.35), fin = pose('B', { torso: 0, brazo: -0.05, capa: 0.12, pelo: 0.1 }, -1.45);
      const caen = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ t: 0.82 + i * 0.1, x: xv + (hash(i * 5 + 2) - 0.5) * 300, a: (hash(i * 3 + 1) - 0.5) * 0.5, l: 80 + 40 * hash(i) })), sac = (x) => caen.reduce((s, c) => s + (x > c.t ? Math.exp(-(x - c.t) * 15) : 0), 0);
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv + vibra(t, 14 * min(1, sac(t))), y: SUELO, e: tv(e), flip: true, rot: 0.04 * sin(t * 40) * min(1, sac(t)) };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.B], [0.3, alza, 'ambos'], [0.72, alza], [0.82, baja, 'sale'], [1.3, mz(baja, alza, 0.12)], [1.5, alza, 'ambos'], [1.62, alza], [1.7, baja, 'lin'], [2.05, baja], [2.45, fin, 'ambos']]), t);
      anima(e, V, (x) => { const p = con(sufre(e, 0.82)(x), {}); p.torso = (p.torso || 0) - 0.14 * min(1, sac(x)); return p; }, t);
      camara(e, pista(t, [[0, -120], [0.6, -40], [0.9, 60, 'sale']]), pista(t, [[0, 0], [0.5, -170, 'ambos'], [0.8, -170], [0.95, -20, 'sale'], [1.5, -120, 'ambos'], [1.72, 0, 'entra']]), pista(t, [[0, 1], [0.6, 0.92], [1.5, 0.94], [1.72, 1.18, 'entra'], [2.1, 1, 'sale'], [2.75, 1.05, 'lin']]), t < 1.6 ? [vibra(t, 12 * min(1, sac(t))), vibra(t, 12 * min(1, sac(t)), 9)] : temblor(t, 1.7, 48, 0.7));
      fondo(e, t, { vel: 1200, ang: PI / 2, oscuro: t < 1.7 ? 0.6 * u01(t, 0, 0.4) : 0.6 * (1 - u01(t, 1.7, 2.1)) });
      circulo(e, xv, -430, 260, E.sale(u01(t, 0.25, 0.7)) * (1 - u01(t, 1.75, 2)), 0.26, t * 1.4); circulo(e, xa, SUELO + 6, 210, E.sale(u01(t, 0.05, 0.4)) * (1 - u01(t, 2, 2.3)), 0.24, -t * 1.6);
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (!roto) V.pinta(g, con(ov, { brillo: 0.5 * min(1, sac(t)) })); else rompe(e, ov, t - 1.82, { sem: 6, fuerza: 1.3, cristal: 0.6, luz: e.CA.luz });
      A.pinta(g, oa);
      caen.forEach((c, i) => {
        if (t < 0.4 + i * 0.05 || t > 1.82) return; const q = u01(t, c.t - 0.12, c.t), nace = E.saleF(u01(t, 0.4 + i * 0.05, 0.6 + i * 0.05)), xx = lerp(xv + (i - 3) * 62, c.x, q), yy = lerp(-420, SUELO - 40, E.entra(q));
        if (q > 0 && q < 1) tajo(g, xx, yy - 460, xx, yy, 16, 0.3, e.CA.luz);
        cristal(g, xx, yy, 17 * nace, c.l * nace * 0.8, c.a * q + (q < 1 ? 0.06 * sin(t * 6 + i) : 0) + PI, col); choque(g, c.x, SUELO - 90, 70, (t - c.t) / 0.22, e.CA.luz, i); polvo(g, c.x, SUELO, (t - c.t) / 0.5, 6, 110, 'rgba(255,255,255,.45)', i);
      });
      if (t > 1.3 && t < 1.84) { const q = E.entra(u01(t, 1.58, 1.7)), k = E.saleF(u01(t, 1.3, 1.52)); if (q > 0 && q < 1) tajo(g, xv, -1300, xv, lerp(-500, 60, q), 90, 0.3, e.CA.luz); cristal(g, xv, lerp(-520, 40, q), 74 * k, 270 * k, PI + (1 - q) * 0.05 * sin(t * 8), col, 1 - u01(t, 1.76, 1.84)); }
      if (t > 1.7) { grietas(g, xv, SUELO + 18, (t - 1.7) / 0.1, 560, e.CA.luz, 7, 0.28); onda(g, xv, SUELO, 760, (t - 1.7) / 0.7, '#fff', 36, 0.22); polvo(g, xv, SUELO, (t - 1.7) / 1, 22, 480, 'rgba(255,255,255,.55)', 5); esquirlas(g, xv, -60, t - 1.78, 30, 1000, [col[0], col[1], '#fff'], 31, null, 30); }
      impacto(e, t, 1.7, 0.12, xv, 0, siluetas(e, oa, ov));
    },
  });
  // Prisión: los cristales crecen alrededor, se cierran y un chasquido los hace estallar.
  COREO.B.push({
    kanji: '封', nombre: { es: 'Prisión de cristal', en: 'Crystal Prison' }, dur: 2.7, golpe: 1.72, letra: [1.9, 0.06],
    sonidos: [[0.02, 'bell', 0.7], [0.2, 'magic', 1], [0.48, 'crack', 0.7, 1.3], [0.62, 'crack', 0.7, 1.5], [0.76, 'crack', 0.8, 1.2], [0.95, 'reverse4', 0.4, 2], [1.66, 'bamboo', 0.9], [1.72, 'anime5', 1], [1.72, 'impact9', 1], [1.76, 'glass59', 1], [1.84, 'glass21', 0.9]],
    pinta(e, t) {
      const { g, A, V } = e, xa = -300, xv = 220, roto = t > 1.74, col = CRISTAL[e.bA].slice(0, 3), cierra = E.ambos(u01(t, 1.0, 1.5));
      const toca = pose('B', { torso: 0.35, brazo: 0.2, cabeza: -0.3, capa: 0.5, pelo: 0.5, pN: [0.45, 0.5], pF: [-0.5, 0.8] }, -1.3), alza = pose('B', { torso: -0.08, brazo: -0.85, cabeza: -0.1, capa: 0.6, pelo: 0.6, pN: [0.15, 0.1], pF: [-0.2, 0.25] }, -1.35), gira = pose('B', { torso: 0.05, brazo: -0.45, cabeza: -0.05, capa: 0.3, pelo: 0.3, pN: [0.15, 0.05], pF: [-0.2, 0.1] }, -2.1), fin = pose('B', { torso: 0, brazo: -0.05, capa: 0.12, pelo: 0.1 }, -1.45);
      const oa = { x: xa, y: SUELO, e: ESC }, ov = { x: xv + (t > 1 && !roto ? vibra(t, 5) : 0), y: SUELO, e: tv(e), flip: true };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.B], [0.12, alza, 'ambos'], [0.4, toca, 'entra'], [0.8, toca], [1.05, alza, 'ambos'], [1.5, gira, 'ambos'], [1.66, mz(gira, fin, -0.2)], [1.72, fin, 'entra']]), t);
      anima(e, V, (x) => { const p = mz(GUARDIA[e.tV], con(GUARDIA[e.tV], { torso: -0.2, cabeza: -0.38, brazo: -0.55, cuello: -0.2 }), E.ambos(u01(x, 0.45, 0.8))); if (x > 0.8) { p.torso += 0.015 * sin(x * 55); } return p; }, t);
      camara(e, pista(t, [[0, -50], [0.5, 10, 'ambos'], [1.8, 0]]), 0, pista(t, [[0, 1.04], [0.8, 1.06], [1.5, 1.12, 'ambos'], [1.7, 1.12], [1.9, 1, 'sale'], [2.7, 1.05, 'lin']]), t > 0.46 && t < 0.86 ? [vibra(t, 10), vibra(t, 10, 5)] : temblor(t, 1.72, 40, 0.55));
      fondo(e, t, { vel: t > 1.72 ? 2600 : 300, oscuro: t < 1.72 ? 0.66 * u01(t, 0, 0.4) : 0.66 * (1 - u01(t, 1.72, 2.1)) });
      circulo(e, xv, SUELO + 6, 260, E.sale(u01(t, 0.3, 0.6)) * (1 - u01(t, 1.72, 1.95)), 0.24, t * 2);
      sombra(e, xa); if (!roto) sombra(e, xv);
      const paredes = (del) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.2, z = sin(a); if ((z > 0) !== del) continue; const k = E.saleF(u01(t, 0.44 + i * 0.035, 0.6 + i * 0.035)); if (!k) continue; const r = lerp(190, 118, cierra), l = (150 + 70 * hash(i + 3)) * k, tilt = lerp(0.42, 0.1, cierra); cristal(g, xv + cos(a) * r, SUELO + z * r * 0.24 - l * 0.8, 40 * k, l, -cos(a) * tilt + cos(a) * 0.04, col, del ? 0.78 : 1); } };
      if (!roto) { paredes(false); V.pinta(g, con(ov, { brillo: 0.35 * cierra + 0.1 * sin(t * 30) * cierra })); paredes(true); } else { rompe(e, ov, t - 1.74, { sem: 8, nx: 6, ny: 9, cristal: 0.75, luz: e.CA.luz }); esquirlas(g, xv, 0, t - 1.74, 46, 1100, [col[0], col[1], '#fff'], 41, null, 34); }
      A.pinta(g, oa); onda(g, xa + 60, SUELO, 420, (t - 0.4) / 0.5, e.CA.luz, 22, 0.24); onda(g, xa + 92, SUELO, 260, (t - 1.7) / 0.4, '#fff', 14, 0.22);
      if (t > 1.1 && t < 1.72) { const s = A.punta(oa); estrella(g, s[0], s[1], 70 * u01(t, 1.1, 1.5) + 8 * sin(t * 40), 4, '#fff', t * 2, 0.14, 1); g.save(); g.globalAlpha = 0.5 * cierra; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(xv, -20); g.lineWidth = 3; g.strokeStyle = e.CA.luz; g.stroke(); g.restore(); }
      impacto(e, t, 1.72, 0.12, xv, -10, siluetas(e, oa, ov));
    },
  });

  // ---- TORRE ----
  // Embestida con el escudo hasta empotrar al rival contra un muro.
  COREO.R.push({
    kanji: '壁', nombre: { es: 'Contra el muro', en: 'Wall Breaker' }, dur: 2.6, golpe: 1.34, letra: [1.56, -0.5],
    sonidos: [[0.02, 'hit2', 0.6], [0.16, 'thud', 0.8], [0.32, 'thud', 0.9], [0.52, 'animepunch', 1], [0.56, 'whoosh4', 1, 1.1], [1.34, 'boom', 1], [1.34, 'impact6', 1], [1.38, 'crack', 1], [1.5, 'explosion', 0.9], [1.54, 'glass59', 0.8], [1.8, 'thud', 0.5]],
    pinta(e, t) {
      const { g, A, V } = e, roto = t > 1.5, muro = pista(t, [[0, 1900], [0.9, 1900], [1.34, 440, 'lin']]);
      const agacha = pose('R', { torso: 0.42, brazo: -0.35, pN: [0.6, 0.5], pF: [-0.8, 0.9], cabeza: -0.35, capa: 0.3 }, 1.35), corre = (f) => carrera('R', f, { torso: 0.5, brazo: -0.45 }, 1.45), planta = pose('R', { torso: 0.55, brazo: -0.55, pN: [0.85, 0.4], pF: [-0.95, 0.7], cabeza: -0.42, capa: 1 }, 1.5), fin = pose('R', { torso: 0.04, brazo: 0, pN: [0.12, 0.05], pF: [-0.15, 0.1], capa: 0.1 }, 1.5);
      const xa = pista(t, [[0, -430], [0.26, -410], [0.52, 20, 'entra'], [0.6, -60, 'sale'], [1.3, 40, 'lin'], [1.36, 120, 'lin'], [1.6, 90, 'sale'], [2.2, 60, 'ambos']]), xv = pista(t, [[0, 250], [0.52, 250], [0.58, 190, 'sale'], [1.3, 280, 'lin'], [1.36, 320, 'lin']]);
      const oa = { x: xa, y: SUELO, e: 0.465 }, ov = { x: xv + (t > 0.52 && t < 1.34 ? vibra(t, 10) : 0), y: SUELO, e: tv(e), flip: true, rot: t > 0.52 ? 0.1 : 0, sx: t > 1.34 ? 0.62 : 1, sy: t > 1.34 ? 1.06 : 1 };
      anima(e, A, (x) => (x < 0.2 ? mz(GUARDIA.R, agacha, E.sale(u01(x, 0, 0.18))) : x < 1.3 ? corre(x * 22) : pistaPose(x, [[1.3, corre(1.3 * 22)], [1.36, planta, 'sale'], [1.75, planta], [2.25, fin, 'ambos']])), t, 0.8, t < 1.4 ? FX.hz2 : FX.hz);
      anima(e, V, (x) => mz(sufre(e, 0.52)(x), con(HERIDO[e.tV], { torso: 0.15, cabeza: 0.3 }), 0.5 * u01(x, 1.34, 1.4)), t);
      camara(e, pista(t, [[0, -90], [0.52, 60], [1.3, 110], [1.7, 60, 'sale']]), 0, pista(t, [[0, 1.06], [0.52, 1.14, 'entra'], [1.2, 0.98], [1.34, 1.2, 'entra'], [1.75, 1, 'sale'], [2.6, 1.04, 'lin']]), t < 1.3 ? (t > 0.52 ? [vibra(t, 9), vibra(t, 9, 3)] : null) : temblor(t, 1.34, 62, 0.8));
      fondo(e, t, { vel: t > 0.5 && t < 1.34 ? 6200 : 700, piso: t > 0.5 && t < 1.34 ? 2600 : 0 });
      if (muro < e.X * 2.4) {                                                      // muro de sillares que llega y se quiebra
        const s = t - 1.34; g.save(); g.fillStyle = e.CV.fondo[0]; g.fillRect(muro, -900, 900, SUELO + 900 + 30);
        for (let j = 0; j < 12; j++) for (let i = 0; i < 5; i++) { const w = 150, h = 90, x = muro + i * w - (j % 2 ? 70 : 0), y = SUELO + 30 - (j + 1) * h, d = Math.hypot(x + 75 - muro, y + 45 - 20), cae = s > 0 && d < 300 ? max(0, s - d * 0.0004) : 0; if (cae > 1.1) continue; g.save(); g.translate(max(muro, x) + 70 - cae * (260 + 300 * hash(i + j * 7)), y + 45 - cae * 300 * hash(j + i) + 1500 * cae * cae); g.rotate(cae * 7 * (hash(i * 3 + j) - 0.5)); g.fillStyle = e.CV.fondo[hash(i * 5 + j) > 0.5 ? 1 : 2]; g.fillRect(-70, -42, 140, 84); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-70, -42, 140, 8); g.restore(); }
        g.restore(); if (s > 0) { g.save(); g.translate(muro + 40, 0); g.rotate(PI / 2); grietas(g, 0, 0, s / 0.1, 520, '#fff', 4, 0.6); g.restore(); }
      }
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.5, { sem: 9, fuerza: 1.25, vx: 900 });
      if (t > 0.4 && t < 1.38) copias(e, A, oa, 3, 56, 0);
      A.pinta(g, oa); choque(g, xv - 60, -10, 150, (t - 0.52) / 0.28, e.CA.acento, 2);
      if (t > 0.56 && t < 1.34) for (let i = 0; i < 6; i++) { const f = (t * 5 + i / 6) % 1; polvo(g, xv + 20 - 60 * f, SUELO, f, 5, 190, 'rgba(255,255,255,.5)', i, 0.6); choque(g, xv + 30, SUELO - 8, 50, f, e.CA.luz, i); }
      if (t > 1.34) { const s = t - 1.34; onda(g, 330, 0, 640, s / 0.6, '#fff', 36, 1.1); polvo(g, 330, SUELO, s / 1.1, 24, 520, 'rgba(255,255,255,.6)', 8, 0.7); }
      impacto(e, t, 1.34, 0.14, xv, 0, siluetas(e, oa, ov));
    },
  });
  // Alza las murallas: tres torres brotan del suelo y la última lanza al rival por los aires.
  const almena = (g, x, h, w, C, luz) => { const y = SUELO + 20; g.fillStyle = C[1]; g.fillRect(x - w / 2, y - h, w, h); g.fillStyle = C[2]; g.fillRect(x - w / 2, y - h, w * 0.3, h); g.fillStyle = C[1]; for (let i = 0; i < 3; i++) g.fillRect(x - w * 0.62 + i * w * 0.46, y - h - 34, w * 0.32, 40); g.fillRect(x - w * 0.62, y - h - 4, w * 1.24, 26); g.strokeStyle = luz; g.lineWidth = 4; g.strokeRect(x - w / 2, y - h + 22, w, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y - h * 0.62, w * 0.12, PI, 0); g.fillRect(x - w * 0.12, y - h * 0.62, w * 0.24, 40); g.fill(); };
  COREO.R.push({
    kanji: '城', nombre: { es: 'Alzar la muralla', en: 'Rising Keep' }, dur: 2.75, golpe: 1.08, letra: [1.94, -0.08],
    sonidos: [[0.02, 'riser8', 0.6], [0.42, 'thud', 1], [0.46, 'crack', 0.8], [0.64, 'hit2', 0.9], [0.84, 'hit2', 0.9, 1.1], [1.08, 'boom', 1], [1.08, 'impact5', 1], [1.1, 'whoosh3', 0.9], [1.78, 'impact7', 0.9], [1.8, 'glass59', 0.9], [1.84, 'explosion', 0.7]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 260, roto = t > 1.8, C = e.CA.fondo;
      const alza = pose('R', { torso: -0.15, brazo: -0.9, pN: [0.3, 0.2], pF: [-0.35, 0.3], cabeza: -0.1, capa: 0.4 }, 0.9), clava = pose('R', { torso: 0.4, brazo: 0.05, pN: [0.6, 0.5], pF: [-0.75, 1], cabeza: -0.4, capa: 0.7 }, 1.55), mira = pose('R', { torso: -0.02, brazo: 0, pN: [0.15, 0.05], pF: [-0.2, 0.1], cabeza: -0.22, capa: 0.2 }, 1.5), alt = (t0, h) => h * E.saleF(u01(t, t0, t0 + 0.12)) * (1 - E.entra(u01(t, 2.2, 2.6)));
      const yv = t < 1.08 ? SUELO : pista(t, [[1.08, SUELO], [1.18, -150, 'lin'], [1.5, -330, 'sale'], [1.8, -190, 'entra']]), oa = { x: -330, y: SUELO, e: 0.465, sy: pista(t, [[0, 1], [0.42, 1.03], [0.48, 0.93, 'sale'], [0.7, 1]]) }, ov = { x: xv + (t > 1.08 ? 0 : vibra(t, t > 0.5 ? 8 : 0)), y: yv, e: tv(e), flip: true, rot: t < 1.08 ? 0 : (t - 1.08) * 2.6, eje: 230 };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.R], [0.3, alza, 'sale'], [0.36, alza], [0.42, clava, 'entra'], [1.15, clava], [1.6, mira, 'ambos']]), t);
      anima(e, V, (x) => mz(mz(GUARDIA[e.tV], con(GUARDIA[e.tV], { torso: -0.1, cabeza: 0.2 }), u01(x, 0.5, 0.8)), HERIDO[e.tV], E.sale(u01(x, 1.08, 1.2))), t);
      camara(e, pista(t, [[0, -40], [0.5, -40], [1.08, 40, 'ambos'], [2.75, 0]]), pista(t, [[0, 0], [1.08, 0], [1.45, -330, 'sale'], [1.8, -300], [2.2, 0, 'ambos']]), pista(t, [[0, 1.06], [1.02, 1.08], [1.2, 0.78, 'sale'], [1.7, 0.8], [2.2, 1, 'ambos'], [2.7, 1.04]]), t < 1.08 ? temblor(t, 0.42, 26, 0.6) : t < 1.7 ? temblor(t, 1.08, 56, 0.6) : temblor(t, 1.8, 34, 0.4));
      fondo(e, t, { ancho: 1.8, vel: t > 1.08 && t < 1.8 ? -5200 : 500, ang: PI / 2, oscuro: 0.25 });
      if (t > 0.42) { const q = u01(t, 0.42, 0.98); g.save(); g.beginPath(); for (let i = 0; i <= 12; i++) { const x = lerp(-250, xv, (i / 12) * q); g.lineTo(x, SUELO + 14 + (hash(i) - 0.5) * 26); } g.lineWidth = 12 * (1 - u01(t, 1.8, 2.3)); g.strokeStyle = e.CA.luz; g.stroke(); g.restore(); }
      [[-110, 0.58, 150, 100], [60, 0.8, 250, 120]].forEach(([x, t0, h, w], i) => { const a = alt(t0, h); if (a > 2) almena(g, x, a, w, C, e.CA.luz); polvo(g, x, SUELO + 10, (t - t0) / 0.6, 12, 200, 'rgba(255,255,255,.55)', i, 0.5); });
      { const a = alt(1.06, 380); if (a > 2) almena(g, xv, a, 170, C, e.CA.luz); }
      sombra(e, oa.x); if (t < 1.08) sombra(e, xv);
      if (!roto) V.pinta(g, con(ov, { brillo: t > 1.7 ? 0.6 : 0 })); else { rompe(e, ov, t - 1.8, { sem: 17, fuerza: 1.2 }, yv - 60); }
      A.pinta(g, oa); onda(g, -240, SUELO, 420, (t - 0.42) / 0.5, '#fff', 26, 0.22); polvo(g, xv, SUELO, (t - 1.08) / 1, 22, 460, 'rgba(255,255,255,.6)', 6, 0.5);
      if (t > 1.08) for (let i = 0; i < 14; i++) { const s = t - 1.08, v = 500 + 700 * hash(i), a = -PI / 2 + (hash(i + 4) - 0.5) * 1.7, px = xv + cos(a) * v * s, py = SUELO + sin(a) * v * s + 1300 * s * s, r = 14 + 26 * hash(i + 8); if (py < SUELO + 40) { g.save(); g.translate(px, py); g.rotate(s * 9 * (hash(i) - 0.5)); poli(g, [-r, -r * 0.5, r * 0.2, -r, r, 0, r * 0.4, r * 0.8, -r * 0.7, r * 0.6]); g.fillStyle = C[0]; g.fill(); g.lineWidth = 3; g.strokeStyle = e.CA.luz; g.stroke(); g.restore(); } }
      impacto(e, t, 1.08, 0.13, xv, 60, siluetas(e, oa, ov));
    },
  });

  // ---- DAMA ----
  // Luna creciente: un arco de luz sale del cetro y cruza la pantalla.
  function luna(g, x, y, r, k, luz, al) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha *= al; for (const [m, c] of [[1.12, luz], [1, '#fff']]) { g.beginPath(); g.arc(0, 0, r * m, -1.25, 1.25); g.quadraticCurveTo(r * (m > 1 ? 0.55 : 0.72), 0, cos(-1.25) * r * m, sin(-1.25) * r * m); g.fillStyle = c; g.fill(); } g.restore(); }
  COREO.Q.push({
    kanji: '月', nombre: { es: 'Luna creciente', en: 'Crescent Moon' }, dur: 2.65, golpe: 1.26, letra: [1.5, 0.08],
    sonidos: [[0.02, 'dabell', 0.8], [0.14, 'riser5', 0.8], [0.7, 'tik', 0.7], [0.96, 'katana', 1], [0.98, 'whoosh3', 1, 1.1], [1.26, 'anime4', 1], [1.26, 'impact5', 1], [1.5, 'glass21', 1], [1.54, 'glass59', 0.8], [1.58, 'healing', 0.6]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 270, roto = t > 1.56;
      const carga = pose('Q', { torso: -0.32, brazo: 0.55, cabeza: 0.05, pN: [0.45, 0.3], pF: [-0.5, 0.6], capa: 0.4, pelo: 0.5 }, 2.5), suelta = pose('Q', { torso: 0.4, brazo: -0.85, cabeza: -0.25, pN: [0.7, 0.35], pF: [-0.75, 0.6], capa: 1.1, pelo: 1.1 }, -0.75), fin = pose('Q', { torso: 0, brazo: 0, capa: 0.2, pelo: 0.3 }, -1.5);
      const oa = { x: pista(t, [[0, -300], [0.8, -330, 'ambos'], [0.98, -220, 'entra'], [1.3, -210]]), y: SUELO, e: ESC }, ov = { x: xv, y: SUELO, e: tv(e), flip: true }, xl = pista(t, [[0.96, -330], [1.26, 120, 'lin'], [1.6, 1100, 'lin']]);
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.Q], [0.45, carga, 'ambos'], [0.9, mz(carga, suelta, -0.1), 'ambos'], [0.99, suelta, 'lin'], [1.7, mz(suelta, fin, 0.08), 'sale'], [2.2, fin, 'ambos']]), t, 1, t > 0.9 && t < 1.3 ? FX.hz2 : FX.hz); anima(e, V, sufre(e, 1.26), t);
      camara(e, pista(t, [[0, -140], [0.9, -190], [1.26, 80, 'ambos']]), pista(t, [[0, 0], [0.9, -40], [1.26, 0]]), pista(t, [[0, 1.04], [0.9, 1.16, 'ambos'], [1.1, 0.96, 'sale'], [1.26, 1.12, 'entra'], [1.7, 1, 'sale'], [2.65, 1.05, 'lin']]), temblor(t, 1.26, 38, 0.55));
      fondo(e, t, { vel: t > 0.96 ? 3400 : 200, oscuro: t < 1.26 ? 0.74 * u01(t, 0.05, 0.4) : 0.74 * (1 - u01(t, 1.6, 2)) });
      { const k = E.sale(u01(t, 0.15, 0.7)) * (1 - u01(t, 1.6, 2)); if (k > 0) { g.save(); g.globalAlpha = 0.85 * k; g.beginPath(); g.arc(-230, -170, 200 * k, 0, 7); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 0.25 * k; g.beginPath(); g.arc(-230, -170, 250 * k, 0, 7); g.fillStyle = e.CA.luz; g.fill(); g.restore(); } }
      sombra(e, oa.x); if (!roto) sombra(e, xv);
      if (t > 1.26 && t < 1.56) V.parte(g, ov, 415, 560, -0.12, (7 + 20 * u01(t, 1.42, 1.56)) / tv(e), 1, 0.7 * (1 - u01(t, 1.3, 1.5))); else if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.56, { sem: 14, sube: true, nx: 6, ny: 9, vida: 0.6, cristal: 0.6, luz: e.CA.luz });
      A.pinta(g, oa);
      if (t > 0.94) estela(g, oa.x + 40, -20, 440, 1.7, lerp(1.7, -0.9, E.saleF(u01(t, 0.94, 1.02))), 160, e.CA.luz, 1 - u01(t, 1.04, 1.3));
      if (t > 0.96 && t < 1.7) { for (let i = 3; i >= 0; i--) luna(g, xl - i * 70, -20, 300, 0.7 + 0.4 * u01(t, 0.96, 1.2) - i * 0.06, e.CA.luz, i ? 0.18 : 1); velocidad(g, e.X, e.Y, t, 'rgba(255,255,255,.5)', 8, 7000, 6, 0, 5); }
      if (t > 1.5) for (let i = 0; i < 18; i++) { const f = u01(t, 1.5 + hash(i) * 0.4, 2.5); if (f > 0 && f < 1) { g.save(); g.globalAlpha = 1 - f; g.translate(xv + (hash(i + 3) - 0.5) * 420 + 60 * sin(f * 5 + i), 180 - f * 520); g.rotate(f * 6 + i); luna(g, 0, 0, 20, 1, e.CA.luz, 1); g.restore(); } }
      impacto(e, t, 1.26, 0.13, xv - 20, -10, siluetas(e, oa, ov));
    },
  });
  // Danza en el aire: lo eleva, lo cruza cuatro veces y cae con él.
  COREO.Q.push({
    kanji: '舞', nombre: { es: 'Danza en el aire', en: 'Sky Dance' }, dur: 2.7, golpe: 1.62, letra: [1.86, 0.5],
    sonidos: [[0.02, 'whoosh2', 0.8, 1.2], [0.26, 'animepunch', 0.9], [0.3, 'whoosh1', 0.8, 1.4], [0.56, 'sword2', 0.8, 1.2], [0.72, 'sword5', 0.8, 1.3], [0.88, 'sword2', 0.8, 1.4], [1.04, 'sword5', 0.9, 1.1], [1.2, 'tik', 0.8], [1.62, 'anime1', 1], [1.62, 'boom', 1], [1.7, 'glass21', 1], [1.74, 'explosion', 0.7]],
    pinta(e, t) {
      const { g, A, V } = e, xv = 60, roto = t > 1.72, pasos = [0.52, 0.68, 0.84, 1.0], lados = [[-1, 90, 1, -190], [1, -170, -1, 60], [-1, -60, 1, 40], [1, 130, -1, -230]];
      const alza = pose('Q', { torso: 0.05, brazo: -1.3, pN: [0.4, 0.3], pF: [-0.6, 0.4], cabeza: -0.3, capa: 0.9, pelo: 0.9 }, -1.2), vuela = pose('Q', { torso: 0.62, brazo: -0.35, cabeza: -0.35, pN: [0.35, 0.5], pF: [-0.3, 0.8], capa: 1.2, pelo: 1.2 }, 0.1), pica = pose('Q', { torso: 0.45, brazo: 0.35, cabeza: -0.1, pN: [0.5, 1.1], pF: [-0.3, 1.3], capa: 1.1, pelo: 1.2 }, 1.35), posa = pose('Q', { torso: 0.35, brazo: 0.1, pN: [0.7, 0.9], pF: [-0.8, 1.2], cabeza: -0.3, capa: 0.7, pelo: 0.6 }, 1.1), fin = pose('Q', { torso: 0, brazo: 0, capa: 0.2, pelo: 0.3 }, -1.5);
      const sac = pasos.reduce((s, q) => s + (t > q + 0.04 ? Math.exp(-(t - q - 0.04) * 14) : 0), 0), yv = pista(t, [[0, SUELO], [0.26, SUELO], [0.52, 40, 'sale'], [1.2, 10, 'lin'], [1.46, 0], [1.62, SUELO, 'entra']]), ov = { x: xv + 14 * sac, y: yv, e: tv(e), flip: true, rot: pista(t, [[0, 0], [0.26, 0], [0.52, 0.5, 'sale'], [1.4, 0.9, 'lin'], [1.62, 1.35, 'entra']]), eje: 230 };
      anima(e, V, (x) => mz(sufre(e, 0.26)(x), HERIDO[e.tV], u01(x, 0.26, 0.4)), t);
      camara(e, pista(t, [[0, -60], [0.5, 40], [1.62, 60]]), pista(t, [[0, 0], [0.28, 0], [0.55, -150, 'sale'], [1.12, -150], [1.4, -270, 'ambos'], [1.62, 0, 'entra']]), pista(t, [[0, 1.08], [0.5, 1.02], [1.1, 1.1], [1.36, 0.8, 'ambos'], [1.44, 0.8], [1.62, 1.18, 'entra'], [2, 1, 'sale'], [2.7, 1.05, 'lin']]), t < 1.3 ? [vibra(t, 12 * min(1, sac)), vibra(t, 12 * min(1, sac), 4)] : temblor(t, 1.62, 56, 0.75));
      fondo(e, t, { ancho: 1.8, vel: t > 0.3 && t < 1.62 ? 5200 : 1200, ang: t > 1.44 && t < 1.62 ? PI / 2 : t > 0.5 && t < 1.16 ? floor((t - 0.52) / 0.16) * 0.8 : 0, oscuro: 0.4 * u01(t, 0.3, 0.6) * (1 - u01(t, 1.62, 1.9)) });
      if (!roto) { sombra(e, xv, 0.6 + 0.4 * u01(t, 1.4, 1.6)); V.pinta(g, con(ov, { brillo: 0.45 * min(1, sac) })); } else rompe(e, ov, t - 1.72, { sem: 12, fuerza: 1.2 }, 120);
      let oa = null;
      if (t < 0.52) { const xa = pista(t, [[0, -620], [0.24, -130, 'lin'], [0.52, -80, 'sale']]); oa = { x: xa, y: SUELO - 90 * u01(t, 0.34, 0.52), e: ESC }; anima(e, A, (x) => (x < 0.2 ? carrera('Q', x * 25, null, 0.5) : pistaPose(x, [[0.2, carrera('Q', 5, null, 0.5)], [0.28, alza, 'lin'], [0.52, alza]])), t, 0.7, FX.hz2); sombra(e, xa); A.pinta(g, con(oa, { alfa: 1 - u01(t, 0.46, 0.52) })); estela(g, xa + 60, 20, 430, 1.1, lerp(1.1, -1.4, E.saleF(u01(t, 0.22, 0.32))), 140, e.CA.luz, 1 - u01(t, 0.34, 0.52)); }
      else if (t < 1.18) { A.pose(vuela, 'vu'); pasos.forEach((q, i) => { const s = u01(t, q, q + 0.1), [m, y0, n, y1] = lados[i]; if (s <= 0 || t > q + 0.2) return; const x = xv + lerp(m, n, s) * 430, y = lerp(y0, y1, s) + 130; for (let j = 2; j >= 0; j--) A.pinta(g, { x: x - (n - m) * 50 * j, y: y - (y1 - y0) * 0.12 * j, e: ESC * 0.95, flip: n < m, rot: Math.atan2(y1 - y0, 860) * 0.8 * (n > m ? 1 : -1), eje: 230, alfa: (j ? 0.2 : 1) * (1 - u01(t, q + 0.12, q + 0.2)), tinte: j ? e.CA.luz : null }); }); }
      else { const xa = pista(t, [[1.18, xv - 10], [1.62, xv - 60], [1.7, xv - 70], [1.95, -210, 'sale']]), ya = pista(t, [[1.18, -120], [1.44, -210, 'sale'], [1.62, SUELO - 20, 'entra'], [1.7, SUELO - 20], [1.82, SUELO - 100, 'sale'], [1.95, SUELO, 'entra']]); oa = { x: xa, y: ya, e: ESC, alfa: u01(t, 1.18, 1.26) }; anima(e, A, (x) => pistaPose(max(1.18, x), [[1.18, alza], [1.42, pica, 'ambos'], [1.6, pica], [1.68, posa, 'lin'], [2, posa], [2.35, fin, 'ambos']]), t, 0.9, FX.hz2); if (t > 1.46 && t < 1.66) copias(e, A, oa, 4, 0, 120); if (t > 1.62) sombra(e, xa); A.pinta(g, oa); if (t > 1.2 && t < 1.46) { const s = A.punta(oa); estrella(g, s[0], s[1], 120 * sin(PI * u01(t, 1.2, 1.46)), 4, '#fff', t * 4, 0.1, 2); } if (t > 1.58) tajo(g, xv - 10, -1200, xv, SUELO, 60, (t - 1.58) / 0.4, e.CA.luz); }
      pasos.forEach((q, i) => { const [m, y0, n, y1] = lados[i]; tajo(g, xv + m * 620, y0 * 1.3 - 40, xv + n * 620, y1 * 1.3 - 40, 28, (t - q) / 0.3, i % 2 ? e.CA.acento : e.CA.luz); choque(g, xv, -40 + (hash(i) - 0.5) * 160, 80, (t - q - 0.04) / 0.2, '#fff', i); });
      if (t > 1.62) { const s = t - 1.62; grietas(g, xv, SUELO + 18, s / 0.1, 580, e.CA.luz, 6, 0.28); onda(g, xv, SUELO, 780, s / 0.7, '#fff', 36, 0.22); polvo(g, xv, SUELO, s, 22, 500, 'rgba(255,255,255,.55)', 5); }
      polvo(g, -120, SUELO, (t - 0.28) / 0.5, 12, 240, 'rgba(255,255,255,.5)', 1); impacto(e, t, 1.62, 0.13, xv, 120, siluetas(e, oa, ov));
    },
  });

  // ---- REY ----
  // Clava la espada y brotan espadas de luz bajo el rival.
  COREO.K.push({
    kanji: '王', nombre: { es: 'Decreto real', en: 'Royal Decree' }, dur: 2.75, golpe: 1.36, letra: [1.6, -0.02],
    sonidos: [[0.02, 'gong', 0.7], [0.3, 'riser2', 0.7], [0.62, 'thud', 1], [0.62, 'sword4', 0.8, 0.8], [0.8, 'sword5', 0.6, 1.2], [0.92, 'sword5', 0.6, 1.3], [1.04, 'sword5', 0.7, 1.4], [1.36, 'cine4', 0.9], [1.36, 'boom', 1], [1.4, 'anime3', 0.8], [1.66, 'glass59', 1], [1.7, 'explosion', 0.7]],
    pinta(e, t) {
      const { g, A, V } = e, xa = -320, xv = 240, roto = t > 1.66;
      const alza = pose('K', { torso: -0.1, brazo: -1.5, cabeza: 0.02, pN: [0.2, 0.1], pF: [-0.25, 0.2], capa: 0.6 }, -1.5), clava = pose('K', { torso: 0.32, brazo: -0.2, cabeza: -0.32, pN: [0.5, 0.35], pF: [-0.6, 0.7], capa: 0.9 }, 1.5), ordena = pose('K', { torso: 0.05, brazo: -0.35, cabeza: -0.1, pN: [0.2, 0.05], pF: [-0.25, 0.1], capa: 0.4 }, 1.5), fin = pose('K', { torso: 0.02, brazo: 0, pN: [0.1, 0.05], pF: [-0.12, 0.1], capa: 0.15 }, 1.5);
      const oa = { x: xa, y: SUELO, e: ESC * 1.04 }, ov = { x: xv + (t > 1.36 ? vibra(t, 8) : t > 0.7 ? vibra(t, 4) : 0), y: SUELO - pista(t, [[0, 0], [1.36, 0], [1.42, 70, 'sale']]), e: tv(e), flip: true };
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.K], [0.42, alza, 'ambos'], [0.54, alza], [0.62, clava, 'entra'], [1.1, clava], [1.34, ordena, 'ambos'], [1.9, ordena], [2.4, fin, 'ambos']]), t, 1, t > 0.5 && t < 0.8 ? FX.hz2 : FX.hz);
      anima(e, V, (x) => { const p = mz(GUARDIA[e.tV], con(GUARDIA[e.tV], { torso: -0.16, cabeza: 0.2 }), E.ambos(u01(x, 0.7, 1))); return x > 1.36 ? mz(p, HERIDO[e.tV], E.saleF(u01(x, 1.36, 1.44))) : p; }, t);
      camara(e, pista(t, [[0, -60], [0.66, -60], [1.2, 0, 'ambos']]), pista(t, [[0, -20], [1.36, 0], [1.46, -80, 'sale'], [1.9, 0, 'ambos']]), pista(t, [[0, 1.08], [0.6, 1.14], [1.2, 1.02, 'ambos'], [1.4, 1.14, 'entra'], [1.8, 0.98, 'sale'], [2.75, 1.03, 'lin']]), t < 1.3 ? temblor(t, 0.62, 28, 0.45) : temblor(t, 1.36, 54, 0.8));
      fondo(e, t, { vel: t > 1.36 ? 2000 : 0, ang: PI / 2, oscuro: t < 1.36 ? 0.72 * u01(t, 0.05, 0.5) : 0.72 * (1 - u01(t, 1.7, 2.2)) });
      circulo(e, xv, SUELO + 8, 270, E.sale(u01(t, 0.7, 1.05)) * (1 - u01(t, 1.9, 2.2)), 0.24, t);
      const espada = (x, h, k, a, al) => { if (k <= 0 || al <= 0) return; g.save(); g.translate(x, SUELO + 16); g.rotate(a); g.beginPath(); g.rect(-120, -h * 1.3, 240, h * 1.3); g.clip(); g.translate(0, h * (1 - k)); g.globalAlpha *= al; for (const [m, c] of [[1.5, e.CA.luz], [1, '#fff']]) { const w = h * 0.055 * m; poli(g, [0, -h, w, -h + w * 2.6, w * 0.8, 0, -w * 0.8, 0, -w, -h + w * 2.6]); g.fillStyle = c; g.globalAlpha *= m > 1 ? 0.6 : 1 / 0.6; g.fill(); } g.fillStyle = e.CA.luz; g.fillRect(-h * 0.13, -h * 0.24, h * 0.26, h * 0.035); g.restore(); };
      const al = 1 - u01(t, 1.8, 2.15), filas = [-190, -120, 120, 190];
      [0.8, 0.92, 1.04].forEach((t0, i) => espada(lerp(xa + 150, xv - 130, i / 2.4), 200 + 30 * i, E.saleF(u01(t, t0, t0 + 0.08)), 0.1, al));
      filas.forEach((x, i) => espada(xv + x, 340 + 60 * hash(i + 2), E.saleF(u01(t, 1.36, 1.44)), -x * 0.0012, al));
      sombra(e, xa); if (!roto) { sombra(e, xv); V.pinta(g, con(ov, { brillo: t > 1.36 ? 0.35 : 0 })); } else rompe(e, ov, t - 1.66, { sem: 19, sube: true, nx: 6, ny: 9, vida: 0.6, cristal: 0.55, luz: e.CA.luz });
      espada(xv - 40, 620, E.saleF(u01(t, 1.36, 1.44)), 0.05, al); espada(xv + 70, 520, E.saleF(u01(t, 1.38, 1.46)), -0.09, al);
      A.pinta(g, oa); onda(g, xa + 110, SUELO, 460, (t - 0.62) / 0.6, e.CA.luz, 28, 0.22); polvo(g, xa + 110, SUELO, (t - 0.62) / 0.7, 14, 260, 'rgba(255,255,255,.5)', 3); polvo(g, xv, SUELO, (t - 1.36) / 1, 20, 460, 'rgba(255,255,255,.5)', 7);
      if (t > 0.62) { g.save(); g.globalAlpha = 1 - u01(t, 1.2, 1.5); g.fillStyle = e.CA.luz; const x1 = lerp(xa + 110, xv, E.sale(u01(t, 0.64, 1.0))); g.fillRect(xa + 110, SUELO + 10, x1 - xa - 110, 8); g.restore(); }
      impacto(e, t, 1.36, 0.14, xv, 40, siluetas(e, oa, ov));
    },
  });
  // Contraataque: el rival carga primero; el rey lo deja pasar y corta una sola vez.
  COREO.K.push({
    kanji: '返', nombre: { es: 'Contraataque', en: 'Royal Counter' }, dur: 2.7, golpe: 1.1, letra: [1.98, -0.5],
    sonidos: [[0.05, 'whoosh5', 0.7], [0.4, 'thud', 0.6], [0.56, 'thud', 0.6, 1.1], [0.72, 'thud', 0.7], [0.86, 'whoosh2', 0.8, 1.3], [1.1, 'katana', 1], [1.1, 'impact9', 1], [1.3, 'reverse4', 0.3, 2.2], [1.84, 'bamboo', 0.9], [1.88, 'glass21', 1], [1.9, 'explosion', 0.7], [1.9, 'boom', 0.8]],
    pinta(e, t) {
      const { g, A, V } = e, roto = t > 1.9, ini = min(620, e.X * 1.15);
      const espera = pose('K', { torso: 0.1, brazo: 0.35, cabeza: -0.08, pN: [0.35, 0.25], pF: [-0.4, 0.4], capa: 0.25 }, 2.4), corta = pose('K', { torso: 0.5, brazo: -0.6, cabeza: -0.3, pN: [0.75, 0.35], pF: [-0.85, 0.6], capa: 1.1 }, -0.35), guarda = pose('K', { torso: 0.02, brazo: 0.1, cabeza: 0, pN: [0.15, 0.05], pF: [-0.2, 0.1], capa: 0.2 }, 1.6);
      const xv = pista(t, [[0, ini], [0.3, ini - 60, 'ambos'], [1.04, 40, 'entra'], [1.16, -170, 'lin'], [1.4, -260, 'sale'], [2.7, -270, 'lin']]), xa = pista(t, [[0, -240], [1.0, -260], [1.1, -40, 'entra'], [1.3, 190, 'sale'], [2.7, 215, 'lin']]);
      const oa = { x: xa, y: SUELO, e: ESC * 1.04 }, ov = { x: xv, y: SUELO, e: tv(e), flip: true };
      const embiste = (x) => (e.tV === 'N' ? galope(x * 18, null, -0.05) : carrera(e.tV, x * 21, null, null)), helado = con(GUARDIA[e.tV], { torso: 0.3, cabeza: -0.05, pN: [0.5, 0.3], pF: [-0.6, 0.5], capa: 0.6, pelo: 0.6 });
      anima(e, A, (x) => pistaPose(x, [[0, GUARDIA.K], [0.4, espera, 'ambos'], [1.02, mz(espera, corta, -0.12), 'ambos'], [1.1, corta, 'lin'], [1.42, corta], [1.78, mz(corta, guarda, 0.85), 'ambos'], [1.86, guarda, 'entra']]), t, 1, t > 1 && t < 1.3 ? FX.hz2 : FX.hz);
      anima(e, V, (x) => (x < 0.3 ? mz(GUARDIA[e.tV], embiste(0.3), E.ambos(x / 0.3)) : x < 1.1 ? embiste(x) : mz(embiste(1.1), helado, E.sale(u01(x, 1.1, 1.3)))), t, 0.7);
      camara(e, pista(t, [[0, 40], [0.9, -60], [1.1, -20], [1.4, -20]]), 0, pista(t, [[0, 1.0], [1.0, 1.16, 'ambos'], [1.14, 1.0, 'sale'], [1.84, 1.12, 'lin'], [1.95, 1, 'sale'], [2.7, 1.04, 'lin']]), t < 1.6 ? temblor(t, 1.1, 34, 0.4) : temblor(t, 1.9, 36, 0.5));
      fondo(e, t, { vel: t < 1.1 ? -3600 : t > 1.9 ? 1800 : 0, piso: t < 1.0 ? -600 : 0, oscuro: t > 1.1 && t < 1.9 ? 0.72 : t > 1.9 ? 0.72 * (1 - u01(t, 1.9, 2.2)) : 0.3 * u01(t, 0.4, 1) });
      sombra(e, xa); if (!roto) sombra(e, xv);
      if (t > 0.35 && t < 1.12) for (let i = 3; i > 0; i--) V.pinta(g, con(ov, { x: xv + i * 58, alfa: 0.18, tinte: e.CV.luz }));
      if (!roto) V.pinta(g, ov); else rompe(e, ov, t - 1.9, { sem: 23, nx: 6, ny: 9 });
      if (t > 1.04 && t < 1.3) copias(e, A, oa, 4, 60, 0);
      A.pinta(g, oa);
      if (t > 0.78 && t < 1.06) { const s = A.mano(oa); estrella(g, s[0], s[1], 110 * sin(PI * u01(t, 0.78, 1.06)), 4, '#fff', t * 3, 0.1, 1); }
      tajo(g, -760, 40, 860, -60, 48, (t - 1.08) / 0.4, e.CA.luz); estela(g, xa - 60, -10, 420, 2.2, lerp(2.2, -0.5, E.saleF(u01(t, 1.04, 1.14))), 150, e.CA.luz, 1 - u01(t, 1.16, 1.42));
      if (t > 1.3 && t < 1.9) { const k = u01(t, 1.3, 1.9); g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * k})`; g.save(); g.translate(xv, -20); g.rotate(-0.5); g.fillRect(-190 * E.sale(k), -1.5 - k, 380 * E.sale(k), 3 + 2 * k); g.restore(); }
      tajo(g, xv - 460, 230, xv + 460, -270, 44, (t - 1.88) / 0.4, e.CA.luz); polvo(g, xa, SUELO, (t - 1.14) / 0.7, 16, 320, 'rgba(255,255,255,.5)', 2);
      impacto(e, t, 1.1, 0.12, -40, -10, siluetas(e, oa, ov));
    },
  });
})();
