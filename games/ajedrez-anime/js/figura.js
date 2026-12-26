// Esqueleto de los personajes: reposo (todas las vistas) y poses de combate (vista lateral por capas).
// Todo es función del tiempo o de la pose; no hay estado oculto ni azar.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, hypot, abs } = Math;
  const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
  const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // Colores de cada bando (medidos en las láminas) para telas y efectos.
  const BANDO = {
    w: { nombre: 'blanco', tela: '#3247a9', telaOsc: '#1e2a69', forro: '#b02a30', pantalon: '#b13035', metal: '#eef0f2', luz: '#bfe3ff', brillo: '#ffffff', acento: '#d8343c', tinta: '#14151c', fondo: ['#0d1a52', '#2b48c4', '#9fd0ff'] },
    b: { nombre: 'negro', tela: '#6b3f96', telaOsc: '#412763', forro: '#1f6f70', pantalon: '#23807f', metal: '#45464f', luz: '#58e6dc', brillo: '#e7d6ff', acento: '#9b5be0', tinta: '#0c0a12', fondo: ['#14082b', '#4a1f86', '#39c9bf'] },
  };

  // ---- Reposo -------------------------------------------------------------
  // arma: cápsula rígida [x0,y0,x1,y1,r]; el resto respira y se mece.
  const ARMA = {
    P: { front: [172, 90, 258, 1015, 30], back: [657, 95, 572, 1015, 30] },
    N: { front: [165, 35, 258, 1020, 45], back: [665, 40, 575, 1015, 45] },
    B: { front: [175, 85, 262, 1015, 34], back: [655, 85, 573, 1010, 34] },
    R: { front: [130, 480, 170, 1150, 110], back: [660, 500, 650, 1150, 100] },
    Q: { front: [165, 35, 258, 1015, 34], back: [665, 40, 572, 1015, 34] },
    K: { front: [412, 395, 412, 1145, 35], back: [693, 390, 660, 1115, 40] },
  };
  const PERIODO = { P: 2.4, N: 2.9, B: 3.4, R: 3.6, Q: 3.2, K: 3.8 };

  // f: fase 0..1 del ciclo. amp: exageración (1 = tamaño lámina, ~3 en el tablero).
  function reposo(tipo, vista, f, amp) {
    const w = 2 * PI * f, A = amp == null ? 1 : amp;
    const arma = ARMA[tipo] && ARMA[tipo][vista], cx = 415;
    const caballo = tipo === 'N';
    const cadera = caballo ? 640 : 690, hombro = caballo ? 420 : 400;
    const b0 = sin(w), b1 = sin(w - 0.55), m0 = sin(w - 1.2), m1 = sin(w - 2.1);
    return (nombre, p, o) => {
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1];
        const alto = 1 - suave(hombro, cadera + 90, y);           // 0 pies, 1 hombros
        const cabeza = 1 - suave(hombro - 130, hombro - 20, y);
        let dy = -A * 3.6 * alto * (b0 + (b1 - b0) * cabeza);
        let dx = A * 0.012 * (x - cx) * b0 * alto * (1 - cabeza);
        dx += A * 1.6 * m0 * (1 - suave(300, 1100, y));
        // bajos de la capa y pelo: retrasados y más amplios cuanto más lejos del eje
        const lejos = suave(70, 210, abs(x - cx));
        const bajo = suave(620, 1000, y) * (1 - suave(1075, 1130, y)) * lejos;
        dx += A * 4.4 * bajo * sin(w - 1.4 - y * 0.004 + (x > cx ? 0.5 : 0)) * (caballo ? 0.6 : 1);
        const melena = suave(230, 420, y) * (1 - suave(560, 700, y)) * suave(80, 170, abs(x - cx));
        if (tipo === 'Q' || caballo) dx += A * 2.6 * melena * m1;
        if (arma) {
          const [x0, y0, x1, y1, r] = arma, vx = x1 - x0, vy = y1 - y0;
          const u = lim(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1);
          const d = hypot(x - x0 - u * vx, y - y0 - u * vy), libre = suave(r, r + 70, d);
          dx *= libre; dy *= libre;
        }
        o[i] = x + dx; o[i + 1] = y + dy;
      }
    };
  }

  // ---- Combate ------------------------------------------------------------
  // cad: cadera, cue: cuello, hom: hombro del brazo del arma, man: mano, muslo: [cadera, rodilla] por pierna.
  const RIG = {
    P: { cad: [400, 690], cue: [400, 330], hom: [388, 440], man: [570, 510], pie: 1160, N: [[392, 745], [385, 890]], F: [[440, 745], [452, 880]], largo: 0 },
    B: { cad: [410, 660], cue: [425, 315], hom: [470, 415], man: [600, 495], pie: 1165, N: [[400, 740], [420, 880]], F: [[455, 740], [460, 880]], largo: 1, colg: [545, 520] },
    R: { cad: [400, 640], cue: [410, 190], hom: [500, 330], man: [640, 470], pie: 1215, N: [[405, 720], [405, 880]], F: [[460, 720], [478, 870]], largo: 1 },
    Q: { cad: [400, 690], cue: [430, 320], hom: [485, 420], man: [597, 495], pie: 1195, N: [[395, 780], [410, 905]], F: [[450, 780], [470, 895]], largo: 1, colg: [545, 530] },
    K: { cad: [400, 650], cue: [420, 300], hom: [470, 390], man: [560, 528], pie: 1155, N: [[395, 745], [412, 870]], F: [[450, 745], [460, 860]], largo: 1 },
    N: { cad: [400, 610], cue: [395, 340], hom: [360, 440], man: [508, 488], pie: 1185, largo: 0,
      HF: [[290, 830], [222, 985]], HN: [[200, 800], [128, 985]], FF: [[600, 850], [590, 1000]], FN: [[522, 850], [520, 1000]] },
  };
  // Ángulo de reposo del arma respecto a la horizontal hacia la derecha (rad).
  const EJE = { P: -1.505, B: -1.50, Q: -1.505, N: -1.466, K: 1.571, R: 1.60 };

  const rot = (x, y, cx, cy, c, s) => { const a = x - cx, b = y - cy; return [cx + a * c - b * s, cy + a * s + b * c]; };

  // Pose: { torso, cabeza, brazo, arma, pN:[cadera,rodilla], pF:[..], capa, pelo, falda, galope } en radianes.
  function prepara(tipo, q) {
    const R = RIG[tipo], g = q || {};
    const torso = g.torso || 0, cab = g.cabeza || 0, br = g.brazo || 0, ar = g.arma || 0;
    const ct = cos(torso), st = sin(torso);
    // hombro y mano tras mover torso y brazo
    const H = rot(R.hom[0], R.hom[1], R.cad[0], R.cad[1], ct, st);
    const cb = cos(torso + br), sb = sin(torso + br);
    const M = [H[0] + (R.man[0] - R.hom[0]) * cb - (R.man[1] - R.hom[1]) * sb, H[1] + (R.man[0] - R.hom[0]) * sb + (R.man[1] - R.hom[1]) * cb];
    const aa = torso + br + ar;
    return { R, g, torso, cab, br, ar, H, M, aa, cb, sb, ca: cos(aa), sa: sin(aa) };
  }

  // Punta del arma (y otros puntos del arma) en coordenadas de lámina: sirve para estelas y chispas.
  function punto(tipo, q, x, y) {
    const P = prepara(tipo, q), a = x - P.R.man[0], b = y - P.R.man[1];
    return [P.M[0] + a * P.ca - b * P.sa, P.M[1] + a * P.sa + b * P.ca];
  }
  const PUNTA = { P: [597, 95], B: [627, 100], Q: [636, 40], N: [557, 52], K: [559, 1148], R: [625, 1170] };
  const punta = (tipo, q) => punto(tipo, q, PUNTA[tipo][0], PUNTA[tipo][1]);

  function combate(tipo, q) {
    const P = prepara(tipo, q), { R, g, torso, cab } = P, jinete = tipo === 'N';
    const [hx, hy] = R.cad, capa = g.capa || 0, pelo = g.pelo || 0, falda = g.falda || 0;
    const cc = cos(cab), sc = sin(cab);
    const pN = g.pN || [0, 0], pF = g.pF || [0, 0];
    const piernas = jinete ? { legHF: [R.HF, g.HF || [0, 0]], legHN: [R.HN, g.HN || [0, 0]], legFF: [R.FF, g.FF || [0, 0]], legFN: [R.FN, g.FN || [0, 0]] }
      : { legN: [R.N, pN], legF: [R.F, pF] };
    const media = (pN[0] + pF[0]) / 2, cuelloC = g.cuello || 0, cola = g.cola || 0;

    return (nombre, p, o) => {
      const n = p.length;
      const pz = piernas[nombre];
      if (pz) {                                                    // pierna: cadera + rodilla
        const [[ax, ay], [kx, ky]] = pz[0], [a, k] = pz[1], c1 = cos(a), s1 = sin(a), c2 = cos(k), s2 = sin(k);
        for (let i = 0; i < n; i += 2) {
          let x = p[i], y = p[i + 1];
          const w = suave(ky - 45, ky + 25, y);
          if (w > 0 && k) { const u = rot(x, y, kx, ky, c2, s2); x += (u[0] - x) * w; y += (u[1] - y) * w; }
          const v = rot(x, y, ax, ay, c1, s1); o[i] = v[0]; o[i + 1] = v[1];
        }
        return;
      }
      if (nombre === 'weapon') {
        const [mx, my] = R.man;
        for (let i = 0; i < n; i += 2) { const a = p[i] - mx, b = p[i + 1] - my; o[i] = P.M[0] + a * P.ca - b * P.sa; o[i + 1] = P.M[1] + a * P.sa + b * P.ca; }
        return;
      }
      if (nombre === 'arm' || nombre === 'hand') {
        const [sx, sy] = R.hom, giroMano = nombre === 'hand' && !jinete ? P.ar * 0.35 : 0, ch = cos(giroMano), sh = sin(giroMano);
        const cae = R.colg && nombre === 'arm' ? -P.br * 0.75 - torso * 0.6 + capa * 0.5 : 0, cg = cos(cae), sg = sin(cae);
        for (let i = 0; i < n; i += 2) {
          let x = p[i], y = p[i + 1];
          if (giroMano) { const u = rot(x, y, R.man[0], R.man[1], ch, sh); x = u[0]; y = u[1]; }
          if (cae) { const w = suave(R.colg[1] + 10, R.colg[1] + 130, y); if (w) { const u = rot(x, y, R.colg[0], R.colg[1], cg, sg); x += (u[0] - x) * w; y += (u[1] - y) * w; } }
          const a = x - sx, b = y - sy; o[i] = P.H[0] + a * P.cb - b * P.sb; o[i + 1] = P.H[1] + a * P.sb + b * P.cb;
        }
        return;
      }
      if (nombre === 'coat') {                                     // faldón trasero: se dobla hacia atrás
        for (let i = 0; i < n; i += 2) {
          let x = p[i], y = p[i + 1];
          const l = max(0, y - hy - 10), a = (capa * l) / 400 + media * 0.35, u = rot(x, y, hx, hy, cos(a), sin(a));
          const w = suave(hy + 90, hy - 120, y), t = torso * (0.25 + 0.75 * w), v = rot(u[0], u[1], hx, hy, cos(t), sin(t));
          o[i] = v[0]; o[i + 1] = v[1];
        }
        return;
      }
      // cuerpo
      for (let i = 0; i < n; i += 2) {
        let x = p[i], y = p[i + 1];
        const y0 = y, x0 = x;
        if (jinete) {
          const wx = 1 - suave(500, 580, x0 + max(0, 470 - y0) * 0.35);
          const wy = suave(640, 440, y0) * wx;
          if (pelo) { const w = suave(400, 250, x0) * suave(420, 330, y0) * wx; x -= pelo * 60 * w; y -= pelo * 40 * w; }
          if (cab) { const w = suave(R.cue[1] + 25, R.cue[1] - 30, y0) * wx; if (w) { const u = rot(x, y, R.cue[0], R.cue[1], cc, sc); x += (u[0] - x) * w; y += (u[1] - y) * w; } }
          if (wy) { const a = torso * wy, u = rot(x, y, hx, hy, cos(a), sin(a)); x = u[0]; y = u[1]; }
          if (cuelloC) { const w = suave(520, 640, x0 + (700 - y0) * 0.25) * suave(800, 620, y0) * (1 - wy); if (w) { const u = rot(x, y, 560, 740, cos(cuelloC * w), sin(cuelloC * w)); x = u[0]; y = u[1]; } }
          if (cola) { const w = suave(165, 60, x0) * suave(640, 720, y0); if (w) { const u = rot(x, y, 140, 690, cos(cola * w), sin(cola * w)); x = u[0]; y = u[1]; } }
          if (capa) { const w = suave(330, 180, x0) * suave(600, 860, y0) * (1 - suave(900, 960, y0)); x -= capa * 90 * w; y -= capa * 50 * w; }
        } else {
          if (pelo) { const w = suave(R.cue[0] - 20, R.cue[0] - 180, x0) * suave(720, 560, y0) * (y0 > R.cue[1] - 90 ? 1 : 0.4); x -= pelo * 70 * w; y -= pelo * 45 * w; }
          if (cab) { const w = suave(R.cue[1] + 25, R.cue[1] - 25, y0); if (w) { const u = rot(x, y, R.cue[0], R.cue[1], cc, sc); x += (u[0] - x) * w; y += (u[1] - y) * w; } }
          const w = suave(hy + 70, hy - 130, y0);
          if (y0 > hy) {                                           // bajos: siguen a las piernas y ondean
            const l = suave(hy, hy + 420, y0) * (y0 - hy), s = media * 0.55 + (x0 < hx ? capa * 0.35 : falda + capa * 0.12);
            x -= s * l; y -= abs(s) * l * 0.18;
          }
          if (torso) { const a = torso * w, u = rot(x, y, hx, hy, cos(a), sin(a)); x = u[0]; y = u[1]; }
        }
        o[i] = x; o[i + 1] = y;
      }
    };
  }

  function capsula(g, a, b, r0, r1, color, tinta) {
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.beginPath(); g.arc(a[0], a[1], r0, an + PI / 2, an - PI / 2); g.arc(b[0], b[1], r1, an - PI / 2, an + PI / 2); g.closePath();
    g.fillStyle = color; g.fill(); g.lineWidth = 4; g.strokeStyle = tinta; g.stroke();
  }

  // Dibuja una pieza en combate en coordenadas de lámina.
  function dibuja(g, tipo, bando, pose, op) {
    const v = Trazos.VISTAS[bando + tipo + '.side'];
    if (!v) return false;
    const C = BANDO[bando], P = prepara(tipo, pose), R = P.R, tinte = op && op.tinte;
    if (R.largo) {
      // relleno por código de muslos y brazo lejano para que las articulaciones no dejen huecos
      const col = tinte || C.pantalon, ti = tinte || C.tinta;
      for (const [[a, k], q] of [[R.F, (pose && pose.pF) || [0, 0]], [R.N, (pose && pose.pN) || [0, 0]]]) {
        if (abs(q[0]) > 0.06) capsula(g, a, rot(k[0], k[1], a[0], a[1], cos(q[0]), sin(q[0])), 52, 44, col, ti);
      }
      if (abs(P.br) > 0.12) {
        const codo = [P.H[0] + (R.man[0] - R.hom[0]) * 0.42 * P.cb - (R.man[1] - R.hom[1]) * 0.62 * P.sb, P.H[1] + (R.man[0] - R.hom[0]) * 0.42 * P.sb + (R.man[1] - R.hom[1]) * 0.62 * P.cb];
        capsula(g, P.H, codo, 38, 33, tinte || C.telaOsc, ti);
      }
    }
    Trazos.pinta(g, v, combate(tipo, pose), op);
    return true;
  }

  // Punto más bajo de los pies en una pose: ancla la figura al suelo aunque doble las rodillas.
  const PIES = {};
  function base(tipo, bando, q) {
    const v = Trazos.VISTAS[bando + tipo + '.side'], R = RIG[tipo], g = q || {};
    if (!v) return R.pie;
    const L = tipo === 'N' ? [['legHF', R.HF, g.HF], ['legFF', R.FF, g.FF], ['legHN', R.HN, g.HN], ['legFN', R.FN, g.FN]] : [['legN', R.N, g.pN], ['legF', R.F, g.pF]];
    let m = -1e9;
    for (const [n, j, a] of L) {
      const c = v.capas[n]; if (!c) continue;
      const id = bando + tipo + n;
      if (!PIES[id]) {                                             // talón, punta y suela medidos en el propio dibujo
        const p = c.pts; let y1 = -1e9; for (let i = 1; i < p.length; i += 2) y1 = max(y1, p[i]);
        let a0 = null, a1 = null, a2 = null;
        for (let i = 0; i < p.length; i += 2) if (p[i + 1] > y1 - 45) { const P = [p[i], p[i + 1]]; if (!a0 || P[0] < a0[0]) a0 = P; if (!a1 || P[0] > a1[0]) a1 = P; if (!a2 || P[1] > a2[1]) a2 = P; }
        PIES[id] = [a0, a1, a2];
      }
      const [h, k] = a || [0, 0], [[ax, ay], [kx, ky]] = j;
      for (const P of PIES[id]) { const u = rot(P[0], P[1], kx, ky, cos(k), sin(k)), w = rot(u[0], u[1], ax, ay, cos(h), sin(h)); m = max(m, w[1]); }
    }
    return m;
  }

  // Mezcla de poses con interpolación numérica (números o pares).
  function mezcla(a, b, t) {
    const o = {};
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const x = (a && a[k]) || 0, y = (b && b[k]) || 0;
      if (Array.isArray(x) || Array.isArray(y)) { const p = Array.isArray(x) ? x : [0, 0], q = Array.isArray(y) ? y : [0, 0]; o[k] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
      else o[k] = x + (y - x) * t;
    }
    return o;
  }

  window.Figura = { base, BANDO, PERIODO, RIG, EJE, reposo, combate, dibuja, punta, punto, mezcla, suave, lim };
})();
