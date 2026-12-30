// Voces de los personajes: gritos de ataque y de dolor sintetizados por formantes (no hay grabaciones de nadie).
// Una fuente glotal con caída de tono y soplo pasa por tres resonancias que se mueven de una vocal a otra.
(function (raiz) {
  'use strict';
  const { sin, PI, min, max, exp, abs, tanh } = Math, FM = 22050;
  const VOCAL = { a: [800, 1200, 2600], e: [480, 1900, 2600], i: [300, 2300, 3000], o: [480, 850, 2500], u: [330, 750, 2400] };
  // f0: tono base (Hz) · k: tamaño de la voz (1 = adulto grave, más alto = más aguda) · a: vocales del ataque · h: del golpe recibido · s: soplo · r: aspereza
  const VOZ = {
    P: { f0: 215, k: 1.12, a: 'ia', h: 'ue', da: 0.4, dh: 0.34, s: 0.14, r: 0.25 },
    N: { f0: 250, k: 1.18, a: 'ea', h: 'ao', da: 0.46, dh: 0.4, s: 0.14, r: 0.2 },
    B: { f0: 150, k: 1.02, a: 'oa', h: 'uo', da: 0.52, dh: 0.44, s: 0.22, r: 0.2 },
    R: { f0: 98, k: 0.9, a: 'oa', h: 'ou', da: 0.55, dh: 0.5, s: 0.16, r: 0.6 },
    Q: { f0: 290, k: 1.22, a: 'ae', h: 'ai', da: 0.42, dh: 0.4, s: 0.18, r: 0.15 },
    K: { f0: 118, k: 0.95, a: 'ea', h: 'oa', da: 0.62, dh: 0.55, s: 0.14, r: 0.45 },
  };
  function azar(s) { let x = (s | 0) || 7; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 2147483648 - 1; }; }
  function normaliza(o, pico) { let m = 0; for (const v of o) m = max(m, abs(v)); for (let i = 0; i < o.length; i++) o[i] *= pico / (m || 1); return o; }

  // tono(z): multiplicador de f0 en la fase z (0..1). Devuelve muestras mono a FM Hz.
  function grita(o) {
    const n = Math.round(o.dur * FM), y = new Float32Array(n), R = azar(o.sem), A = VOCAL[o.v[0]], B = VOCAL[o.v[1]], E = [[0, 0], [0, 0], [0, 0]], G = [1, 0.62, 0.3]; let fase = 0, bajo = 0, prev = 0, vib = 0;
    for (let i = 0; i < n; i++) {
      const z = i / n, t = i / FM, w = min(1, max(0, (z - 0.12) / 0.45)), m = w * w * (3 - 2 * w); vib += (R() - vib) * 0.012;
      const f = o.f0 * o.tono(z) * (1 + 0.03 * vib * 8 + 0.012 * sin(2 * PI * 6 * t)); fase += f / FM; const p = fase % 1, sub = 1 - o.r * 0.55 * (Math.floor(fase) & 1);
      let g = (p < 0.62 ? sin(PI * p / 0.62) ** 2 : -0.55 * exp(-(p - 0.62) * 16)) * sub; const soplo = R(); bajo += (soplo - bajo) * 0.5; g += o.s * (soplo - bajo * 0.4) * (0.6 + 0.7 * exp(-t * 28));
      const x = g - 0.86 * prev; prev = g; let s = 0;
      for (let k = 0; k < 3; k++) { const F = (A[k] + (B[k] - A[k]) * m) * o.k, bw = (70 + 40 * k) * (1 + o.r), r = exp(-PI * bw / FM), c = 2 * r * Math.cos(2 * PI * min(F, FM * 0.45) / FM), q = E[k], v = x * (1 - r) * 3 + c * q[0] - r * r * q[1]; q[1] = q[0]; q[0] = v; s += v * G[k]; }
      const env = min(1, t / 0.018) * (z < 0.45 ? 1 : exp(-(z - 0.45) * 4.2)) * min(1, (n - i) / (0.03 * FM)); y[i] = tanh(s * (1.4 + o.r * 1.5)) * env;
    }
    return normaliza(y, 0.9);
  }
  // Relincho: tono alto que baja a sacudidas.
  function relincho() { const o = { dur: 0.95, v: 'ie', f0: 620, k: 1.05, s: 0.3, r: 0.35, sem: 99, tono: (z) => (z < 0.12 ? 0.75 + 2.4 * z : 1.05 - 0.55 * z) * (1 + 0.13 * sin(2 * PI * 13 * z * 0.95) * min(1, z * 5)) }; return grita(o); }

  function crea(b, t, dolor) {
    const V = VOZ[t], negro = b === 'b'; return grita({ dur: dolor ? V.dh : V.da, v: dolor ? V.h : V.a, f0: V.f0 * (negro ? 0.88 : 1), k: V.k * (negro ? 0.95 : 1), s: V.s * (dolor ? 1.5 : 1), r: min(0.8, V.r + (negro ? 0.12 : 0)), sem: t.charCodeAt(0) * 31 + (negro ? 7 : 0) + (dolor ? 3 : 0), tono: dolor ? (z) => 1.35 - 0.62 * z : (z) => 0.92 + 0.55 * sin(PI * min(1, z * 1.25)) - 0.22 * z });
  }
  const nombre = (b, t, dolor) => 'v' + b + t + (dolor ? 'h' : 'a');
  // Las prepara de una en una para no congelar la página.
  let hecho = false;
  async function prepara() {
    if (hecho || !raiz.Sonido) return; hecho = true; const L = []; for (const b of 'wb') for (const t of 'PNBRQK') for (const d of [0, 1]) L.push([nombre(b, t, d), () => crea(b, t, d)]); L.push(['relincho', relincho]);
    for (const [n, f] of L) { raiz.Sonido.registra(n, f(), FM, n === 'relincho' ? 0.3 : n.endsWith('h') ? 0.36 : 0.42, 0.06); await new Promise((r) => setTimeout(r, 16)); }
  }
  const API = { crea, relincho, nombre, prepara, FM }; if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Voces = API;
})(typeof window !== 'undefined' ? window : globalThis);
