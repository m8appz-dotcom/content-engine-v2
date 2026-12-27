// Vocabulario visual anime: líneas de velocidad y foco, tajos, estrellas de impacto, ondas, polvo, esquirlas y roturas.
// Cada función depende solo de sus argumentos (progreso y semilla), así cualquier cuadro se puede repetir.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs, pow, hypot, atan2, sqrt } = Math;
  const TAU = PI * 2;
  const lim = (x, a, b) => (x < a ? a : x > b ? b : x), u01 = (t, a, b) => lim((t - a) / (b - a), 0, 1), lerp = (a, b, t) => a + (b - a) * t;
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const E = {
    lin: (t) => t, sale: (t) => 1 - pow(1 - t, 3), saleF: (t) => (t >= 1 ? 1 : 1 - pow(2, -10 * t)), entra: (t) => t * t * t, entraF: (t) => (t <= 0 ? 0 : pow(2, 10 * t - 10)),
    ambos: (t) => (t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2), pasa: (t) => { const c = 1.7; return 1 + (c + 1) * pow(t - 1, 3) + c * pow(t - 1, 2); },
  };
  // Pista de claves numéricas: [[t, valor, curva], …]
  function pista(t, K) {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], E[K[i][2] || 'ambos'](u01(t, K[i - 1][0], K[i][0])));
    return K[K.length - 1][1];
  }
  const poli = (g, P) => { g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); g.closePath(); };

  function velocidad(g, X, Y, t, col, n, vel, gr, ang, sem) {
    g.save(); g.rotate(ang || 0); g.fillStyle = col; g.beginPath();
    const R = hypot(X, Y) * 1.05;
    for (let i = 0; i < n; i++) {
      const k = i + (sem || 0) * 97, L = R * (0.35 + 0.8 * hash(k)), sp = R * 2 + L, y = (hash(k + 0.3) * 2 - 1) * R, x = ((((hash(k + 0.7) * sp + t * vel * (0.6 + 0.8 * hash(k + 0.5))) % sp) + sp) % sp) - R - L, w = gr * (0.3 + hash(k + 0.9));
      g.moveTo(x, y); g.lineTo(x + L * 0.75, y - w); g.lineTo(x + L, y); g.lineTo(x + L * 0.75, y + w); g.closePath();
    }
    g.fill(); g.restore();
  }
  function foco(g, x, y, r0, R, n, col, sem, gr) {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = ((i + hash(i + sem * 31)) / n) * TAU, w = (gr || 0.02) * (0.3 + hash(i * 1.7 + sem * 13)), r = r0 * (0.75 + 0.75 * hash(i * 2.3 + sem * 7));
      g.moveTo(x + cos(a) * r, y + sin(a) * r); g.lineTo(x + cos(a - w) * R, y + sin(a - w) * R); g.lineTo(x + cos(a + w) * R, y + sin(a + w) * R); g.closePath();
    }
    g.fill();
  }
  function estrella(g, x, y, r, n, col, rot, k, sem) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = (rot || 0) + (i / (n * 2)) * TAU, q = i % 2 ? r * (k || 0.34) : r * (0.72 + 0.5 * hash(i + (sem || 0) * 11)); g.lineTo(x + cos(a) * q, y + sin(a) * q); }
    g.closePath(); g.fillStyle = col; g.fill();
  }
  // Choque de armas: estrella blanca, halo de color y chispas. q: 0..1
  function choque(g, x, y, r, q, col, sem) {
    if (q <= 0 || q >= 1) return;
    const k = E.saleF(q), a = 1 - E.entra(q);
    g.save(); g.globalAlpha = a;
    estrella(g, x, y, r * (0.5 + 0.7 * k), 7, col, sem * 1.3, 0.3, sem); estrella(g, x, y, r * (0.42 + 0.4 * k) * (1 - q * 0.6), 6, '#fff', sem * 2.1, 0.36, sem + 3);
    chispas(g, x, y, q, 16, r * 1.9, '#fff', sem);
    g.restore();
  }
  function chispas(g, x, y, q, n, R, col, sem, a0, ab) {
    const k = E.sale(q); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (a0 || 0) + (hash(i + sem * 17) - 0.5) * (ab || TAU), v = R * (0.35 + 0.65 * hash(i * 3.3 + sem)), r1 = v * k, r0 = max(0, r1 - v * 0.34 * (1 - q)), w = 3.2 * (1 - q) * (0.5 + hash(i + 5));
      const cx = cos(a), cy = sin(a), yy = 60 * q * q;
      g.moveTo(x + cx * r0, y + cy * r0 + yy); g.lineTo(x + cx * r1 - cy * w, y + cy * r1 + cx * w + yy); g.lineTo(x + cx * r1 * 1.05, y + cy * r1 * 1.05 + yy); g.lineTo(x + cx * r1 + cy * w, y + cy * r1 - cx * w + yy); g.closePath();
    }
    g.fill();
  }
  // Estela curva del arma: media luna entre dos ángulos.
  function estela(g, x, y, r, a0, a1, gr, col, alfa) {
    if (abs(a1 - a0) < 0.02 || alfa <= 0) return;
    const n = 22; g.save(); g.globalAlpha *= alfa == null ? 1 : alfa;
    for (const [k, c] of [[1, col], [0.5, '#fff']]) {
      g.beginPath();
      for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); g.lineTo(x + cos(a) * r, y + sin(a) * r); }
      for (let i = n; i >= 0; i--) { const s = i / n, a = lerp(a0, a1, s), q = r - gr * k * pow(s, 0.8) * sin(PI * min(1, s * 0.94 + 0.06)) * 1.6; g.lineTo(x + cos(a) * q, y + sin(a) * q); }
      g.closePath(); g.fillStyle = c; g.fill();
    }
    g.restore();
  }
  // Tajo recto con punta afilada. q: 0..1 (aparece, se afina y muere)
  function tajo(g, x0, y0, x1, y1, gr, q, col) {
    if (q <= 0 || q >= 1) return;
    const k = E.saleF(min(1, q * 2.4)), w = gr * (q < 0.25 ? 1 : 1 - E.ambos((q - 0.25) / 0.75)), dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy), nx = -dy / L, ny = dx / L, ex = x0 + dx * k, ey = y0 + dy * k, mx = lerp(x0, ex, 0.6), my = lerp(y0, ey, 0.6);
    for (const [m, c] of [[1, col], [0.5, '#fff']]) { poli(g, [x0, y0, mx + nx * w * m, my + ny * w * m, ex, ey, mx - nx * w * m, my - ny * w * m]); g.fillStyle = c; g.fill(); }
  }
  function onda(g, x, y, R, q, col, gr, ap) {
    if (q <= 0 || q >= 1) return;
    const k = E.sale(q); g.save(); g.globalAlpha *= 1 - q; g.beginPath(); g.ellipse(x, y, R * k, R * k * (ap || 1), 0, 0, TAU); g.lineWidth = gr * (1 - q) + 1; g.strokeStyle = col; g.stroke(); g.restore();
  }
  function polvo(g, x, y, q, n, R, col, sem, alto) {
    if (q <= 0 || q >= 1) return;
    const k = E.sale(q); g.save(); g.globalAlpha *= 1 - E.entra(q); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const d = (hash(i + sem) * 2 - 1), h = hash(i * 1.9 + sem), r = R * (0.1 + 0.16 * h) * (0.5 + k * 0.7) * (1 - q * 0.5), px = x + d * R * k, py = y - h * (alto || 0.35) * R * k * (1 - abs(d) * 0.5); g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); }
    g.fill(); g.restore();
  }
  // Cristales que saltan con gravedad. s: segundos desde el golpe
  function esquirlas(g, x, y, s, n, v, cols, sem, dir, tam) {
    if (s <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = (dir == null ? -PI / 2 : dir) + (hash(i + sem) - 0.5) * (dir == null ? TAU * 0.8 : 1.9), w = v * (0.35 + 0.9 * hash(i * 1.3 + sem)), vida = 0.55 + 0.7 * hash(i * 2.9 + sem);
      if (s > vida) continue;
      const px = x + cos(a) * w * s * (1 - s * 0.25), py = y + sin(a) * w * s + 520 * s * s, r = (tam || 20) * (0.35 + hash(i * 4.1 + sem)) * (1 - pow(s / vida, 3)), o = hash(i * 5.7 + sem) * TAU + s * 14 * (hash(i + 2) - 0.5);
      const c = cos(o), z = sin(o), P = [[0, -1.5], [0.55, -0.2], [0.2, 1.2], [-0.5, 0.3]];
      g.beginPath(); for (const [a1, b1] of P) g.lineTo(px + (a1 * c - b1 * z) * r, py + (a1 * z + b1 * c) * r); g.closePath(); g.fillStyle = cols[i % cols.length]; g.fill();
      g.beginPath(); for (const [a1, b1] of [P[0], P[1], [0, 0]]) g.lineTo(px + (a1 * c - b1 * z) * r, py + (a1 * z + b1 * c) * r); g.closePath(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
    }
  }
  function grietas(g, x, y, q, R, col, sem, ap) {
    if (q <= 0) return;
    const k = E.saleF(min(1, q)); g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      let a = (i / 13) * TAU + hash(i + sem) * 0.4, px = x, py = y; const L = R * (0.45 + 0.6 * hash(i * 1.7 + sem)) * k;
      for (let j = 0; j < 5; j++) { a += (hash(i * 9 + j + sem) - 0.5) * 0.9; const nx = px + cos(a) * L / 5, ny = py + sin(a) * (L / 5) * (ap || 0.3); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.lineWidth = max(1, 9 - j * 1.9); g.stroke(); px = nx; py = ny; }
    }
  }

  // Letra gigante de impacto (kanji): entra con golpe de escala, contorno grueso.
  function letra(g, txt, x, y, tam, q, col, borde, rot) {
    if (q <= 0 || q >= 1) return;
    const k = lerp(1.5, 1, E.saleF(min(1, q * 5))), a = q > 0.75 ? 1 - (q - 0.75) * 4 : 1;
    g.save(); g.translate(x, y); g.rotate(rot || -0.1); g.scale(k, k); g.globalAlpha *= a; g.font = `400 ${tam}px "Dela Gothic One","Zen Kaku Gothic New",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = tam * 0.17; g.strokeStyle = borde; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
  }
  const temblor = (t, t0, fuerza, dur) => { const q = u01(t, t0, t0 + dur); if (t < t0 || q >= 1) return [0, 0]; const k = fuerza * (1 - q) * (1 - q), n = floor(t * 30); return [(hash(n) - 0.5) * 2 * k, (hash(n + 50) - 0.5) * 2 * k]; };

  window.FX = { hz: 30, hz2: 60, E, lim, u01, lerp, hash, pista, poli, velocidad, foco, estrella, choque, chispas, estela, tajo, onda, polvo, esquirlas, grietas, letra, temblor, TAU };
})();
