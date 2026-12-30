// Torneo entre amigos: de 3 a 16 personas, rondas cortas con reloj y emparejamientos entre quienes van igual. Sin pantalla.
(function (raiz) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, Reunion = nodo ? require('./reunion.js') : raiz.Reunion, ahora = () => Date.now(), MIN = [2, 3, 5], MAX = 16, MINIMO = 3, PAUSA = 12, AUSENTE = 45, PUNTOS = { v: 3, e: 1 };
  const rondas = (n) => (n <= 8 ? 3 : 4);
  // R: rondas; cada una, lista de { a: blancas, b: negras o -1 si descansa, r: '' | 'w' | 'b' | 'd' }.
  const escribe = (R) => R.map((x) => x.map((p) => `${p.a}.${p.b < 0 ? '' : p.b}.${p.r}`).join(',')).join('/');
  const lee = (s, n) => (s ? s.split('/').map((x) => x.split(',').map((p) => { const q = /^(\d{1,2})\.(\d{0,2})\.([wbd]?)$/.exec(p); return q && +q[1] < n && (q[2] === '' || +q[2] < n) ? { a: +q[1], b: q[2] === '' ? -1 : +q[2], r: q[3] } : null; }).filter(Boolean)) : []);
  // Clasificación: puntos, luego los puntos de los rivales y luego victorias.
  function tabla(n, R) {
    const F = Array.from({ length: n }, (_, i) => ({ i, p: 0, v: 0, e: 0, d: 0, riv: [], bl: 0, libre: 0 })); for (const x of R) for (const q of x) { const A = F[q.a]; if (q.b < 0) { A.p += PUNTOS.v; A.libre++; continue; } const B = F[q.b]; A.riv.push(q.b); B.riv.push(q.a); A.bl++; B.bl--; if (q.r === 'd') { A.p += PUNTOS.e; B.p += PUNTOS.e; A.e++; B.e++; } else if (q.r) { const [g, l] = q.r === 'w' ? [A, B] : [B, A]; g.p += PUNTOS.v; g.v++; l.d++; } }
    for (const f of F) f.bh = f.riv.reduce((s, r) => s + F[r].p, 0); return F.sort((x, y) => y.p - x.p || y.bh - x.bh || y.v - x.v || x.i - y.i);
  }
  // Empareja a los que siguen: vecinos en la tabla que aún no se hayan enfrentado. `van` son los índices que juegan.
  function empareja(n, R, van) {
    let T = tabla(n, R).filter((f) => van.includes(f.i)); const S = []; if (T.length % 2) { const d = T.slice().reverse().sort((x, y) => x.libre - y.libre)[0]; T = T.filter((f) => f !== d); S.push({ a: d.i, b: -1, r: '' }); }
    let pasos = 0; const busca = (L, repite) => { if (!L.length) return []; if (++pasos > 20000) return null; const [x, ...Q] = L; for (let k = 0; k < Q.length; k++) { if (!repite && x.riv.includes(Q[k].i)) continue; const r = busca(Q.filter((_, i) => i !== k), repite); if (r) return [[x, Q[k]], ...r]; } return null; };
    const P = busca(T, false) || ((pasos = 0), busca(T, true)) || []; return [...P.map(([x, y]) => (x.bl > y.bl || (x.bl === y.bl && (x.i + R.length) % 2) ? { a: y.i, b: x.i, r: '' } : { a: x.i, b: y.i, r: '' })), ...S];
  }

  // Z: st 0 sala · 1 ronda · 2 pausa · 3 final, J "llave:apodo:cara,...", R emparejamientos, nr rondas, tm minutos, c0 cuánto falta de pausa al publicarla
  // Cada cual cuenta su resultado en r: "ronda:w|b|d" (quién ganó, por color).
  class Torneo extends Reunion {
    constructor(o) { super(Object.assign({}, o, { sala: 'torneo-' + o.codigo.toLowerCase() })); this.mio = { r: '', c: /^[wb][PNBRQK]$/.test(o.cara || '') ? o.cara : 'wK' }; this.desde = ahora(); this.primero = new Map(); if (this.crea && !this.Z) this.Z = { st: 0, J: '', R: '', nr: 0, tm: MIN.includes(o.min) ? o.min : 3 }; else if (this.Z) { const Z = this.Z; this.Z = null; this.adopta(Z); } }
    copia() { return Object.assign(super.copia(), { r: this.mio.r }); }
    get st() { return this.Z ? this.Z.st : 0; } get J() { return this.Z && this.Z.J ? this.Z.J.split(',').map((x) => { const [k, n, c] = x.split(':'); return { k, n, c }; }) : []; } get R() { return this.Z ? lee(this.Z.R, this.J.length) : []; }
    get yo() { return this.J.findIndex((x) => x.k === this.k); } get ronda() { return this.R.length; } get tabla() { return tabla(this.J.length, this.R); }
    // Mi partida de esta ronda: { n: mesa, color, rival, r } o null.
    get mia() { const R = this.R, x = R[R.length - 1], yo = this.yo; if (!x || yo < 0) return null; const n = x.findIndex((p) => p.a === yo || p.b === yo); return n < 0 ? null : { n, ronda: R.length, color: x[n].a === yo ? 'w' : 'b', rival: x[n].a === yo ? x[n].b : x[n].a, r: x[n].r }; }
    mesa(m) { return `${this.codigo}-${m.ronda}-${m.n}`; }
    get dicho() { const m = this.mia; return !!m && this.mio.r.startsWith(m.ronda + ':'); }
    cuenta(ronda, r) { this.mio.r = `${ronda}:${r}`; if (this.manda) this.atiende(); this.pon(); this.avisa(); }
    adopta(p) {
      const s = (v, r) => (typeof v === 'string' && r.test(v) ? v : ''), n = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : a), antes = this.Z; this.Z = { st: n(p.st, 0, 3), J: s(p.J, /^[A-Z2-9]{10}:[\d.]{0,11}:[wb][PNBRQK](,[A-Z2-9]{10}:[\d.]{0,11}:[wb][PNBRQK]){0,15}$/), R: s(p.R, /^[\d.wbd,/]{0,900}$/), nr: n(p.nr, 0, 6), tm: MIN.includes(p.tm) ? p.tm : 3 };
      if (!antes || antes.st !== this.Z.st || antes.R.split('/').length !== this.Z.R.split('/').length) this.desde = ahora();
    }
    relevo() { this.desde = ahora(); this.primero.clear(); }
    empieza() { if (!this.manda || this.st || this.J.length < MINIMO) return false; this.Z.nr = Math.min(rondas(this.J.length), this.J.length - (this.J.length % 2 ? 0 : 1)); this.otra(); return true; }
    otra() { const J = this.J, R = this.R, van = J.map((_, i) => i).filter((i) => !R.length || this.fuera(J[i].k) < AUSENTE); R.push(empareja(J.length, R, van.length > 1 ? van : J.map((_, i) => i))); this.Z.R = escribe(R); this.Z.st = 1; this.desde = ahora(); this.primero.clear(); this.pon(); this.avisa(); }
    atiende() {
      const Z = this.Z; if (!Z) return;
      if (Z.st === 0) { const L = this.J.filter((x) => this.fuera(x.k) < 8), S = new Set(L.map((x) => x.k)); for (const x of this.gente) if (!S.has(x.k) && L.length < MAX) { const c = x.yo ? this.mio.c : x.p.c; L.push({ k: x.k, n: /^[\d.]{0,11}$/.test(x.n) ? x.n : '', c: /^[wb][PNBRQK]$/.test(c) ? c : 'wK' }); } const J = L.map((x) => `${x.k}:${x.n}:${x.c}`).join(','); if (J !== Z.J) { Z.J = J; this.pon(); this.avisa(); } return; }
      if (Z.st !== 1) return; const J = this.J, R = this.R, n = R.length, x = R[n - 1], s = (ahora() - this.desde) / 1000; let cambia = false; const dice = (i) => { const g = this.quien(J[i].k), q = g && /^(\d):([wbd])$/.exec((g.yo ? this.mio.r : g.p.r) || ''); return q && +q[1] === n ? q[2] : ''; };
      x.forEach((p, i) => {
        if (p.r || p.b < 0) return; const a = dice(p.a), b = dice(p.b); if (a && b) p.r = a === b ? a : 'd'; else if (a || b) { if (!this.primero.has(i)) this.primero.set(i, ahora()); if (ahora() - this.primero.get(i) > 9000) p.r = a || b; } else { const fa = this.fuera(J[p.a].k) > AUSENTE, fb = this.fuera(J[p.b].k) > AUSENTE; if (fa || fb) p.r = fa && fb ? 'd' : fa ? 'b' : 'w'; else if (s > Z.tm * 120 + 210) p.r = 'd'; } if (p.r) cambia = true;
      });
      if (cambia) Z.R = escribe(R); if (x.every((p) => p.r || p.b < 0)) { Z.st = n >= Z.nr ? 3 : 2; this.desde = ahora(); cambia = true; } if (cambia) { this.pon(); this.avisa(); }
    }
    get pausa() { return Math.max(0, Math.ceil(PAUSA - (ahora() - this.desde) / 1000)); }
    tic() { const n = ahora(); if (this.st === 2 && n - this.desde > PAUSA * 1000) this.otra(); else if (!this.ultimo || n - this.ultimo > 1000) { this.ultimo = n; this.atiende(); } }
  }
  Object.assign(Torneo, { tabla, empareja, rondas, lee, escribe, MIN, MAX, MINIMO }); if (nodo) module.exports = Torneo; else raiz.Torneo = Torneo;
})(typeof window !== 'undefined' ? window : globalThis);
