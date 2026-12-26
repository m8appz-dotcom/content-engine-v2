// Emblemas de las piezas (trazos de canvas en una caja de 100×100). Sirven para leer el tipo de un vistazo.
(function () {
  'use strict';
  const F = {
    P(g) { g.arc(50, 30, 15, 0, 7); g.closePath(); g.moveTo(39, 46); g.lineTo(61, 46); g.lineTo(66, 76); g.lineTo(74, 88); g.lineTo(26, 88); g.lineTo(34, 76); g.closePath(); },
    N(g) { g.moveTo(30, 88); g.lineTo(76, 88); g.bezierCurveTo(78, 58, 74, 30, 50, 18); g.lineTo(46, 8); g.lineTo(39, 19); g.bezierCurveTo(28, 27, 22, 42, 16, 52); g.lineTo(22, 63); g.lineTo(33, 60); g.lineTo(47, 52); g.bezierCurveTo(46, 66, 32, 70, 30, 88); g.closePath(); },
    B(g) { g.arc(50, 12, 6, 0, 7); g.closePath(); g.moveTo(50, 19); g.bezierCurveTo(24, 36, 26, 56, 40, 66); g.lineTo(36, 78); g.lineTo(26, 88); g.lineTo(74, 88); g.lineTo(64, 78); g.lineTo(60, 66); g.bezierCurveTo(74, 56, 76, 36, 50, 19); g.closePath(); },
    R(g) { g.moveTo(25, 12); g.lineTo(37, 12); g.lineTo(37, 22); g.lineTo(44, 22); g.lineTo(44, 12); g.lineTo(56, 12); g.lineTo(56, 22); g.lineTo(63, 22); g.lineTo(63, 12); g.lineTo(75, 12); g.lineTo(75, 32); g.lineTo(66, 40); g.lineTo(69, 72); g.lineTo(78, 88); g.lineTo(22, 88); g.lineTo(31, 72); g.lineTo(34, 40); g.lineTo(25, 32); g.closePath(); },
    Q(g) { g.moveTo(30, 88); g.lineTo(70, 88); g.lineTo(72, 70); g.lineTo(88, 28); g.lineTo(70, 46); g.lineTo(66, 16); g.lineTo(50, 42); g.lineTo(34, 16); g.lineTo(30, 46); g.lineTo(12, 28); g.lineTo(28, 70); g.closePath(); },
    K(g) { g.moveTo(45, 6); g.lineTo(55, 6); g.lineTo(55, 14); g.lineTo(63, 14); g.lineTo(63, 23); g.lineTo(55, 23); g.lineTo(55, 33); g.bezierCurveTo(90, 22, 92, 56, 71, 70); g.lineTo(70, 88); g.lineTo(30, 88); g.lineTo(29, 70); g.bezierCurveTo(8, 56, 10, 22, 45, 33); g.lineTo(45, 23); g.lineTo(37, 23); g.lineTo(37, 14); g.lineTo(45, 14); g.closePath(); },
  };
  function icono(g, t, cx, cy, tam, color) {
    g.save(); g.translate(cx - tam / 2, cy - tam / 2); g.scale(tam / 100, tam / 100);
    g.beginPath(); F[t](g); g.fillStyle = color; g.fill(); g.restore();
  }
  // Medalla redonda con el emblema, usada al pie de cada pieza.
  function medalla(g, t, b, x, y, r) {
    const cl = b === 'w';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = cl ? '#f6f3ea' : '#1b1426'; g.fill();
    g.lineWidth = Math.max(1, r * 0.17); g.strokeStyle = cl ? '#2f48b8' : '#3fc3b6'; g.stroke();
    icono(g, t, x, y - r * 0.02, r * 1.42, cl ? '#1d2c78' : '#f1eaff');
  }
  window.Emblemas = { icono, medalla };
})();
