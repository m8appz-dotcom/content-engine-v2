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
    P: { front: [172, 90, 258, 1015, 30], q: [177, 110, 262, 1030, 30], back: [657, 95, 572, 1015, 30] },
    N: { front: [165, 35, 258, 1020, 45], q: [170, 40, 252, 1015, 45], back: [665, 40, 575, 1015, 45] },
    B: { front: [175, 85, 262, 1015, 34], q: [673, 90, 618, 1030, 34], back: [655, 85, 573, 1010, 34] },
    R: { front: [130, 480, 170, 1150, 110], q: [165, 640, 180, 1120, 100], back: [660, 500, 650, 1150, 100] },
    Q: { front: [165, 35, 258, 1015, 34], q: [172, 40, 262, 1030, 34], back: [665, 40, 572, 1015, 34] },
    K: { front: [412, 395, 412, 1145, 35], back: [693, 390, 660, 1115, 40] },
  };
  const PERIODO = { P: 2.4, N: 2.9, B: 3.4, R: 3.6, Q: 3.2, K: 3.8 };

  // f: fase 0..1 del ciclo. amp: exageración (1 = tamaño lámina, ~3 en el tablero).
  // viento: ondas cortas en los bajos de la capa (px de lámina).
  function reposo(tipo, vista, f, amp, viento) {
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
        if (viento) dx += viento * bajo * (sin(2 * w - y * 0.011 + (x > cx ? 1.7 : 0)) + 0.5 * sin(3 * w - y * 0.017 + 2));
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

  // Reposo vivo para la malla: no es un ciclo corto, el peso pasa de una pierna a otra, los hombros compensan, la cabeza mira
  // alrededor, el arma cabecea sobre su punta y la tela llega tarde. T: segundos; s: semilla de la pieza; k: 0 quieta … 1 viva.
  function vida(tipo, vista, T, s, k, fija) {
    const cx = 415, caballo = tipo === 'N', cadera = caballo ? 640 : 690, hombro = caballo ? 420 : 400, w = (2 * PI * T) / PERIODO[tipo] + s * 6.28, det = vista === 'back' ? -1 : 1, arma = vista === 'side' ? LADO(tipo) : ARMA[tipo] && ARMA[tipo][vista];
    const r0 = sin(w) + 0.22 * sin(2 * w + 0.6), r1 = sin(w - 0.5) + 0.22 * sin(2 * w - 0.4), r2 = sin(w - 1), pe = sin(w * 0.5 + s * 9) + 0.35 * sin(w * 0.23 + s * 4), pt = sin(w * 0.5 + s * 9 - 0.9) + 0.35 * sin(w * 0.23 + s * 4 - 0.4), m = sin(w * 0.31 + s * 17), mira = fija ? 0 : m * m * m * 0.62, ar = 0.024 * k * sin(w * 0.5 + s * 9 - 0.6), ca = cos(ar), sa = sin(ar), P = caballo ? 11 : 19;
    return (nombre, p, o) => {
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1], X = x - cx, cab = 1 - suave(hombro - 130, hombro - 20, y), alto = 1 - suave(hombro, cadera + 110, y), base = 1 - suave(cadera, 1060, y), tor = suave(hombro - 20, cadera, y), lejos = suave(60, 210, abs(X)), bajo = suave(560, 1000, y) * (1 - suave(1085, 1140, y) * 0.8) * lejos;
        let dx = P * pe * base * (tor * 1.45 - 0.45) - P * 0.5 * pt * cab, dy = -17 * alto * (r0 + (r1 - r0) * cab) + 5 * abs(pe) * base;
        dx += 0.022 * X * r0 * alto * (1 - cab); dy += X * 0.02 * pt * alto;                                                    // pecho que se llena y hombros que se ladean
        const z = 1 - (X * X) / 10000; if (cab && z > 0) dx += det * 60 * z * mira * cab;                                        // la cara se adelanta hacia donde mira
        if (cab) dx += (hombro - 60 - y) * 0.045 * pt * cab;
        dx += bajo * (24 * sin(w - 1.4 - y * 0.005 + (X > 0 ? 0.7 : 0)) + 12 * sin(1.9 * w - y * 0.013 + (X > 0 ? 1.7 : 0)) - 13 * pt); dy += bajo * 7 * sin(w * 1.5 - y * 0.008 + X * 0.01);
        if (tipo === 'Q' || caballo || tipo === 'B') dx += 17 * suave(230, 420, y) * (1 - suave(560, 720, y)) * suave(80, 170, abs(X)) * (r2 + 0.5 * sin(1.7 * w - y * 0.012));
        dx *= k; dy *= k;
        if (arma) {
          const [x0, y0, x1, y1, r] = arma, vx = x1 - x0, vy = y1 - y0, u = lim(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1), f = suave(r, r + 80, hypot(x - x0 - u * vx, y - y0 - u * vy)), a = x - x1, b = y - y1;
          dx = dx * f + (1 - f) * (a * ca - b * sa - a); dy = dy * f + (1 - f) * (a * sa + b * ca - b);
        }
        o[i] = x + dx; o[i + 1] = y + dy;
      }
    };
  }
  // Reposo sereno de la portada: cabeza, torso, manos y arma suben y bajan juntos, sin deformarse; solo ondean los bajos de la capa.
  function sereno(tipo, vista, T, s) {
    const cx = 415, w = (2 * PI * T) / 4.6 + s * 6.28, r = sin(w), arma = ARMA[tipo] && ARMA[tipo][vista], cadera = tipo === 'N' ? 640 : 690;
    return (nombre, p, o) => {
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1]; let dx = 9 * suave(620, 1080, y) * suave(90, 260, abs(x - cx)) * sin(w * 0.75 - y * 0.0035 + (x > cx ? 0.8 : 0));
        if (arma) { const [x0, y0, x1, y1, q] = arma, vx = x1 - x0, vy = y1 - y0, u = lim(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1); dx *= suave(q, q + 80, hypot(x - x0 - u * vx, y - y0 - u * vy)); }
        o[i] = x + dx; o[i + 1] = y - 4.5 * r * (1 - suave(cadera - 60, 1080, y));
      }
    };
  }

  // Pose de héroe de frente. o: { baja: px que se agacha, vuelo: 0..1 tela y pelo al viento, alza: px que levanta el arma, ladea: rad }
  function heroe(tipo, T, s, o) {
    const cx = 415, V = vida(tipo, 'front', T, s, 0.9, true), caballo = tipo === 'N', cadera = caballo ? 640 : 690, hombro = caballo ? 420 : 400, arma = ARMA[tipo].front, { baja = 0, vuelo = 0, alza = 0, ladea = 0 } = o || {};
    return (nombre, p, q) => {
      V(nombre, p, q);
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1], X = x - cx, sg = X < 0 ? -1 : 1, lejos = suave(60, 210, abs(X)), bajo = suave(540, 1000, y) * lejos, pier = suave(cadera, 850, y) * (1 - suave(850, 1050, y));
        let dx = sg * vuelo * bajo * (62 + 26 * sin(T * 9 - y * 0.012 + (X > 0 ? 1.7 : 0))) + sg * baja * 0.3 * pier * suave(10, 60, abs(X)), dy = baja * (1 - suave(cadera, 1040, y)) - vuelo * bajo * (54 + 20 * sin(T * 8 - X * 0.01));
        if (tipo === 'Q' || caballo || tipo === 'B') { const m = suave(230, 420, y) * (1 - suave(560, 720, y)) * suave(80, 170, abs(X)); dx += sg * vuelo * m * (30 + 16 * sin(T * 10 - y * 0.015)); dy -= vuelo * m * 24; }
        dx += ladea * (cadera - y) * (1 - suave(hombro, cadera + 60, y)) * 0.6;
        const [x0, y0, x1, y1, r] = arma, vx = x1 - x0, vy = y1 - y0, u = lim(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1), f = suave(r, r + 90, hypot(x - x0 - u * vx, y - y0 - u * vy));
        q[i] += dx * f; q[i + 1] += dy * f - (1 - f) * alza;
      }
    };
  }
  // El arma en la vista lateral: la recta que pasa por la mano y la punta.
  const LADOS = {};
  function LADO(t) { if (LADOS[t]) return LADOS[t]; const R = RIG[t], p = PUNTA[t], q = R.man, m = (q[0] - p[0]) / (q[1] - p[1]), y0 = p[1] < q[1] ? p[1] : q[1] - 60, y1 = p[1] < q[1] ? R.pie - 20 : p[1]; return (LADOS[t] = [q[0] + (y0 - q[1]) * m, y0, q[0] + (y1 - q[1]) * m, y1, t === 'R' ? 90 : 34]); }

  // Paso visto de frente o de espaldas: rodillas alternas, vaivén de cadera y tela que se queda atrás.
  // f: fase del paso en radianes. v: 0 parado … 1 a la carrera.
  function marcha(tipo, vista, f, v) {
    const arma = ARMA[tipo] && ARMA[tipo][vista], cx = 415, s = sin(f), c = cos(f), sd = sin(f - 0.8), izq = max(0, s) * v, der = max(0, -s) * v;
    return (nombre, p, o) => {
      for (let i = 0; i < p.length; i += 2) {
        const x = p[i], y = p[i + 1], m = suave(cx - 50, cx + 50, x), alto = 1 - suave(420, 860, y), pier = suave(720, 1010, y), lejos = suave(60, 220, abs(x - cx)), bajo = suave(560, 1000, y) * lejos;
        let dx = v * (20 * sd * alto + (x - cx) * 0.2 * bajo + 26 * sin(f - 1.5 - y * 0.004) * bajo);
        let dy = -92 * pier * (izq * (1 - m) + der * m) - v * 34 * bajo * (0.6 + 0.4 * c) + v * (x - cx) * 0.055 * s * alto;
        if (arma) {                                                 // el arma acompaña a la mano, sin doblarse
          const [x0, y0, x1, y1, r] = arma, vx = x1 - x0, vy = y1 - y0, u = lim(((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1), w = suave(r, r + 70, hypot(x - x0 - u * vx, y - y0 - u * vy));
          dx = dx * w + (1 - w) * v * 16 * sd; dy = dy * w - (1 - w) * v * (12 + 12 * c);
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
          const l = max(0, y - hy - 10), a = (capa * l) / 400 + media * 0.35 + (g.onda == null ? 0 : (0.05 + 0.1 * min(1, abs(capa))) * suave(0, 260, l) * sin(g.onda - l * 0.013)), u = rot(x, y, hx, hy, cos(a), sin(a));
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
          const w = suave(hy + 90, hy - 205, y0);                       // la espalda se arquea, no se quiebra por la cintura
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

  // En la lámina la pierna lejana queda medio tapada por la cercana. Al abrir el paso se usa la cercana entera, en sombra,
  // y se quitan los jirones de forro que venían pegados a las botas.
  const ENTERAS = {};
  const abre = (tipo, q) => tipo !== 'N' && q && max(abs((q.pN || [0])[0]), abs((q.pF || [0])[0]), abs((q.pN || [0, 0])[1]) * 0.5, abs((q.pF || [0, 0])[1]) * 0.5) > 0.1;
  function entera(tipo, bando, v) {
    const id = bando + tipo; if (ENTERAS[id]) return ENTERAS[id];
    const R = RIG[tipo], L = v.capas.legN, n = v.tintas.length, dx = R.F[1][0] - R.N[1][0], dy = R.F[1][1] - R.N[1][1];
    const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16)), viva = (c) => { const q = rgb(c), a = max(...q), b = Math.min(...q); return a > 60 && (a - b) / a > 0.42; };
    const forma = [], nR = [0]; L.forma.forEach((f, i) => { if (R.largo && viva((v.base || v.tintas)[f.c])) return; forma.push(f); if (i < L.nRellenos) nR[0]++; });
    const pts = new Float32Array(L.pts.length); for (let i = 0; i < pts.length; i += 2) { pts[i] = L.pts[i] + dx; pts[i + 1] = L.pts[i + 1] + dy; }
    const tintas = v.tintas.concat((v.plano || v.tintas).map((c) => { const q = rgb(c); return `rgb(${(q[0] * 0.74) | 0},${(q[1] * 0.74) | 0},${(q[2] * 0.82) | 0})`; }));
    const capas = Object.assign({}, v.capas, { legN: { pts: L.pts, forma, nRellenos: nR[0], out: L.out }, legF: { pts, forma: forma.map((f) => ({ c: f.c + n, ini: f.ini })), nRellenos: nR[0], out: new Float32Array(pts.length) } });
    return (ENTERAS[id] = { tintas, capas, orden: v.orden, caja: v.caja });
  }

  // Dibuja una pieza en combate en coordenadas de lámina.
  function dibuja(g, tipo, bando, pose, op) {
    let v = Trazos.VISTAS[bando + tipo + '.side'];
    if (!v) return false;
    if (abre(tipo, pose)) v = entera(tipo, bando, v);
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
    let v = Trazos.VISTAS[bando + tipo + '.side']; const R = RIG[tipo], g = q || {};
    if (!v) return R.pie;
    const ab = abre(tipo, q); if (ab) v = entera(tipo, bando, v);
    const L = tipo === 'N' ? [['legHF', R.HF, g.HF], ['legFF', R.FF, g.FF], ['legHN', R.HN, g.HN], ['legFN', R.FN, g.FN]] : [['legN', R.N, g.pN], ['legF', R.F, g.pF]];
    let m = -1e9;
    for (const [n, j, a] of L) {
      const c = v.capas[n]; if (!c) continue;
      const id = bando + tipo + n + (ab ? '+' : '');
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

  // ---- Soltura: lo que hace que una pose no parezca una estatua ----
  // vive: respiración y peso sobre cualquier pose. k: intensidad.
  function vive(p, t, k) {
    const a = sin(t * 5.4), b = sin(t * 5.4 - 0.9), c = sin(t * 7.3 - 0.5), P = (q, d) => { const r = q || [0, 0]; return [r[0], r[1] + d]; }, j = 0.045 * k * (1 + a);
    const o = Object.assign({}, p, { torso: (p.torso || 0) + 0.03 * k * a, cabeza: (p.cabeza || 0) - 0.03 * k * b, brazo: (p.brazo || 0) + 0.05 * k * b, arma: (p.arma || 0) - 0.06 * k * b, capa: (p.capa || 0) + 0.13 * k * c, pelo: (p.pelo || 0) + 0.16 * k * b, cola: (p.cola || 0) + 0.2 * k * c, cuello: (p.cuello || 0) + 0.05 * k * b });
    if (p.pN) o.pN = P(p.pN, j); if (p.pF) o.pF = P(p.pF, j); return o;
  }
  // suelta: cabeza, brazo, tela y pelo llegan más tarde que el torso y se pasan de largo. fn: t → pose.
  function suelta(fn, t, k) {
    const a = fn(t), b = fn(t - 0.055), c = fn(t - 0.13), q = (n) => (p) => (p && p[n]) || 0, T = q('torso'), g = k == null ? 1 : k, dT = lim(T(a) - T(c), -0.9, 0.9), dB = lim(T(a) + q('brazo')(a) - T(b) - q('brazo')(b), -1, 1);
    const o = vive(a, t, 0.75 * g), tarde = (n, x) => { const Q = q(n); o[n] = (o[n] || 0) + g * ((Q(b) - Q(a)) * 0.55 + (Q(c) - Q(a)) * 0.35 + x); };
    tarde('capa', dT * 1.1); tarde('pelo', dT * 1.4); tarde('cola', dT * 0.9); o.cabeza -= g * dT * 0.34; o.arma -= g * dB * 0.26; o.onda = t * 13; return o;
  }

  const arma = (t, v) => (v === 'side' ? LADO(t) : ARMA[t] && ARMA[t][v]) || null;
  // Al vestir otra skin cambian las tintas: hay que rehacer las figuras de combate.
  function olvida() { for (const k of Object.keys(ENTERAS)) delete ENTERAS[k]; }
  window.Figura = { olvida, arma, base, BANDO, PERIODO, RIG, EJE, reposo, vida, sereno, heroe, marcha, vive, suelta, combate, dibuja, punta, punto, mezcla, suave, lim };
})();
