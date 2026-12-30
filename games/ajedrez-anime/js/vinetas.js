// Viñetas de las opciones: retratos de los personajes y relojes, dibujados con el mismo código que el juego.
(function () {
  'use strict';
  const { PI, cos, sin } = Math, A = 220, H = 190;
  const NIVEL = ['P', 'R', 'N', 'Q'];                                                 // aprendiz, escudero, caballero y maestro
  const pend = new Set();                                                             // retratos que esperan a que llegue su lámina

  const lienzo = () => { const c = document.createElement('canvas'); c.width = A; c.height = H; c.ariaHidden = 'true'; return c; };
  function fondo(g, b, f) {
    const C = Reparto.bando(b, f).fondo, gr = g.createLinearGradient(0, 0, A * 0.4, H); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(0, 0, A, H);
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2 + 0.2; g.moveTo(A / 2, H * 0.5); g.lineTo(A / 2 + 300 * cos(a - 0.08), H * 0.5 + 300 * sin(a - 0.08)); g.lineTo(A / 2 + 300 * cos(a + 0.08), H * 0.5 + 300 * sin(a + 0.08)); } g.fill();
  }
  // Busto: centra la cara (la altura de los ojos) y deja ver la corona, que es lo que distingue a la pieza.
  function busto(g, b, t, x, e, f) {
    e = e || 0.4; f = f || Reparto.puesta[b]; const v = Reparto.vista(f, b, t); if (!v) return false; const O = v.ojos, techo = v.caja[1], oy = t === 'N' ? techo + 190 : O.length ? O.reduce((s, o) => s + o[1], 0) / O.length : 430, esc = Math.min(e, (H * 0.6) / (oy - techo + 20));
    return Reparto.pinta(g, f, b, t, {}, Object.assign({ x, y: H * 0.66 + (Reparto.PIE - oy) * esc, e: esc, res: esc }, b === 'b' ? { halo: 'rgb(214,200,255)', anchoHalo: 8 } : {}));
  }
  function retrato(pinta) { const c = lienzo(), haz = () => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); return pinta(g); }; if (!haz()) pend.add(haz); return c; }
  function bando(b, _, f) {
    if (b !== 'x') return retrato((g) => { fondo(g, b, f); return busto(g, b, 'K', A / 2, 0, f); });
    return retrato((g) => {                                                            // al azar: los dos reyes partidos por la grieta
      let si = true; for (const [q, x] of [['w', A * 0.3], ['b', A * 0.7]]) { g.save(); g.beginPath(); const L = q === 'w' ? 0 : A; g.moveTo(L, 0); g.lineTo(A * 0.58, 0); g.lineTo(A * 0.42, H); g.lineTo(L, H); g.clip(); fondo(g, q); si = busto(g, q, 'K', x) && si; g.restore(); }
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(A * 0.58 - 4, 0); g.lineTo(A * 0.58 + 4, 0); g.lineTo(A * 0.42 + 4, H); g.lineTo(A * 0.42 - 4, H); g.fill(); return si;
    });
  }
  const nivel = (n, mio) => { const b = mio === 'b' ? 'w' : 'b'; return retrato((g) => { fondo(g, b); return busto(g, b, NIVEL[n], A / 2); }); };   // el rival que te espera
  const pieza = (b, t, f) => retrato((g) => { fondo(g, b, f); return busto(g, b, t, A / 2, 0.5, f); });
  // Retrato redondo del marcador.
  function medallon(b, t) { const c = document.createElement('canvas'), g = c.getContext('2d'), B = Reparto.bando(b); c.width = c.height = 96; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fillStyle = B.fondo[1]; g.fill(); g.save(); g.clip(); g.scale(0.55, 0.55); g.translate(48 / 0.55 - A / 2, 0); const si = busto(g, b, t, A / 2, 0.44); g.restore(); if (!si) return null; g.beginPath(); g.arc(48, 48, 45, 0, 7); g.lineWidth = 5; g.strokeStyle = B.luz; g.stroke(); return c; }
  function reloj(m) {
    const c = lienzo(), g = c.getContext('2d'), x = A / 2, y = H * 0.53, r = 58; g.fillStyle = m ? '#13122e' : '#3a3763'; g.fillRect(0, 0, A, H);
    g.fillStyle = '#f8f4ea'; g.fillRect(x - 9, y - r - 22, 18, 18); g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.fill();
    if (m) {
      g.fillStyle = '#cf1f2d'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 4, -PI / 2, -PI / 2 + (m / 15) * PI * 2); g.closePath(); g.fill();
      g.strokeStyle = '#13122e'; g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; g.beginPath(); g.moveTo(x + (r - 10) * cos(a), y + (r - 10) * sin(a)); g.lineTo(x + r * cos(a), y + r * sin(a)); g.stroke(); }
    } else { g.strokeStyle = '#3a3763'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * PI * 2, d = 1 + sin(a) ** 2; g.lineTo(x + (40 * cos(a)) / d, y + (46 * sin(a) * cos(a)) / d); } g.closePath(); g.stroke(); }
    return c;
  }
  window.Vinetas = { bando, pieza, medallon, nivel, reloj, llega() { for (const f of pend) if (f()) pend.delete(f); } };
})();
