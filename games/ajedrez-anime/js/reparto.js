// Repartos: cinco familias de personajes, siempre de frente. Cada pieza son capas (base, cuerpo, cordón y párpados) con tres
// expresiones reales (reposo, ataque y golpe). Se animan moviendo las capas y cambiando de dibujo, y solo el cuello es flexible, para que el cuerpo no se despegue de la base.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, abs, floor, ceil, hypot, round } = Math;
  const CX = 520, PIE = 850, IDS = ['yokai', 'vivas', 'bestias', 'mechas', 'banda'], TIPOS = 'KQRBNP';
  const E = { ambos: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sale: (t) => 1 - Math.pow(1 - t, 3), entra: (t) => t * t * t, pasa: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), lin: (t) => t };
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); }, lim = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
  // Pista de claves: [[t, valor, curva], …]
  function pista(t, K) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], E[K[i][2] || 'ambos']((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; }

  // Colores de cada ejército: cielo (3), tela, tinta, luz, acento y brillo de los ojos.
  const c = (fondo, tela, tinta, luz, acento, ojo) => ({ fondo, tela, tinta, luz, acento, ojo });
  const COLOR = {
    yokai: { w: c(['#23306f', '#8f3140', '#f1b48c'], '#a8242f', '#1a1026', '#ffe7c2', '#e2323f', '#ffd257'), b: c(['#0d0a26', '#3b1f78', '#23958f'], '#4a2590', '#0a0618', '#7df3e6', '#a35bff', '#4ff5ff') },
    vivas: { w: c(['#1d63c9', '#4fb0f0', '#fff0b8'], '#d8323e', '#131c3c', '#fff6d6', '#ffb81c', '#ffb43a'), b: c(['#2a1160', '#8a3fc4', '#ff9ad0'], '#6d2fb4', '#150a30', '#e9c8ff', '#22c9c0', '#ffa02e') },
    bestias: { w: c(['#234a35', '#6fa34e', '#ffe39a'], '#b32c39', '#14213b', '#fff1c4', '#d9a02a', '#ffb23e'), b: c(['#120d2c', '#4b2b72', '#e0793a'], '#5e2f98', '#0a0716', '#ffce7a', '#f2b21c', '#46e8e0') },
    mechas: { w: c(['#0f2a55', '#2b78c9', '#c8f2ff'], '#2553c0', '#0d1a33', '#c9fbff', '#e3303c', '#3fe6ff'), b: c(['#0b0818', '#33205a', '#d63bf0'], '#7a2cc0', '#07050f', '#ffb3ff', '#e13bff', '#ff5bff') },
    banda: { w: c(['#1b2c62', '#c23a44', '#ffc27a'], '#c7262f', '#131a33', '#fff2dc', '#2f63d8', '#ffffff'), b: c(['#100b1e', '#4a2378', '#f0567a'], '#6b2ba8', '#0a0713', '#f0d0ff', '#ff4d8d', '#ffffff') },
  };
  const FUEGO = { yokai: { w: ['#ff8a2b', '#ffd97a', '#ffffff'], b: ['#7b3bff', '#4feee6', '#ffffff'] }, vivas: { w: ['#ffb81c', '#fff0a8', '#ffffff'], b: ['#c25cff', '#7ff0ea', '#ffffff'] }, bestias: { w: ['#f2a01e', '#ffe08a', '#ffffff'], b: ['#8d4be0', '#ffc65a', '#ffffff'] }, mechas: { w: ['#1fa8ff', '#8ff6ff', '#ffffff'], b: ['#b01cff', '#ff8cff', '#ffffff'] }, banda: { w: ['#e8303c', '#ffd24a', '#ffffff'], b: ['#ff3d8a', '#b98bff', '#ffffff'] } };

  const puesta = { w: 'yokai', b: 'yokai' }, ENCIMA = { 'mechas/Q': 1, 'mechas/R': 1 };
  const vista = (f, b, t) => Trazos.VISTAS[f + '/' + b + t], gestos = (f, b, t) => Trazos.VISTAS[f + '/' + b + t + '-d'];
  const bando = (b, f) => COLOR[f || puesta[b]][b], fuego = (b, f) => FUEGO[f || puesta[b]][b];
  // Descarga un reparto: primero lo que se ve en el tablero, después las expresiones de los duelos.
  const pide = (ids) => Promise.all(ids.map((id) => Trazos.carga(id).catch(() => new Promise((r) => setTimeout(r, 600)).then(() => Trazos.carga(id)))));
  const nombres = (f, bs) => (bs || 'wb').split('').flatMap((b) => TIPOS.split('').map((t) => f + '/' + b + t));
  const carga = (f, bs) => pide(nombres(f, bs)), cargaGestos = (f, bs) => pide(nombres(f, bs).map((x) => x + '-d'));
  const lista = (f, bs) => nombres(f, bs).every((x) => Trazos.VISTAS[x]);

  // ---- Láminas: cada capa se dibuja una vez por tamaño y después solo se coloca ----
  const cache = new Map(); let gasto = 0; const TOPE = 34e6;
  const nivel = (r) => { r = lim(r, 0.06, 2.3); return Math.pow(1.18, ceil(Math.log(r) / Math.log(1.18) - 0.05)); };
  function lamina(f, b, t, cual, r, tinte, halo) {
    const v = cual.includes('.') ? gestos(f, b, t) : vista(f, b, t), q = v && v.capas[cual]; if (!q) return null;
    const k = f + b + t + cual + '|' + r.toFixed(3) + (tinte || '') + (halo ? '~' + halo : ''); let s = cache.get(k); if (s) { cache.delete(k); cache.set(k, s); return s; }
    const m = halo || 0, [x0, y0, x1, y1] = q.caja, cv = document.createElement('canvas'); cv.width = ceil((x1 - x0 + 2 * m) * r) + 1; cv.height = ceil((y1 - y0 + 2 * m) * r) + 1; const g = cv.getContext('2d');
    if (halo) { const o = lamina(f, b, t, cual, r, tinte); for (let i = 0; i < 16; i++) g.drawImage(o.c, (m + m * cos(i * PI / 8)) * r, (m + m * sin(i * PI / 8)) * r); }
    else if (tinte) { const o = lamina(f, b, t, cual, r); g.drawImage(o.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = tinte; g.fillRect(0, 0, cv.width, cv.height); }
    else { g.setTransform(r, 0, 0, r, -x0 * r, -y0 * r); Trazos.pinta(g, q); }
    s = { c: cv, x: x0 - m, y: y0 - m, w: cv.width / r, h: cv.height / r }; cache.set(k, s); gasto += cv.width * cv.height;
    if (gasto > TOPE) for (const [k2, s2] of cache) { if (k2 === k) break; cache.delete(k2); gasto -= s2.c.width * s2.c.height; s2.c.width = 0; if (gasto < TOPE * 0.7) break; }
    return s;
  }
  function olvida() { cache.clear(); gasto = 0; }
  // Prepara de antemano las láminas de un tamaño, poco a poco.
  let cola = [];
  function prepara(f, b, r, gesto) { r = nivel(r); for (const t of TIPOS) for (const q of gesto ? ['cuerpo.a', 'colgante.a'] : ['base', 'cuerpo', 'colgante', 'ojos']) cola.push([f, b, t, q, r]); }
  function trabaja(ms) { const fin = performance.now() + ms; while (cola.length && performance.now() < fin) { const [f, b, t, q, r] = cola.shift(); lamina(f, b, t, q, r); } return cola.length; }

  // ---- Dibujo ----
  // Dobla una lámina junto al cuello (y0): a H o más de distancia se mueve rígida según P y en y0 queda quieta, así la junta con la base
  // nunca se abre. lado 1: lo que hay por encima del cuello; -1: lo que cuelga por debajo.
  const suave = (u) => (u = lim(u, 0, 1), u * u * (3 - 2 * u));
  function dobla(g, s, y0, H, P, lado) {
    const dx = P.dx || 0, dy = P.dy || 0, rot = P.rot || 0, sx = (P.sx || 1) - 1, sy = (P.sy || 1) - 1, r = s.c.height / s.h, alto = s.c.height;
    if (abs(dx) + abs(dy) < 0.05 && abs(rot) + abs(sx) + abs(sy) < 0.0005) { g.drawImage(s.c, s.x, s.y, s.w, s.h); return; }
    if (g.globalAlpha < 0.995) { const M = 160, t = tmp || (tmp = document.createElement('canvas')), k = t.getContext('2d'), W = ceil((s.w + 2 * M) * r), A = ceil((s.h + 2 * M) * r); t.width = max(t.width, W); t.height = max(t.height, A); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, t.width, t.height); k.setTransform(r, 0, 0, r, (M - s.x) * r, (M - s.y) * r); dobla(k, s, y0, H, P, lado); g.drawImage(t, 0, 0, W, A, s.x - M, s.y - M, W / r, A / r); return; }
    const peso = (y) => suave(((y0 - y) * lado - 6) / (H - 6)), punto = (y) => { const k = peso(y), a = rot * k, l = (y - y0) * (1 + sy * k); return [CX + dx * k - sin(a) * l, y0 + dy * k + cos(a) * l]; };
    const fila = (y) => lim(round((y - s.y) * r), 0, alto), i0 = fila(lado > 0 ? y0 - H : y0 + 6), i1 = fila(lado > 0 ? y0 - 6 : y0 + H), n = lim(ceil((i1 - i0) / 2), 1, 26), C = [0]; for (let i = 0; i <= n; i++) C.push(round(lerp(i0, i1, i / n))); C.push(alto);
    for (let i = 1; i < C.length; i++) {
      const a = C[i - 1], b = C[i]; if (b <= a) continue; const ya = s.y + a / r, yb = s.y + b / r, k = peso((ya + yb) / 2), w = rot * k, X = 1 + sx * k, A = punto(ya), B = punto(yb), c = (B[0] - A[0]) / (yb - ya), d = (B[1] - A[1]) / (yb - ya), m = min(alto, b + 2) - a;
      g.save(); g.transform(cos(w) * X, sin(w) * X, c, d, A[0] - cos(w) * X * CX - c * ya, A[1] - sin(w) * X * CX - d * ya); g.drawImage(s.c, 0, a, s.c.width, m, s.x, ya, s.w, m / r); g.restore();
    }
  }
  let tmp = null;
  // P: { cara: 'r'|'a'|'g', cierra, dx, dy, rot, sx, sy, borla, luz }. La cabeza se mueve como un bloque; el cuello la une a la base.
  // o: { x, y, e, rot, sx, sy, flip, alfa, tinte, halo, brillo, res }: pies en (x, y).
  function pinta(g, f, b, t, P, o) {
    let v = vista(f, b, t); if (!v) { f = 'yokai'; v = vista(f, b, t); } if (!v) return false; P = P || {}; let cara = P.cara && P.cara !== 'r' && gestos(f, b, t) ? '.' + P.cara : '';
    let r = o.res; if (!r) { const m = g.getTransform(); r = hypot(m.a, m.b) * o.e; } r = nivel(r);
    g.save(); g.translate(o.x, o.y); if (o.rot) { g.translate(0, -(o.eje || 0)); g.rotate(o.rot); g.translate(0, o.eje || 0); } g.scale(o.e * (o.flip ? -1 : 1) * (o.sx || 1), o.e * (o.sy || 1)); g.translate(-CX, -PIE); if (o.alfa != null) g.globalAlpha *= o.alfa;
    const pon = (cual, tinte, halo) => { const s = lamina(f, b, t, cual, r, tinte, halo); if (s) g.drawImage(s.c, s.x, s.y, s.w, s.h); };
    const y0 = v.cuello, cuerpo = (fn) => { g.save(); g.translate(CX + (P.dx || 0), y0 + (P.dy || 0)); g.rotate(P.rot || 0); g.scale(P.sx || 1, P.sy || 1); g.translate(-CX, -y0); fn(); g.restore(); };
    // Las Piezas Vivas tienen piernas: todo su cuerpo se mueve entero sobre ellas. En las demás, el cuello es flexible.
    const vivas = f === 'vivas', [, oy, or] = v.ojos[0] || [0, y0 - 200, 20], H = lim(y0 - oy - or * 1.4, 60, 170);
    const mueve = (cual, tinte, halo) => { if (vivas) return cuerpo(() => pon(cual, tinte, halo)); const s = lamina(f, b, t, cual, r, tinte, halo); if (s) dobla(g, s, y0, H, P, 1); };
    const encima = vivas || ENCIMA[f + '/' + t], C = 'cuerpo' + cara, tira = (tinte) => {
      const B = () => pon('base', tinte), A = () => { mueve(C, tinte); if (!cara && P.cierra && !tinte) mueve('ojos'); };
      if (encima) { B(); A(); } else { A(); B(); } if (v.capas.colgante || cara) { const s = lamina(f, b, t, 'colgante' + cara, r, tinte); if (s) dobla(g, s, y0, 46, { rot: P.borla || 0 }, -1); }
    };
    if (o.halo) { const h = o.anchoHalo || 7; g.save(); g.globalAlpha *= o.fuerzaHalo || 1; mueve(C, o.halo, h); pon('base', o.halo, h); g.restore(); }
    tira(o.tinte);
    if (P.luz > 0.02 && !o.tinte && !P.cierra && cara !== '.g') cuerpo(() => brillo(g, v, bando(b, f).ojo, P.luz));
    if (o.brillo) { g.globalAlpha *= o.brillo; tira('#ffffff'); }
    g.restore(); return true;
  }
  // Resplandor de los ojos: dos halos suaves que laten.
  function brillo(g, v, col, k) {
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, R] of v.ojos) { const r = R * 2.1, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, col); d.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = min(1, k) * 0.55; g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // ---- Animación ----
  const RITMO = { K: 3.8, Q: 3.3, R: 4.1, B: 3.5, N: 2.9, P: 2.5 }, D_ACTO = 1.45;
  // Reposo: respira con pausa, cambia el peso de lado de vez en cuando y parpadea. T en segundos, s: semilla (0..1), k: intensidad.
  function reposo(t, T, s, k) {
    k = k == null ? 1 : k; const d = RITMO[t], u = (((T / d + s) % 1) + 1) % 1, aire = u < 0.4 ? E.ambos(u / 0.4) : u < 0.5 ? 1 : u < 0.9 ? 1 - E.ambos((u - 0.5) / 0.4) : 0;
    const L = d * 1.6, n = floor(T / L + s * 9), z = (T / L + s * 9) - n, meta = (i) => (hash(i * 7.7 + s * 61) - 0.5) * 2, peso = lerp(meta(n - 1), meta(n), E.ambos(lim(z / 0.32, 0, 1)));
    const M = 3.1, q = floor(T / M + s * 5), w = (T / M + s * 5 - q) * M, en = 0.4 + 2 * hash(q * 3.1 + s * 17), doble = hash(q + s * 7) > 0.78, cierra = k > 0.3 && ((w > en && w < en + 0.13) || (doble && w > en + 0.25 && w < en + 0.36));
    return { cara: 'r', cierra, dy: -9 * aire * k, sy: 1 + 0.012 * aire * k, rot: 0.02 * peso * k, dx: 2.5 * peso * k, borla: -0.05 * peso * k * (1 - E.ambos(lim(z / 0.6, 0, 1))), luz: 0.35 * k * (0.6 + 0.4 * aire) };
  }
  // Actuación propia de cada pieza (z: segundos desde que empieza). Anticipa, actúa con su cara de ataque, aguanta y vuelve.
  const ACTO = {
    K: (z) => ({ dy: pista(z, [[0, 0], [0.24, 14], [0.38, -26, 'sale'], [1.0, -20], [1.4, 0]]), rot: z > 0.38 && z < 1 ? 0.01 * sin(z * 46) : 0, sy: pista(z, [[0, 1], [0.24, 0.97], [0.38, 1.05, 'sale'], [1, 1.03], [1.4, 1]]), cara: z > 0.32 && z < 1.02 ? 'a' : 'r', luz: pista(z, [[0, 0.3], [0.36, 1.4, 'sale'], [1, 0.9], [1.4, 0.3]]) }),
    Q: (z) => ({ rot: pista(z, [[0, 0], [0.22, 0.035], [0.44, -0.1, 'pasa'], [1.02, -0.085], [1.4, 0]]), dx: pista(z, [[0, 0], [0.44, -8, 'pasa'], [1.02, -7], [1.4, 0]]), dy: pista(z, [[0, 0], [0.22, 6], [0.44, -10, 'sale'], [1.4, 0]]), cierra: z > 0.12 && z < 0.4, cara: z > 0.5 && z < 1.04 ? 'a' : 'r', luz: pista(z, [[0.4, 0.2], [0.54, 1.3, 'sale'], [1.4, 0.3]]) }),
    B: (z) => ({ rot: pista(z, [[0, 0], [0.3, 0.09], [0.52, 0.09], [0.72, -0.1, 'pasa'], [1.05, -0.09], [1.4, 0]]), dy: pista(z, [[0, 0], [0.3, 8], [0.6, -6], [1.4, 0]]), cierra: z > 0.16 && z < 0.5, cara: z > 0.7 && z < 1.08 ? 'a' : 'r', luz: pista(z, [[0.48, 0.2], [0.7, 1.4, 'sale'], [1.4, 0.3]]) }),
    N: (z) => ({ rot: pista(z, [[0, 0], [0.2, -0.07], [0.42, 0.17, 'pasa'], [0.62, 0.1], [0.8, 0.16], [1.02, 0.12], [1.4, 0]]), dy: pista(z, [[0, 0], [0.2, 10], [0.42, -16, 'sale'], [1.4, 0]]), cara: z > 0.34 && z < 1.04 ? 'a' : 'r', luz: pista(z, [[0, 0.3], [0.42, 1.2], [1.4, 0.3]]) }),
    R: (z) => ({ alto: pista(z, [[0, 0], [0.26, 0], [0.44, 0.2, 'sale'], [0.6, 0, 'entra']]), dy: pista(z, [[0, 0], [0.26, 16], [0.44, -12, 'sale'], [0.6, 0, 'entra'], [0.68, 16, 'sale'], [0.86, 0], [1.4, 0]]), sy: pista(z, [[0, 1], [0.26, 0.95], [0.44, 1.04], [0.6, 1.02], [0.68, 0.94, 'sale'], [0.88, 1], [1.4, 1]]), cara: z > 0.3 && z < 1.1 ? 'a' : 'r', cae: 0.6, luz: 0.9 }),
    P: (z) => ({ alto: 0.17 * max(0, sin(PI * lim((z - 0.18) / 0.3, 0, 1))) + 0.25 * max(0, sin(PI * lim((z - 0.56) / 0.38, 0, 1))), rot: pista(z, [[0, 0], [0.32, -0.08], [0.52, 0], [0.74, 0.1], [0.96, 0], [1.4, 0]]), dy: pista(z, [[0, 0], [0.16, 10], [0.24, -6, 'sale'], [0.5, 9], [0.62, -8, 'sale'], [0.96, 9, 'entra'], [1.2, 0]]), cara: z > 0.58 && z < 1.05 ? 'a' : 'r', luz: 0.7 }),
  };
  const acto = (t, z, k) => { const a = ACTO[t](z); if (k != null && k < 1) { for (const q of ['dy', 'rot', 'dx', 'alto']) if (a[q]) a[q] *= k; } return a; };

  // Partículas propias de cada familia alrededor de una pieza de radio r: fuego fatuo, estrellas, brasas, chispas o grafiti.
  function aura(g, f, b, T, s, r, k) {
    const F = FUEGO[f][b], n = 6; g.save();
    for (let i = 0; i < n; i++) {
      const v = 0.42 + 0.3 * hash(i + s * 31), u = (T * v + hash(i * 3.7 + s * 11)) % 1, l = (hash(i * 5.3 + s * 7) - 0.5) * 2, a = min(1, u * 5, (1 - u) * 2.2) * k; if (a <= 0) continue;
      g.globalAlpha = a; g.fillStyle = F[i % 2];
      if (f === 'yokai') { const x = l * r * 0.42, y = -u * r * 0.62, z = r * 0.075 * (1 - u * 0.6), d = sin(T * 5 + i * 2) * z * 0.5; g.beginPath(); g.moveTo(x + d, y - z * 2.3); g.quadraticCurveTo(x + z * 1.2, y - z * 0.4, x + z * 0.75, y + z * 0.5); g.arc(x, y + z * 0.4, z * 0.8, 0.1, PI - 0.1); g.quadraticCurveTo(x - z * 1.2, y - z * 0.4, x + d, y - z * 2.3); g.fill(); g.fillStyle = F[2]; g.beginPath(); g.arc(x, y + z * 0.35, z * 0.34, 0, 7); g.fill(); }
      else if (f === 'vivas') { const x = l * r * 0.46, y = -r * (0.12 + 0.75 * hash(i + 4)), z = r * 0.075 * sin(PI * u); FX.estrella(g, x, y, z * 1.5, 4, F[1], T + i, 0.32, 1); }
      else if (f === 'bestias') { const x = l * r * 0.5 + sin(u * 6 + i) * r * 0.05, y = -u * r * 0.7, z = r * 0.055; g.save(); g.translate(x, y); g.rotate(T * 1.6 + i); g.beginPath(); g.ellipse(0, 0, z, z * 0.42, 0, 0, 7); g.fill(); g.restore(); }
      else if (f === 'mechas') { const x = l * r * 0.45, y = -u * r * 0.72, z = r * 0.03; g.fillRect(x - z / 2, y - z * 2, z, z * 4); g.fillRect(x - z * 1.5, y - z / 2, z * 3, z); }
      else { const x = l * r * 0.48, y = -r * (0.1 + 0.7 * hash(i + 2)) , z = r * 0.05 * sin(PI * u); g.lineWidth = z * 0.7; g.strokeStyle = F[i % 2]; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - z, y - z * 1.6); g.lineTo(x + z * 0.3, y - z * 0.2); g.lineTo(x - z * 0.3, y + z * 0.2); g.lineTo(x + z, y + z * 1.6); g.stroke(); }
    }
    g.restore();
  }
  // Lluvia de fondo para la portada y la victoria.
  function lluvia(g, f, b, T, X, Y, n, tam) {
    const F = FUEGO[f][b], sube = f === 'yokai' || f === 'mechas' || f === 'bestias' && b === 'b';
    for (let i = 0; i < n; i++) {
      const v = 0.05 + 0.07 * hash(i), u = (hash(i + 9) + T * v) % 1, x = ((hash(i + 2) * 2 - 1) * X * 1.15) + sin(T * 1.3 + i) * 30, y = lerp(-Y * 1.1, Y * 1.1, sube ? 1 - u : u), r = tam * (0.5 + hash(i + 4)); g.save(); g.translate(x, y); g.globalAlpha = min(1, 5 * u, 5 * (1 - u)) * 0.85; g.fillStyle = F[i % 3];
      if (f === 'yokai') { g.beginPath(); g.moveTo(sin(T * 4 + i) * r * 0.4, -r * 1.7); g.quadraticCurveTo(r, -r * 0.2, r * 0.6, r * 0.5); g.arc(0, r * 0.4, r * 0.65, 0.1, PI - 0.1); g.quadraticCurveTo(-r, -r * 0.2, sin(T * 4 + i) * r * 0.4, -r * 1.7); g.fill(); }
      else if (f === 'mechas') { g.fillRect(-r * 0.16, -r * 1.3, r * 0.32, r * 2.6); }
      else if (f === 'vivas') { g.rotate(T * 2 + i); g.fillRect(-r * 0.7, -r * 0.35 * abs(cos(T * 3 + i)), r * 1.4, r * 0.7 * abs(cos(T * 3 + i)) + 0.5); }
      else if (f === 'bestias') { g.rotate(T * 1.5 + i); g.beginPath(); g.ellipse(0, 0, r, r * 0.42, 0, 0, 7); g.fill(); }
      else { g.rotate(T * 1.2 + i); g.beginPath(); g.moveTo(-r, -r * 0.5); g.lineTo(r * 0.8, -r * 0.7); g.lineTo(r, r * 0.4); g.lineTo(-r * 0.7, r * 0.7); g.fill(); }
      g.restore();
    }
  }
  // Alto real de la figura (de los pies a la punta), en unidades de lámina.
  const alto = (f, b, t) => { const v = vista(f, b, t); return v ? PIE - v.caja[1] : 620; };
  window.Reparto = { IDS, TIPOS, CX, PIE, COLOR, FUEGO, puesta, bando, fuego, carga, cargaGestos, lista, vista, gestos, lamina, nivel, olvida, prepara, trabaja, pinta, reposo, acto, D_ACTO, RITMO, aura, lluvia, alto, pista, hash, viste(w, b) { puesta.w = w; puesta.b = b; } };
  void round;
})();
