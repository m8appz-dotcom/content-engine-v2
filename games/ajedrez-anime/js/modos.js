// Rivales, poderes, retos, aventura y temporada. La aplicación (app.js) le presta la partida, el tablero y los diálogos.
(function () {
  'use strict';
  const { min, max, round, ceil, abs } = Math, { DE, A, CAP, PRO, FL } = Ajedrez, TIPOS = 'PNBRQK';
  // f: fuerza en ajedrez.js; n: nivel de las estadísticas; e: estilo de juego.
  const RIVALES = { P: { f: 0, n: 0, e: 'P' }, N: { f: 4, n: 0, e: 'N' }, B: { f: 1, n: 1, e: 'B' }, R: { f: 5, n: 1, e: 'R' }, Q: { f: 2, n: 2, e: 'Q' }, K: { f: 3, n: 3, e: '' } };
  const el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x != null) d.textContent = x; if (t === 'button') d.type = 'button'; return d; };

  // K: { $, T, aj, M, guarda, clic, di, abreD, pregunta, nueva, alMenu, juega, tab, seg, espera, globo, cartel, noticia, icono, emblema, opciones, web, mide, estado(), P(), pantalla() }
  window.Modos = function (K) {
    const { $, T, M, aj, tab, clic } = K, te = (M.temp = Temporada.limpia(M.temp)), hoy = () => new Date();
    if (!M.retos || typeof M.retos !== 'object') M.retos = { mejor: 0, dia: null }; M.av = Aventura.sana(M.av); M.avMejor = M.avMejor | 0;

    // ---- Temporada ----
    const nombreR = (r) => T('ra_' + Temporada.RANGOS[r][0]), colorR = (r) => Temporada.RANGOS[r][2];
    // Medalla del rango: escudo con tantas puntas como rango, en un lienzo.
    function medalla(r, tam) {
      const c = document.createElement('canvas'); c.width = c.height = tam || 96; c.ariaHidden = 'true'; const g = c.getContext('2d'), z = c.width / 100; g.scale(z, z); const n = r + 3, col = colorR(r); g.translate(50, 52); g.lineJoin = 'round';
      const estrella = (R, q) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? R * q : R; g.lineTo(d * Math.cos(a), d * Math.sin(a)); } g.closePath(); };
      estrella(44, 0.74); g.fillStyle = '#13122e'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); estrella(36, 0.74); g.fillStyle = col; g.fill(); estrella(20, 0.55); g.fillStyle = '#ffffffd0'; g.fill(); return c;
    }
    function cuenta(N) {
      for (const x of N) {
        if (x.que === 'mision') K.noticia(T('nvMision', x.p), textoM(x.id)); else if (x.que === 'todas') K.noticia(T('teMisiones'), T('nvTodas', x.p)); else if (x.que === 'rango') { K.noticia(T('nvRango'), nombreR(x.r)); if (x.nuevo) { if (!Pase.esMarco(te.marco)) te.marco = x.r; K.alCambiar(); } } else if (x.que === 'racha' && x.n % 5 === 0) K.noticia(T('temporada'), T('nvRacha', x.n));
      } K.guarda(); pintaMenu(); K.alSumar();
    }
    const suceso = (id, n) => cuenta(Temporada.pasa(te, id, n || 1, hoy())), suma = (p) => { Temporada.abre(te, hoy()); cuenta(Temporada.suma(te, p)); };
    const textoM = (id) => T('mi_' + id, (Temporada.MISIONES.find((m) => m[0] === id) || [0, 1])[1]);
    // Una partida terminada en este dispositivo.
    function finPartida(P, f) {
      if (P.ucis.length < 10) return; const Q = Temporada.PUNTOS, gano = !!P.color && f.gana === P.color; suceso('juega'); if (P.va === 'n') suceso('niebla'); if (gano) suceso('gana'); suma(Q.partida + (gano ? Q.victoria + (P.nivel || 0) * 5 : 0));
    }
    function jugada(m, P) { if (CAP(m)) suceso('capturas'); if (P.juego.jaque()) suceso('jaques'); if (PRO(m) && FL(m) !== 8) suceso('corona'); if (FL(m) > 3 && FL(m) < 8) suceso('poderes'); }
    function pintaMenu() {
      Temporada.abre(te, hoy()); const r = Temporada.rango(te.pts), b = $('bTemp'), h = te.mis.filter((m) => m.v >= m.n).length; b.replaceChildren(medalla(r, 88), el('span', '', nombreR(r)), el('small', '', `${h}/3`)); b.title = b.ariaLabel = `${T('temporada')}: ${nombreR(r)}. ${T('teMisiones')}: ${h}/3`;
      const d = M.retos.dia && M.retos.dia.d === Temporada.dia(hoy()); $('bRetos').classList.toggle('pendiente', !d);
    }
    function barra(v, n) { const b = el('i', 'medidor'), x = el('i'); x.style.transform = `scaleX(${n ? min(1, v / n) : 1})`; b.append(x); return b; }
    function pintaTemp() {
      Temporada.abre(te, hoy()); const r = Temporada.rango(te.pts), s = Temporada.RANGOS[r + 1], q = Temporada.finMes(hoy());
      const x = el('div'); x.append(el('b', '', nombreR(r)), el('span', '', s ? T('teFalta', s[1] - te.pts, nombreR(r + 1)) : T('teTope')), barra(te.pts - Temporada.RANGOS[r][1], s ? s[1] - Temporada.RANGOS[r][1] : 0)); $('tpRango').replaceChildren(medalla(r, 176), x);
      $('tpFin').textContent = q <= 1 ? T('teUltimo') : T('teQuedan', q);
      $('tpMis').replaceChildren(...te.mis.map((m) => { const li = el('li', m.v >= m.n ? 'si' : ''); li.append(el('b', '', (m.v >= m.n ? '✓ ' : '') + textoM(m.id)), el('span', '', `${m.v}/${m.n}`), barra(m.v, m.n)); return li; }));
      $('tpRacha').textContent = T(te.racha === 1 ? 'teRacha1' : te.racha ? 'teRacha' : 'teRacha0', te.racha); $('tpNota').textContent = T('teRachaN', te.mejor);
      const fila = (r, txt, uso, pon) => { const li = el('li', te.tope >= r ? 'si' : ''); if (te.tope < r) { li.append(medalla(r, 60), el('b', '', txt), el('small', '', T('teRango', nombreR(r)))); return li; } const b = el('button', 'losa baja', T(uso ? 'tePuesto' : 'tePoner')); b.ariaPressed = String(!!uso); b.ariaLabel = `${txt}: ${b.textContent}`; b.onclick = () => { clic(); pon(uso); K.guarda(); K.alCambiar(); pintaTemp(); }; li.append(medalla(r, 60), el('b', '', txt), b); return li; };
      const L = []; Temporada.RANGOS.forEach((_, r) => { if (r) L.push(fila(r, T('teMarco', nombreR(r)), te.marco === r, (u) => { te.marco = u ? -1 : r; })); for (const [q, tipo, id] of Temporada.PREMIOS) if (q === r) L.push(tipo === 'tema' ? fila(r, T('teTema', T('t_' + id)), aj.tema === id, (u) => { aj.tema = u ? 'marmol' : id; }) : fila(r, T('teEfecto', T('ef_' + id)), te.efecto === id, (u) => { te.efecto = u ? '' : id; })); }); $('tpPremios').replaceChildren(...L); pintaPase();
    }
    // ---- Pase de temporada ----
    const nombreP = (p) => Catalogo.pases[p].nombre[aj.idioma], textoP = (tipo, id) => (tipo === 'tema' ? T('teTema', T('t_' + id)) : tipo === 'marco' ? T('paMarco', T('ma_' + id)) : tipo === 'efecto' ? T('teEfecto', T('ef_' + id)) : T('paEstela', T('es_' + id)));
    const puesto = (tipo, id) => (tipo === 'tema' ? aj.tema : te[tipo]) === id;
    function usa(tipo, id) { const u = puesto(tipo, id); if (tipo === 'tema') aj.tema = u ? 'marmol' : id; else te[tipo] = u ? (tipo === 'marco' ? -1 : '') : id; clic(); K.guarda(); K.alCambiar(); pintaTemp(); }
    function listaP(p) {
      const mio = Tienda.tiene(p), u = el('ul', 'premios'); for (const [r, tipo, id] of Pase.PREMIOS[p]) { const si = mio && te.tope >= r, li = el('li', si ? 'si' : ''), t = textoP(tipo, id); li.append(Pase.muestra(tipo, id), el('b', '', t)); if (si) { const b = el('button', 'losa baja', T(puesto(tipo, id) ? 'tePuesto' : 'tePoner')); b.ariaPressed = String(puesto(tipo, id)); b.ariaLabel = `${t}: ${b.textContent}`; b.onclick = () => usa(tipo, id); li.append(b); } else li.append(el('small', '', r ? T('teRango', nombreR(r)) : T('paYa'))); u.append(li); } return u;
    }
    let aviso = '';
    function pintaPase() {
      const p = Pase.deMes(te.mes), mio = Tienda.tiene(p), a = Catalogo.pases[p], fuera = !mio && a.precio > 0 && Tienda.enlace(p), L = [el('h3', '', T('paTitulo')), el('p', 'rotulo', nombreP(p)), el('p', '', a.lema[aj.idioma] + ' ' + T('paBreve')), listaP(p)];
      if (!mio) { const b = el(fuera ? 'a' : 'button', 'losa rojo ancha', fuera || Tienda.vendePase(p) ? T('paCompra', Tienda.precio(p, aj.idioma)) : T('paPronto')); if (fuera) { b.href = fuera; b.target = '_blank'; b.rel = 'noopener noreferrer'; } else { b.disabled = !Tienda.vendePase(p); b.onclick = async () => { clic(); b.disabled = true; aviso = T('tAbriendo'); nota.textContent = aviso; if (!await Tienda.compra(p, aj.idioma)) { aviso = T('tFalla'); pintaPase(); } }; } L.push(b); }
      const nota = el('p', 'nota', aviso || (mio ? T('paMio') + '. ' : '') + T('paNota')); nota.setAttribute('role', 'status'); L.push(nota); aviso = '';
      const otros = Pase.LISTA.filter((x) => x !== p && Tienda.tiene(x)); if (otros.length) L.push(el('h3', '', T('paMios'))); for (const x of otros) L.push(el('p', 'rotulo', nombreP(x)), listaP(x)); $('tpPase').replaceChildren(...L);
    }
    const abreTemp = (x) => { aviso = x || ''; pintaTemp(); return K.abreD('dTemp'); }; $('bTemp').onclick = () => abreTemp();
    const temas = () => Temas.NOMBRES.filter((n) => Temporada.abierto(te, 'tema', n) && Pase.abierto(te, 'tema', n, Tienda.tiene));
    // Al leer los códigos de compra: quita lo que ya no esté abierto y enseña lo nuevo.
    function alAbrir() { if (!temas().includes(aj.tema)) aj.tema = 'marmol'; if (!Pase.abierto(te, 'marco', te.marco, Tienda.tiene)) te.marco = min(te.tope, 6) || -1; for (const k of ['efecto', 'estela']) if (te[k] && !Pase.abierto(te, k, te[k], Tienda.tiene)) te[k] = ''; K.alCambiar(); }

    // ---- Lo que dice el rival ----
    let ultima = 0; const nombreRiv = (r) => T('rv_' + r);
    // i: momento (ver CHARLA en textos2.js); prob: para que no hable en cada jugada.
    function habla(i, prob) { const P = K.P(); if (!P || P.modo !== 'ia' || !P.riv) return false; const a = K.seg(); if (prob != null && (Math.random() > prob || a - ultima < 9)) return false; ultima = a; K.globo('«' + CHARLA[aj.idioma][P.riv][i] + '»', null, nombreRiv(P.riv)); return true; }

    // ---- Poderes ----
    let pod = null;                                                    // { k: poder, de: pieza elegida para el portal o -1 }
    const lista = (k) => K.P().juego.poderes(k);
    function sueltaPoder() { if (!pod) return; pod = null; tab.destinos = []; tab.sel = -1; pintaPoderes(); }
    function objetivos() { const L = lista(pod.k), V = new Map(); for (const m of L) { const c = pod.k === '1' && pod.de < 0 ? DE(m) : A(m); if (pod.k !== '1' || pod.de < 0 || DE(m) === pod.de) V.set(c, { a: c, poder: true }); } tab.destinos = [...V.values()]; return tab.destinos.length; }
    function eligePoder(k) {
      if (!K.mueveYo()) return; clic(); if (pod && pod.k === k) { sueltaPoder(); K.globo(''); return; } tab.sel = -1; pod = { k, de: -1 }; if (!objetivos()) { pod = null; K.globo(T('poNada'), null, T('pod' + k)); pintaPoderes(); return; } K.globo(T('po' + k).replace(/^[^:]+: /, ''), null, T('pod' + k)); pintaPoderes();
    }
    // Toque en el tablero con un poder elegido.
    function tocaPoder(x, y, c) {
      if (c == null) { c = tab.casillaEn(x, y); if (!tab.destinos.some((d) => d.a === c)) { const p = tab.piezaEn(x, y, (q) => tab.destinos.some((d) => d.a === q.c)); if (p) c = p.c; } }
      if (!tab.destinos.some((d) => d.a === c)) { if (pod.de >= 0) { pod.de = -1; tab.sel = -1; objetivos(); } else sueltaPoder(); return; }
      if (pod.k === '1' && pod.de < 0) { pod.de = c; tab.sel = c; objetivos(); K.globo(T('po1b'), null, T('pod1')); return; }
      const { k, de } = pod, m = lista(k).find((z) => A(z) === c && (k !== '1' || DE(z) === de)); sueltaPoder(); K.globo(''); if (m) K.juega(m);
    }
    function pintaPoderes() {
      const P = K.P(), d = $('poderes'), si = !!(P && P.mazo && !P.fin && P.modo !== 'reto' && P.modo !== 'leccion'), quien = si ? P.color || (P.juego.t > 0 ? 'w' : 'b') : 'w', M0 = si ? P.mazo[quien] || '' : ''; const antes = d.hidden; d.hidden = !si || !M0; $('juego').classList.toggle('conpod', !d.hidden); if (antes !== d.hidden) K.mide(); if (d.hidden) return;
      const Q = P.juego.quedan(quien === 'w' ? 1 : -1), libre = K.mueveYo(), f = [...d.children].indexOf(document.activeElement);
      d.replaceChildren(...[...M0].map((k) => { const b = el('button'); b.append(K.icono('pod' + k), el('span', '', T('pod' + k))); b.disabled = !Q.includes(k) || !libre; b.classList.toggle('gastado', !Q.includes(k)); b.ariaPressed = String(!!pod && pod.k === k); b.title = T('po' + k); b.onclick = () => eligePoder(k); return b; })); if (f >= 0 && d.children[f]) d.children[f].focus({ preventScroll: true });
    }

    // ---- Retos ----
    // R: { tipo: '60' | 'dia', L, i, ok, mal, fin, meta, s, t0, tiempo }
    let R = null, tic = 0;
    const sigueDia = () => { const d = Temporada.dia(hoy()); return M.retos.dia && M.retos.dia.d === d ? M.retos.dia : null; }, NUM0 = 20813;
    const comoFue = (x) => (x.n <= 1 ? T('reAlaPrimera') : T('reIntentos', x.n));
    function pintaRetos() { const d = sigueDia(); $('rdDia').textContent = d ? T('reDiaHecho', comoFue(d), d.s) : T('reDian'); $('rdDiaB').textContent = T(d ? 'reComparte' : 'reResuelve'); $('rd60').textContent = T('re60n') + (M.retos.mejor ? ' ' + T('reRecord', M.retos.mejor) : ''); }
    $('bRetos').onclick = () => { pintaRetos(); K.abreD('dRetos'); };
    $('rdDiaB').onclick = () => { const d = sigueDia(); if (d) { comparteDia($('rdDiaB'), 'reComparte'); return; } $('dRetos').close(); empieza('dia'); };
    $('rd60B').onclick = () => { $('dRetos').close(); empieza('60'); };
    function empieza(tipo, s, meta) { const d = Temporada.dia(hoy()); s = s || 1 + Math.floor(Math.random() * 899999); R = { tipo, s, meta: meta || 0, L: tipo === '60' ? Retos.tanda(s) : [Retos.delDia(d)], i: 0, ok: 0, mal: 0, d, t0: K.seg(), fin: 0 }; sirve(); if (tipo === '60') { R.fin = K.seg() + 60; clearInterval(tic); tic = setInterval(late, 200); } }
    function sirve() { const [k, f] = Retos.L[R.L[R.i]]; R.k = k; R.mal1 = false; R.visto = false; K.nueva({ modo: 'reto', fen: f + ' 0 1', color: f.split(' ')[1], escena: 'cerezos' }); }
    const enReto = () => { const P = K.P(); return R && P && P.modo === 'reto'; };
    function late() { if (!enReto()) { clearInterval(tic); return; } const q = ceil(R.fin - K.seg()); if (q !== R.q) { R.q = q; titulo(); if (q <= 5 && q > 0) Sonido.toca('tik', { v: 0.6 }); } if (q <= 0) acabaReto(); }
    function titulo() { const t = R.tipo === '60' ? `${max(0, ceil(R.fin - K.seg()))} s · ${T('reAciertos', R.ok)}` : T('reDia'); if ($('uTitulo').textContent !== t) $('uTitulo').textContent = t; }
    function guia() {
      const P = K.P(); titulo(); $('uTexto').textContent = `${T('reT' + R.k)}. ${T('reJuegan', T(P.color))}.` + (R.meta && !R.ok ? ' ' + T('reMeta', R.meta) + '.' : ''); $('uNota').textContent = P.hecha ? T('reBien') : R.mal1 ? T('reMal') : ''; $('uSigue').hidden = $('uRepite').hidden = true; $('uPista').hidden = !!P.hecha || R.tipo === '60'; $('uPista').textContent = T('pista'); K.ajustaGuia();
    }
    // ¿La jugada resuelve? Si no, se avisa y se sigue en la misma posición.
    function vale(m) { const P = K.P(); if (Retos.vale(R.L[R.i], P.juego, m, P.ucis.length)) return true; R.mal++; R.mal1 = true; if (R.tipo === '60') R.fin -= 5; Sonido.toca('simple7', { v: 0.5, r: 0.7 }); guia(); K.di(T('reMal')); return false; }
    async function trasJugada() {
      const P = K.P(); if (!P.ucis.length || P.hecha) return; const j = P.juego, mate = j.jaque() && !j.legales().length;
      if (R.k === '2' && !mate) { if (P.ucis.length % 2 === 0) return; const L = j.legales(); L.sort((a, b) => CAP(b) - CAP(a) || a - b); await K.espera(0.25); if (K.P() === P && R && L[0]) K.juega(L[0]); return; }
      P.hecha = true; R.ok++; tab.flecha = null; guia(); Sonido.toca('healing', { v: 0.7 }); if (!R.visto) { suceso('retos'); suma(Temporada.PUNTOS.reto); } const yo = R; await K.espera(R.tipo === '60' ? 0.45 : 1.1); if (R !== yo || K.P() !== P) return;
      if (R.tipo === 'dia') { acabaReto(); return; } R.i++; if (R.i >= R.L.length) acabaReto(); else sirve();
    }
    function pista() { const u = Retos.L[R.L[R.i]][2], P = K.P(), c = Ajedrez.casilla; R.mal++; if (!P.ucis.length) tab.flecha = [c(u.slice(0, 2)), c(u.slice(2, 4))]; else { const m = P.juego.legales().find((x) => Retos.vale(R.L[R.i], P.juego, x, 2)); if (m) tab.flecha = [DE(m), A(m)]; } }
    function acabaReto() {
      if (!R || R.acabado) return; R.acabado = true; clearInterval(tic); const P = K.P(), r = R; if (P) P.hecha = true; tab.sel = -1; tab.destinos = []; tab.arrastre = null;
      if (r.tipo === 'dia') { M.retos.dia = { d: r.d, n: r.mal + 1, s: max(1, round(K.seg() - r.t0)) }; suceso('diario'); suma(Temporada.PUNTOS.diario); $('rfTitulo').textContent = T('reBien'); $('rfCifra').textContent = ''; $('rfTexto').textContent = `${comoFue(M.retos.dia)}, ${M.retos.dia.s} s.`; $('rfOtra').hidden = true; $('rfReta').textContent = T('reComparte'); }
      else { const nuevo = r.ok > (M.retos.mejor || 0); if (nuevo) M.retos.mejor = r.ok; $('rfTitulo').textContent = T('reFin'); $('rfCifra').textContent = r.ok; $('rfTexto').textContent = (r.meta ? T(r.ok > r.meta ? 'reGanas' : r.ok < r.meta ? 'rePierdes' : 'reEmpatas', r.meta) : nuevo && r.ok ? T('reNuevo') : T('reRecord', M.retos.mejor)); $('rfOtra').hidden = false; $('rfReta').textContent = T('reDesafia'); Sonido.toca('gong', { v: 0.7 }); }
      K.guarda(); K.abreD('dFinReto').then((v) => { if (R !== r) return; R = null; if (v === 'otra') empieza('60'); else K.alMenu(); });
    }
    $('rfReta').onclick = () => { if (R && R.tipo === 'dia') comparteDia($('rfReta'), 'reComparte'); else if (R) comparte(T('reTexto', R.ok), `?reto=${R.s}.${R.ok}`, $('rfReta'), 'reDesafia'); };
    const comparteDia = (b, k) => { const d = M.retos.dia; comparte(T('reDiaTexto', d.d - NUM0 + 1, comoFue(d), d.s, te.racha), '', b, k); };
    // Menú de compartir del teléfono o, si no lo hay, copia al portapapeles.
    async function comparte(texto, cola, b, k) {
      const url = K.web() + (cola || ''); if (!window.claude && navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ text: texto, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      let bien = true; try { await navigator.clipboard.writeText(texto + ' ' + url); } catch (e) { bien = false; } if (!bien) { K.textoAMano(texto + ' ' + url); return; } b.textContent = T('reCopiado'); setTimeout(() => { b.textContent = T(k); }, 2200);
    }
    function dejaReto() { clearInterval(tic); R = null; }

    // ---- Aventura ----
    const COL = '#13122e';
    function abreAventura(aviso) {
      const a = M.av, c = $('avCuerpo'), F = []; const torre = el('ol', 'torre'); Aventura.PISOS.forEach((p, i) => { const li = el('li', a && i < a.piso ? 'pasado' : a && i === a.piso ? 'aqui' : ''); li.append(K.emblema(p[0], a && i < a.piso ? '#fff' : COL, 60)); li.title = `${T('avPiso', i + 1)}: ${nombreRiv(p[0])}`; torre.append(li); }); F.push(torre);
      if (aviso) { const p = el('p', 'fuerte', aviso); F.push(p); }
      if (!a) { F.push(el('p', '', T('avNota'))); }
      else {
        const p = Aventura.PISOS[a.piso]; if (a.elige) { F.push(el('h3', '', T('avElige'))); const g = el('div', 'mejoras'); for (const m of Aventura.ofrece(a)) { const b = el('button'), t = el('span'); t.append(el('b', '', T('mj_' + m)), el('small', '', T(/[NBRQP]/.test(m) ? 'md_pieza' : 'md_' + m))); b.append(m === 'vida' ? K.icono('vida') : m === 'PP' ? K.emblema('P', '#fff', 72) : /\d/.test(m) ? K.icono('pod' + m) : K.emblema(m, '#fff', 72), t); b.onclick = () => { Aventura.mejora(a, m); Sonido.toca('magic', { v: 0.7 }); K.guarda(); abreAventura(); }; g.append(b); } F.push(g); }
        else { const h = el('div', 'contra'); h.append(Vinetas.pieza('b', p[0]), el('h3', '', `${T('avPiso', a.piso + 1)}. ${T('avContra', nombreRiv(p[0]))}`)); F.push(h); }
        F.push(el('h3', '', T('avTu'))); const e = el('div', 'tropa'); for (const t of [...a.fila].filter((x) => x !== '.').sort((x, y) => TIPOS.indexOf(y) - TIPOS.indexOf(x))) e.append(K.emblema(t, COL, 60)); for (let i = 0; i < a.peones; i++) e.append(K.emblema('P', COL, 60)); F.push(e); const N = [T('avVidas', a.vidas), ...[...a.mazo].map((k) => T('pod' + k))]; F.push(el('p', 'nota', N.join(' · ')));
      }
      c.replaceChildren(...F); $('avVa').hidden = !!(a && a.elige); $('avVa').textContent = T(a ? 'avLucha' : 'avEmpieza'); $('avDeja').hidden = !a; if (!$('dAventura').open) K.abreD('dAventura').then((v) => { if (v !== 'va' && K.P()) K.alMenu(); });
    }
    $('bAventura').onclick = () => abreAventura(); $('avCierra').onclick = () => $('dAventura').close('no');
    $('avDeja').onclick = async () => { if (await K.pregunta(T('avSeguro'), T('avSeguroNota'), T('avDeja'))) { M.av = null; K.guarda(); abreAventura(); } };
    $('avVa').onclick = () => { if (!M.av) M.av = Aventura.nueva(Date.now()); $('dAventura').close('va'); const a = M.av, p = Aventura.PISOS[a.piso]; K.guarda(); K.nueva({ modo: 'ia', color: 'w', nivel: RIVALES[p[0]].n, riv: p[0], fuerza: p[3], fen: Aventura.fen(a), mazo: a.mazo ? { w: a.mazo, b: '' } : null, av: a.piso }); };
    // Fin de un piso. Devuelve true si se queda con la partida; en la cima deja paso a la escena final.
    function finPiso(P, f) {
      const a = M.av; if (!a || a.piso !== P.av) return false; const gana = f.gana === 'w'; if (gana) { suceso('pisos'); suma(Temporada.PUNTOS.piso); M.avMejor = max(M.avMejor, a.piso + 1); if (a.piso === Aventura.PISOS.length - 1) { M.av = null; K.guarda(); K.noticia(T('avTitulo'), T('avCima')); return false; } if (Aventura.ofrece(a).length) a.elige = true; else a.piso++; K.guarda(); abreAventura(T('avSube')); return true; }
      if (!f.gana) { K.guarda(); abreAventura(T('avTablas')); return true; } a.vidas--; if (a.vidas > 0) { K.guarda(); abreAventura(T('avVida')); return true; } const n = a.piso + 1; M.avMejor = max(M.avMejor, a.piso); M.av = null; K.guarda(); abreAventura(`${T('avCae')}. ${T('avCaeNota', n, max(n, M.avMejor))}`); return true;
    }

    const V = { '': 'vC', p: 'vP', n: 'vN' }, variante = (v) => T(V[v] || 'vC');
    return { RIVALES, te, suceso, suma, finPartida, jugada, pintaMenu, temas, abreTemp, alAbrir, medalla, colorR, habla, nombreRiv, variante, pintaPoderes, sueltaPoder, tocaPoder, get pod() { return pod; }, get R() { return R; }, empieza, guia, vale, trasJugada, pista, dejaReto, abreAventura, finPiso, comparte };
  };
  window.RIVALES = RIVALES; void abs;
})();
