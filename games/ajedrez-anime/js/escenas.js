// Escenarios del tablero: cielo, astro, sierras, silueta lejana, explanada y ambiente. Cada uno tiene tres fases
// (día, ocaso, noche) que avanzan con la partida según las piezas que quedan. Todo sale de funciones del tiempo.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math;
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  // c: cielo de arriba abajo · a: astro [color, halo, radio, altura] · s: tres sierras · f: explanada · n: nubes [rgb, alfa] · e: estrellas · d: detalle de la silueta
  const F = (c, a, s, f, n, e, d) => ({ c: c.split(' '), a, s: s.split(' '), f: f.split(' '), n, e: e || 0, d });
  const PALETA = {
    reinoW: [
      F('#14256e #3f6fd0 #94c6f2 #fff0d2', ['#fffbe8', '255,255,240', 1, 0.42], '#7fa9dc #4f7cc0 #2d5299', '#3a5490 #26305f #17142f', ['255,255,255', 0.42]),
      F('#2a2470 #7d4fa6 #f0907a #ffdc9a', ['#fff0c2', '255,226,170', 1.35, 0.66], '#a9709c #6d4a8c #3b2f70', '#5a4274 #33285a #17142f', ['255,206,186', 0.36]),
      F('#060a26 #0f1c4e #22407e #5f86b8', ['#f3f6ff', '190,210,255', 0.9, 0.36], '#33528c #213b70 #14264f', '#22345f #161f42 #0d0f24', ['150,178,226', 0.16], 1)],
    reinoB: [
      F('#180d38 #3b1f6e #8a4f9c #f0a27c', ['#ffe3cf', '255,214,190', 1, 0.42], '#74448f #4b2b74 #2b1850', '#3a2a5c #23204a #121433', ['255,190,190', 0.17]),
      F('#1c0726 #5e1240 #c23a4a #ffae66', ['#ffd6a0', '255,150,110', 1.45, 0.68], '#8a2f55 #561d45 #2b0f30', '#4a2142 #2a1638 #140d22', ['255,150,130', 0.2]),
      F('#04030f #0f0a2c #261a55 #54408c', ['#ff6b5e', '255,90,80', 1.1, 0.4], '#3a2a6b #251a4c #130d2c', '#221a40 #161230 #0a0918', ['150,120,210', 0.13], 1)],
    cerezos: [
      F('#5a7fc8 #a9c4ee #f7cfe0 #fff0ea', ['#fffdf2', '255,250,235', 1, 0.44], '#b7a4d6 #8a86c4 #5d62a4', '#7c6a9c #453f74 #221d40', ['255,255,255', 0.5], 0, ['#f6a9c6', '#e27fa8', '#5b3148']),
      F('#4b2f86 #b45f9e #ff9f93 #ffe0a8', ['#fff2cc', '255,220,170', 1.35, 0.66], '#a45f98 #743f86 #48296a', '#6b3f74 #3c275a #1b1433', ['255,214,206', 0.38], 0, ['#f58aae', '#cf5a8c', '#3f1f3c']),
      F('#0b0c30 #1f1f5c #4b3a86 #a06aa8', ['#fdf6ff', '226,200,255', 1, 0.38], '#4a3a80 #33296a #1f1a4a', '#352c5c #201b44 #0f0d26', ['190,170,226', 0.18], 1, ['#c878a8', '#8f4f8a', '#1d1230'])],
    nieve: [
      F('#4f84c4 #8fbfe6 #cfe6f6 #f6fbff', ['#ffffff', '255,255,255', 0.9, 0.42], '#a9c6e2 #7fa4cc #557bab', '#8fa9c8 #5a7299 #2a3a5c', ['255,255,255', 0.5], 0, ['#eef6ff', '#2f5478', '#4b7a9c']),
      F('#3a3f86 #8a76b8 #f2aeb4 #ffe2cc', ['#fff0dc', '255,220,200', 1.2, 0.68], '#a58fc0 #75689f #494a80', '#7a6f9c #4a4a78 #232548', ['255,222,222', 0.36], 0, ['#ffe6ea', '#3a3a6c', '#5f5a92']),
      F('#030a20 #0a2142 #12486a #3fa08e', ['#f2fbff', '190,235,255', 0.8, 0.34], '#2c5578 #1c3c5c #10263f', '#294a68 #182c48 #0b1424', ['150,206,220', 0.12], 2, ['#bcd8ea', '#0c1f36', '#1c4058'])],
    volcan: [
      F('#3a2236 #7a3f44 #d9784a #ffcf8a', ['#ffe9c0', '255,214,160', 1, 0.5], '#8c4a48 #5c2f3a #38202c', '#5c3a3c #35242e #17121a', ['110,80,90', 0.42], 0, ['#ff9a3c', '#4a2830', '#2c1a22']),
      F('#1e0d1c #5a1a24 #c2361f #ff9a3c', ['#ffd08a', '255,140,80', 1.3, 0.7], '#6a2428 #431820 #260f18', '#4a2024 #2a161e #120b12', ['90,46,50', 0.5], 0, ['#ffb347', '#32141c', '#1c0c12']),
      F('#050308 #1a0810 #4a0f14 #b8341a', ['#ff7a52', '255,80,50', 0.8, 0.36], '#3a1218 #260c12 #14070c', '#2e1418 #190c12 #0a060a', ['60,30,36', 0.5], 1, ['#ffd25a', '#1c090e', '#10060a'])],
    ruinas: [
      F('#33506a #5f8296 #a3bdb8 #e6e6c8', ['#fbfbe6', '240,246,220', 0.9, 0.44], '#7f9c9a #587876 #3b5858', '#5a706e #38484e #1a2228', ['214,226,224', 0.4], 0, ['#c8d0b8', '#4c6460', '#6f8a7a']),
      F('#1e2438 #3f4a62 #7a7a86 #d8b48a', ['#f6dcae', '255,220,170', 1.1, 0.68], '#5c6074 #424660 #2b2e46', '#484c5c #2a2e40 #12141f', ['120,126,146', 0.5], 0, ['#a8a090', '#33384c', '#56505c']),
      F('#04060e #0e1524 #22303e #48606a', ['#e2eef0', '180,210,220', 0.8, 0.36], '#2a3a48 #1c2834 #10181f', '#22303a #141c26 #090c12', ['70,86,100', 0.5], 0, ['#5c7274', '#0f1820', '#24343a'])],
  };
  const NOMBRES = ['reino', 'cerezos', 'nieve', 'volcan', 'ruinas'];
  const paleta = (n, lejos, fase) => (PALETA[n] || PALETA[n === 'reino' || !n ? (lejos === 'b' ? 'reinoB' : 'reinoW') : 'reinoW'])[max(0, min(2, fase | 0))];

  // ---- Siluetas lejanas: g ya en px; bx, by = pie; u = unidad ----
  const SIL = {
    reino(g, o, P) {
      const { w, h, hz } = o, bx = w * 0.2, u = min(min(w, h) * 0.017, hz / 17.5), by = hz + 4; g.fillStyle = P.s[2];
      const torre = (x, a, al) => { g.fillRect(bx + x * u, by - al * u, a * u, al * u + 20); for (let i = 0; i < a; i += 1.6) g.fillRect(bx + (x + i) * u, by - (al + 0.9) * u, 0.9 * u, u); };
      torre(-7, 14, 3.4); torre(-8, 3.4, 6); torre(5, 3.4, 6); torre(-3.4, 6.8, 7); torre(-1.7, 3.4, 11);
      g.beginPath(); g.moveTo(bx - 2.2 * u, by - 11.6 * u); g.lineTo(bx, by - 16 * u); g.lineTo(bx + 2.2 * u, by - 11.6 * u); g.fill();
      if (P.e) { g.fillStyle = '#ffd98a'; for (const [x, y] of [[-0.5, 8], [-5.9, 4], [6.6, 4], [-2, 3], [1.6, 3.4]]) g.fillRect(bx + x * u, by - y * u, u * 0.7, u); }
    },
    cerezos(g, o, P) {
      const { w, h, hz } = o, by = hz + 6, u = min(min(w, h) * 0.02, hz / 17), px = w * 0.24; g.fillStyle = P.d[2];      // pagoda de cuatro tejados
      for (let i = 0; i < 4; i++) { const a = 5.4 - i * 1.05, y = by - i * 3.1 * u; g.fillRect(px - a * 0.55 * u, y - 3.1 * u, a * 1.1 * u, 3.2 * u); g.beginPath(); g.moveTo(px - a * 1.15 * u, y - 2.5 * u); g.quadraticCurveTo(px - a * 0.6 * u, y - 3 * u, px - a * 0.4 * u, y - 4.2 * u); g.lineTo(px + a * 0.4 * u, y - 4.2 * u); g.quadraticCurveTo(px + a * 0.6 * u, y - 3 * u, px + a * 1.15 * u, y - 2.5 * u); g.fill(); }
      g.fillRect(px - 0.2 * u, by - 16.4 * u, 0.4 * u, 4 * u);
      const arbol = (x, k, s) => { g.fillStyle = P.d[2]; g.beginPath(); g.moveTo(x - k * 0.09, by + 8); g.quadraticCurveTo(x - k * 0.02, by - k * 0.5, x - k * 0.16, by - k); g.lineTo(x + k * 0.05, by - k * 0.8); g.quadraticCurveTo(x + k * 0.06, by - k * 0.3, x + k * 0.12, by + 8); g.fill(); for (const [c, q] of [[P.d[1], 0.06], [P.d[0], 0]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 11; i++) { const a = hash(i + s) * 6.3, d = k * 0.52 * Math.sqrt(hash(i * 3 + s)), r = k * (0.2 + 0.16 * hash(i * 7 + s)), X = x + cos(a) * d * 1.25 + k * q, Y = by - k * 1.05 + sin(a) * d * 0.55 + k * q * 1.6; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } g.fill(); } };
      const k = min(hz * 0.42, min(w, h) * 0.17); for (const [x, q, s] of [[0.03, 1, 1], [0.44, 0.55, 5], [0.62, 0.7, 9], [0.99, 1.1, 13]]) arbol(w * x, k * q, s);
    },
    nieve(g, o, P) {
      const { w, h, hz } = o, by = hz + 10, k = min(hz * 0.5, min(w, h) * 0.17);
      for (let i = 0; i < 26; i++) { const x = w * (i + 0.7 * hash(i)) / 25, a = k * (0.4 + 0.6 * hash(i * 5 + 2)) * (0.45 + 0.9 * abs(x / w - 0.5)), b = a * 0.3; for (let j = 0; j < 3; j++) { const y = by - a * 0.27 * j, q = 1 - j * 0.24; g.fillStyle = i % 3 ? P.d[1] : P.d[2]; g.beginPath(); g.moveTo(x - b * q, y); g.lineTo(x, y - a * 0.46); g.lineTo(x + b * q, y); g.fill(); g.fillStyle = P.d[0]; g.beginPath(); g.moveTo(x - b * q * 0.42, y - a * 0.27); g.lineTo(x, y - a * 0.46); g.lineTo(x + b * q * 0.42, y - a * 0.27); g.lineTo(x + b * q * 0.1, y - a * 0.31); g.fill(); } }
    },
    volcan(g, o, P) {
      const { w, h, hz } = o, by = hz + 8, a = min(hz * 0.7, h * 0.26), x = w * 0.27, b = a * 1.55;
      g.fillStyle = P.d[1]; g.beginPath(); g.moveTo(x - b, by + 10); g.quadraticCurveTo(x - a * 0.42, by - a * 0.35, x - a * 0.2, by - a); g.lineTo(x - a * 0.06, by - a * 0.93); g.lineTo(x + a * 0.07, by - a * 0.97); g.lineTo(x + a * 0.2, by - a); g.quadraticCurveTo(x + a * 0.44, by - a * 0.35, x + b, by + 10); g.fill();
      g.strokeStyle = P.d[0]; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [q, s, l] of [[-0.05, -0.2, 0.75], [0.06, 0.12, 0.9], [0.13, 0.5, 0.5]]) { g.lineWidth = max(1.5, a * 0.022); g.beginPath(); g.moveTo(x + a * q, by - a * 0.95); for (let i = 1; i < 6; i++) g.lineTo(x + a * (q + s * (i / 5) ** 1.4 + (hash(i + q * 90) - 0.5) * 0.07), by - a * (0.95 - l * i / 5)); g.stroke(); }
      g.fillStyle = P.d[0]; g.beginPath(); g.ellipse(x, by - a * 0.97, a * 0.17, a * 0.03, 0, 0, 7); g.fill();
    },
    ruinas(g, o, P) {
      const { w, h, hz } = o, by = hz + 8, k = min(hz * 0.52, min(w, h) * 0.2);
      const col = (x, a, rota) => { const b = k * 0.1; g.fillStyle = P.d[2]; g.fillRect(x - b, by - a, b * 2, a + 8); g.fillStyle = P.d[0]; g.fillRect(x - b, by - a, b * 0.55, a + 8); g.fillStyle = P.d[2]; if (rota) { g.beginPath(); g.moveTo(x - b, by - a + 1); g.lineTo(x - b * 0.3, by - a - b * 0.9); g.lineTo(x + b * 0.3, by - a - b * 0.1); g.lineTo(x + b, by - a - b * 0.6); g.lineTo(x + b, by - a + 1); g.fill(); } else g.fillRect(x - b * 1.5, by - a - b * 0.8, b * 3, b * 0.9); g.fillRect(x - b * 1.5, by - b * 0.7, b * 3, b * 1.6); };
      const x = w * 0.2; col(x - k * 0.75, k, 0); col(x - k * 0.25, k, 0); col(x + k * 0.25, k, 0); col(x + k * 0.8, k * 0.55, 1); g.fillStyle = P.d[2]; g.fillRect(x - k * 0.95, by - k * 1.24, k * 1.4, k * 0.16); g.beginPath(); g.moveTo(x - k * 0.95, by - k * 1.24); g.lineTo(x - k * 0.25, by - k * 1.56); g.lineTo(x + k * 0.1, by - k * 1.4); g.lineTo(x + k * 0.16, by - k * 1.24); g.fill();
      for (const [q, a, r] of [[0.52, 0.4, 1], [0.6, 0.62, 1], [0.93, 0.8, 1], [0.99, 0.95, 0]]) col(w * q, k * a, r);
    },
  };

  // Fondo fijo del escenario, hasta la explanada. o: { w, h, hz, ax, ay, R, lejos, escena, fase }
  function pinta(g, o) {
    const { w, h, hz } = o, P = paleta(o.escena, o.lejos, o.fase); let gr = g.createLinearGradient(0, 0, 0, hz + 20);
    P.c.forEach((q, i) => gr.addColorStop([0, 0.42, 0.78, 1][i], q)); g.fillStyle = gr; g.fillRect(0, 0, w, hz + 24);
    if (P.e) { g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const r = 0.5 + 0.9 * hash(i + 400); g.globalAlpha = 0.25 + 0.6 * hash(i + 700); g.fillRect(w * hash(i + 100), hz * 0.8 * hash(i + 200), r * 1.6, r * 1.6); } g.globalAlpha = 1; }
    const [ca, ha, kr, al] = P.a, R = o.R * kr, ay = max(o.ay, hz * al); g.fillStyle = `rgba(${ha},.17)`;
    for (const q of [2.1, 1.55, 1.2]) { g.beginPath(); g.arc(o.ax, ay, R * q, 0, 7); g.fill(); }
    g.fillStyle = ca; g.beginPath(); g.arc(o.ax, ay, R, 0, 7); g.fill();
    const sierra = (y, a, n, col, sem) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 30); for (let i = 0; i <= n; i++) { const x = (w * i) / n, k = hash(i * 3.1 + sem); g.lineTo(x, y - a * (i % 2 ? 0.35 + 0.65 * k : 0.25 * k)); } g.lineTo(w, hz + 30); g.fill(); };
    sierra(hz, h * 0.15, 14, P.s[0], 1); sierra(hz + 6, h * 0.1, 22, P.s[1], 7);
    (SIL[o.escena] || SIL.reino)(g, o, P); sierra(hz + 14, h * 0.035, 40, P.s[2], 13);
    gr = g.createLinearGradient(0, hz, 0, h); P.f.forEach((q, i) => gr.addColorStop(i / 2, q)); g.fillStyle = gr; g.fillRect(0, hz + 14, w, h - hz);
  }

  // Ambiente vivo del cielo (nubes, pétalos, nieve, brasas, relámpago lejano). Se dibuja recortado a la zona de cielo.
  function ambiente(g, o, t) {
    const { w, hz } = o, P = paleta(o.escena, o.lejos, o.fase), q = o.quieto ? 0 : t, [rgb, al] = P.n, denso = o.escena === 'volcan' || (o.escena === 'ruinas' && o.fase);
    if (P.e === 2) for (let j = 0; j < 3; j++) { g.beginPath(); for (let i = 0; i <= 24; i++) { const x = (w * i) / 24, y = hz * (0.2 + 0.14 * j) + hz * 0.09 * sin(i * 0.5 + j * 2 + q * 0.22); i ? g.lineTo(x, y) : g.moveTo(x, y); } for (let i = 24; i >= 0; i--) g.lineTo((w * i) / 24, hz * (0.36 + 0.15 * j) + hz * 0.08 * sin(i * 0.5 + j * 2 + q * 0.22 + 0.5)); g.fillStyle = ['rgba(90,240,190,.13)', 'rgba(110,200,255,.1)', 'rgba(190,140,255,.09)'][j]; g.fill(); }   // aurora
    if (o.escena === 'ruinas' && o.fase === 2 && !o.quieto) { const n = floor(t / 11), s = t - n * 11 - 3 - 5 * hash(n); if (s > 0 && s < 0.9) { g.fillStyle = `rgba(190,214,235,${0.16 * sin(PI * s / 0.9)})`; g.fillRect(0, 0, w, hz + 20); } }   // un resplandor lento, sin parpadeo
    for (let i = 0; i < (denso ? 8 : 5); i++) {
      const v = 3 + hash(i) * 5, L = min(w, 620) * (0.24 + 0.2 * hash(i + 9)) * (denso ? 1.35 : 1), x = ((hash(i + 3) * (w + L) + q * v) % (w + L * 2)) - L, y = hz * (0.16 + 0.6 * hash(i + 21)); g.fillStyle = `rgba(${rgb},${al * (0.75 + 0.5 * hash(i + 5))})`; g.beginPath();
      for (let j = 0; j < 6; j++) { const r = L * (0.07 + 0.075 * hash(i * 9 + j)); g.moveTo(x + L * j / 6 + r, y); g.arc(x + L * j / 6, y - r * 0.35, r, 0, 7); } g.rect(x - L * 0.05, y - L * 0.03, L * 0.95, L * 0.07); g.fill();
    }
    const cae = (n, vy, vx, f) => { for (let i = 0; i < n; i++) { const p = hash(i + 50), y = ((hash(i + 80) + q * vy * (0.6 + 0.8 * p)) % 1) * (hz + 30) - 15, x = ((((hash(i + 20) + q * vx * (0.5 + p)) % 1) + 1) % 1) * (w + 40) - 20 + sin(q * (0.7 + p) + i) * 12; f(x, vy < 0 ? hz - y : y, p, i); } }, n = min(40, max(14, w * hz / 9000));
    if (o.escena === 'cerezos') { g.fillStyle = P.d[0]; cae(n, 0.045, 0.02, (x, y, p, i) => { const r = 2.4 + 2.6 * p, a = q * (0.6 + p) + i; g.beginPath(); g.ellipse(x, y, r, r * (0.35 + 0.3 * abs(sin(a))), a, 0, 7); g.fill(); }); }
    else if (o.escena === 'nieve') { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); cae(n * 1.5, 0.055, 0.006, (x, y, p) => { const r = 0.9 + 1.6 * p; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }); g.fill(); }
    else if (o.escena === 'volcan') { g.fillStyle = P.d[0]; g.beginPath(); cae(n * 0.7, 0.05, 0.01, (x, y, p) => { const r = 0.8 + 1.5 * p; g.moveTo(x + r, hz - y); g.arc(x, hz - y, r, 0, 7); }); g.fill(); }
    else if (o.escena === 'reino' && P.e && !o.quieto) { const m = floor(t / 7), s = (t - m * 7 - 4 * hash(m)) / 0.8; if (s > 0 && s < 1) { const x = w * (0.2 + 0.6 * hash(m + 5)) + s * 130, y = hz * 0.12 + s * 46; g.strokeStyle = `rgba(255,255,255,${0.8 * sin(PI * s)})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 34, y - 12); g.stroke(); } }
  }
  // Fase según las piezas que quedan (sin reyes): 0 mucho ejército, 1 medio, 2 final.
  const fase = (n) => (n > 21 ? 0 : n > 12 ? 1 : 2);
  window.Escenas = { NOMBRES, pinta, ambiente, fase };
})();
