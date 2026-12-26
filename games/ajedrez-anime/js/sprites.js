// Sprites de reposo: el dibujo vectorial se hornea una vez por fotograma a la resolución exacta del tablero.
(function () {
  'use strict';
  const N = 14;                         // fotogramas por ciclo de reposo
  const cache = new Map(), cola = [];
  let altoRef = 0;                      // px físicos por px de lámina

  const id = (b, t, v) => b + t + '.' + v;

  function crea(b, t, v) {
    const vista = Trazos.VISTAS[id(b, t, v)];
    if (!vista) return null;
    const [x0, y0, x1, y1] = vista.caja, m = 26, e = altoRef;
    // la anilla de contorno hace legibles las piezas oscuras y las claras sobre cualquier casilla
    return { b, t, v, vista, e, x0: x0 - m, y0: y0 - m, w: Math.ceil((x1 - x0 + 2 * m) * e), h: Math.ceil((y1 - y0 + 2 * m) * e), fr: new Array(N), hechos: 0, pie: PIE[t] };
  }
  // y de los pies en la lámina (las armas pueden bajar más)
  const PIE = { P: 1058, N: 1238, B: 1060, R: 1250, Q: 1060, K: 1180 };

  function hornea(s, k) {
    const c = document.createElement('canvas');
    c.width = s.w; c.height = s.h;
    const g = c.getContext('2d'), tmp = hornea.tmp || (hornea.tmp = document.createElement('canvas'));
    if (tmp.width < s.w || tmp.height < s.h) { tmp.width = Math.max(tmp.width, s.w); tmp.height = Math.max(tmp.height, s.h); }
    const q = tmp.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, s.w, s.h);
    q.setTransform(s.e, 0, 0, s.e, -s.x0 * s.e, -s.y0 * s.e);
    Trazos.pinta(q, s.vista, Figura.reposo(s.t, s.v, k / N, 3));
    // contorno: silueta desplazada en ocho direcciones
    const r = Math.max(1, s.e * 7);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.drawImage(tmp, 0, 0, s.w, s.h, Math.cos(a) * r, Math.sin(a) * r, s.w, s.h); }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = s.b === 'w' ? '#141a3a' : '#d9ccff';
    g.fillRect(0, 0, s.w, s.h);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
    s.fr[k] = c; s.hechos++;
  }

  function pide(b, t, v) {
    const k = id(b, t, v);
    let s = cache.get(k);
    if (s) return s;
    s = crea(b, t, v);
    if (!s) return null;
    cache.set(k, s);
    hornea(s, 0);
    for (let i = 1; i < N; i++) cola.push([s, i]);
    return s;
  }

  // Trabaja la cola unos milisegundos por cuadro para no congelar la interfaz.
  function trabaja(ms) {
    const fin = performance.now() + ms;
    while (cola.length && performance.now() < fin) { const [s, k] = cola.shift(); if (cache.get(id(s.b, s.t, s.v)) === s && !s.fr[k]) hornea(s, k); }
    return cola.length;
  }

  function escala(e) {
    if (Math.abs(e - altoRef) < altoRef * 0.03) return;
    altoRef = e; cache.clear(); cola.length = 0;
  }

  // Fotograma para la fase f (0..1); si aún no está horneado usa el más cercano ya listo.
  function cuadro(s, f) {
    const k = Math.floor((((f % 1) + 1) % 1) * N);
    if (s.fr[k]) return s.fr[k];
    for (let d = 1; d < N; d++) { const a = s.fr[(k + d) % N] || s.fr[(k - d + N) % N]; if (a) return a; }
    return s.fr[0];
  }

  // Dibuja con los pies en (x, y); k = tamaño en px físicos por px de lámina.
  function dibuja(g, s, f, x, y, k, espejo) {
    const c = cuadro(s, f), e = k / s.e, w = s.w * e, h = s.h * e, ox = (415 - s.x0) * k, oy = (s.pie - s.y0) * k;
    if (espejo) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -ox, y - oy, w, h); g.restore(); } else g.drawImage(c, x - ox, y - oy, w, h);
  }

  window.Sprites = { pide, trabaja, escala, dibuja, cuadro, PIE, N, pendientes: () => cola.length, get e() { return altoRef; } };
})();
