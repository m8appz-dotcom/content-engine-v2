// Motor de personajes: cada vista es una lista de trazos (relleno + tinta) que se dibuja con curvas en canvas.
// No hay imágenes ni SVG: solo puntos, colores y deformaciones por código.
(function () {
  'use strict';
  const VISTAS = {}, ESPERA = {};

  // Pasa los deltas enteros del módulo a coordenadas absolutas (px de lámina, 832×1248).
  function decodifica(v) {
    const capas = {};
    const orden = [];
    let x0 = v.caja[0] / 2, y0 = v.caja[1] / 2, x1 = v.caja[2] / 2, y1 = v.caja[3] / 2;
    for (const [nombre, nRellenos, trazos] of v.capas) {
      let n = 0;
      for (const t of trazos) for (let i = 1; i < t.length; i++) n += t[i].length;
      const pts = new Float32Array(n), forma = [];
      let k = 0;
      for (const t of trazos) {
        const ini = [];
        for (let i = 1; i < t.length; i++) {
          const d = t[i];
          let x = 0, y = 0;
          ini.push(k);
          for (let j = 0; j < d.length; j += 2) { x += d[j]; y += d[j + 1]; pts[k++] = x / 2; pts[k++] = y / 2; }
        }
        ini.push(k);
        forma.push({ c: t[0], ini });
      }
      capas[nombre] = { pts, forma, nRellenos, out: new Float32Array(n) };
      orden.push(nombre);
    }
    return { tintas: v.tintas, capas, orden, caja: [x0, y0, x1, y1] };
  }

  window.TRAZO = function (id, v) {
    VISTAS[id] = decodifica(v); if (window.Trazos.alCargar) window.Trazos.alCargar(id, VISTAS[id]);
    (ESPERA[id] || []).forEach(([ok]) => ok(VISTAS[id]));
    delete ESPERA[id];
  };

  function carga(id, base) {
    if (VISTAS[id]) return Promise.resolve(VISTAS[id]);
    return new Promise((ok, mal) => {
      const primera = !ESPERA[id];
      (ESPERA[id] = ESPERA[id] || []).push([ok, mal]);
      if (!primera) return;
      const s = document.createElement('script');
      s.src = (base || 'personajes/') + id.replace('.', '-') + '.js';
      s.onerror = () => { const L = ESPERA[id] || []; delete ESPERA[id]; s.remove(); for (const [, f] of L) f(new Error('No se pudo cargar ' + id)); };   // así se puede reintentar
      document.head.appendChild(s);
    });
  }

  // Dibuja una capa. `P` son los puntos ya deformados; `tinte` reemplaza todos los colores (silueta).
  function pintaCapa(g, capa, P, tintas, tinte) {
    const F = capa.forma;
    lista(g, F, tinte ? capa.nRellenos : F.length, P, tintas, tinte);
    if (tinte || !capa.rostro) return;                                                           // skins: pelo teñido en su zona y cara nueva encima
    g.save(); g.beginPath(); for (const z of capa.zona) contorno(g, P, z[0], z[1]); g.clip(); lista(g, capa.tapa, capa.tapa.length, P, tintas); g.restore(); lista(g, capa.rostro, capa.rostro.length, P, tintas);
  }
  function contorno(g, P, i, fin) { g.moveTo(P[i], P[i + 1]); for (i += 2; i < fin; i += 6) g.bezierCurveTo(P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5]); g.closePath(); }
  function lista(g, F, hasta, P, tintas, tinte) {
    for (let s = 0; s < hasta; s++) {
      const f = F[s], ini = f.ini;
      g.beginPath();
      for (let q = 0; q < ini.length - 1; q++) contorno(g, P, ini[q], ini[q + 1]);
      g.fillStyle = tinte || tintas[f.c];
      g.fill('evenodd');
    }
  }

  // Dibuja la vista completa. `deforma(nombre, pts, out)` escribe los puntos movidos en out.
  function pinta(g, vista, deforma, op) {
    op = op || {};
    const orden = op.orden || vista.orden;
    for (const nombre of orden) {
      const c = vista.capas[nombre];
      if (!c || (op.sin && op.sin[nombre])) continue;
      let P = c.pts;
      if (deforma) { deforma(nombre, c.pts, c.out); P = c.out; }
      if (op.antes) op.antes(nombre, g);
      pintaCapa(g, c, P, op.tintas || vista.tintas, op.tinte);
    }
  }

  window.Trazos = { VISTAS, carga, pinta, pintaCapa };
})();
