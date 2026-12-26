// Sprites del tablero: el dibujo vectorial se hornea a la resolución exacta. Con WebGL basta el dibujo quieto (quieta) y lo mueve
// la malla; sin WebGL se hornean fotogramas de reposo que se funden entre sí. Las piezas que caminan se dibujan en vivo (vivo).
(function () {
  'use strict';
  const N = 18, AMP = 6.5;              // fotogramas por ciclo de reposo y amplitud (1 = lámina)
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
    estampa(c, s, (q) => Trazos.pinta(q, s.vista, Figura.reposo(s.t, s.v, k / N, AMP, 9)));
    s.fr[k] = c; s.hechos++;
  }
  // Dibuja la figura con su anilla de contorno en el lienzo c.
  function estampa(c, s, dibujo) {
    const g = c.getContext('2d'), tmp = hornea.tmp || (hornea.tmp = document.createElement('canvas'));
    if (tmp.width < s.w || tmp.height < s.h) { tmp.width = Math.max(tmp.width, s.w); tmp.height = Math.max(tmp.height, s.h); }
    const q = tmp.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, s.w, s.h);
    q.setTransform(s.e, 0, 0, s.e, -s.x0 * s.e, -s.y0 * s.e);
    dibujo(q);
    // contorno: silueta desplazada en ocho direcciones
    const r = Math.max(1, s.e * 7);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.drawImage(tmp, 0, 0, s.w, s.h, Math.cos(a) * r, Math.sin(a) * r, s.w, s.h); }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = s.b === 'w' ? '#141a3a' : '#d9ccff';
    g.fillRect(0, 0, s.w, s.h);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(tmp, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
  }

  // Figura en movimiento, dibujada en este cuadro. clave: qué pieza (reutiliza su lienzo). pose: vista lateral; fn: deforma frente o espalda.
  const vivos = new Map();
  function vivo(clave, b, t, v, pose, fn) {
    const vista = Trazos.VISTAS[id(b, t, v)]; if (!vista) return null;
    let s = vivos.get(clave); const r = v === 'side' ? razon(b, t) : 1, e = altoRef * r;
    if (!s) { if (vivos.size > 5) vivos.delete(vivos.keys().next().value); s = { c: document.createElement('canvas') }; vivos.set(clave, s); }
    s.b = b; s.t = t; s.v = v; s.e = e; s.x0 = v === 'side' ? -150 : 60; s.y0 = v === 'side' ? -120 : -10; s.w = Math.ceil((v === 'side' ? 1130 : 720) * e); s.h = Math.ceil((v === 'side' ? 1420 : 1330) * e); s.pie = v === 'side' ? Figura.base(t, b, pose) : PIE[t]; s.r = r;
    s.c.width = s.w; s.c.height = s.h; estampa(s.c, s, (q) => (v === 'side' ? Figura.dibuja(q, t, b, pose) : Trazos.pinta(q, vista, fn))); return s;
  }
  // Las láminas laterales están a otra escala: iguala su altura con la del frente.
  function razon(b, t) { const f = Trazos.VISTAS[id(b, t, 'front')], l = Trazos.VISTAS[id(b, t, 'side')]; return f && l ? (PIE[t] - f.caja[1]) / (Figura.RIG[t].pie - l.caja[1]) : 1; }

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

  // Olvida lo horneado de un bando (cambió de skin).
  function olvida(b) { for (const M of [cache, quietas]) for (const k of [...M.keys()]) if (k[0] === b) M.delete(k); for (let i = cola.length; i--;) if (cola[i][0].b === b) cola.splice(i, 1); }

  // La lámina sin mover, con su contorno: la pieza que espera su turno, y la textura de la malla.
  const quietas = new Map();
  function quieta(b, t, v) {
    const k = id(b, t, v); let s = quietas.get(k); if (s) return s; s = crea(b, t, v); if (!s) return null; if (v === 'side') s.pie = Figura.base(t, b, {}), s.r = razon(b, t);
    s.c = document.createElement('canvas'); s.c.width = s.w; s.c.height = s.h; estampa(s.c, s, (q) => Trazos.pinta(q, s.vista, null)); quietas.set(k, s); return s;
  }

  // Trabaja la cola unos milisegundos por cuadro para no congelar la interfaz.
  function trabaja(ms) {
    const fin = performance.now() + ms;
    while (cola.length && performance.now() < fin) { const [s, k] = cola.shift(); if (cache.get(id(s.b, s.t, s.v)) === s && !s.fr[k]) hornea(s, k); }
    return cola.length;
  }

  function escala(e) {
    if (Math.abs(e - altoRef) < altoRef * 0.03) return;
    altoRef = e; cache.clear(); quietas.clear(); cola.length = 0;
  }

  // Fotograma para la fase f (0..1); si aún no está horneado usa el más cercano ya listo.
  function cuadro(s, k) {
    k = ((k % N) + N) % N;
    if (s.fr[k]) return s.fr[k];
    for (let d = 1; d < N; d++) { const a = s.fr[(k + d) % N] || s.fr[(k - d + N) % N]; if (a) return a; }
    return s.fr[0];
  }

  // Dibuja con los pies en (x, y); k = tamaño en px físicos por px de lámina. tr: { sx, sy, rot, inc } alrededor de los pies.
  function dibuja(g, s, f, x, y, k, espejo, tr) {
    const m = s.r || 1, e = (k * m) / s.e, w = s.w * e, h = s.h * e, ox = (415 - s.x0) * k * m, oy = (s.pie - s.y0) * k * m;
    g.save(); g.translate(x, y);
    if (tr) { if (tr.rot) g.rotate(tr.rot); if (tr.inc) g.transform(1, 0, tr.inc, 1, 0, 0); g.scale(tr.sx * (espejo ? -1 : 1), tr.sy); } else if (espejo) g.scale(-1, 1);
    if (s.sx != null) g.drawImage(s.c, s.sx, s.sy, s.w, s.h, -ox, -oy, w, h); else if (s.c) g.drawImage(s.c, -ox, -oy, w, h);
    else {
      const q = (((f % 1) + 1) % 1) * N, i = s.hechos < N ? 0 : Math.floor(q), a = s.hechos < N ? 0 : q - i, A = cuadro(s, i); g.drawImage(A, -ox, -oy, w, h);
      if (Sprites.funde && a > 0.08) { const B = cuadro(s, i + 1); if (B !== A) { g.globalAlpha *= a; g.drawImage(B, -ox, -oy, w, h); } }
    }
    g.restore();
  }

  window.Sprites = { olvida, pide, quieta, razon, vivo, trabaja, escala, dibuja, PIE, N, AMP, funde: true, pendientes: () => cola.length, get e() { return altoRef; } };
})();
