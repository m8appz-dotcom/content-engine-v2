// Pase de temporada: tres colecciones que se turnan cada mes. Cada una trae cinco adornos que se abren con el rango más alto alcanzado.
// Solo cambia el aspecto. Los datos sirven también sin pantalla (pruebas); los dibujos salen del tiempo, sin azar propio.
(function (raiz) {
  'use strict';
  const { sin, cos, PI, floor, max, min } = Math, h = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const LISTA = ['p_aurora', 'p_abismo', 'p_festival'];
  // [rango, tipo, id]: el primero se abre nada más comprar.
  const PREMIOS = {
    p_aurora: [[0, 'tema', 'aurora'], [1, 'marco', 7], [2, 'estela', 'cometa'], [3, 'efecto', 'cortinas'], [4, 'tema', 'zodiaco']],
    p_abismo: [[0, 'tema', 'abismo'], [1, 'marco', 8], [2, 'estela', 'burbujas'], [3, 'efecto', 'marea'], [4, 'tema', 'coral']],
    p_festival: [[0, 'tema', 'festival'], [1, 'marco', 9], [2, 'estela', 'papelillos'], [3, 'efecto', 'farolillos'], [4, 'tema', 'origami']],
  };
  const deMes = (m) => LISTA[((m % 3) + 3) % 3], esMarco = (m) => m >= 7 && m <= 9, busca = (tipo, id) => { for (const p of LISTA) { const q = PREMIOS[p].find((x) => x[1] === tipo && x[2] === id); if (q) return [p, q[0]]; } return null; };
  // Lo que no es de ningún pase no depende de él.
  const abierto = (e, tipo, id, tiene) => { const q = busca(tipo, id); return !q || (tiene(q[0]) && e.tope >= q[1]); };

  // ---- Tableros ----
  const linea = (g, q, P, col, w) => { g.beginPath(); P.forEach((p, i) => { const [x, y] = q(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const plano = (g, q, P, col) => { g.beginPath(); P.forEach((p, i) => { const [x, y] = q(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fillStyle = col; g.fill(); };
  const aro = (g, q, a, b, r, col, w, d, f) => { const P = []; d = d || 0; f = f == null ? 2 * PI : f; for (let i = 0; i <= 18; i++) { const z = d + (f - d) * i / 18; P.push([a + r * cos(z), b + r * sin(z)]); } linea(g, q, P, col, w); }, mota = (g, q, a, b, r, col) => { const P = []; for (let i = 0; i < 10; i++) P.push([a + r * cos(i * PI / 5), b + r * sin(i * PI / 5)]); plano(g, q, P, col); };
  const borde = (g, q, e) => { linea(g, q, [[0, 1], [0, 0], [1, 0]], 'rgba(255,255,255,.26)', max(0.8, e * 0.025)); linea(g, q, [[1, 0], [1, 1], [0, 1]], 'rgba(10,8,36,.24)', max(0.8, e * 0.025)); };
  const TEMAS = {
    aurora: { claro: '#dcf5ee', oscuro: '#2a4a86', marco: '#7ff0c8', banda: '#0c1a3e', canto: ['#3fb7a4', '#0c1a3e'], letra: '#d6fff0',
      losa(g, q, o, s, e) { for (let k = 0; k < 3; k++) { const b = 0.22 + 0.27 * k + 0.1 * h(s + k), P = [], a = 0.16; for (let i = 0; i <= 8; i++) P.push([i / 8, b + 0.07 * sin(i * 0.9 + s + k * 2)]); const Q = P.map(([x, y]) => [x, y - a]).reverse(); plano(g, q, P.concat(Q), o ? ['rgba(94,242,190,.3)', 'rgba(120,180,255,.26)', 'rgba(196,120,255,.28)'][k] : ['rgba(60,190,150,.2)', 'rgba(90,140,230,.15)', 'rgba(160,90,220,.13)'][k]); linea(g, q, P, o ? 'rgba(170,255,226,.5)' : 'rgba(40,140,120,.26)', max(0.7, e * 0.014)); } borde(g, q, e); } },
    zodiaco: { claro: '#e4dcf4', oscuro: '#27285e', marco: '#e8c872', banda: '#10112f', canto: ['#b8923f', '#10112f'], letra: '#ffeab8',
      losa(g, q, o, s, e) { const c = o ? 'rgba(255,224,150,.85)' : 'rgba(96,70,150,.55)', P = []; for (let i = 0; i < 5; i++) P.push([0.12 + 0.19 * i, 0.16 + 0.68 * h(s + i * 3)]); linea(g, q, P, o ? 'rgba(255,224,150,.36)' : 'rgba(96,70,150,.3)', max(0.7, e * 0.014)); P.forEach(([a, b], i) => mota(g, q, a, b, 0.018 + 0.02 * h(s + i), c)); aro(g, q, 0.5, 0.5, 0.42, o ? 'rgba(255,224,150,.16)' : 'rgba(96,70,150,.14)', max(0.7, e * 0.012)); borde(g, q, e); } },
    abismo: { claro: '#d3f0f0', oscuro: '#0f5770', marco: '#58d6d0', banda: '#062b3b', canto: ['#1f8d95', '#062b3b'], letra: '#d2fffb',
      losa(g, q, o, s, e) { const c = o ? 'rgba(150,244,240,.3)' : 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const p = (a, b) => [a / 4 + 0.09 * (h(s + a * 7 + b * 3) - 0.5) * 2, b / 4 + 0.09 * (h(s + a * 5 + b * 11) - 0.5) * 2]; if (i < 4) linea(g, q, [p(i, j), p(i + 1, j)], c, max(0.7, e * 0.018)); if (j < 4) linea(g, q, [p(i, j), p(i, j + 1)], c, max(0.7, e * 0.018)); } borde(g, q, e); } },
    coral: { claro: '#ffeadb', oscuro: '#b8473f', marco: '#ffb59a', banda: '#5c1a2a', canto: ['#e8795f', '#5c1a2a'], letra: '#fff0e4',
      losa(g, q, o, s, e) { const c = o ? 'rgba(255,196,168,.4)' : 'rgba(226,110,90,.3)', rama = (a, b, z, l, n) => { const x = a + l * cos(z), y = b + l * sin(z); linea(g, q, [[a, b], [x, y]], c, max(0.8, e * 0.014 * (n + 1))); if (n) for (const d of [-0.55, 0.5]) rama(x, y, z + d + 0.3 * (h(s + n + d) - 0.5), l * 0.74, n - 1); }; g.lineCap = 'round'; rama(0.2 + 0.6 * h(s), 1.02, -PI / 2, 0.3, 3); for (let i = 0; i < 3; i++) aro(g, q, 0.12 + 0.76 * h(s + i + 4), 0.1 + 0.4 * h(s + i + 8), 0.03 + 0.02 * h(s + i), 'rgba(255,255,255,.5)', max(0.7, e * 0.014)); borde(g, q, e); } },
    festival: { claro: '#fff0cc', oscuro: '#8a2b5c', marco: '#ffc24a', banda: '#3d1038', canto: ['#d98a2a', '#3d1038'], letra: '#ffe9b0',
      losa(g, q, o, s, e) { const c = o ? 'rgba(255,196,92,.5)' : 'rgba(206,88,60,.3)', w = max(0.7, e * 0.018); if ((s | 0) % 2) { for (const r of [0.16, 0.28, 0.4]) aro(g, q, 0.5, 0.74, r, c, w, PI, 2 * PI); for (let i = 0; i <= 6; i++) { const z = PI + PI * i / 6; linea(g, q, [[0.5, 0.74], [0.5 + 0.4 * cos(z), 0.74 + 0.4 * sin(z)]], c, w * 0.8); } } else { aro(g, q, 0.5, 0.5, 0.3, c, w); for (const x of [-0.17, 0, 0.17]) linea(g, q, [[0.5 + x, 0.24], [0.5 + x * 1.35, 0.5], [0.5 + x, 0.76]], c, w); linea(g, q, [[0.5, 0.2], [0.5, 0.06]], c, w); linea(g, q, [[0.5, 0.8], [0.5, 0.94]], c, w); } borde(g, q, e); } },
    origami: { claro: '#fbf4e2', oscuro: '#33705a', marco: '#f0d9a6', banda: '#173a30', canto: ['#c7a76a', '#173a30'], letra: '#fff2cf',
      losa(g, q, o, s) { const m = 0.35 + 0.3 * h(s), n = 0.35 + 0.3 * h(s + 5), V = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < 4; i++) plano(g, q, [V[i], V[(i + 1) % 4], [m, n]], o ? ['rgba(255,255,255,.17)', 'rgba(255,255,255,.05)', 'rgba(0,20,16,.2)', 'rgba(0,20,16,.07)'][i] : ['rgba(255,255,255,.6)', 'rgba(190,160,100,.08)', 'rgba(170,134,76,.2)', 'rgba(190,160,100,.12)'][i]); } },
  };

  // ---- Efectos del mate ----
  const EFECTOS = {
    cortinas(g, t, W, H) {
      const C = ['94,242,190', '110,180,255', '200,120,255']; for (let k = 0; k < 3; k++) { const y0 = H * (0.1 + 0.09 * k), L = H * 0.34, n = 26; for (let i = 0; i < n; i++) { const u = i / n, x = W * u, y = y0 + H * 0.05 * sin(u * 7 + t * 0.5 + k * 2), a = 0.16 + 0.12 * sin(u * 11 - t * 0.8 + k), gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, `rgba(${C[k]},0)`); gr.addColorStop(0.18, `rgba(${C[k]},${a * 1.5})`); gr.addColorStop(1, `rgba(${C[k]},0)`); g.fillStyle = gr; g.fillRect(x, y, W / n + 1, L); } }
      g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const P = 2.6, u = t / P + i * 0.21, m = floor(u), z = (u - m) / 0.35; if (z > 1) continue; const x = W * h(m * 5 + i * 9) + z * W * 0.28, y = H * 0.3 * h(m * 3 + i) + z * H * 0.12; g.strokeStyle = `rgba(255,255,255,${sin(PI * z)})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - W * 0.07, y - H * 0.03); g.stroke(); }
    },
    marea(g, t, W, H) {
      const e = max(W, H) / 900, sube = min(1, t / 2.4); for (let k = 0; k < 3; k++) { const y = H * (1.02 - (0.12 + 0.045 * k) * sube); g.fillStyle = ['rgba(20,120,150,.34)', 'rgba(50,180,190,.28)', 'rgba(150,240,236,.2)'][2 - k]; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 30; i++) g.lineTo(W * i / 30, y + 9 * e * sin(i * 0.8 + t * (1 + k * 0.3) + k * 2)); g.lineTo(W, H); g.fill(); }
      for (let i = 0; i < 38; i++) { const v = 0.12 + 0.14 * h(i), y = 1.1 - ((h(i + 9) + t * v) % 1.25), x = h(i + 3) + 0.018 * sin(t * 1.7 + i), r = (5 + 15 * h(i + 5) ** 2) * e; g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fillStyle = 'rgba(170,246,246,.16)'; g.fill(); g.lineWidth = 1.8 * e; g.strokeStyle = 'rgba(214,255,253,.8)'; g.stroke(); g.beginPath(); g.arc(x * W - r * 0.32, y * H - r * 0.34, r * 0.2, 0, 7); g.fillStyle = '#fff'; g.fill(); }
    },
    farolillos(g, t, W, H) {
      const e = max(W, H) / 900; for (let i = 0; i < 20; i++) { const v = 0.05 + 0.05 * h(i), y = 1.15 - ((h(i + 9) + t * v) % 1.35), x = h(i + 3) + 0.014 * sin(t * 0.8 + i * 2), r = (15 + 20 * h(i + 5)) * e, X = x * W, Y = y * H; g.save(); g.translate(X, Y); g.rotate(0.07 * sin(t * 0.9 + i)); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 2.6); gr.addColorStop(0, 'rgba(255,190,90,.42)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(-r * 2.6, -r * 2.6, r * 5.2, r * 5.2);
        g.fillStyle = i % 3 ? '#ff7a3a' : '#ffb347'; g.beginPath(); g.ellipse(0, 0, r * 0.8, r, 0, 0, 7); g.fill(); g.fillStyle = '#ffe6a0'; g.beginPath(); g.ellipse(0, r * 0.12, r * 0.4, r * 0.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,30,20,.5)'; g.lineWidth = 1.4 * e; for (const a of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(-r * 0.8 * Math.sqrt(1 - a * a), a * r); g.lineTo(r * 0.8 * Math.sqrt(1 - a * a), a * r); g.stroke(); } g.fillStyle = '#3d1038'; g.fillRect(-r * 0.34, -r * 1.1, r * 0.68, r * 0.17); g.fillRect(-r * 0.34, r * 0.93, r * 0.68, r * 0.17); g.restore(); }
    },
  };

  // ---- Estelas ---- P: [x, y, tamaño] de los últimos instantes, del más nuevo al más viejo.
  const ESTELAS = {
    cometa(g, P) { P.forEach(([x, y, r], i) => { const R = r * (0.2 - i * 0.03); g.globalAlpha = 0.95 - i * 0.18; g.fillStyle = ['#ffffff', '#b8ffe8', '#8fc4ff', '#c79bff'][i] || '#c79bff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4 + i * 0.5, d = k % 2 ? R * 0.34 : R; g.lineTo(x + d * cos(a), y - r * 0.3 + d * sin(a)); } g.fill(); }); },
    burbujas(g, P) { P.forEach(([x, y, r], i) => { for (let k = 0; k < 3; k++) { const R = r * (0.05 + 0.07 * h(i * 3 + k)); g.globalAlpha = 0.9 - i * 0.17; g.beginPath(); g.arc(x + r * 0.5 * (h(i * 5 + k) - 0.5), y - r * (0.1 + 0.6 * h(i * 7 + k)), R, 0, 7); g.fillStyle = 'rgba(120,232,232,.35)'; g.fill(); g.lineWidth = max(1, r * 0.02); g.strokeStyle = '#e2ffff'; g.stroke(); } }); },
    papelillos(g, P) { const C = ['#ffc24a', '#ff5f7a', '#5fe0c8', '#fff3d0', '#b98cff']; P.forEach(([x, y, r], i) => { for (let k = 0; k < 5; k++) { g.save(); g.globalAlpha = 0.95 - i * 0.17; g.translate(x + r * 0.7 * (h(i * 5 + k) - 0.5), y - r * (0.05 + 0.75 * h(i * 7 + k))); g.rotate(6 * h(i + k * 3)); g.fillStyle = C[(i + k) % 5]; g.fillRect(-r * 0.05, -r * 0.025, r * 0.1, r * 0.05); g.restore(); } }); },
  };

  // Aro del retrato, en un lienzo de 96 px.
  function anillo(g, m) {
    if (!esMarco(m)) return; const C = [['#7ff0c8', '#6f9bff', '#d58bff'], ['#8ff5ee', '#1fa0b4', '#0f5770'], ['#ffd76a', '#ff7a3a', '#c02f62']][m - 7], gr = g.createLinearGradient(8, 8, 88, 88); C.forEach((c, i) => gr.addColorStop(i / 2, c)); g.save(); g.lineWidth = 11; g.strokeStyle = gr; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(48, 48, 36.5, 0, 7); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = 48 + 42 * cos(a), y = 48 + 42 * sin(a); g.save(); g.translate(x, y); g.rotate(a + PI / 2); g.fillStyle = '#fff'; g.beginPath(); if (m === 7) for (let k = 0; k < 8; k++) { const d = k % 2 ? 1.9 : 5.6; g.lineTo(d * cos(k * PI / 4), d * sin(k * PI / 4)); } else if (m === 8) g.arc(0, 0, i % 2 ? 2.6 : 4.2, 0, 7); else { g.moveTo(0, -5); g.lineTo(4, 0); g.lineTo(0, 5); g.lineTo(-4, 0); } g.fill(); g.restore(); } g.restore();
  }
  // Muestra cuadrada de cada premio para la lista.
  function muestra(tipo, id) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; c.ariaHidden = 'true'; if (tipo === 'marco') { g.fillStyle = '#2a2457'; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill(); anillo(g, id); return c; }
    if (tipo === 'tema') { const m = raiz.Temas.muestra(id); g.drawImage(m, 0, 0, m.height, m.height, 0, 0, 96, 96); return c; }
    g.fillStyle = '#1d1846'; g.fillRect(0, 0, 96, 96); g.save(); if (tipo === 'efecto') { g.scale(0.32, 0.32); EFECTOS[id](g, 5, 300, 300); } else ESTELAS[id](g, [[74, 62, 84], [56, 58, 76], [37, 62, 70], [21, 70, 62]]); g.restore(); return c;
  }
  function registra(Temas, Festejos) { for (const k in TEMAS) if (!Temas.TEMAS[k]) { Temas.TEMAS[k] = TEMAS[k]; Temas.NOMBRES.push(k); } if (Festejos) Festejos.suma(EFECTOS); }
  const API = { LISTA, PREMIOS, TEMAS, EFECTOS, ESTELAS, deMes, esMarco, busca, abierto, anillo, muestra, registra, estela(g, id, P) { if (ESTELAS[id]) ESTELAS[id](g, P); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else { raiz.Pase = API; registra(raiz.Temas, raiz.Festejos); }
})(typeof window !== 'undefined' ? window : globalThis);
