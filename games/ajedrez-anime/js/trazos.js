// Motor de personajes: cada pieza es una lista de capas, y cada capa, una lista de trazos (relleno + tinta) dibujados con curvas en canvas.
// No hay imágenes ni SVG: solo puntos y colores.
(function () {
  'use strict';
  const VISTAS = {}, ESPERA = {};

  // Pasa los deltas enteros del módulo a coordenadas absolutas y calcula la caja de cada capa.
  function decodifica(v) {
    const capas = {};
    for (const [nombre, nRellenos, trazos] of v.capas) {
      let n = 0; for (const t of trazos) for (let i = 1; i < t.length; i++) n += t[i].length;
      const pts = new Float32Array(n), forma = []; let k = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const t of trazos) {
        const ini = [];
        for (let i = 1; i < t.length; i++) {
          const d = t[i]; let x = 0, y = 0; ini.push(k);
          for (let j = 0; j < d.length; j += 2) { x += d[j]; y += d[j + 1]; const a = x / 2, b = y / 2; pts[k++] = a; pts[k++] = b; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
        }
        ini.push(k); forma.push({ c: t[0], ini });
      }
      capas[nombre] = { pts, forma, nRellenos, tintas: v.tintas, caja: [x0 - 2, y0 - 2, x1 + 2, y1 + 2] };
    }
    return { capas, cuello: v.cuello, ojos: v.ojos || [], caja: v.caja.map((z) => z / 2) };
  }

  window.TRAZO = function (id, v) {
    VISTAS[id] = decodifica(v); (ESPERA[id] || []).forEach(([ok]) => ok(VISTAS[id])); delete ESPERA[id];
  };

  function carga(id, base) {
    if (VISTAS[id]) return Promise.resolve(VISTAS[id]);
    return new Promise((ok, mal) => {
      const primera = !ESPERA[id]; (ESPERA[id] = ESPERA[id] || []).push([ok, mal]); if (!primera) return;
      const s = document.createElement('script'); s.src = window.Ruta((base || 'personajes/') + id + '.js');
      s.onerror = () => { const L = ESPERA[id] || []; delete ESPERA[id]; s.remove(); for (const [, f] of L) f(new Error('No se pudo cargar ' + id)); };   // así se puede reintentar
      document.head.appendChild(s);
    });
  }

  // Dibuja una capa.
  function pinta(g, capa) {
    const P = capa.pts, F = capa.forma;
    for (let s = 0, n = F.length; s < n; s++) {
      const ini = F[s].ini; g.beginPath();
      for (let q = 0; q < ini.length - 1; q++) { let i = ini[q]; const fin = ini[q + 1]; g.moveTo(P[i], P[i + 1]); for (i += 2; i < fin; i += 6) g.bezierCurveTo(P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5]); g.closePath(); }
      g.fillStyle = capa.tintas[F[s].c]; g.fill('evenodd');
    }
  }
  window.Trazos = { VISTAS, carga, pinta };
})();
