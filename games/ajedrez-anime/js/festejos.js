// Efectos del mate que se abren al subir de rango: se pintan encima de la escena final. Todo sale del tiempo, sin azar propio.
(function () {
  'use strict';
  const { sin, cos, PI, floor, max } = Math, h = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const F = {
    petalos(g, t, W, H) {
      const e = max(W, H) / 900;
      for (let i = 0; i < 46; i++) { const v = 0.11 + 0.1 * h(i), y = ((h(i + 9) + t * v) % 1.15) - 0.08, x = h(i + 3) + 0.05 * sin(t * (0.7 + h(i)) + i) - y * 0.12, r = (9 + 9 * h(i + 5)) * e, a = t * (0.6 + h(i + 7)) + i; g.save(); g.translate(x * W * 1.1, y * H); g.rotate(a); g.scale(1, 0.45 + 0.5 * Math.abs(sin(t * 1.3 + i))); g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r, r * 0.2, -r * 0.7, -r, 0, -r * 0.62); g.bezierCurveTo(r * 0.7, -r, r, r * 0.2, 0, r); g.fillStyle = i % 3 ? '#ffb7cf' : '#ff86ad'; g.fill(); g.restore(); }
    },
    fuegos(g, t, W, H) {
      const C = ['#ffd34d', '#ff6a5a', '#5fe0c8', '#8fb2ff', '#ff9bf0'], R = Math.min(W, H) * 0.34;
      for (let k = 0; k < 4; k++) { const P = 1.9, u = t / P + k * 0.27, n = floor(u), z = u - n, s = n * 7 + k * 31, x = W * (0.12 + 0.76 * h(s)), y = H * (0.1 + 0.32 * h(s + 1)), c = C[floor(h(s + 2) * 5)]; if (u < 0.3) continue;
        if (z < 0.22) { const q = z / 0.22; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H * 0.75 + (y - H * 0.75) * q); g.lineTo(x, H * 0.75 + (y - H * 0.75) * max(0, q - 0.2)); g.stroke(); continue; }
        const q = (z - 0.22) / 0.78, r = R * (1 - (1 - q) ** 3); g.globalAlpha = 1 - q * q; g.strokeStyle = c; g.lineWidth = 3.5 * (1 - q) + 0.6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + h(s + 4), d = r * (0.75 + 0.25 * h(s + i)); g.moveTo(x + cos(a) * d * 0.72, y + sin(a) * d * 0.72 + 40 * q * q); g.lineTo(x + cos(a) * d, y + sin(a) * d + 40 * q * q); } g.stroke(); g.globalAlpha = 1; }
    },
    tormenta(g, t, W, H) {
      for (let k = 0; k < 2; k++) { const P = 1.7, u = t / P + k * 0.55, n = floor(u), z = (u - n) * P, s = n * 13 + k * 41; if (z > 0.42 || u < 0.4) continue; let x = W * (0.08 + 0.84 * h(s)), y = -10; const L = [[x, y]]; while (y < H * 0.62) { y += H * (0.05 + 0.05 * h(s + L.length)); x += W * 0.13 * (h(s + L.length * 3) - 0.5); L.push([x, y]); }
        g.globalAlpha = 1 - z / 0.42; g.lineJoin = 'round'; for (const [c, w] of [['#7a4dff', 16], ['#cfe0ff', 7], ['#ffffff', 3]]) { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.globalAlpha = 1; }
    },
  };
  // g ya viene en píxeles CSS. Con movimiento reducido no se llama.
  window.Festejos = { suma(L) { Object.assign(F, L); }, pinta(g, n, t, W, H) { if (F[n]) { g.save(); F[n](g, t, W, H); g.restore(); } } };
})();
