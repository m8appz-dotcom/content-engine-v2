// Malla: cada figura se dibuja una vez con código y se mueve con una rejilla de triángulos, a la velocidad de la pantalla.
// Cada vértice tiene además una profundidad: al girar, el pecho y la cara se adelantan, los costados se esconden y las
// vistas dibujadas (frente, tres cuartos, perfil, espalda) se relevan de un lado a otro, como al girar un cuerpo con volumen.
// Sin WebGL todo devuelve null y se usan fotogramas horneados.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, ceil, abs, round } = Math;
  const M = 40, FINA = [26, 40], TABLERO = [14, 24], CX = 415;
  // Marco común de todas las vistas, en px de lámina: x desde el eje del cuerpo, y desde los pies.
  const MARCO = { x: -480, y: -1300, w: 960, h: 1390 };
  let c = null, gl = null, mal = false, pr, U = {}, rejas = {}, reloj = 0, total = 0; const tex = new Map();

  function prepara() {
    if (gl || mal) return !!gl;
    try {
      c = document.createElement('canvas'); c.width = c.height = 16;
      gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) throw new Error('sin WebGL');
      const S = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('sombreador'); return o; };
      pr = gl.createProgram();
      gl.attachShader(pr, S(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec2 u;uniform vec4 m;varying vec2 v;varying float x;varying float l;void main(){v=u;x=p.x;l=p.z;vec2 q=(p.xy-m.xy)/m.zw*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}'));
      // r: relevo entre vistas (posición del borde, sentido, activo). l: luz según hacia dónde mira la superficie.
      gl.attachShader(pr, S(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;varying float x;varying float l;uniform sampler2D s;uniform vec3 r;void main(){vec4 q=texture2D(s,v);float w=r.z>.5?smoothstep(-34.,34.,(r.x-x)*r.y):1.;gl_FragColor=vec4(q.rgb*l,q.a)*w;}'));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('programa'); gl.useProgram(pr);
      for (const n of 'mr') U[n] = gl.getUniformLocation(pr, n); for (const n of 'pu') U[n] = gl.getAttribLocation(pr, n), gl.enableVertexAttribArray(U[n]);
      for (const [k, [NX, NY]] of [['fina', FINA], ['tablero', TABLERO]]) {
        const uv = new Float32Array((NX + 1) * (NY + 1) * 2), ix = new Uint16Array(NX * NY * 6); let n = 0;
        for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { uv[n++] = i / NX; uv[n++] = j / NY; } n = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; ix.set([a, b, d, b, e, d], n); n += 6; }
        const R = (rejas[k] = { NX, NY, n: ix.length, uv: gl.createBuffer(), ix: gl.createBuffer(), pos: gl.createBuffer(), v: new Float32Array((NX + 1) * (NY + 1) * 3) });
        gl.bindBuffer(gl.ARRAY_BUFFER, R.uv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      }
      gl.enable(gl.BLEND); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.clearColor(0, 0, 0, 0);
      c.addEventListener('webglcontextlost', () => { gl = null; mal = true; tex.clear(); });
    } catch (e) { gl = null; mal = true; }
    return !!gl;
  }

  // ---- Profundidad ----
  const limita = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (a, b, x) => { const t = limita((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Cuánto sobresale hacia quien mira cada punto de la lámina: tronco y cabeza abombados, el arma y el escudo adelantados.
  function hondo(t, v, x, y) {
    const X = x - CX, cab = 1 - suave(230, 330, y), R = 210 - 90 * cab, D = t === 'N' ? (v === 'side' ? 70 : 150) : 82 - 18 * cab, q = X / R; let z = D * max(0, 1 - q * q);
    if (t === 'N' && v === 'side') z = 80 * max(0, 1 - (X / 420) * (X / 420));
    if (t === 'N' && (v === 'front' || v === 'q')) z += 90 * max(0, 1 - Math.pow((X - (v === 'q' ? 150 : 0)) / 120, 2)) * suave(300, 420, y) * (1 - suave(760, 900, y));
    if (v === 'front' || v === 'q') z += 120 * suave(-150, -225, X) + (t === 'P' ? 90 * suave(110, 190, X) : 0);
    else if (v !== 'back' && t !== 'N') z += 110 * suave(70, 150, X);
    return z;
  }

  const px = (h) => h.pw * h.ph;
  function suelta(id) { const h = tex.get(id); if (!h) return; if (gl) gl.deleteTexture(h.t); total -= px(h); tex.delete(id); }
  // anillo: usa el dibujo con contorno de los sprites del tablero.
  function textura(id, e, anillo) {
    const llave = id + (anillo ? '*' : ''); let h = tex.get(llave); if (h && abs(h.e - e) <= e * 0.04) { h.uso = ++reloj; return h; }
    const v = Trazos.VISTAS[id]; if (!v) return null; suelta(llave); const b = id[0], t = id[1], w = id.slice(3), lado = w === 'side'; let k, x0, y0, e1 = e;
    if (anillo) { const s = Sprites.quieta(b, t, w); if (!s) return null; k = s.c; x0 = s.x0; y0 = s.y0; e1 = s.e; }
    else { const [a0, b0, a1, b1] = v.caja, an = a1 - a0 + 2 * M, al = b1 - b0 + 2 * M; e1 = min(e, 2040 / max(an, al)); x0 = a0 - M; y0 = b0 - M; k = document.createElement('canvas'); k.width = ceil(an * e1); k.height = ceil(al * e1); const g = k.getContext('2d'); g.setTransform(e1, 0, 0, e1, -x0 * e1, -y0 * e1); Trazos.pinta(g, v, null); }
    h = { e, x: x0, y: y0, w: k.width / e1, h: k.height / e1, pw: k.width, ph: k.height, tipo: t, vista: w, r: lado ? Sprites.razon(b, t) : 1, pie: lado ? Figura.base(t, b, {}) : Sprites.PIE[t], t: gl.createTexture(), uso: ++reloj, p: {} };
    gl.bindTexture(gl.TEXTURE_2D, h.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
    for (const [q, z] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, z);
    tex.set(llave, h); total += px(h);
    while (total > 13e6 && tex.size > 7) { let v0 = null; for (const [i, q] of tex) if (q !== h && (!v0 || q.uso < v0[1].uso)) v0 = [i, q]; suelta(v0[0]); }
    return h;
  }
  function puntos(h, R) {                                            // rejilla en reposo y su profundidad, por textura
    const k = R.NX; if (h.p[k]) return h.p[k]; const n = (R.NX + 1) * (R.NY + 1), P = new Float32Array(n * 2), Z = new Float32Array(n), W = new Float32Array(n), A = Figura.arma(h.tipo, h.vista); let i = 0;
    for (let b = 0; b <= R.NY; b++) for (let a = 0; a <= R.NX; a++, i++) { const x = h.x + (h.w * a) / R.NX, y = h.y + (h.h * b) / R.NY; P[2 * i] = x; P[2 * i + 1] = y; Z[i] = hondo(h.tipo, h.vista, x, y); if (A) { const vx = A[2] - A[0], vy = A[3] - A[1], f = limita(((x - A[0]) * vx + (y - A[1]) * vy) / (vx * vx + vy * vy), -0.2, 1.2); W[i] = 1 - suave(A[4] + 25, A[4] + 75, Math.hypot(x - A[0] - f * vx, y - A[1] - f * vy)); const c = h.vista === 'back' ? 0 : h.tipo === 'K' && h.vista !== 'side' ? 95 : 115; Z[i] += (c - Z[i]) * W[i]; } }
    return (h.p[k] = { P, Z, W, o: new Float32Array(n * 2) });
  }

  // Una capa: vista dibujada + deformación + giro. a: { h, fn, yaw, tuerce, vuela, m, relevo }
  function capa(R, a, marco) {
    const h = a.h, { P, Z, W, o } = puntos(h, R), V = R.v, m = a.m || 1, yaw = (a.yaw || 0) * m, tu = (a.tuerce || 0) * m, vuelo = a.vuela || 0; let q = P; if (a.fn) { a.fn('', P, o); q = o; }
    for (let i = 0, n = Z.length; i < n; i++) {
      const X = q[2 * i] - CX, Y = q[2 * i + 1] - h.pie; const w = 1 - W[i], vu = vuelo * w; let x = X, luz = 1;                      // el arma es rígida: ni se tuerce ni ondea
      if (yaw || tu || vuelo) {
        const alto = limita(-Y / 1000, 0, 1), an = limita(yaw + tu * w * (alto - 0.45), -1.15, 1.15), s = sin(an), co = cos(an), bajo = suave(0.75, 0.25, alto) * suave(60, 200, abs(X));
        x = X * co * (1 + vu * bajo) + Z[i] * s; luz = 1 - 0.3 * abs(s) * limita(0.5 + (X * s) / (210 * abs(s) + 1e-6) * 0.6, 0, 1);
      }
      V[3 * i] = x * h.r * m; V[3 * i + 1] = Y * h.r - vu * 60 * suave(0.6, 0.2, limita(-Y / 1000, 0, 1)) * suave(80, 220, abs(X)) * (abs(vu) > 0 ? 1 : 0); V[3 * i + 2] = luz;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, R.uv); gl.vertexAttribPointer(U.u, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pos); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(U.p, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, R.ix);
    gl.bindTexture(gl.TEXTURE_2D, h.t); gl.uniform4f(U.m, marco.x, marco.y, marco.w, marco.h); const r = a.relevo; gl.uniform3f(U.r, r ? r[0] : 0, r ? r[1] : 1, r ? 1 : 0); gl.blendFunc(gl.ONE, r ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES, R.n, gl.UNSIGNED_SHORT, 0);
  }

  // Ángulos (rad) de las vistas dibujadas. 0 = de frente, PI/2 = mira a la derecha, PI = de espaldas.
  const TRES = (t) => (t === 'N' ? 0.7 : 0.3), VUELTA = 2 * PI;
  const angulo = (t, v, esp) => { const a = { front: 0, q: TRES(t), side: PI / 2, back: PI }[v] || 0; return esp ? -a : a; };
  // Qué vistas hacen falta para ver al personaje girado th y cómo se reparten.
  function reparto(b, t, th) {
    const L = [['front', 0, 1], ['q', TRES(t), 1], ['side', PI / 2, 1], ['back', PI, 1], ['side', PI * 1.5, -1], ['q', VUELTA - TRES(t), -1], ['front', VUELTA, 1]].filter(([v]) => Trazos.VISTAS[b + t + '.' + v]); if (!L.length || L[0][0] !== 'front') return [];
    th = ((th % VUELTA) + VUELTA) % VUELTA; let i = 0; while (i < L.length - 2 && th >= L[i + 1][1]) i++; const A = L[i], B = L[i + 1], u = (th - A[1]) / (B[1] - A[1]), z = (u - 0.5) / 0.32 + 0.5, x = -330 + 660 * z;
    const a = { v: A[0], m: A[2], yaw: th - A[1] }, d = { v: B[0], m: B[2], yaw: th - B[1] }; if (z <= 0) return [a]; if (z >= 1) return [d]; a.relevo = [x, -1]; d.relevo = [x, 1]; return [a, d];
  }

  // Dibuja varias figuras de una vez en un mosaico. L: [{ b, t, th, e, fn: vista → deformación, tuerce, vuela, anillo }].
  // Devuelve por figura { c, sx, sy, x0, y0, w, h, e, pie }: listo para Sprites.dibuja; cópialo antes de pedir otro lote.
  function lote(L, fina) {
    if (!L.length) return []; if (!prepara()) return null; const R = rejas[fina ? 'fina' : 'tablero'], C = L.map((q) => [ceil(MARCO.w * q.e), ceil(MARCO.h * q.e)]), an = max(...C.map((q) => q[0])), al = max(...C.map((q) => q[1])), nx = max(1, min(L.length, Math.floor(2048 / an))), ny = ceil(L.length / nx);
    if (c.width < nx * an || c.height < ny * al) { c.width = max(c.width, nx * an); c.height = max(c.height, ny * al); } gl.viewport(0, 0, c.width, c.height); gl.clear(gl.COLOR_BUFFER_BIT); const S = [];
    L.forEach((q, i) => {
      const x = (i % nx) * an, y = ((i / nx) | 0) * al, [w, h] = C[i]; gl.viewport(x, c.height - y - h, w, h); const marco = { x: MARCO.x, y: MARCO.y, w: w / q.e, h: h / q.e }; let n = 0;
      const F = reparto(q.b, q.t, q.th || 0).map((f) => Object.assign(f, { h: textura(q.b + q.t + '.' + f.v, q.e, q.anillo) }));
      for (const f of F) if (f.h) { n++; capa(R, { h: f.h, fn: q.fn && q.fn(f.v), yaw: f.yaw, m: f.m, tuerce: q.tuerce, vuela: q.vuela, relevo: F.length > 1 ? f.relevo : null }, marco); }
      S.push(n ? { c, sx: x, sy: y, x0: MARCO.x + CX, y0: MARCO.y, w, h, e: q.e, pie: 0 } : null);
    });
    return S;
  }
  function vacia() { for (const k of [...tex.keys()]) suelta(k); if (c && gl) { c.width = c.height = 16; } }
  function olvida(b) { for (const k of [...tex.keys()]) if (k[0] === b) suelta(k); }
  window.Malla = { lote, vacia, olvida, angulo, prepara, get activa() { return !!gl; }, get falla() { return mal; } };
  void round;
})();
