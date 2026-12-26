// Skins: cada una viste a todo un ejército (telas, metales y un motivo estampado) y le da su propio movimiento:
// aura en reposo, rastro al andar, golpe al aterrizar y remate (remates-skin.js). Todo sale de t, sin azar ni imágenes.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, floor, abs } = Math, TAU = PI * 2;
  const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); }, frac = (x) => x - floor(x), lim = (x, a, b) => (x < a ? a : x > b ? b : x);
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16)), hex = (q) => '#' + q.map((v) => lim(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const poli = (g, P) => { g.beginPath(); for (let i = 0; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); g.closePath(); };

  // ---- Partículas de cada skin, centradas en el origen: r es su tamaño ----
  const MOTA = {
    sakura(g, r, i, t) { g.rotate(i * 2.4 + t * 1.6); g.scale(1, 0.45 + 0.5 * abs(cos(t * 2.2 + i))); g.fillStyle = ['#ffd3e2', '#ff9fc0', '#fff3f7'][i % 3]; g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * 0.95, -r * 0.7, r * 0.7, r * 0.6, 0, r); g.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.95, -r * 0.7, 0, -r); g.fill(); },
    magma(g, r, i, t) { const p = 0.75 + 0.25 * sin(t * 9 + i * 3); g.fillStyle = i % 2 ? '#ff7a1f' : '#ff3d12'; g.beginPath(); g.moveTo(0, -r * 1.5 * p); g.quadraticCurveTo(r * 0.95, 0, 0, r * 0.8); g.quadraticCurveTo(-r * 0.95, 0, 0, -r * 1.5 * p); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(0, r * 0.18, r * 0.36, 0, 7); g.fill(); },
    hielo(g, r, i, t) { g.rotate(i + t * 0.7); g.strokeStyle = i % 2 ? '#ffffff' : '#a9e8ff'; g.lineWidth = r * 0.24; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 3; k++) { const a = (k * PI) / 3; g.moveTo(-cos(a) * r, -sin(a) * r); g.lineTo(cos(a) * r, sin(a) * r); } g.stroke(); },
    neon(g, r, i, t) { const s = r * (0.75 + 0.35 * (floor(t * 9 + i * 1.7) % 2)); g.fillStyle = ['#2ff3ff', '#ff2fb3', '#f5ff5a'][i % 3]; g.fillRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6); g.fillStyle = '#0a0620'; g.fillRect(-s * 0.35, -s * 0.35, s * 0.7, s * 0.7); },
    cosmos(g, r, i, t) { const k = 0.7 + 0.4 * sin(t * 3 + i * 2); g.rotate(i * 0.8); g.fillStyle = ['#ffffff', '#c9a8ff', '#8fe9ff'][i % 3]; g.beginPath(); for (let j = 0; j < 8; j++) { const a = (j * PI) / 4, q = j % 2 ? r * 0.24 : r * 1.25 * k; g.lineTo(cos(a) * q, sin(a) * q); } g.fill(); },
    olimpo(g, r, i, t) { g.rotate(sin(t * 1.5 + i) * 0.8 + i); g.fillStyle = i % 3 ? '#ffd24a' : '#fff6cf'; g.beginPath(); g.moveTo(0, -r * 1.2); g.quadraticCurveTo(r * 0.8, -r * 0.1, 0, r * 1.2); g.quadraticCurveTo(-r * 0.8, -r * 0.1, 0, -r * 1.2); g.fill(); g.strokeStyle = '#b57b12'; g.lineWidth = r * 0.14; g.beginPath(); g.moveTo(0, -r * 0.8); g.lineTo(0, r); g.stroke(); },
  };
  function mota(g, id, x, y, r, i, t, a) { if (a <= 0 || r <= 0) return; g.save(); g.translate(x, y); g.globalAlpha *= min(1, a); MOTA[id](g, r, i, t); g.restore(); }

  // ---- Auras de reposo. Origen en los pies, r = casilla; la figura mide unas 1,2 r. capa: 0 detrás, 1 delante ----
  const llama = (g, x, y, w, h, dx, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.1, y - h * 0.5, x + dx - w * 0.2, y - h * 0.55, x + dx, y - h); g.bezierCurveTo(x + dx + w * 0.4, y - h * 0.5, x + w * 1.1, y - h * 0.45, x + w, y); g.fill(); };
  const AURA = {
    sakura(g, t, f, r, capa) {                                                                   // pétalos en remolino alrededor del cuerpo
      for (let i = 0; i < 6; i++) { const u = frac(t * 0.13 + i / 6 + f), a = t * 1.1 + i * 2.1 + f * 9 + u * 4, z = sin(a); if (z > 0 !== !!capa) continue; mota(g, 'sakura', cos(a) * r * (0.34 + 0.12 * u), -r * (1.25 - 1.25 * u) + z * r * 0.07, r * 0.055, i, t + i, min(1, 5 * u, 5 * (1 - u))); }
    },
    magma(g, t, f, r, capa) {                                                                    // lenguas de fuego a la espalda y brasas que suben
      if (!capa) { g.save(); g.globalAlpha *= 0.85; for (let i = 0; i < 7; i++) { const x = (i - 3) * r * 0.115, k = 0.7 + 0.3 * sin(t * 6.5 + i * 2.3 + f * 20), h = r * (0.62 - 0.07 * abs(i - 3)) * k, d = sin(t * 4 + i + f * 11) * r * 0.06; llama(g, x, r * 0.05, r * 0.1, h, d, '#e8380f'); llama(g, x, r * 0.05, r * 0.06, h * 0.62, d * 0.6, '#ffb02e'); } g.restore(); return; }
      for (let i = 0; i < 4; i++) { const u = frac(t * 0.42 + i / 4 + f * 3); mota(g, 'magma', (hash(i * 7 + floor(f * 50)) - 0.5) * r * 0.75 + sin(t * 3 + i) * r * 0.04, -r * 1.25 * u, r * 0.035 * (1 - 0.5 * u), i, t, 1 - u); }
    },
    hielo(g, t, f, r, capa) {                                                                    // corona de cristales a los pies y copos lentos
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + f * 6, z = sin(a); if (z > 0.05 !== !!capa) continue; const h = r * (0.2 + 0.09 * hash(i + 3)) * (0.86 + 0.14 * sin(t * 1.8 + i * 1.9 + f * 9)), x = cos(a) * r * 0.4, y = z * r * 0.14 + r * 0.03, w = r * 0.045, s = cos(a) * r * 0.05; poli(g, [x - w, y, x + s, y - h, x + w, y]); g.fillStyle = '#6fc4ee'; g.fill(); poli(g, [x - w, y, x + s, y - h, x - w * 0.1, y]); g.fillStyle = '#e9faff'; g.fill(); }
      if (capa) for (let i = 0; i < 3; i++) { const u = frac(t * 0.16 + i / 3 + f); mota(g, 'hielo', (hash(i + f * 40) - 0.5) * r * 0.9 + sin(t + i * 2) * r * 0.06, -r * 1.3 * (1 - u), r * 0.045, i, t, min(1, 5 * u, 4 * (1 - u))); }
    },
    neon(g, t, f, r, capa) {                                                                     // anillos de escaneo que recorren el cuerpo
      const u = frac(t * 0.38 + f), y = -r * 1.2 * (u < 0.5 ? u * 2 : 2 - u * 2), a0 = capa ? 0 : PI; g.save(); g.lineWidth = max(1.2, r * 0.028); g.strokeStyle = '#2ff3ff'; g.beginPath(); g.ellipse(0, y, r * 0.38, r * 0.1, 0, a0, a0 + PI); g.stroke(); g.strokeStyle = '#ff2fb3'; g.setLineDash([r * 0.12, r * 0.07]); g.lineDashOffset = -t * r * 0.5; g.beginPath(); g.ellipse(0, r * 0.02, r * 0.45, r * 0.16, 0, a0, a0 + PI); g.stroke(); g.restore();
      if (capa) for (let i = 0; i < 3; i++) { const q = frac(t * 0.5 + i / 3 + f * 2); mota(g, 'neon', (i - 1) * r * 0.33, -r * (0.1 + 1.05 * q), r * 0.03, i, t, min(1, 4 * (1 - q))); }
    },
    cosmos(g, t, f, r, capa) {                                                                   // halo de vacío con un disco que gira y astros en órbita
      if (!capa) { const y = -r * 0.72, k = 1 + 0.05 * sin(t * 1.7 + f * 9); g.save(); g.translate(0, y); g.fillStyle = 'rgba(20,6,46,.72)'; g.beginPath(); g.arc(0, 0, r * 0.36 * k, 0, 7); g.fill(); g.lineWidth = r * 0.035; for (let i = 0; i < 3; i++) { g.strokeStyle = ['#b46cff', '#5fd8ff', '#ff7ad9'][i]; const a = t * (0.9 + 0.25 * i) + i * 2.1 + f * 7; g.beginPath(); g.arc(0, 0, r * (0.36 + 0.04 * i) * k, a, a + 1.5); g.stroke(); } g.restore(); }
      for (let i = 0; i < 3; i++) { const a = t * 1.2 + (i * TAU) / 3 + f * 8, z = sin(a); if (z > 0 !== !!capa) continue; mota(g, 'cosmos', cos(a) * r * 0.5, -r * 0.5 + z * r * 0.14 + (i - 1) * r * 0.2, r * 0.05, i, t, 1); }
    },
    olimpo(g, t, f, r, capa) {                                                                   // aureola de rayos dorados y chispazos
      if (!capa) { g.save(); g.translate(0, -r * 0.98); g.rotate(t * 0.35 + f * 6); g.fillStyle = 'rgba(255,205,70,.8)'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); const l = r * (i % 2 ? 0.4 : 0.5) * (0.95 + 0.07 * sin(t * 3 + i * 2)); poli(g, [-r * 0.022, -r * 0.29, 0, -l, r * 0.022, -r * 0.29]); g.fill(); } g.strokeStyle = '#ffe28a'; g.lineWidth = r * 0.03; g.beginPath(); g.arc(0, 0, r * 0.28, 0, 7); g.stroke(); g.restore(); return; }
      const u = frac(t * 0.55 + f * 5); if (u < 0.16) { const n = floor(t * 0.55 + f * 5), x = (hash(n + f * 30) - 0.5) * r * 0.8; rayo(g, x, -r * 1.15, x * 0.5, 0, n, r * 0.028, 1 - u / 0.16, '#ffe28a', r * 0.12); }
    },
  };
  // Relámpago quebrado con su halo de color.
  function rayo(g, x0, y0, x1, y1, sem, w, a, col, am, ramas) {
    if (a <= 0) return; const n = 9, P = []; for (let i = 0; i <= n; i++) { const k = i / n, d = i && i < n ? (hash(sem * 13 + i) - 0.5) * (am == null ? 110 : am) : 0; P.push(x0 + (x1 - x0) * k + d, y0 + (y1 - y0) * k + (i && i < n ? (hash(sem * 7 + i * 3) - 0.5) * (am == null ? 110 : am) * 0.25 : 0)); }
    g.save(); g.globalAlpha *= a; g.lineJoin = 'miter'; g.lineCap = 'round'; for (const [q, c] of [[2.6, col || '#ffd24a'], [1, '#fff']]) { g.strokeStyle = c; g.lineWidth = w * q; g.beginPath(); for (let i = 0; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); g.stroke(); } g.restore();
    if (ramas) for (let i = 2; i < 7; i += 2) rayo(g, P[i * 2], P[i * 2 + 1], P[i * 2] + (hash(sem + i) - 0.5) * 420, P[i * 2 + 1] + 150 + 120 * hash(sem + i * 2), sem * 3 + i, w * 0.45, a, col, 60);
  }

  // ---- Motivos estampados en la tela y el metal: una baldosa de 160 px de lámina sobre el color base ----
  const L = 160;
  const MOTIVO = {
    sakura(g, c) { for (const [x, y, r, q] of [[40, 44, 21, 0.2], [122, 118, 26, 0.9], [124, 30, 11, 0], [36, 128, 12, 0.5]]) { g.save(); g.translate(x, y); g.rotate(q); g.fillStyle = c.luz; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -r * 0.62, r * 0.36, r * 0.52, 0, 0, 7); g.fill(); } g.fillStyle = c.viva; g.beginPath(); g.arc(0, 0, r * 0.22, 0, 7); g.fill(); g.restore(); } },
    magma(g, c) { for (const [w, q] of [[10, c.viva], [4, c.luz]]) { g.strokeStyle = q; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 60); g.lineTo(34, 44); g.lineTo(58, 74); g.lineTo(96, 52); g.lineTo(128, 78); g.lineTo(160, 60); g.moveTo(58, 74); g.lineTo(48, 118); g.lineTo(70, 160); g.moveTo(70, 0); g.lineTo(96, 52); g.moveTo(48, 118); g.lineTo(18, 134); g.moveTo(128, 78); g.lineTo(136, 122); g.stroke(); } },
    hielo(g, c) { g.strokeStyle = c.luz; g.lineCap = 'round'; for (const [x, y, r, w] of [[44, 46, 27, 4.5], [122, 122, 32, 5], [128, 36, 13, 3.4], [34, 126, 14, 3.4]]) { g.save(); g.translate(x, y); g.lineWidth = w; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(-r * 0.26, -r * 0.84); g.lineTo(0, -r * 0.58); g.lineTo(r * 0.26, -r * 0.84); g.stroke(); } g.restore(); } },
    neon(g, c) { g.lineWidth = 5; g.lineJoin = 'miter'; const T = (P, q) => { g.strokeStyle = g.fillStyle = q; g.beginPath(); for (let i = 0; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]); g.stroke(); g.beginPath(); g.arc(P[P.length - 2], P[P.length - 1], 8, 0, 7); g.fill(); }; T([0, 30, 46, 30, 70, 54, 70, 96], c.luz); T([160, 30, 118, 30, 104, 44], c.luz); T([24, 160, 24, 108, 44, 88], c.viva); T([24, 0, 24, 8], c.viva); T([160, 124, 120, 124, 104, 140], c.viva); T([0, 124, 6, 124], c.viva); },
    cosmos(g, c) { for (const [x, y, r, q] of [[52, 58, 58, c.viva], [118, 116, 50, c.luz2]]) { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, q); h.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.75; g.fillStyle = h; g.fillRect(0, 0, L, L); } g.globalAlpha = 1; g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = 6 + 148 * hash(i + 2), y = 6 + 148 * hash(i + 40), r = i % 7 ? 1.4 + 1.8 * hash(i + 9) : 7; g.beginPath(); if (i % 7) g.arc(x, y, r, 0, 7); else for (let j = 0; j < 8; j++) { const a = (j * PI) / 4, k = j % 2 ? r * 0.22 : r; g.lineTo(x + cos(a) * k, y + sin(a) * k); } g.fill(); } },
    olimpo(g, c) { g.strokeStyle = c.luz; g.lineWidth = 6; g.lineJoin = 'miter'; for (const y of [18, 98]) for (const x of [0, 80]) { g.beginPath(); g.moveTo(x, y + 46); g.lineTo(x + 8, y + 46); g.lineTo(x + 8, y); g.lineTo(x + 64, y); g.lineTo(x + 64, y + 34); g.lineTo(x + 30, y + 34); g.lineTo(x + 30, y + 17); g.lineTo(x + 47, y + 17); g.moveTo(x + 64, y + 34); g.lineTo(x + 72, y + 46); g.lineTo(x + 80, y + 46); g.stroke(); } },
  };

  // ---- Paletas. Cada rampa va de sombra a luz. w: la versión clara; b: la oscura (así nunca se confunden los bandos) ----
  const P = (tela, forro, metal, est, luz, acento, fondo, cristal) => ({ tela, forro, metal, est, luz, acento, fondo, cristal });
  const PALETA = {
    sakura: {
      w: P(['#8f2f5b', '#f48fb1', '#ffd3e2'], ['#4b1c2e', '#a8324f', '#e0627f'], ['#6d5a68', '#e9d3da', '#fffafc'], { luz: '#fff0f5', viva: '#d23b6e' }, '#ffd3e2', '#e8447c', ['#4a1236', '#d4588a', '#ffd9e6'], ['#fff3f7', '#ffb3cc', '#f0709b', '#d23b6e']),
      b: P(['#23123a', '#4a2a6b', '#8a5cab'], ['#5c1238', '#c43c74', '#ff8fb5'], ['#15101f', '#3c3450', '#a79bc0'], { luz: '#ff9fc0', viva: '#ffd3e2' }, '#ff9fc0', '#ff5c93', ['#160a26', '#4b1f57', '#f083ad'], ['#ff9fc0', '#c43c74', '#4a2a6b', '#ffd3e2']),
    },
    magma: {
      w: P(['#7a1a08', '#d9480f', '#ff9a3c'], ['#2a0d0a', '#6b1f10', '#b8431c'], ['#4a3a34', '#d8c4b0', '#fff3df'], { luz: '#ffe08a', viva: '#ff5a1a' }, '#ffc36b', '#ff4314', ['#3a0b06', '#b8330e', '#ffb347'], ['#ffe9c2', '#ff9a3c', '#d9480f', '#7a1a08']),
      b: P(['#120a0c', '#2b1a1c', '#57383a'], ['#7a1a08', '#e8480f', '#ffb347'], ['#0f0c0e', '#2e2729', '#7d6f6e'], { luz: '#ffc34d', viva: '#ff3d12' }, '#ff8a2e', '#ff3d12', ['#120506', '#5a1409', '#ff7a1f'], ['#ffb347', '#ff3d12', '#3a1512', '#ffe08a']),
    },
    hielo: {
      w: P(['#2b6c9c', '#8fd3f4', '#e2f7ff'], ['#1c4a73', '#3f8fc4', '#8accf0'], ['#5d7f98', '#cfe8f5', '#ffffff'], { luz: '#ffffff', viva: '#4db4e6' }, '#d9f6ff', '#3fb0ea', ['#0f3558', '#4aa3d6', '#e6fbff'], ['#ffffff', '#c9f0ff', '#79c8ef', '#3f8fc4']),
      b: P(['#071a33', '#12406b', '#3a83b5'], ['#1a5a6b', '#3fc4d6', '#b0f5ff'], ['#0c1626', '#2a4560', '#9cc3dc'], { luz: '#9fe9ff', viva: '#5fc8ee' }, '#9fe9ff', '#33c7ee', ['#04101f', '#0f3a63', '#6fd3f0'], ['#b0f5ff', '#3fc4d6', '#12406b', '#e6fbff']),
    },
    neon: {
      w: P(['#5a6cc4', '#d5dcff', '#ffffff'], ['#8a0f63', '#ff2fb3', '#ff9ade'], ['#4d5580', '#c4cdf2', '#ffffff'], { luz: '#12b5d6', viva: '#ff2fb3' }, '#2ff3ff', '#ff2fb3', ['#1a1052', '#4b3bd6', '#5ff0ff'], ['#ffffff', '#2ff3ff', '#ff2fb3', '#7a5cff']),
      b: P(['#070414', '#160d38', '#35207a'], ['#0b6b78', '#1fe0ee', '#b8fbff'], ['#0a0818', '#231c45', '#8279c9'], { luz: '#2ff3ff', viva: '#ff2fb3' }, '#2ff3ff', '#ff2fb3', ['#05020f', '#2a0f5c', '#ff2fb3'], ['#2ff3ff', '#ff2fb3', '#35207a', '#f5ff5a']),
    },
    cosmos: {
      w: P(['#3a2a8c', '#7d6bf0', '#c8bcff'], ['#6b1f7a', '#c75be0', '#f0b3ff'], ['#5a5680', '#dcd9f7', '#ffffff'], { luz: '#ffffff', viva: '#e58bff', luz2: '#7fe6ff' }, '#d9ccff', '#c75be0', ['#150a45', '#5b45d1', '#d6c4ff'], ['#ffffff', '#c8bcff', '#7d6bf0', '#7fe6ff']),
      b: P(['#05030f', '#140a30', '#372063'], ['#0f4a6b', '#3aa8e6', '#a6ecff'], ['#08060f', '#1f1a33', '#7f74ad'], { luz: '#ffffff', viva: '#8a2fd0', luz2: '#1f7fc4' }, '#b46cff', '#8a5cff', ['#030109', '#2a0e57', '#a35cff'], ['#c9a8ff', '#8a2fd0', '#140a30', '#7fe6ff']),
    },
    olimpo: {
      w: P(['#b9a888', '#f3ead6', '#ffffff'], ['#7a4a08', '#d99a1c', '#ffd766'], ['#8a5a0f', '#e0a227', '#ffd766'], { luz: '#d9a01f', viva: '#b57b12' }, '#ffe9a6', '#f0a81c', ['#182a66', '#3d63bd', '#ffe9b0'], ['#fffaf0', '#ffe28a', '#e8b53a', '#b57b12']),
      b: P(['#0a0d1a', '#1a2140', '#3c4a80'], ['#7a4a08', '#e0a11f', '#ffe08a'], ['#5e3f0a', '#dba02a', '#fff0b8'], { luz: '#e8b53a', viva: '#ffd766' }, '#ffd24a', '#e0a11f', ['#070914', '#232c5c', '#e8b53a'], ['#ffe28a', '#e8b53a', '#1a2140', '#fff6cf']),
    },
  };

  // ---- Vestir ----
  const lum = (q) => (0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]) / 255;
  function clase(c, b) {
    const q = rgb(c), a = max(...q), m = min(...q), d = a - m, l = lum(q), s = a ? d / a : 0; if (l < 0.105 && s < 0.45) return null;
    let h = 0; if (d) { h = a === q[0] ? ((q[1] - q[2]) / d + 6) % 6 : a === q[1] ? (q[2] - q[0]) / d + 2 : (q[0] - q[1]) / d + 4; h *= 60; }
    if (s > 0.14 && h > 13 && h < 50) return null;                                               // piel, pelo castaño y cuero
    if (b === 'w') return s > 0.42 && h > 205 && h < 262 ? 'tela' : s > 0.35 && (h > 325 || h < 13) ? 'forro' : s < 0.42 && l > 0.24 ? 'metal' : null;
    return s > 0.24 && h > 245 && h < 330 ? 'tela' : s > 0.32 && h > 160 && h < 215 ? 'forro' : s < 0.24 ? 'metal' : null;
  }
  // Piel: conserva la luz y la sombra de la lámina sobre el tono de la pieza.
  function tez(c, piel) { const q = rgb(c), l = lum(q), a = max(...q), s = a ? (a - min(...q)) / a : 0; if (l < 0.4 || s < 0.14 || q[0] < q[2] || q[0] < q[1]) return c; const k = lim(l / 0.88, 0.5, 1.06); return hex(rgb(piel).map((x) => x * k)); }
  const RANGO = { w: { tela: [0.1, 0.42], forro: [0.09, 0.36], metal: [0.24, 0.94] }, b: { tela: [0.08, 0.42], forro: [0.12, 0.55], metal: [0.08, 0.8] } };
  const mezcla = (R, k) => { const n = R.length - 1, i = min(n - 1, floor(k * n)), f = k * n - i, a = rgb(R[i]), b = rgb(R[i + 1]); return hex(a.map((v, j) => v + (b[j] - v) * f)); };
  const baldosas = new Map();
  function estampa(id, b, col) {
    const k = id + b + col; if (baldosas.has(k)) return baldosas.get(k); const c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, L, L); MOTIVO[id](g, PALETA[id][b].est); const p = g.createPattern(c, 'repeat'); baldosas.set(k, p); return p;
  }
  const puesta = { w: null, b: null }, ORIG = { w: Object.assign({}, Figura.BANDO.w), b: Object.assign({}, Figura.BANDO.b) }, CRIS = {};
  // Da a una vista los colores de la skin de su bando. `plano` guarda los colores sin estampar.
  function vista(id, v) {
    const b = id[0], s = puesta[b]; if (!v.base) v.base = v.tintas; if (!s) { v.tintas = v.plano = v.base; Rostros.aplica(id, v, null); return; } const piel = Rostros.piel(s, b, id[1]);
    const R = PALETA[s][b]; v.plano = []; v.tintas = v.base.map((c, i) => {
      const k = clase(c, b); if (!k) { const p = tez(c, piel); v.plano.push(p); return p; } const [a, z] = RANGO[b][k]; let q = lim((lum(rgb(c)) - a) / (z - a), 0, 1); const est = i < 14 && q > 0.16 && (k === 'tela' || (s === 'magma' && k === 'metal' && q < 0.8)); if (est) q = Math.round(q * 6) / 6;
      const col = mezcla(R[k], q); v.plano.push(col); return est ? estampa(s, b, col) : col;
    });
    Rostros.aplica(id, v, s);
  }
  // Viste un bando entero (null: su traje de siempre). Devuelve true si cambió algo: quien dibuja debe vaciar sus cachés.
  function viste(b, id) {
    id = PALETA[id] ? id : null; if (puesta[b] === id) return false; puesta[b] = id; baldosas.clear(); if (!CRIS[b]) CRIS[b] = DueloKit.CRISTAL[b];
    for (const k of Object.keys(Trazos.VISTAS)) if (k[0] === b) vista(k, Trazos.VISTAS[k]);
    const B = Figura.BANDO[b], O = ORIG[b]; for (const k of Object.keys(O)) B[k] = O[k];
    if (id) { const p = PALETA[id][b]; Object.assign(B, { tela: p.tela[1], telaOsc: p.tela[0], forro: p.forro[1], pantalon: p.forro[1], metal: p.metal[1], luz: p.luz, acento: p.acento, fondo: p.fondo }); }
    DueloKit.CRISTAL[b] = id ? PALETA[id][b].cristal : CRIS[b]; Figura.olvida(); return true;
  }
  Trazos.alCargar = vista;

  // ---- Movimiento en el tablero ----
  const aura = (g, b, t, f, r, capa) => { if (puesta[b]) AURA[puesta[b]](g, t, f, r, capa); };
  // Rastro: las partículas que quedan donde estuvo la pieza hace un momento. donde(s) da [x, y, casilla] s segundos atrás, o null.
  function rastro(g, b, t, donde) { const id = puesta[b]; if (!id) return; for (let i = 0; i < 11; i++) { const s = i * 0.045 + 0.03, p = donde(s); if (!p) continue; const q = i / 11, n = floor(t / 0.045) - i; mota(g, id, p[0] + (hash(n) - 0.5) * p[2] * 0.5, p[1] - p[2] * (0.1 + 0.75 * hash(n + 5)), p[2] * 0.085 * (1 - q * 0.6), abs(n), t, 1 - q); } }
  // Golpe de llegada: un anillo que se abre con las partículas de la skin.
  function llega(g, id, x, y, r, q, sem) { if (q >= 1) return; const k = 1 - (1 - q) ** 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + sem, d = r * (0.25 + 0.62 * k); mota(g, id, x + cos(a) * d, y + sin(a) * d * 0.42 - r * 0.45 * sin(PI * q) * hash(i + sem), r * 0.075 * (1 - q * 0.5), i, q * 2, 1 - q); } }
  // Lluvia de partículas en toda la escena (portada, victoria y remates). W y H: medio ancho y medio alto.
  function lluvia(g, id, t, W, H, n, r, vx) { for (let i = 0; i < n; i++) { const v = 0.1 + 0.14 * hash(i), u = frac(hash(i + 60) + t * v), sube = id === 'magma' || id === 'neon' || id === 'cosmos'; mota(g, id, (frac(hash(i + 7) + (vx || 0.03) * t * (0.5 + hash(i))) * 2 - 1) * W * 1.1 + sin(t + i) * r * 2, (sube ? 1 - 2 * u : 2 * u - 1) * H * 1.1, r * (0.6 + 0.8 * hash(i + 4)), i, t + i, min(1, 6 * u, 6 * (1 - u))); } }
  window.Skins = { IDS: Object.keys(PALETA), PALETA, viste, puesta, aura, rastro, llega, lluvia, mota, rayo, REMATE: {} };
})();
