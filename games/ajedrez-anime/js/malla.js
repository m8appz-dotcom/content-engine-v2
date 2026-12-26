// Malla: dibuja la figura una vez con código y la mece con una rejilla de triángulos, a la velocidad de la pantalla.
// Usa las mismas funciones de Figura que el resto del juego. Sin WebGL devuelve null y se usan fotogramas horneados.
(function () {
  'use strict';
  const NX = 26, NY = 40, M = 40;
  let c = null, gl = null, mal = false, pr, bPos, bUv, bIdx, uTam, uOrg; const tex = new Map(); let reloj = 0;

  function prepara() {
    if (gl || mal) return !!gl;
    try {
      c = document.createElement('canvas'); c.width = c.height = 16;
      gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) throw new Error('sin WebGL');
      const S = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('sombreador'); return o; };
      pr = gl.createProgram(); gl.attachShader(pr, S(gl.VERTEX_SHADER, 'attribute vec2 p;attribute vec2 u;uniform vec2 t;uniform vec2 o;varying vec2 v;void main(){v=u;vec2 q=(p-o)/t*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}'));
      gl.attachShader(pr, S(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}')); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('programa'); gl.useProgram(pr);
      uTam = gl.getUniformLocation(pr, 't'); uOrg = gl.getUniformLocation(pr, 'o');
      const uv = new Float32Array((NX + 1) * (NY + 1) * 2), ix = new Uint16Array(NX * NY * 6); let k = 0;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { uv[k++] = i / NX; uv[k++] = j / NY; } k = 0;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; ix.set([a, b, d, b, e, d], k); k += 6; }
      bUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); const aU = gl.getAttribLocation(pr, 'u'); gl.enableVertexAttribArray(aU); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 0, 0);
      bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      bPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bPos); const aP = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.clearColor(0, 0, 0, 0);
      c.addEventListener('webglcontextlost', () => { gl = null; mal = true; tex.clear(); });
    } catch (e) { gl = null; mal = true; }
    return !!gl;
  }

  function textura(id, e) {
    let h = tex.get(id); if (h && Math.abs(h.e - e) <= e * 0.04) { h.uso = ++reloj; return h; }
    const v = Trazos.VISTAS[id]; if (!v) return null; if (h) gl.deleteTexture(h.t);
    const [x0, y0, x1, y1] = v.caja, w = x1 - x0 + 2 * M, a = y1 - y0 + 2 * M; e = Math.min(e, 2040 / Math.max(w, a));
    const k = document.createElement('canvas'); k.width = Math.ceil(w * e); k.height = Math.ceil(a * e); const g = k.getContext('2d'); g.setTransform(e, 0, 0, e, (M - x0) * e, (M - y0) * e); Trazos.pinta(g, v, null);
    h = { e, x: x0 - M, y: y0 - M, w: k.width / e, h: k.height / e, pw: k.width, ph: k.height, t: gl.createTexture(), uso: ++reloj }; gl.bindTexture(gl.TEXTURE_2D, h.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
    for (const [q, z] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, z);
    const P = (h.p = new Float32Array((NX + 1) * (NY + 1) * 2)); let n = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { P[n++] = h.x + (h.w * i) / NX; P[n++] = h.y + (h.h * j) / NY; } h.o = new Float32Array(P.length);
    tex.set(id, h); while (tex.size > 7) { let v0 = null; for (const [i, q] of tex) if (!v0 || q.uso < v0[1].uso) v0 = [i, q]; gl.deleteTexture(v0[1].t); tex.delete(v0[0]); }
    return h;
  }

  // Devuelve { c, sx, sy, sw, sh, x, y, w, h }: hay que copiarlo al lienzo antes de pedir otra figura.
  function figura(id, e, fn) {
    if (!prepara()) return null; const h = textura(id, e); if (!h) return null;
    if (c.width < h.pw || c.height < h.ph) { c.width = Math.max(c.width, h.pw); c.height = Math.max(c.height, h.ph); }
    fn('', h.p, h.o); gl.viewport(0, 0, h.pw, h.ph); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, h.t); gl.bufferData(gl.ARRAY_BUFFER, h.o, gl.DYNAMIC_DRAW);
    gl.uniform2f(uTam, h.w, h.h); gl.uniform2f(uOrg, h.x, h.y); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0);
    return { c, sx: 0, sy: c.height - h.ph, sw: h.pw, sh: h.ph, x: h.x, y: h.y, w: h.w, h: h.h };
  }
  function vacia() { if (gl) for (const h of tex.values()) gl.deleteTexture(h.t); tex.clear(); if (c && gl) { c.width = c.height = 16; } }
  window.Malla = { figura, vacia, get activa() { return !!gl; } };
})();
