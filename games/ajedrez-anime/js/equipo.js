// Pantallas del 2 contra 2 y del torneo. Las reglas y la red están en dobles.js y torneo.js.
(function () {
  'use strict';
  const { A, DE, LETRA } = Ajedrez, TIPOS = ' PNBRQ';
  // K: { $, T, aj, M, tab, guarda, clic, abreD, pregunta, noticia, globo, comparte, icono, emblema, seg, nueva, juega, acaba, mueveYo, alMenu, mide, P(), ocupado(), pantalla(), pintaHud, reconstruye(ucis), piensa(q), mia(), apodo(), entraMesa(o), cierraFin() }
  window.Equipo = function (K) {
    const { $, T, aj, M, tab } = K, el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x != null) d.textContent = x; if (t === 'button') d.type = 'button'; return d; }, boton = (c, t, f) => { const b = el('button', 'losa ' + c, t); b.onclick = () => { K.clic(); f(b); }; return b; };
    const nom = (n) => Apodos.texto(n || '', aj.idioma) || T('jugador'), mmss = (s) => { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, reciente = (x) => (x && Date.now() - x.hora < 36e5 ? x : null);
    const cierraD = (id) => { if ($(id).open) $(id).close(); };

    // Entradas en marcha: si se cierra la ventana o empieza otra partida, la que llegue tarde se descarta.
    let enD = null, enT = null; const dejaEntrar = () => { enD = enT = null; };

    // ---- 2 contra 2 ----
    let D = null, pod = null, firma = '', visto = {}, pide = 0;
    const { pareja, equipo, mitadDe } = Dobles;
    // Medio tablero: columnas de cada mitad, a quién le toca y qué piezas puedo tocar.
    const COLS = ['a–d', 'e–h'], mitadS = (s) => (s === 2 || s === 3 ? 1 : 0), meToca = () => !D.md || D.t.turno(0) === D.yo, deja = (c) => !D || !D.md || mitadDe(c) === D.t.mitad;
    function franja() { const P = K.P(); if (!D || !D.md || !P || P.fin || D.st !== 1) return null; const s = D.t.turno(0); return { m: D.t.mitad, mia: s === D.yo, equipo: equipo(s) === equipo(D.yo) }; }
    const frase = (i) => T((D && D.md ? 'mdFr' : 'dbFr') + i), sitioDe = (b) => (D.md ? D.t.proximo(b) : (D.yo & 2) + (b === 'b' ? 1 : 0));
    const nombreS = (s) => { const k = D.S[s]; if (!k) return T('dbLibre'); if (k === '*') return T('dbMaquina', s + 1); const g = D.quien(k); if (g) D.nombres[k] = g.n; return nom(D.nombres[k]) + (D.maquina(s) && D.st ? ' · ' + T('dbCubre') : ''); };
    function sal() { pod = null; if (!D) return; const d = D; D = null; if (d.sala && d.st === 1) M.dobles = Object.assign({ hora: Date.now() }, d.copia()); else M.dobles = null; d.cierra(); K.guarda(); }
    async function abreDobles(o) {
      sal(); $('dbError').textContent = o.codigo ? T('conectando') : ''; const d = new Dobles(Object.assign({ nombre: aj.apodo, sk: K.mia() || '', piensa: K.piensa, min: aj.dbMin, nivel: aj.dbNiv, md: aj.dbMd }, o)); d.nombres = {}; enD = d; let ok = false; try { ok = await d.abre(); } catch (e) { console.error(e); } if (enD !== d) { d.cierra(); return null; } enD = null; if (!ok) { $('dbError').textContent = T('sinMesa'); return false; }
      $('dbError').textContent = ''; D = d; firma = ''; visto = {}; d.alCambio = cambia; if (!o.codigo) d.empieza(); cambia(); return true;
    }
    function cambia() {
      if (!D) return; const P = K.P(), me = D.yo; if (D.sala && D.st === 1 && me >= 0 && Date.now() - (M.dobles ? M.dobles.hora : 0) > 4000) { M.dobles = Object.assign({ hora: Date.now() }, D.copia()); K.guarda(); }
      if (D.st === 0) { sala(); return; } if (me < 0) { sala(); return; }
      if (D.st === 1 && (!P || P.dob !== D || P.dobG !== D.Z.g)) { entra(); return; } if (P && P.dob === D) { oye(); sigue(); pintaMini(); pintaBolsa(); fin(); }
    }
    function entra() { cierraD('dDobles'); K.cierraFin(); pod = null; const s = D.yo, t = s >> 1; K.nueva({ modo: 'dobles', dob: D, dobG: D.Z.g, color: D.color(s), ucis: D.t.U[t].slice(), reloj: { w: D.resta(sitioDe('w')), b: D.resta(sitioDe('b')) } }); const c = D.S[pareja(s)]; K.noticia(T('dbCon', nombreS(pareja(s))), D.md ? T('mdTuMitad', COLS[mitadS(s)]) : T(c === '*' ? 'dbConM' : 'dbConN')); pintaMini(); pintaBolsa(); }
    // La reserva de mi tablero, descontando la pieza que acabo de soltar y aún no ha confirmado quien manda.
    function cuadra(P) { if (D.md) return; const t = D.yo >> 1, B = D.t.j[t].bolsa; P.juego.bolsa = { w: B.w.slice(), b: B.b.slice() }; const a = D.adelanto; if (a && a.u[1] === '@') P.juego.bolsa[P.color][LETRA.indexOf(a.u[0])]--; }
    // Una pieza soltada por otro vale aunque aquí aún no conste en su reserva: ya la comprobó quien manda.
    function lee(j, u) { if (u[1] === '@' && j.bolsa) { const B = j.bolsa[j.t > 0 ? 'w' : 'b'], k = LETRA.indexOf(u[0]); B[k] = Math.max(1, B[k]); } return j.deUci(u); }
    function sigue() {
      const P = K.P(); if (!D || !P || P.dob !== D || P.fin || K.ocupado() || D.yo < 0) return; const U = D.t.U[D.yo >> 1], n = P.ucis.length, resto = D.adelanto ? 1 : 0;
      if (n > U.length + resto || !P.ucis.every((u, i) => i >= U.length || u === U[i])) { K.reconstruye(U); cuadra(P); marca(); return; }
      if (U.length > n) { if (U.length > n + 3) { K.reconstruye(U); cuadra(P); marca(); return; } const m = lee(P.juego, U[n]); if (m) { K.juega(m, { remota: true }); return; } K.reconstruye(U); }
      cuadra(P); const f = D.fin; if (f) { suelta(); K.acaba(f.eq === 2 ? { tipo: f.tipo } : { tipo: f.tipo, gana: f.eq === equipo(D.yo) ? P.color : P.color === 'w' ? 'b' : 'w', quien: f.s }); return; } marca(); if (pod) objetivos(); pintaBolsa();
    }
    function marca() { tab.mitad = franja(); K.pintaHud(); }
    const atasco = () => { const P = K.P(); return !D.md && K.mueveYo() && !P.juego.legales().length && !P.juego.sueltas().length; };
    function estado() { const P = K.P(), t = (P.juego.t > 0 ? 'w' : 'b') === P.color; if (P.fin && !P.fin.gana) return T(P.fin.tipo); if (P.fin) return T(P.fin.gana === P.color ? 'dbGanais' : 'dbPierden', T(P.fin.tipo === 'mate' ? 'dbMate' : 'dbTiempo')); if (D && !D.enlace) return T('sinEnlace'); if (D && D.md && t) { const s = D.t.turno(0), cubre = D.t.mitad !== D.t.tocaba; return s === D.yo ? T(cubre ? 'mdCubres' : 'mdTuTurno', COLS[mitadS(s)]) : T(cubre ? 'mdTeCubre' : 'turnoRival', nombreS(s)); } return t ? T(atasco() ? 'dbAtasco' : 'tuTurno') : T('turnoRival', nombre(P.color === 'w' ? 'b' : 'w')); }
    const nombre = (b) => { if (!D || D.yo < 0) return ''; const s = sitioDe(b); return s === D.yo ? nom(aj.apodo) : nombreS(s); };
    const reserva = (b) => { const P = K.P(), B = P && P.juego.bolsa, L = []; if (B) for (let k = 5; k; k--) for (let i = 0; i < B[b][k]; i++) L.push(TIPOS[k]); return L; };

    // Mi reserva: tocar una pieza la prepara para soltarla; tocar un hueco se la pide al compañero.
    function suelta() { if (!pod) return; pod = null; tab.destinos = []; tab.sel = -1; pintaBolsa(); }
    function objetivos() { const P = K.P(); tab.sel = -1; tab.destinos = P.juego.sueltas(pod.k).map((m) => ({ a: A(m), poder: true })); return tab.destinos.length; }
    function elige(k) {
      const P = K.P(); K.clic(); if (P.juego.bolsa[P.color][k] > 0) { if (!K.mueveYo()) return; if (pod && pod.k === k) { suelta(); return; } pod = { k }; if (!objetivos()) { pod = null; K.globo(T('dbNoCabe'), null, T(TIPOS[k])); } else K.globo(T('dbSuelta'), null, T(TIPOS[k])); pintaBolsa(); return; } habla(k - 1);
    }
    function tocaPoder(x, y, c) { if (c == null) c = tab.casillaEn(x, y); const { k } = pod, P = K.P(), m = P.juego.sueltas(k).find((z) => A(z) === c); suelta(); K.globo(''); if (m) K.juega(m); }
    function pintaBolsa() {
      const P = K.P(), d = $('bolsa'), si = !!(P && P.modo === 'dobles'), md = si && D && D.md; $('juego').classList.toggle('doble', si); $('juego').classList.toggle('medio', !!md); d.hidden = !si; $('mini').hidden = !si || !!md; if (!si) return; if (md) { pintaCuatro(d); return; } if (!P.juego.bolsa) return; const B = P.juego.bolsa[P.color], h = K.mueveYo(), f = B.join() + (pod ? pod.k : 0) + h + pide + P.color + aj.idioma + !!P.fin; if (d.dataset.f === f && d.children.length) return; d.dataset.f = f;
      d.replaceChildren(...[1, 2, 3, 4, 5].map((k) => { const b = el('button'), n = B[k]; b.append(K.emblema(TIPOS[k], n ? '#ffe9b0' : '#8f8abf', 88), el('b', '', n ? '×' + n : T('dbPide'))); b.classList.toggle('vacio', !n); b.classList.toggle('pedido', !n && pide === k); b.disabled = !!P.fin || (n > 0 && !h); b.ariaPressed = String(!!pod && pod.k === k); b.ariaLabel = n ? T('dbTienes', n, T(TIPOS[k])) : T('dbFr' + (k - 1)); b.title = b.ariaLabel; b.onclick = () => elige(k); return b; }));
    }
    // Medio tablero: los cuatro jugadores con su mitad y su reloj.
    function pintaCuatro(d) {
      if (D.yo < 0) return; const L = [D.yo, pareja(D.yo), 1 - (D.yo & 1) + (D.yo & 2), 0]; L[3] = pareja(L[2]); const tu = D.st === 1 ? D.t.turno(0) : -1, f = 'md' + L.map((s) => Math.ceil(D.resta(s))).join() + tu + aj.idioma + D.Z.S; if (d.dataset.f === f && d.children.length === 4) return; d.dataset.f = f;
      d.replaceChildren(...L.map((s, i) => { const q = el('div', 'cuarto' + (i > 1 ? ' riv' : '') + (s === tu ? ' toca' : '')), m = el('i', mitadS(s) !== (D.color(D.yo) === 'b' ? 1 : 0) ? 'dcha' : 'izda'); m.ariaHidden = 'true'; q.append(m, el('span', '', T(i ? i > 1 ? 'dbRival' : 'dbAmigo' : 'mdTu')), el('b', '', mmss(D.resta(s))), el('small', '', i ? nombreS(s) : T('mdMitad', COLS[mitadS(s)]))); q.title = `${nombreS(s)} · ${COLS[mitadS(s)]}`; return q; }));
    }
    // Tablero del compañero, visto desde su lado, con los dos relojes.
    let segs = '';
    function pintaMini() {
      const c = $('mini'), P = K.P(); if (!D || D.yo < 0 || !P || P.dob !== D || c.hidden) return; const an = Math.round((c.clientWidth || 112) * 2), al = Math.round((c.clientHeight || 112) * 2); if (c.width !== an || c.height !== al) { c.width = an; c.height = al; }
      const g = c.getContext('2d'), t = 1 - (D.yo >> 1), j = D.t.j[t], s = pareja(D.yo), abajo = s & 1 ? 'b' : 'w', fr = Math.max(26, al * 0.115), L = Math.min(an, al - fr * 2), x0 = (an - L) / 2, y0 = (al - L) / 2, e = L / 8, U = D.t.U[t], u = U[U.length - 1], ult = u ? (u[1] === '@' ? [u.slice(2)] : [u.slice(0, 2), u.slice(2, 4)]).map(Ajedrez.casilla) : [];
      g.fillStyle = '#13122e'; g.fillRect(0, 0, an, al); for (let q = 0; q < 128; q++) { if (q & 136) continue; let f = q & 7, r = q >> 4; if (abajo === 'b') { f = 7 - f; r = 7 - r; } const x = x0 + f * e, y = y0 + r * e, v = j.b[q]; g.fillStyle = ult.includes(q) ? '#e6b64c' : ((q >> 4) + q) & 1 ? '#5d6fae' : '#dfe4f5'; g.fillRect(x, y, e + 0.5, e + 0.5); if (v) { const n = v < 0; g.beginPath(); g.arc(x + e / 2, y + e / 2, e * 0.46, 0, 7); g.fillStyle = n ? '#2a1354' : '#fff'; g.fill(); g.lineWidth = e * 0.06; g.strokeStyle = n ? '#fff' : '#2a1354'; g.stroke(); Emblemas.icono(g, ' PNBRQK'[Math.abs(v)], x + e / 2, y + e / 2, e * 0.72, n ? '#fff' : '#2a1354'); } }
      g.font = `900 ${fr * 0.78}px "Zen Kaku Gothic New",sans-serif`; g.textBaseline = 'middle'; const tu = D.t.turno(t); for (const [q, y] of [[t * 2 + (abajo === 'w' ? 1 : 0), y0 - fr / 2], [s, y0 + L + fr / 2]]) { g.fillStyle = D.st === 1 && tu === q ? '#ffd34d' : '#c9c4ea'; g.textAlign = 'left'; g.fillText(q === s ? T('dbAmigo') : T('dbRival'), x0 + 2, y); g.textAlign = 'right'; g.fillText(mmss(D.resta(q)), x0 + L - 2, y); }
      c.ariaLabel = T('dbMini', nombreS(s));
    }
    // Una vez por cuadro: relojes. Los del tablero propio los pinta el marcador.
    function tic(P) { if (!D || P.dob !== D || D.yo < 0) return false; tab.mitad = franja(); const t = D.yo >> 1; P.reloj.w = D.resta(sitioDe('w')); P.reloj.b = D.resta(sitioDe('b')); const s = [0, 1, 2, 3].map((q) => Math.ceil(D.resta(q))), f = s.join(); if (f === segs) return false; segs = f; if (D.md) pintaCuatro($('bolsa')); else pintaMini(); if (s[D.yo] <= 10 && s[D.yo] > 0 && !P.fin && D.t.turno(t) === D.yo) Sonido.toca('tik', { v: 0.6 }); return true; }
    // Frases del compañero (y las piezas que pide, que se quedan marcadas en su dibujo).
    function oye() { const c = D.quien(D.S[pareja(D.yo)]); if (!c) return; const d = D.dice(c.p); if (!d || visto[c.k] === d.n) return; const antes = visto[c.k]; visto[c.k] = d.n; if (antes == null && d.n > 1) return; if (aj.reac) { K.globo('«' + frase(d.i) + '»', null, nom(c.n)); Sonido.toca('simple9', { v: 0.5 }); } }
    let dicho = 0; function habla(i) { if (!D || D.yo < 0) return; if (Date.now() - dicho < 1500) return; dicho = Date.now(); if (i < 5 && !D.md) pide = i + 1; D.di(i); K.globo('«' + frase(i) + '»', null, T('tu')); pintaBolsa(); }
    async function frases() { const q = $('dFrases').querySelector('.frases'); q.replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const b = el('button', 'losa', frase(i)); b.type = 'submit'; b.value = String(i); return b; })); const i = await K.abreD('dFrases'); if (/^[0-7]$/.test(i)) habla(+i); }
    // Botones del final: la siguiente la empieza quien manda.
    function fin() { const b = $('fRevancha'), P = K.P(); if (!P || P.dob !== D || !P.fin) return; const j = D.jefe(); b.disabled = !D.manda; b.textContent = D.manda ? T('dbOtra') : T('dbEsperaA', j ? nom(j.p.n) : T('jugador')); }
    const otra = () => { if (D && D.manda) D.empieza(); };

    // Sala: los cuatro sitios por equipos.
    function sala() {
      const d = $('dDobles'); if (!D || !D.sala) return; const S = D.S, me = D.yo, f = [D.Z.S, D.gente.map((x) => x.k + x.n).join(), D.manda, D.st, D.enlace, aj.idioma].join('|'); if (!d.open) { K.abreD('dDobles').then(() => { if (D && D.st === 0) { sal(); } portada(); }); } if (f === firma) return; firma = f;
      const mesa = el('div', 'equipos'); for (const [e, L] of [[0, [0, 3]], [1, [1, 2]]]) { const q = el('section', 'eq' + e); q.append(el('h3', '', T(me >= 0 && equipo(me) === e ? 'dbTuEq' : 'dbOtroEq'))); for (const s of L) { const k = S[s], b = el('button', 'sitio' + (s === me ? ' mio' : k ? '' : ' libre')), c = Vinetas.medallon(D.color(s), 'K') || K.emblema('K', '#13122e', 96); b.append(c, el('b', '', nombreS(s)), el('small', '', D.md ? T('mdMitad', COLS[mitadS(s)]) : T(s >> 1 ? 'dbTabB' : 'dbTabA'))); b.disabled = !!k || me < 0; b.onclick = () => { K.clic(); D.sienta(s); }; q.append(b); } mesa.append(q); }
      const lleno = me < 0 && S.every((k) => k), L = [el('strong', 'codigo', D.codigo), boton('oro', T('invita'), (b) => K.comparte(T('dbInvitaT'), '?duo=' + D.codigo, b, 'invita')), mesa, el('p', 'nota', T(lleno || D.st ? 'dbLleno' : D.manda ? 'dbRellena' : 'dbEsperaJ'))]; if (D.manda) L.push(boton('rojo ancha', T('dbEmpieza'), () => D.empieza())); if (window.claude) L.splice(1, 1); $('dbCuerpo').replaceChildren(...L);
    }
    function portada() {
      firma = ''; const c = $('dbCuerpo'), op = (id, L, k, d) => { const q = el('div', 'opciones'); q.id = id; q.role = 'group'; q.append(...L.map(([v, t]) => { const b = el('button', '', t); b.ariaPressed = String(aj[k] === v); b.onclick = () => { aj[k] = v; K.guarda(); K.clic(); for (const x of q.children) x.ariaPressed = String(x === b); }; return b; })); const s = el('fieldset'); s.append(el('legend', '', d), q); return s; };
      const f = el('form', 'pide'), l = el('label', 'campo'), i = el('input'); i.maxLength = 4; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; i.className = 'cod4'; l.append(el('span', '', T('codigo')), i); const b = el('button', 'losa', T('entrar')); b.type = 'submit'; f.append(l, b); f.onsubmit = (e) => { e.preventDefault(); const q = Red.codigo(i.value); if (!q) { $('dbError').textContent = T('codigoMal'); return; } abreDobles({ codigo: q }); };
      const mdo = op('dbMd', [[0, T('mdDos')], [1, T('mdMedio')]], 'dbMd', T('mdTablero')); mdo.addEventListener('click', () => { if (+c.dataset.md !== aj.dbMd) portada(); }); c.dataset.md = aj.dbMd;
      c.replaceChildren(aj.dbMd ? dibujoMedio() : dibujo(), mdo, el('p', '', T(aj.dbMd ? 'mdQue' : 'dbQue')), op('dbMin', Dobles.MIN.map((n) => [n, T('min', n)]), 'dbMin', T('reloj')), op('dbNiv', [0, 1, 2].map((n) => [n, T('dbN' + n)]), 'dbNiv', T('dbNivel')), boton('rojo ancha', T('dbYa'), () => { cierraD('dDobles'); abreDobles({}); }), ...(Red.posible() ? [boton('oro ancha', T('dbAmigos'), () => abreDobles({ codigo: Red.nuevoCodigo(), crea: true })), f] : []));
    }
    // El truco en un dibujo: lo que captura uno salta al otro tablero.
    function dibujo() {
      const c = el('canvas', 'cruce'), g = c.getContext('2d'); c.width = 840; c.height = 250; c.ariaHidden = 'true'; const tb = (x, y, a) => { g.save(); g.translate(x, y); g.transform(1, 0, -0.18, 1, 0, 0); for (let i = 0; i < 16; i++) { g.fillStyle = ((i >> 2) + i) & 1 ? a : '#fff'; g.fillRect((i & 3) * 52, (i >> 2) * 46, 52, 46); } g.restore(); }; g.fillStyle = '#2a45b5'; g.fillRect(0, 0, 840, 250);
      tb(90, 34, '#8fa2ea'); tb(580, 34, '#e08a93'); const f = (x, y, b, t, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = b ? '#2a1354' : '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = b ? '#fff' : '#2a1354'; g.stroke(); Emblemas.icono(g, t, x, y, r * 1.5, b ? '#fff' : '#2a1354'); };
      g.strokeStyle = '#ffd34d'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([2, 22]); g.beginPath(); g.moveTo(212, 100); g.quadraticCurveTo(420, -40, 628, 118); g.stroke(); g.setLineDash([]); f(160, 128, false, 'Q', 38); f(420, 44, true, 'N', 40); f(650, 150, true, 'N', 38); f(706, 78, false, 'K', 34); return c;
    }
    function dibujoMedio() {
      const c = el('canvas', 'cruce'), g = c.getContext('2d'); c.width = 840; c.height = 250; c.ariaHidden = 'true'; g.fillStyle = '#2a45b5'; g.fillRect(0, 0, 840, 250); g.save(); g.translate(236, 25); g.transform(1, 0, -0.18, 1, 0, 0);
      for (let i = 0; i < 32; i++) { const x = i & 7, y = i >> 3; g.fillStyle = (x + y) & 1 ? (x < 4 ? '#ffd34d' : '#7fd6ff') : '#fff'; g.fillRect(x * 52, y * 50, 52, 50); } g.fillStyle = '#13122e'; g.fillRect(205, -14, 7, 228); g.restore();
      const f = (x, y, b, t, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = b ? '#2a1354' : '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = b ? '#fff' : '#2a1354'; g.stroke(); Emblemas.icono(g, t, x, y, r * 1.5, b ? '#fff' : '#2a1354'); };
      g.strokeStyle = '#d61f2c'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([2, 22]); g.beginPath(); g.moveTo(330, 170); g.lineTo(520, 90); g.stroke(); g.setLineDash([]); f(300, 182, false, 'Q', 38); f(552, 78, false, 'Q', 38); f(286, 66, false, 'N', 32); f(590, 184, false, 'R', 32); return c;
    }
    async function abre(codigo) { if (codigo) { $('dbError').textContent = ''; portada(); K.abreD('dDobles').then(() => { enD = null; if (D && D.st === 0) sal(); portada(); }); await abreDobles({ codigo }); return; } $('dbError').textContent = ''; portada(); await K.abreD('dDobles').then(() => { enD = null; if (D && D.st === 0) sal(); }); }

    // ---- Torneo ----
    let To = null, fT = '', vistaR = 0;
    const MIO = { 1: '', 2: '', 3: '' };
    function salT() { if (!To) return; const t = To; To = null; M.torneo = null; t.cierra(); K.guarda(); }
    async function abreTorneo(o) {
      salT(); $('toError').textContent = T('conectando'); const t = new Torneo(Object.assign({ nombre: aj.apodo, cara: aj.cara, min: aj.toMin }, o)); if (o.r) t.mio.r = o.r; t.nombres = {}; enT = t; let ok = false; try { ok = await t.abre(); } catch (e) { console.error(e); } if (enT !== t) { t.cierra(); return null; } enT = null; if (!ok) { $('toError').textContent = T('sinMesa'); M.torneo = null; K.guarda(); return false; } $('toError').textContent = ''; To = t; fT = ''; vistaR = o.r ? +o.r[0] : 0; t.alCambio = cambiaT; clearInterval(abreTorneo.reloj); abreTorneo.reloj = setInterval(() => { if (To && To.st === 2) pintaT(); }, 1000); cambiaT(); return true;
    }
    const jugandoT = () => { const P = K.P(); return !!(P && P.torneo && P.mesa && !P.fin); };
    function cambiaT() {
      if (!To) return; M.torneo = Object.assign({ hora: Date.now() }, To.copia()); K.guarda(); const m = To.mia, P = K.P();
      if (To.st === 1 && m && m.rival >= 0 && !m.r && !To.dicho && vistaR !== m.ronda) { const enOtra = P && !P.fin && !P.torneo && K.pantalla() === 'juego'; if (enOtra) { if (vistaR !== -m.ronda) { vistaR = -m.ronda; K.noticia(T('toTuTurno'), T('toVuelve')); } } else { vistaR = m.ronda; vaMesa(); } } else if (P && P.torneo && P.fin && To.st === 3 && !$('fin').hidden) botonFin();
      pintaT();
    }
    function vaMesa() { const m = To && To.mia; if (!m || m.rival < 0) return; cierraD('dTorneo'); K.cierraFin(); const c = To.mesa(m), v = M.mesa && M.mesa.codigo === c ? M.mesa : null; Sonido.toca('gong', { v: 0.7 }); K.entraMesa(Object.assign({}, v || { codigo: c, s: m.color === 'w' ? 0 : 1, c: 'w', min: To.Z.tm }, { k: To.k, e: To.e, torneo: m.ronda })); }
    // La partida acabó: se cuenta el resultado a quien organiza.
    function resultado(P, f) { if (!To || To.ronda !== P.torneo) return; To.cuenta(P.torneo, f.gana || 'd'); }
    function botonFin() { const b = $('fRevancha'); b.disabled = false; b.textContent = T('toVolver'); }
    const muestraT = () => { if (!To) return; fT = ''; pintaT(); if (!$('dTorneo').open) K.abreD('dTorneo').then(cierreT); };
    async function cierreT() { enT = null; if (!To || jugandoT()) return; if (To.st === 0 || To.st === 3) { salT(); K.alCerrar(); } else K.alCerrar(); }
    function filaT(f, i, mov) { const J = To.J[f.i], li = el('li', f.i === To.yo ? 'yo' : ''), c = Vinetas.medallon(J.c[0], J.c[1]) || K.emblema(J.c[1], '#13122e', 96); c.ariaHidden = 'true'; const b = el('b', '', nom(J.n)); if (To.st && To.fuera(J.k) > 20) b.append(el('small', '', T('toFuera'))); li.append(el('i', '', mov ? i + 1 : ''), c, b, el('span', '', mov ? T('toPts', f.p) : '')); return li; }
    function pintaT() {
      const c = $('toCuerpo'); if (!To) { portadaT(); return; } const st = To.st, m = To.mia, p = st === 2 ? To.pausa : 0, f = [st, To.Z.J, To.Z.R, To.manda, To.dicho, p, aj.idioma, jugandoT(), To.J.map((x) => (To.fuera(x.k) > 20 ? 1 : 0)).join('')].join('|'); if (f === fT) return; fT = f; if (!$('dTorneo').open && K.pantalla() !== 'inicio') return;
      const L = []; if (st === 0) {
        const n = To.J.length; L.push(el('strong', 'codigo', To.codigo)); if (!window.claude) L.push(boton('oro', T('invita'), (b) => K.comparte(T('toInvitaT'), '?torneo=' + To.codigo, b, 'invita'))); L.push(el('p', 'fuerte', T('toHay', n, Torneo.MAX))); const ul = el('ul', 'tabla'); ul.append(...To.J.map((_, i) => filaT({ i, p: 0 }, i, false))); L.push(ul);
        L.push(el('p', 'nota', n < Torneo.MINIMO ? T('toFaltan', Torneo.MINIMO - n) : To.manda ? T('toListo', Math.min(Torneo.rondas(n), n - (n % 2 ? 0 : 1)), To.Z.tm) : T('toEsperaJ'))); if (To.manda) { const b = boton('rojo ancha', T('toEmpieza'), () => To.empieza()); b.disabled = n < Torneo.MINIMO; L.push(b); }
      } else {
        const F = To.tabla; if (st === 3) L.push(podio(F)); else { const q = el('div', 'cab'); q.append(el('h3', '', T('toRonda', To.ronda, To.Z.nr)), el('span', '', st === 2 ? T('toPausa', p) : '')); L.push(q); if (st === 1 && m) { L.push(el('p', 'fuerte', m.rival < 0 ? T('toDescansa') : m.r || To.dicho ? T('toEsperaR') : T('toContra', nom(To.J[m.rival].n)))); if (m.rival >= 0 && !m.r && !To.dicho) L.push(boton('rojo ancha', T('toMesa'), vaMesa)); } else if (st === 1 && To.yo < 0) L.push(el('p', 'fuerte', T('toTarde'))); }
        const ul = el('ol', 'tabla'); ul.append(...F.map((x, i) => filaT(x, i, true))); L.push(ul); if (st < 3) { const R = To.R, u = el('ul', 'cruces'); u.append(...R[R.length - 1].filter((x) => x.b >= 0).map((x) => { const li = el('li'), r = x.r; li.append(el('b', r === 'w' ? 'gana' : '', nom(To.J[x.a].n)), el('i', '', r === 'd' ? '½' : r ? '·' : 'vs'), el('b', r === 'b' ? 'gana' : '', nom(To.J[x.b].n))); return li; })); L.push(el('h3', '', T('toCruces')), u); }
        if (st < 3) { const b = el('button', 'enlace', T('toDeja')); b.onclick = async () => { if (await K.pregunta(T('toDejaQ'), T('toDejaN'), T('toDeja'))) { salT(); cierraD('dTorneo'); K.alCerrar(); } }; L.push(b); }
      } c.replaceChildren(...L);
    }
    function podio(F) {
      const c = el('canvas', 'podio'), g = c.getContext('2d'); c.width = 840; c.height = 420; c.role = 'img'; c.ariaLabel = F.slice(0, 3).map((f, i) => `${i + 1}. ${nom(To.J[f.i].n)}`).join(', '); g.fillStyle = '#2a45b5'; g.fillRect(0, 0, 840, 420); g.fillStyle = '#3a57cf'; for (let i = 0; i < 12; i++) { g.save(); g.translate(420, 330); g.rotate((i * Math.PI) / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -900); g.lineTo(70, -900); g.fill(); g.restore(); }
      for (const [i, x, h, col] of [[1, 190, 96, '#b9c6d8'], [2, 650, 66, '#c9783a'], [0, 420, 140, '#f0b93a']]) { const f = F[i]; if (!f) continue; const [b, t] = To.J[f.i].c, y = 420 - h; g.fillStyle = col; g.beginPath(); g.moveTo(x - 104, y); g.lineTo(x + 112, y); g.lineTo(x + 104, 420); g.lineTo(x - 112, 420); g.fill(); g.fillStyle = '#13122e'; g.font = '400 58px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + Math.min(48, h / 2 + 4)); try { Reparto.pinta(g, Reparto.puesta[b], b, t, {}, { x, y: y + 6, e: i ? 0.34 : 0.4 }); } catch (e) { const m = Vinetas.medallon(b, t); if (m) g.drawImage(m, x - 70, y - 150, 140, 140); } } return c;
    }
    function portadaT() {
      fT = ''; const c = $('toCuerpo'), q = el('div', 'opciones'); q.role = 'group'; q.append(...Torneo.MIN.map((n) => { const b = el('button', '', T('min', n)); b.ariaPressed = String(aj.toMin === n); b.onclick = () => { aj.toMin = n; K.guarda(); K.clic(); for (const x of q.children) x.ariaPressed = String(x === b); }; return b; })); const s = el('fieldset'); s.append(el('legend', '', T('toReloj')), q);
      const f = el('form', 'pide'), l = el('label', 'campo'), i = el('input', 'cod4'); i.maxLength = 4; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; l.append(el('span', '', T('toCodigo')), i); const b = el('button', 'losa', T('entrar')); b.type = 'submit'; f.append(l, b); f.onsubmit = (e) => { e.preventDefault(); const k = Red.codigo(i.value); if (!k) { $('toError').textContent = T('codigoMal'); return; } abreTorneo({ codigo: k }); };
      c.replaceChildren(el('p', '', T('toQue')), s, boton('rojo ancha', T('toCrea'), () => abreTorneo({ codigo: Red.nuevoCodigo(), crea: true })), f);
    }
    async function abreT(codigo) { $('toError').textContent = ''; if (To) { muestraT(); return; } portadaT(); K.abreD('dTorneo').then(cierreT); if (codigo) await abreTorneo({ codigo }); }

    // Lo que quedó a medias, para el botón del menú.
    function pendiente() { if (To) return { t: T('toVolver'), f: muestraT }; const t = reciente(M.torneo), d = reciente(M.dobles); if (t) return { t: T('toVolver'), f: async () => { portadaT(); K.abreD('dTorneo').then(cierreT); await abreTorneo(t); } }; if (d) return { t: T('dbVolver', d.codigo), f: async () => { M.dobles = null; const r = await abreDobles(d); if (r === null) { if (!M.dobles) { M.dobles = d; K.guarda(); } } else if (!r) { K.guarda(); K.noticia(T('dbVolver', d.codigo), T('sinMesa')); K.alCerrar(); } } }; return null; }
    if (!Dobles.MIN.includes(aj.dbMin)) aj.dbMin = 3; if (![0, 1, 2].includes(aj.dbNiv)) aj.dbNiv = 1; aj.dbMd = aj.dbMd ? 1 : 0; if (!Torneo.MIN.includes(aj.toMin)) aj.toMin = 3;
    return { dejaEntrar, meToca, deja, franja, abre, abreT, sal, sigue, tic, lee, estado, nombre, reserva, suelta, tocaPoder, pintaBolsa, pintaMini, frases, fin, otra, resultado, botonFin, muestraT, pendiente, jugandoT, abreDobles, abreTorneo, mueve: (u) => D && D.mueve(u), empiezaDe: (P) => D && P.dob === D, get D() { return D; }, get To() { return To; }, get pod() { return pod; }, enRed: () => !!(D && D.sala), vivo: () => !!D && D.st === 1 && D.enlace && D.yo >= 0 };
  };
})();
