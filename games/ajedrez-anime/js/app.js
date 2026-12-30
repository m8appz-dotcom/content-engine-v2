// Aplicación: pantallas, partida (máquina, dos jugadores, en línea), cinemáticas y ajustes.
(function () {
  'use strict';
  const { DE, A, CAP, PRO, FL, LETRA } = Ajedrez, $ = (i) => document.getElementById(i), { min, max, floor, round, abs } = Math;
  const TIPOS = 'PNBRQK', VALOR = { P: 1, N: 3, B: 3, R: 5, Q: 9 }, CLAVE = 'jaque-mortal';
  const espera = (s) => new Promise((r) => setTimeout(r, s * 1000)), seg = () => performance.now() / 1000, otro = (c) => (c === 'w' ? 'b' : 'w');
  const calma = window.matchMedia ? matchMedia('(prefers-reduced-motion:reduce)').matches : false;

  // ---- Memoria del dispositivo ----
  const M = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })();
  const aj = Object.assign({ idioma: /^es/i.test(navigator.language || 'es') ? 'es' : 'en', duelos: calma ? 1 : 2, mus: 60, fx: 90, mudo: false, medallas: false, calma, gira: true, nivel: 1, bando: 'w', reloj: 0, visible: true, modelo: 'claude-opus-5-6', voces: true, vibra: true, vista: 'auto', escena: 'auto', tema: 'marmol', formato: 'v', largo: 'corto', relojL: 0, reac: true, rival: 'ia', skin: '', riv: 'N', va: '', vaD: '', vaL: '', ayuda: 2, ayL: false, hcI: '', hcD: '', hcL: '', hcF: 'N', hcT: 1, hcA: false }, M.ajustes || {});
  if (!Catalogo.lista.includes(aj.skin)) aj.skin = ''; delete aj.emblemas; aj.modelo = Claude.modelo(aj.modelo).id; M.est = Logros.limpia(M.est); for (const k of ['logros', 'vR']) if (!M[k] || typeof M[k] !== 'object') M[k] = {}; if (!Array.isArray(M.partidas)) M.partidas = [];
  let trasGuardar = () => {}; const guarda = () => { M.ajustes = aj; try { localStorage.setItem(CLAVE, JSON.stringify(M)); } catch (e) { /* sin almacenamiento */ } trasGuardar(); };
  const T = (k, ...a) => (TEXTOS[aj.idioma][k] || TEXTOS.es[k] || k).replace(/\{(\d)\}/g, (_, i) => a[i]);

  // ---- Estado ----
  const tab = new Tablero($('mesa')), portada = new Portada($('escena')), vitrina = new Vitrina($('cVitrina'));
  let W = 0, H = 0, D = 1, pantalla = 'carga', entra = 0, P = null, turnoId = 0, ocupado = false, cine = null, rep = null, rueda = null, movil = false, listoTodo = false;
  const gc = $('cine').getContext('2d', { alpha: false });

  const guiado = () => !!P && (P.modo === 'leccion' || P.modo === 'reto');         // lecciones y retos: la guía ocupa el sitio del marcador

  // ---- Iconos de interfaz (trazos de canvas) ----
  const IC = {
    deshacer: (g) => { g.moveTo(4, 9); g.lineTo(14, 9); g.arc(14, 14.5, 5.5, -Math.PI / 2, Math.PI / 2); g.lineTo(7, 20); g.moveTo(8, 4.5); g.lineTo(3.5, 9); g.lineTo(8, 13.5); },
    voltear: (g) => { g.moveTo(8, 20); g.lineTo(8, 4); g.moveTo(4, 8); g.lineTo(8, 4); g.lineTo(12, 8); g.moveTo(16, 4); g.lineTo(16, 20); g.moveTo(12.5, 16); g.lineTo(16, 20); g.lineTo(20, 16); },
    ofrecer: (g) => { g.moveTo(5, 9); g.lineTo(19, 9); g.moveTo(5, 15); g.lineTo(19, 15); },
    rendirse: (g) => { g.moveTo(6, 21); g.lineTo(6, 4); g.lineTo(18, 4); g.lineTo(14.5, 8.5); g.lineTo(18, 13); g.lineTo(6, 13); },
    ajustes: (g) => { for (const [y, x] of [[6, 15], [12, 8], [18, 13]]) { g.moveTo(4, y); g.lineTo(x - 2.4, y); g.moveTo(x + 2.4, y); g.lineTo(20, y); g.moveTo(x + 2.4, y); g.arc(x, y, 2.4, 0, 7); } },
    menu: (g) => { g.moveTo(4, 12); g.lineTo(12, 4.5); g.lineTo(20, 12); g.moveTo(6.5, 10); g.lineTo(6.5, 20); g.lineTo(17.5, 20); g.lineTo(17.5, 10); },
    sonido: (g) => { g.moveTo(4, 9.5); g.lineTo(8, 9.5); g.lineTo(12.5, 5); g.lineTo(12.5, 19); g.lineTo(8, 14.5); g.lineTo(4, 14.5); g.closePath(); if (aj.mudo) { g.moveTo(16, 9.5); g.lineTo(21, 14.5); g.moveTo(21, 9.5); g.lineTo(16, 14.5); } else { g.moveTo(16, 9); g.arc(13, 12, 4.2, -0.8, 0.8); g.moveTo(18.6, 6.4); g.arc(13, 12, 7.9, -0.78, 0.78); } },
    completa: (g) => { for (const [x, y, a, b] of [[4, 4, 1, 1], [20, 4, -1, 1], [4, 20, 1, -1], [20, 20, -1, -1]]) { g.moveTo(x + a * 5, y); g.lineTo(x, y); g.lineTo(x, y + b * 5); } },
    difundir: (g) => { g.moveTo(8.6, 10.7); g.lineTo(15.4, 7.1); g.moveTo(8.6, 13.3); g.lineTo(15.4, 16.9); for (const [x, y] of [[6, 12], [18, 5.8], [18, 18.2]]) { g.moveTo(x + 2.8, y); g.arc(x, y, 2.8, 0, 7); } },
    compartir: (g) => { g.moveTo(12, 15); g.lineTo(12, 3.5); g.moveTo(7.8, 7.5); g.lineTo(12, 3.5); g.lineTo(16.2, 7.5); g.moveTo(5, 12); g.lineTo(5, 20); g.lineTo(19, 20); g.lineTo(19, 12); },
    tienda: (g) => { g.moveTo(5, 8.5); g.lineTo(19, 8.5); g.lineTo(20.5, 21); g.lineTo(3.5, 21); g.closePath(); g.moveTo(8.5, 11.5); g.lineTo(8.5, 6.8); g.arc(12, 6.8, 3.5, Math.PI, 2 * Math.PI); g.lineTo(15.5, 11.5); },
    personajes: (g) => { g.moveTo(5, 13); g.lineTo(5, 11); g.arc(12, 11, 7, Math.PI, 2 * Math.PI); g.lineTo(19, 19); g.lineTo(14.5, 21); g.lineTo(14.5, 13); g.lineTo(5, 13); g.lineTo(5, 19); g.lineTo(9.5, 21); g.lineTo(9.5, 13); g.moveTo(12, 4); g.lineTo(12, 9); },
    logros: (g) => { g.moveTo(7, 4); g.lineTo(17, 4); g.lineTo(17, 9); g.arc(12, 9, 5, 0, Math.PI); g.closePath(); g.moveTo(7, 6); g.lineTo(3.5, 6); g.quadraticCurveTo(3.5, 11, 7.6, 11.4); g.moveTo(17, 6); g.lineTo(20.5, 6); g.quadraticCurveTo(20.5, 11, 16.4, 11.4); g.moveTo(12, 14); g.lineTo(12, 20); g.moveTo(8, 20); g.lineTo(16, 20); },
    ayuda: (g) => { g.moveTo(12, 7); g.quadraticCurveTo(8, 4, 3.5, 5); g.lineTo(3.5, 18); g.quadraticCurveTo(8, 17, 12, 20); g.quadraticCurveTo(16, 17, 20.5, 18); g.lineTo(20.5, 5); g.quadraticCurveTo(16, 4, 12, 7); g.lineTo(12, 20); },
    pista: (g) => { g.arc(12, 9.5, 5.5, 0.75 * Math.PI, 2.25 * Math.PI); g.lineTo(15, 16.5); g.lineTo(9, 16.5); g.closePath(); g.moveTo(9.5, 20.5); g.lineTo(14.5, 20.5); },
    repasar: (g) => { g.moveTo(5, 5); g.lineTo(5, 19); g.lineTo(19, 19); g.moveTo(7.5, 14); g.lineTo(11, 10); g.lineTo(14, 13); g.lineTo(19, 6.5); },
    reaccionar: (g) => { g.moveTo(4, 5); g.lineTo(20, 5); g.lineTo(20, 16); g.lineTo(12, 16); g.lineTo(8, 20); g.lineTo(8, 16); g.lineTo(4, 16); g.closePath(); g.moveTo(8, 10.5); g.lineTo(16, 10.5); },
    primera: (g) => { g.moveTo(6, 5); g.lineTo(6, 19); g.moveTo(17, 5); g.lineTo(10, 12); g.lineTo(17, 19); }, ultima: (g) => { g.moveTo(18, 5); g.lineTo(18, 19); g.moveTo(7, 5); g.lineTo(14, 12); g.lineTo(7, 19); },
    atras: (g) => { g.moveTo(15, 5); g.lineTo(8, 12); g.lineTo(15, 19); }, adelante: (g) => { g.moveTo(9, 5); g.lineTo(16, 12); g.lineTo(9, 19); },
    copiaPgn: (g) => { g.rect(8, 8, 12, 12); g.moveTo(5, 16); g.lineTo(4, 16); g.lineTo(4, 4); g.lineTo(16, 4); g.lineTo(16, 5); }, salir: (g) => { g.moveTo(6, 6); g.lineTo(18, 18); g.moveTo(18, 6); g.lineTo(6, 18); },
    retos: (g) => { g.moveTo(13.5, 3); g.lineTo(5, 13.5); g.lineTo(11.5, 13.5); g.lineTo(10.5, 21); g.lineTo(19, 10.5); g.lineTo(12.5, 10.5); g.closePath(); },
    aventura: (g) => { g.moveTo(6, 21); g.lineTo(6, 9); g.lineTo(4.5, 9); g.lineTo(4.5, 4); g.lineTo(8, 4); g.lineTo(8, 6); g.lineTo(10.3, 6); g.lineTo(10.3, 4); g.lineTo(13.7, 4); g.lineTo(13.7, 6); g.lineTo(16, 6); g.lineTo(16, 4); g.lineTo(19.5, 4); g.lineTo(19.5, 9); g.lineTo(18, 9); g.lineTo(18, 21); g.closePath(); g.moveTo(10, 21); g.lineTo(10, 16); g.arc(12, 16, 2, Math.PI, 0); g.lineTo(14, 21); },
    club: (g) => { g.moveTo(5, 3); g.lineTo(19, 3); g.lineTo(19, 15.5); g.lineTo(12, 21); g.lineTo(5, 15.5); g.closePath(); g.moveTo(8.5, 11); g.lineTo(12, 7.5); g.lineTo(15.5, 11); },
    vida: (g) => { g.moveTo(12, 20); g.bezierCurveTo(2, 13, 4, 4.5, 9, 5); g.quadraticCurveTo(11.4, 5.4, 12, 8); g.quadraticCurveTo(12.6, 5.4, 15, 5); g.bezierCurveTo(20, 4.5, 22, 13, 12, 20); },
    pod1: (g) => { g.ellipse(7, 12, 3.2, 7.5, 0, 0, 7); g.moveTo(20.2, 12); g.ellipse(17, 12, 3.2, 7.5, 0, 0, 7); g.moveTo(9, 12); g.lineTo(15, 12); }, pod2: (g) => IC.retos(g),
    pod3: (g) => { g.moveTo(12, 3); g.lineTo(12, 13); g.moveTo(7.5, 8.8); g.lineTo(12, 13.3); g.lineTo(16.5, 8.8); g.moveTo(4, 15); g.lineTo(4, 20); g.lineTo(20, 20); g.lineTo(20, 15); }, pod4: (g) => { g.moveTo(6, 12); g.lineTo(12, 6); g.lineTo(18, 12); g.moveTo(6, 19); g.lineTo(12, 13); g.lineTo(18, 19); },
    izq: (g) => { g.moveTo(15, 5); g.lineTo(8, 12); g.lineTo(15, 19); }, der: (g) => { g.moveTo(9, 5); g.lineTo(16, 12); g.lineTo(9, 19); },
  };
  function icono(n) { const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); g.scale(3, 3); g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.beginPath(); IC[n](g); g.stroke(); return c; }
  function emblema(t, col, tam) { const c = document.createElement('canvas'); c.width = c.height = tam || 88; Emblemas.icono(c.getContext('2d'), t, c.width / 2, c.width / 2, c.width * 0.86, col); return c; }

  // ---- Rivales, poderes, retos, aventura y temporada (modos.js) ----
  const Mo = Modos({ $, T, aj, M, tab, guarda, clic: () => clic(), di: (s) => di(s), seg, espera, icono, emblema, abreD: (i) => abreD(i), pregunta: (...a) => pregunta(...a), nueva: (o) => nueva(o), alMenu: () => alMenu(), juega: (m) => juega(m), mueveYo: () => mueveYo(), mide: () => { if (pantalla === 'juego') mide(); }, globo: (...a) => globo(...a), P: () => P,
    noticia: (t, s) => { cola.push([t, s]); brinda(); }, ajustaGuia: () => ajustaGuia(), web: () => ENLACE0() || Catalogo.tienda, textoAMano: (s) => { $('xTexto').value = s; abreD('dTexto'); $('xTexto').select(); }, alCambiar: () => { delete caras.w; delete caras.b; tab.ponTema(aj.tema, seg()); pintaTemas(); if (P) pintaHud(); }, alSumar: () => { if (Cl) Cl.toca(); } });
  // Al juntar el progreso de otro móvil: refresca premios, menú y, si llegaron compras, las skins.
  const Cl = Club({ $, T, aj, M, guarda, mide: () => mide(), clic: () => clic(), abreD: (i) => abreD(i), pregunta: (...a) => pregunta(...a), noticia: (t, s) => { cola.push([t, s]); brinda(); }, icono, emblema, comparte: (...a) => Mo.comparte(...a), colorR: Mo.colorR, seg, alVolver: (skins) => { delete caras.w; delete caras.b; if (skins && pantalla === 'inicio') pon(mia(), null); Mo.pintaMenu(); celebra(); } });
  // 2 contra 2 y torneo (equipo.js).
  const Eq = Equipo({ $, T, aj, M, tab, guarda, clic: () => clic(), abreD: (i) => abreD(i), pregunta: (...a) => pregunta(...a), noticia: (t, s) => { cola.push([t, s]); brinda(); }, globo: (...a) => globo(...a), comparte: (...a) => Mo.comparte(...a), icono, emblema, seg, nueva: (o) => nueva(o), juega: (m, o) => juega(m, o), acaba: (f) => acaba(f), mueveYo: () => mueveYo(), P: () => P, ocupado: () => ocupado, pantalla: () => pantalla, pintaHud: () => pintaHud(), piensa: (q) => piensaDoble(q), mia: () => mia(), entraMesa: (o) => entraMesa(o), alCerrar: () => { if (pantalla === 'inicio') menuInicio(); },
    cierraFin: () => { if (cine) cierraCine(true); $('fin').hidden = true; if ($('dTablas').open) { $('dTablas').onclose = null; $('dTablas').close(); } },
    reconstruye: (U) => { const j = new Ajedrez.Juego(null, null, P.dob && P.dob.md ? null : { w: [0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0] }); turnoId++; ocupado = false; Object.assign(P, { juego: j, ucis: [], sans: [], caidas: [], ult: null }); for (const u of U) { const m = Eq.lee(j, u); if (!m) break; anota(m); } tab.sel = -1; tab.destinos = []; tab.arrastre = null; ponTablero(); } });
  // Buscar rival (busca.js).
  const Bu = Buscando({ $, T, aj, M, guarda, clic: () => clic(), abreD: (i) => abreD(i), pregunta: (...a) => pregunta(...a), comparte: (...a) => Mo.comparte(...a), nombre: () => Cl.nombre(), entraMesa: (o) => entraMesa(o), maquina: (m) => nueva({ modo: 'ia', color: Math.random() < 0.5 ? 'w' : 'b', nivel: RIVALES[aj.riv].n, riv: aj.riv, min: m }) });
  $('lBusca').onclick = () => { clic(); if (Red.busca()) $('dLinea').close(); Bu.abre(); }; $('fOtro').onclick = () => { clic(); alMenu(); Bu.abre(true); };
  trasGuardar = () => Cl.toca();
  const ENLACE0 = () => (window.claude ? '' : ENLACE());

  // ---- Textos ----
  function traduce() {
    document.documentElement.lang = aj.idioma;
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T(e.dataset.t); });
    document.querySelectorAll('[data-i]').forEach((e) => { const k = e.dataset.i, t = T(k), s = document.createElement('span'); s.textContent = t; s.className = e.classList.contains('ico') ? 'oculto' : ''; e.replaceChildren(icono(k), s); e.title = t; });
    $('vIzq').replaceChildren(icono('izq')); $('vDer').replaceChildren(icono('der')); $('vIzq').ariaLabel = T('anterior'); $('vDer').ariaLabel = T('siguiente');
    $('eIdioma').textContent = aj.idioma === 'es' ? 'EN' : 'ES'; $('eIdioma').ariaLabel = aj.idioma === 'es' ? 'English' : 'Español'; $('eIdioma').lang = aj.idioma === 'es' ? 'en' : 'es'; $('eSonido').ariaPressed = String(!aj.mudo);
    $('oTema').classList.add('color'); $('lupa').ariaLabel = $('lupa').title = T('lupa');
    $('mesa').ariaLabel = T('tablero'); $('vBando').ariaLabel = T('bando'); $('vTipos').ariaLabel = T('personajes'); $('jugadas').ariaLabel = T('jugadas');
    const he = $('hEmblemas'); he.replaceChildren(...[...TIPOS].map((t) => { const d = document.createElement('div'); d.append(emblema(t, '#13122e'), T(t)); return d; }));
    opciones('oBando', [['w', T('blancas')], ['b', T('negras')], ['x', T('azar')]], 'bando', pintaNiveles, Vinetas.bando); opciones('oBando2', [['w', T('blancas')], ['b', T('negras')], ['x', T('azar')]], 'bando', pintaNiveles, Vinetas.bando);
    opciones('oBando3', [['w', T('blancas')], ['b', T('negras')], ['x', T('azar')]], 'bando', pintaNiveles, Vinetas.bando);
    const nota = () => { $('cModelo').textContent = T('m' + Claude.modelo(aj.modelo).nombre.split(' ')[0]); }; opciones('oModelo', Claude.MODELOS.map((m) => [m.id, m.nombre]), 'modelo', nota); nota();
    const rn = () => { aj.nivel = RIVALES[aj.riv].n; $('rNota').textContent = T('rd_' + aj.riv); }; opciones('oNivel', [...TIPOS].map((r) => [r, T('rv_' + r)]), 'riv', rn, (r) => Vinetas.pieza(rivalB(), r)); rn();
    for (const [i, k, L] of [['oVar', 'va', ['', 'p', 'n']], ['oVarD', 'vaD', ['', 'p']], ['oVarL', 'vaL', ['', 'p', 'n']]]) { const nv = () => { $(i + 'N').textContent = T({ '': 'vC_', p: 'vP_', n: 'vN_' }[aj[k]]); }; opciones(i, L.map((v) => [v, T({ '': 'vC', p: 'vP', n: 'vN' }[v])]), k, nv); nv(); }
    opciones('oRelojL', [[0, T('sinReloj')], ...[3, 5, 10, 15].map((n) => [n, T('min', n)])], 'relojL', () => muestraVentaja(), Vinetas.reloj);
    opciones('oVista', [['auto', T('vAuto')], ['arriba', T('vArriba')], ['perspectiva', T('vPersp')]], 'vista', () => { tab.vistaT = aj.vista; mide(); });
    opciones('oEscena', [['auto', T('eAuto')], ...Escenas.NOMBRES.map((n) => [n, T('e_' + n)])], 'escena', () => { if (P) escenario(seg()); });
    pintaTemas();
    const para = () => { $('sPara').textContent = T(aj.formato === 'v' ? 'sVertPara' : 'sHorPara'); }; opciones('oFormato', [['v', T('sVert')], ['h', T('sHor')]], 'formato', para); para(); opciones('oLargo', [['corto', T('sCorto')], ['completo', T('sCompleto')], ['clip', T('sClip')]], 'largo');
    for (const i of ['oReloj', 'oReloj2']) opciones(i, [[0, T('sinReloj')], ...[3, 5, 10].map((n) => [n, T('min', n)])], 'reloj', () => muestraVentaja(), Vinetas.reloj);
    for (const i of [1, 2, 3, 4]) opciones('oAy' + i, [0, 1, 2, 3, 4].map((n) => [n, T('ay' + n)]), 'ayuda', () => { muestraVentaja(); ayuda(); }); pintaVentajas();
    opciones('oDuelos', [[2, T('d2')], [1, T('d1')], [0, T('d0')]], 'duelos'); opciones('oIdioma', [['es', 'Español'], ['en', 'English']], 'idioma', () => { traduce(); pintaHud(); });
    $('reacciones').replaceChildren(...[0, 1, 2, 3, 4, 5].map((i) => { const b = document.createElement('button'); b.className = 'losa'; b.textContent = T('r' + i); b.value = String(i); return b; }));
    if (guiado()) pintaGuia(); if (rep) pintaRepaso();
    textoVitrina(); menuInicio(); Mo.pintaPoderes();
  }
  // Ventaja: quién la da y, si la hay, qué pieza le falta, cuánto reloj tiene y si juega sin ayuda.
  const HC = { hcI: [['', 'hcNadie'], ['m', 'maquina'], ['y', 'hcYo']], hcD: [['', 'hcNadie'], ['w', 'blancas'], ['b', 'negras']], hcL: [['', 'hcNadie'], ['0', 'hcYo'], ['1', 'hcRiv']] };
  function pintaVentajas() {
    for (const [id, L] of Object.entries(HC)) {
      const f = $(id), hoja = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, op = (s) => { const d = hoja('div', 'opciones'); d.id = id + s; return d; }, mas = hoja('div', 'mas'), ma = hoja('label', 'marca'), ch = hoja('input'); ch.type = 'checkbox'; ch.checked = aj.hcA; ch.onchange = () => { aj.hcA = ch.checked; for (const x of document.querySelectorAll('.ventaja input')) x.checked = aj.hcA; guarda(); }; ma.append(ch, hoja('span', '', T('hcSin')));
      const tp = hoja('div'); tp.append(hoja('p', 'sub', T('hcTiempo')), op('T')); mas.append(hoja('p', 'sub', T('hcFalta')), op('F'), tp, ma); f.replaceChildren(hoja('legend', '', T('hcTitulo')), op('Q'), mas);
      opciones(id + 'Q', L.map(([v, t]) => [v, T(t)]), id, muestraVentaja); opciones(id + 'F', Ayuda.PIEZAS.map((p) => [p, p ? T(p) : T('hcNada')]), 'hcF'); opciones(id + 'T', Ayuda.TIEMPOS.map((n) => [n, T('hcT' + n)]), 'hcT');
    }
    muestraVentaja();
  }
  function muestraVentaja() {
    for (const e of document.querySelectorAll('.ayN')) e.textContent = T('ayN' + aj.ayuda); $('lAyuda').checked = aj.ayL;
    for (const id in HC) { const m = $(id).querySelector('.mas'); if (!m) continue; m.hidden = !aj[id]; m.children[2].hidden = !(id === 'hcL' ? aj.relojL : aj.reloj) || aj.hcI === 'm' && id === 'hcI'; m.children[3].hidden = id === 'hcI' || !(id === 'hcL' ? aj.ayL : aj.ayuda); }
  }
  // Ventaja elegida en una ventana, ya con el bando que la da.
  const eligeVentaja = (id, q) => (aj[id] ? Ayuda.limpia({ q, f: aj.hcF, t: (id === 'hcL' ? aj.relojL : aj.reloj) && !(id === 'hcI' && aj.hcI === 'm') ? aj.hcT : 1, a: id !== 'hcI' && (id === 'hcL' ? aj.ayL : aj.ayuda) ? aj.hcA : 0 }) : null);
  const partesVentaja = (h, m) => [h.f && T('hcSinP', T(h.f).toLowerCase()), h.t > 1 && m && T('hcCon', mmss(m * 60 / h.t)), h.a && T('hcSinA')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, aj.idioma === 'es' ? ' y $1' : ' and $1');
  // dib(valor) devuelve un lienzo: la opción se enseña como viñeta.
  function opciones(id, L, clave, fn, dib) {
    $(id).setAttribute('role', 'group'); $(id).classList.toggle('vin', !!dib); $(id).dataset.n = L.length; $(id).dataset.clave = clave; $(id).style.setProperty('--n', columnas(L.length));
    $(id).replaceChildren(...L.map(([v, t]) => { const b = document.createElement('button'), r = document.createElement('span'); b.type = 'button'; r.textContent = t; if (dib) b.append(dib(v)); b.append(r); b.value = String(v); b.ariaPressed = String(aj[clave] === v); b.onclick = () => { aj[clave] = v; guarda(); clic(); for (const x of document.querySelectorAll(`[data-clave="${clave}"]>button`)) x.ariaPressed = String(x.value === String(v)); if (fn) fn(v); }; return b; }));
  }
  const columnas = (n) => (n >= 8 ? 4 : n === 6 ? 3 : n), rivalB = () => (aj.bando === 'b' ? 'w' : 'b');
  function pintaNiveles() { [...$('oNivel').children].forEach((b) => b.querySelector('canvas').replaceWith(Vinetas.pieza(rivalB(), b.value))); }
  function pintaTemas() { opciones('oTema', Mo.temas().map((n) => [n, T('t_' + n)]), 'tema', (v) => tab.ponTema(v, seg()), (v) => Temas.muestra(v)); }
  // Ningún botón corta su texto: si algo no cabe, encoge todo su grupo a la vez; si aún así queda pequeño, las viñetas pasan a dos columnas.
  const GRUPOS = '.opciones,.frases,.rueda,#tRemate,.acciones,#vRemates,#vBando,#reacciones,.redes,.fila,#coronas,#oPartidas li,dialog h2,#sCrear,#sCopia,#sCancela,#poderes,.reto,#lCrear,#lBusca,.buSalidas,#aLecciones,#lEntrar>.losa', medida = document.createRange();
  function sobra(b) { medida.selectNodeContents(b.querySelector(':scope>span') || b); const c = getComputedStyle(b), h = b.parentElement.matches('.opciones:not(.vin)') ? b.parentElement.clientWidth : b.clientWidth - (b.classList.contains('losa') ? min(30, parseFloat(c.paddingLeft) + parseFloat(c.paddingRight)) : b.tagName === 'H2' ? parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) - 1 : 0); return h > 0 ? medida.getBoundingClientRect().width / h : 1; }
  function cabe() {
    for (const f of document.querySelectorAll(GRUPOS)) {
      if (!f.offsetParent && getComputedStyle(f).position !== 'fixed') continue;
      const L = f.matches('button,h2') ? [f] : [...f.querySelectorAll('button,a')].filter((b) => b.offsetWidth); if (!L.length) continue;
      const ajusta = () => { let k = 1; f.style.setProperty('--k', 1); for (let i = 0; i < 4; i++) { const r = max(...L.map(sobra)); if (r <= 1.001) break; k = (k / r) * 0.985; f.style.setProperty('--k', k.toFixed(3)); } return k; };
      if (f.classList.contains('vin')) { const n = +f.dataset.n, N = columnas(n); f.style.setProperty('--n', N); f.classList.remove('dos'); if (ajusta() < 0.8 && N > 3) { f.style.setProperty('--n', N === 5 ? 3 : 2); f.classList.add('dos'); ajusta(); } } else ajusta();
    }
  }
  let pideCabe = 0; const cabePronto = () => { if (!pideCabe) pideCabe = setTimeout(() => { pideCabe = 0; if (!cine && !rueda) cabe(); }, 40); };
  new MutationObserver((L) => { if (L.some((m) => { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; return e && (m.type === 'attributes' || e.closest('button,a,h2') || [...m.addedNodes].some((x) => x.nodeType === 1 && (x.matches('button,a') || x.querySelector('button,a')))); })) cabePronto(); }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  document.fonts.ready.then(cabePronto); document.fonts.addEventListener('loadingdone', cabePronto);
  const clic = () => Sonido.toca('tik', { v: 0.5 });
  const di = (s) => { $('voz').textContent = ''; requestAnimationFrame(() => { $('voz').textContent = s; }); };

  // ---- Tamaños ----
  function mide() {
    if (rueda) return; W = innerWidth; H = innerHeight; D = min(2, devicePixelRatio || 1); movil = W <= H || (W <= 860 && H > 520);
    if (pantalla === 'inicio') { portada.mide(W, H, D); zonaReyes(); }
    if (pantalla === 'juego') { tab.vistaT = aj.vista; const g = $('guia').offsetHeight, rp = $('repaso').offsetHeight; tab.margen = movil ? (g ? { a: 60, b: g + 6, i: 0, d: 0 } : { a: P && P.modo === 'dobles' ? 62 : 92, b: rp ? rp + 2 : P && P.modo === 'dobles' ? 206 : $('poderes').hidden ? 142 : 194, i: 0, d: 0 }) : { a: H > 520 ? 12 : 4, b: H > 520 ? 12 : 4, i: 8, d: $('juego').offsetWidth + 8 }; tab.mide(W, H, D); pintaHud(); if (rep) pintaRepaso(); }
    if (pantalla === 'vitrina') { vitrina.mide(W, H, D); const q = $('vitrina').querySelector('.texto:not([hidden])').getBoundingClientRect(), bajo = q.top > 40; vitrina.zona = bajo ? { x: 0, y: 44, w: W, h: q.top - 44 } : { x: 0, y: H > 520 ? 24 : 4, w: q.left, h: H - (H > 520 ? 32 : 8) }; if (enTienda) { const z = vitrina.zona, s = $('tPiezas').style, a = min(z.w - 24, 340); s.width = a + 'px'; s.left = z.x + (z.w - a) / 2 + 'px'; s.top = z.y + z.h - 52 + 'px'; z.h -= 54; } $('vIzq').style.top = $('vDer').style.top = bajo ? (q.top - 24) / 2 + 'px' : ''; }
    if (cine) mideCine(); cabePronto();
  }
  // Hueco entre el título y los botones, donde se ven los reyes.
  function zonaReyes() { encaja(); const a = document.querySelector('h1').getBoundingClientRect().bottom, b = document.querySelector('.menu').getBoundingClientRect().top; portada.zona = b - a > 60 ? { a: a + 8, b } : null; portada.suelo = b; }
  // Android puede agrandar la letra de la página: el rótulo mantiene su tamaño y las filas que no quepan se encogen lo justo.
  const regla = document.createElement('span'); regla.textContent = 'CHESS M8 CHESS M8'; regla.style.cssText = 'position:fixed;left:-3000px;top:0;visibility:hidden;white-space:nowrap;font:700 40px/1 sans-serif'; regla.ariaHidden = 'true'; document.body.append(regla);
  function encaja() {
    gc.save(); gc.font = '700 40px sans-serif'; const z = regla.offsetWidth / gc.measureText(regla.textContent).width; gc.restore(); document.documentElement.style.setProperty('--z', z > 0.5 && z < 4 ? z.toFixed(3) : 1);
    for (const f of document.querySelectorAll('.modos,.util,.diario')) { f.style.setProperty('--k', 1); for (let i = 0; i < 3 && f.scrollWidth > f.clientWidth + 2; i++) f.style.setProperty('--k', (f.style.getPropertyValue('--k') * f.clientWidth / f.scrollWidth * 0.985).toFixed(3)); }
  }
  function mideCine() { const d = min(D, Math.sqrt(2.3e6 * FXq / (W * H))), c = $('cine'); cine.d = max(0.6, d); c.width = round(W * cine.d); c.height = round(H * cine.d); cine.o.mide(W, H, cine.d); }
  let FXq = 1;                                                     // calidad de las cinemáticas: baja sola si el equipo no llega

  function ve(p, compras) {
    enTienda = !!compras; $('tPanel').hidden = $('tPiezas').hidden = !enTienda; $('vitrina').querySelector('.texto').hidden = enTienda; if (p === 'inicio') pon(mia(), null);
    pantalla = p; document.body.dataset.pantalla = p; entra = seg();
    $('inicio').hidden = p !== 'inicio'; $('juego').hidden = p !== 'juego'; $('vitrina').hidden = p !== 'vitrina'; $('mesa').hidden = p !== 'juego'; $('escena').style.visibility = p === 'inicio' || p === 'carga' ? 'visible' : 'hidden'; $('fin').hidden = true; $('esperaMesa').hidden = true;
    mide(); if (p === 'inicio') { menuInicio(); Sonido.agacha(1); Sonido.musica('mus_menu', { v: 0.8 }); }
  }

  // ---- Bucle principal ----
  let antes = 0, dtMedio = 0.016;
  function cuadro() {
    requestAnimationFrame(cuadro);
    const a = seg(), dt = min(0.1, a - antes); antes = a;
    try {
      if (rueda) return;                                                                  // el vídeo usa los mismos pinceles
      if (cine) {
        if (a - cine.v > 0.12) cine.t0 += a - cine.v - 0.05; cine.v = a;                  // tras un tirón la escena continúa, no salta
        const t = a - cine.t0; cine.o.suena(t); cine.o.pinta(gc, t); if (cine.cada) cine.cada(t);
        cine.n++; if (cine.n > 6) { dtMedio += (dt - dtMedio) * 0.06; if (cine.n % 24 === 0) adapta(); }
        if (t >= cine.o.dur) cierraCine();
      } else if (pantalla === 'inicio') { portada.quieta = aj.calma; portada.pinta(a, a - entra); }
      else if (pantalla === 'vitrina') vitrina.pinta(a, dt, vitrina.zona);
      else if (pantalla === 'juego') { tab.reducido = aj.calma; tab.tema = aj.tema; tab.medallas = aj.medallas; tab.ocupado = false; tab.turno = P && !P.fin ? (P.juego.t > 0 ? 'w' : 'b') : null; tab.nombres = TEXTOS[aj.idioma]; tab.pinta(a); reloj(dt); pintaElegida(); }
    } catch (e) { if (!cuadro.dicho) { cuadro.dicho = true; console.error(e); } if (cine) cierraCine(); }
  }
  const RITMO = [[30, 60], [20, 30], [12, 18], [9, 13]]; let nivelFX = 0;       // dibujos por segundo de cada personaje, según el equipo
  function adapta() {
    if (dtMedio > 0.03 && nivelFX < 3) { nivelFX++; [FX.hz, FX.hz2] = RITMO[nivelFX]; if (nivelFX > 1) FXq = max(0.4, FXq * 0.7); dtMedio = 0.02; mideCine(); }
  }

  // ---- Cinemáticas ----
  function reproduce(o, op) {
    op = op || {}; const c = $('cine'); c.hidden = false; c.classList.remove('sale'); $('saltar').hidden = !op.salta || (M.saltos || 0) > 5;
    return new Promise((fin) => { const a = seg(); cine = { o, t0: a, v: a, n: 0, fin, op, cada: op.cada }; dtMedio = 0.02; mideCine(); if (o.calienta) o.calienta(); else if (o.hornea) o.hornea(); o.pinta(gc, 0); cine.t0 = cine.v = seg(); });
  }
  function cierraCine(ya) {
    if (!cine) return; const x = cine, c = $('cine'); cine = null; $('saltar').hidden = true; tab.fondo = tab.fondo || null;
    if (ya) { c.hidden = true; c.width = c.height = 1; } else { c.classList.add('sale'); setTimeout(() => { if (!cine) { c.hidden = true; c.classList.remove('sale'); c.width = c.height = 1; } }, 230); }
    x.fin();
  }
  function salta() { if (!cine) return; if (cine.op.alSaltar) { cine.op.alSaltar(); return; } if (!cine.op.salta) return; M.saltos = (M.saltos || 0) + 1; guarda(); Sonido.calla(); cierraCine(); }
  $('cine').addEventListener('pointerdown', (e) => { e.preventDefault(); Sonido.arranca(); salta(); });

  // ---- Skins ----
  // Cada skin es un reparto completo; sin skin salen las máscaras yokai. Los archivos de un reparto se piden la primera vez que hace falta.
  let enTienda = false; const mia = () => (Tienda.tiene(aj.skin) ? aj.skin : null), familia = (s) => (Reparto.IDS.includes(s) ? s : 'yokai');
  const pedidos = {}, gestuales = {};
  const reparto = (f) => pedidos[f] || (pedidos[f] = Reparto.carga(f).then(() => { Vinetas.llega(); }).catch((e) => { delete pedidos[f]; throw e; }));
  const gestos = (f) => gestuales[f] || (gestuales[f] = Reparto.cargaGestos(f).catch((e) => { delete gestuales[f]; throw e; }));
  const puestas = () => [...new Set([Reparto.puesta.w, Reparto.puesta.b])], listos = () => puestas().every((f) => Reparto.lista(f));
  // Viste a los dos bandos. Mientras llega un reparto se ven las máscaras yokai.
  function pon(w, b) {
    w = familia(w); b = familia(b); if (w === Reparto.puesta.w && b === Reparto.puesta.b) return; Reparto.viste(w, b); const olvida = () => { delete caras.w; delete caras.b; if (P && pantalla === 'juego') { tab.listas = ''; pintaHud(); } }; olvida(); if (!listos()) Promise.all(puestas().map(reparto)).then(olvida).catch(() => 0);
  }
  // En una partida la skin va con mi color; el rival en línea trae la suya y en la misma pantalla la llevan los dos.
  function vistePartida() {
    const es = Mo.te.estela && Pase.abierto(Mo.te, 'estela', Mo.te.estela, Tienda.tiene) ? Mo.te.estela : ''; tab.estelas = { w: !P || P.color === 'b' ? '' : es, b: !P || P.color === 'w' ? '' : es };
    if (!P || guiado()) { pon(null, null); return; } const s = P.prueba || mia(); if (!P.color) { pon(s, s); return; }
    const q = P.modo === 'linea' && P.mesa && P.mesa.rival && P.mesa.rival.p.sk, r = Catalogo.lista.includes(q) ? q : null; pon(P.color === 'w' ? s : r, P.color === 'w' ? r : s);
  }

  let nDuelo = floor(Math.random() * 2);
  // v: 'P', el ataque de la pieza, o 'S', el remate especial de su reparto. Sin decirlo se van turnando.
  // Las descargas pueden tardar: si mientras tanto se cambió de partida o de pantalla, la escena ya no toca.
  const sigueAqui = () => { const id = turnoId, donde = pantalla; return () => id === turnoId && donde === pantalla && !cine; };
  async function duelo(tA, bA, tV, bV, corto, v, fA) {
    const toca = sigueAqui(), f = fA || Reparto.puesta[bA], fV = Reparto.puesta[bV]; await Promise.all([f, fV].flatMap((x) => [reparto(x), gestos(x)])); if (!toca()) return; if (!v) v = M.vR[tA] = M.vR[tA] === 'P' ? 'S' : 'P';
    const o = new Duelo({ tA, bA, tV, bV, v, fA: f, fV, idioma: aj.idioma, reducido: aj.calma, corto, W, H, dpr: 1, voces: aj.voces, vibra: vibra() }); let visto = false;
    nDuelo = (nDuelo + 1) % 2; Sonido.agacha(0.08); Sonido.golpeMusical(`duelo_${f}${nDuelo + 1}`, 0.95);
    await reproduce(o, { salta: true, cada: (t) => { if (t > o.golpe) visto = true; } }); Sonido.cortaGolpe(); Sonido.agacha(1); if (visto) { M.est.remates[f + ':' + (v === 'S' ? 'S' : tA)] = 1; celebra(); }
  }
  const vibra = () => aj.vibra && !!navigator.vibrate, tiembla = (x) => { if (vibra()) try { navigator.vibrate(x); } catch (e) { /* sin vibración */ } };
  async function victoria(bando, motivo, botones) {
    const toca = sigueAqui(); await Promise.all(puestas().flatMap((x) => [reparto(x), gestos(x)])); if (!toca()) return;
    const o = new Victoria({ bando, motivo, idioma: aj.idioma, reducido: aj.calma, W, H, dpr: 1 }); o.dur = Infinity;
    Sonido.agacha(1); Sonido.musica('mus_final', { bucle: false, ya: true, reinicia: true }); let himno = false;
    const alSaltar = () => { const t = seg() - cine.t0; if (t < o.grupo - 0.1) { Sonido.calla(); cine.t0 = seg() - o.grupo; o.is = o.sonidos.findIndex((s) => s[0] >= o.grupo - 0.01); } else if (t > o.menu) botones(true); };
    const fiesta = !aj.calma && Mo.te.efecto && (!P || !P.color || P.color === bando) ? Mo.te.efecto : '';
    return reproduce(o, { alSaltar, cada: (t) => { if (fiesta && t > 0.6) { gc.setTransform(cine.d, 0, 0, cine.d, 0, 0); gc.globalAlpha = 1; Festejos.pinta(gc, fiesta, t - 0.6, W, H); } if (!himno && t >= o.desfile) { himno = true; Sonido.musica('mus_victoria', { ya: true, reinicia: true, bucle: true }); } if (t > o.menu && $('fin').hidden) botones(true); } });
  }

  // ---- Carga de personajes ----
  // El menú solo espera a los dos reyes; lo demás llega después. Una partida espera solo a los dos repartos que juegan.
  async function carga() {
    const L = ['yokai/wK', 'yokai/bK']; let n = 0; const paso = () => { n++; $('barra').style.transform = `scaleX(${n / L.length})`; }, kanji = 'CHESSM8JAQUTORLDW¡!K' + DueloKit.KANJI;
    const letras = Promise.race([Promise.all([document.fonts.load('100px "Dela Gothic One"', kanji), document.fonts.load('700 20px "Zen Kaku Gothic New"', 'abc'), document.fonts.load('900 20px "Zen Kaku Gothic New"', 'abc')]), espera(2.5)]).catch(() => {});
    await Promise.all([letras, ...L.map((i) => Trazos.carga(i).then(paso, () => Trazos.carga(i).then(paso)))]);
  }
  const ejercitos = () => Promise.all(puestas().map(reparto));
  async function cargaResto() {
    const intenta = (p) => p.catch(() => 0); await intenta(reparto('yokai')); await intenta(Promise.all([mia() ? reparto(mia()) : 0, gestos('yokai')])); if (mia()) await intenta(gestos(mia()));
    listoTodo = true; for (const s of Catalogo.lista) await intenta(Promise.all(['w', 'b'].map((b) => Trazos.carga(`${s}/${b}K`)))); Vinetas.llega();
  }

  // ---- Diálogos ----
  const abreD = (id) => new Promise((ok) => { const d = $(id); d.returnValue = ''; d.onclose = () => ok(d.returnValue); d.showModal(); cabe(); for (const x of [d, d.firstElementChild]) if (x) x.scrollTop = 0; clic(); });
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d && d.id !== 'dCorona' && d.id !== 'dTablas') d.close('no'); }));
  async function pregunta(t, nota, si, no) { $('pTitulo').textContent = t; $('pNota').textContent = nota; $('pSi').textContent = si; $('pNo').textContent = no || T('cancelar'); return (await abreD('dPregunta')) === 'si'; }

  // ---- Partida ----
  // P: { modo:'ia'|'claude'|'local'|'linea', juego, ucis, sans, color, nivel, modelo, reloj:{w,b}|null, fin, mesa }
  const solo = () => P.modo === 'ia' || P.modo === 'claude';                    // el rival no es una persona
  // La música de la mesa es la del reparto con el que juego.
  const suenaMesa = () => Sonido.musica('mus_' + Reparto.puesta[(P && P.color) || 'w'], { v: 0.62 });
  function nueva(o) {
    entrando = null; Eq.dejaEntrar(); callaClaude(); dejaRepaso(); Mo.sueltaPoder(); turnoId++; ocupado = false; const va = o.mesa ? o.mesa.va : o.va || '', mazo = o.mazo || (va === 'p' ? { w: '1234', b: '1234' } : null), hc = Ayuda.limpia(o.mesa ? deVentaja(o.mesa) : o.hc), fen = o.fen || Ayuda.fen(hc), j = new Ajedrez.Juego(fen, mazo, o.dob && !o.dob.md ? { w: [0, 0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0, 0] } : null);
    P = Object.assign({ modo: 'local', juego: j, ucis: [], sans: [], caidas: [], color: null, nivel: 1, reloj: null, fin: null, mesa: null }, o, { juego: j, ucis: [], sans: [], caidas: [], va, mazo, hc, fen });
    P.reloj = o.reloj ? Object.assign({}, o.reloj) : o.min ? Ayuda.reloj(o.min, hc) : null; Eq.suelta(); Eq.pintaBolsa();
    for (const u of o.ucis || []) { const m = Eq.lee(j, u); if (!m) break; anota(m); }
    vistePartida(); if (P.mesa && P.mesa.min) { const m = P.mesa; P.min = m.min; P.reloj = m.relojDe(m) || Ayuda.reloj(m.min, hc); P.marca = P.ucis.length ? m.hx || Date.now() : 0; }
    if (!P.escena) { M.nEsc = ((M.nEsc || 0) + 1) % Escenas.NOMBRES.length; P.escena = Escenas.NOMBRES[M.nEsc]; } tab.flecha = null; tab.cambio = null; escenario();
    if (P.modo !== 'reto') Mo.dejaReto(); $('juego').classList.toggle('guiada', guiado()); $('guia').hidden = !guiado(); if (guiado()) pintaGuia();
    tab.gira = P.color ? P.color === 'b' : P.modo === 'local' && aj.gira ? j.t < 0 : false; tab.sel = -1; tab.destinos = []; tab.cursor = -1;
    tab.viaje = null; tab.zoom = { k: 1, x: 0, y: 0 }; pintaLupa(1); if (pantalla === 'juego' && P.modo === 'reto') mide(); else ve('juego'); ponTablero(); Mo.pintaPoderes(); suenaMesa(); for (const f of puestas()) gestos(f).catch(() => 0); Sonido.precargaMusica(puestas().flatMap((f) => ['duelo_' + f + 1, 'duelo_' + f + 2]));
    if (!M.gestos && !guiado() && P.modo !== 'dobles' && !P.torneo && matchMedia('(pointer:coarse)').matches) { M.gestos = 1; avisoMapa(T('gestos'), -1, 6); }
    if (!P.ucis.length && !guiado() && !P.fin) { Sonido.toca('gong', { v: 0.6 }); Mo.habla(0); if (hc) { cola.push([T('hcTitulo'), T('hcBando', T(hc.q === 'w' ? 'blancas' : 'negras')) + ' ' + partesVentaja(hc, P.min || (P.mesa && P.mesa.min))]); brinda(); } } salva(); if (listos()) { sigue(); return; }
    const id = turnoId, lista = () => { if (id !== turnoId) return; ocupado = false; pintaHud(); sigue(); }; ocupado = true; pintaHud(); ejercitos().then(lista, () => espera(1.5).then(() => ejercitos()).then(lista, () => { if (id === turnoId) $('estado').textContent = T('sinEjercito'); }));
  }
  // Pone el escenario de la partida y su fase, según las piezas que quedan.
  function escenario(ahora) { const j = rep ? rep.j : P.juego; let n = -2; for (let c = 0; c < 128; c++) if (!(c & 136) && j.b[c]) n++; tab.ponEscena(aj.escena === 'auto' ? P.escena : aj.escena, guiado() ? 0 : Escenas.fase(n), ahora); }
  function anota(m) {
    const j = P.juego, b = j.t > 0 ? 'w' : 'b'; P.sans.push([j.san(m, true), j.san(m, false)]); P.ucis.push(j.uci(m)); P.caidas.push(CAP(m) ? otro(b) + LETRA[CAP(m)] : null); j.haz(m); P.ult = [FL(m) > 4 ? A(m) : DE(m), A(m)];
  }
  function ponTablero() { tab.pon(P.juego); tab.fondo = null; escenario(); marcas(); pintaHud(); }
  function rey(b) { const k = tab.piezas.find((p) => p.t === 'K' && p.b === b && !p.muerta); return k ? k.c : -1; }
  function marcas() {
    const j = P.juego; tab.guia = -1; tab.mitad = P.modo === 'dobles' ? Eq.franja() : null; tab.ultima = P.ucis.length ? P.ult : null; tab.jaque = j.jaque() ? rey(j.t > 0 ? 'w' : 'b') : -1; tab.niebla = nublado() ? { b: P.color, v: j.ve(P.color === 'w' ? 1 : -1) } : null;
    if (tab.niebla && (j.t > 0 ? 'w' : 'b') === P.color) { if (tab.ultima && !tab.ultima.every((c) => tab.niebla.v[c])) tab.ultima = null; } if (tab.niebla && tab.jaque >= 0 && !tab.niebla.v[tab.jaque]) tab.jaque = -1;
  }
  const nublado = () => P.va === 'n' && !!P.color && !P.fin && !rep;
  // Casillas de una jugada escrita; un poder que cae en una casilla solo marca esa.
  const casillas = (u) => { const a = Ajedrez.casilla(u.slice(2, 4)); return [u[4] >= '2' && u[4] <= '4' ? a : Ajedrez.casilla(u.slice(0, 2)), a]; }, esPoder = (u) => u[4] >= '1' && u[4] <= '4';
  function salva() { if (!P || guiado() || P.modo === 'dobles' || P.modo === 'archivo') { guarda(); return; } if (P.modo === 'linea') M.mesa = P.fin && !P.mesa ? null : Object.assign({ hora: Date.now() }, P.mesa.copia()); else if (P.fin || P.ucis.length) M.partida = P.fin ? null : { modo: P.modo, min: P.min, ucis: P.ucis, color: P.color, nivel: P.nivel, modelo: P.modelo, reloj: P.reloj, escena: P.escena, ofrecio: P.ofrecio, fen: P.fen, mazo: P.mazo, va: P.va, riv: P.riv, fuerza: P.fuerza, av: P.av, hc: P.hc }; guarda(); }

  const mueveYo = () => P && !P.fin && !ocupado && !cine && (P.modo === 'local' || (P.modo === 'leccion' && !P.hecha) || (P.modo === 'reto' && !P.hecha && P.color === (P.juego.t > 0 ? 'w' : 'b')) || (P.color === (P.juego.t > 0 ? 'w' : 'b') && (solo() || P.modo === 'dobles' ? P.modo !== 'dobles' || (Eq.vivo() && Eq.meToca()) : (P.mesa.rival && !P.mesa.pendientes().length))));

  async function juega(m, op) {
    op = op || {}; if (ocupado || P.fin) return; ocupado = true; tab.flecha = null; tab.guia = -1; if (P.modo !== 'claude') globo(''); const id = turnoId, j = P.juego, b = j.t > 0 ? 'w' : 'b', de = DE(m), a = A(m), u = j.uci(m), pz = tab.en(de); tab.sigueA([de, a], seg()); if (tab.viaje) pintaLupa(tab.viaje.a[0]);
    const cap = FL(m) === 2 ? a + (b === 'w' ? 16 : -16) : a, vic = CAP(m) ? tab.en(cap) : null; tab.sel = -1; tab.destinos = []; tab.sobre = -1; tab.arrastre = null; tab.jaque = -1;
    cuentaReloj(b, op.remota); anota(m); if (P.modo === 'linea') { if (op.remota) { if (P.reloj) P.mesa.x = xReloj(); P.mesa.aplicada(u); } else P.mesa.juega(u, P.reloj ? xReloj() : null); } else if (P.modo === 'dobles' && !op.remota) Eq.mueve(u); apunta(m, b); salva(); pintaHud(); di(nublado() && b !== P.color ? T('oculta') : `${FL(m) > 3 ? (FL(m) === 8 ? T(LETRA[PRO(m)]) : T('pod' + (FL(m) - 3))) : T(pz.t)} ${T(b)}: ${P.sans[P.sans.length - 1][aj.idioma === 'es' ? 0 : 1]}`);
    const vivo = () => id === turnoId;
    if (FL(m) === 8) { Sonido.toca('magic', { v: 0.7 }); Sonido.toca('thud', { v: 0.6 }); tab.poder(m, b, seg()); await espera(aj.calma ? 0.1 : 0.3); if (!vivo()) return;
    } else if (FL(m) > 3) {
      avisoMapa(T('pod' + (FL(m) - 3)), -1, 1.3); Sonido.toca('magic', { v: 0.9 }); if (FL(m) === 5) { tiembla(50); Sonido.toca('impact5', { v: 0.9 }); Sonido.toca('glass21', { v: 0.7 }); } tab.poder(m, b, seg()); await espera(aj.calma ? 0.3 : 0.7); if (!vivo()) return;
    } else if (vic && aj.duelos && P.modo !== 'dobles' && !document.hidden && !(P.modo === 'reto' && Mo.R && Mo.R.tipo === '60')) {
      tab.ultima = [de, cap]; Sonido.toca('whoosh1', { v: 0.7 }); await espera(op.arrastrada ? 0.05 : tab.mueve(pz, a, seg(), { asalto: true })); if (!vivo()) return;
      try { await duelo(pz.t, b, vic.t, vic.b, aj.duelos === 1 || !!P.torneo); } catch (e) { console.error(e); cierraCine(true); } if (!vivo()) return;
      vic.muerta = true; pz.c = a; tab.pisa(pz, seg(), 1.3); tab.estalla(cap, vic.b, seg()); Sonido.toca('thud', { v: 0.8 });
    } else {
      let d = 0; if (op.arrastrada) { pz.c = a; tab.pisa(pz, seg(), 0.9); } else { d = tab.mueve(pz, a, seg()); if (pz.t === 'N') Sonido.toca('whoosh4', { v: 0.45 }); }
      if (FL(m) === 3) { const r = a > de ? [a + 1, a - 1] : [a - 2, a + 1], to = tab.en(r[0]); if (to) d = max(d, tab.mueve(to, r[1], seg(), { retraso: 0.12 })); }
      await espera(d); if (!vivo()) return;
      if (vic) { vic.muerta = true; tab.estalla(cap, vic.b, seg()); tiembla(35); Sonido.toca('hit2', { v: 1 }); Sonido.toca('glass21', { v: 0.7 }); } else Sonido.toca(pz.t === 'N' || pz.t === 'R' ? 'thud' : 'bamboo', { v: 0.75, r: 0.94 + 0.03 * (a % 5) });
    }
    if (PRO(m) && FL(m) !== 8) { pz.t = LETRA[PRO(m)]; Sonido.toca('magic', { v: 0.9 }); tab.brilla(a, seg()); }
    marcas(); if (vic) escenario(seg()); const e = j.estado(); if (e.jaque && (!e.fin || P.modo === 'leccion') && P.modo !== 'reto') { aviso(T('jaque')); tiembla([20, 40, 20]); Sonido.toca('dabell', { v: 0.9 }); Sonido.toca('impact5', { v: 0.6 }); await espera(aj.calma ? 0.2 : 0.55); if (!vivo()) return; }
    if (P.modo === 'local' && aj.gira && !e.fin) { await espera(0.3); if (!vivo()) return; tab.gira = j.t < 0; tab.fondo = null; }
    if (P.color && !e.fin) { if (b !== P.color) { if (e.jaque) Mo.habla(3, 0.7); else if (vic) Mo.habla(1, 0.4); } else if (vic) Mo.habla(2, 0.35); }
    ocupado = false; if (P.modo === 'linea' && P.reloj) P.marca = P.mesa.hx = Date.now(); pintaHud(); salva(); sigue();
  }
  // Estadísticas de quien juega en este dispositivo.
  function apunta(m, b) { if (guiado() || (P.modo !== 'local' && b !== P.color)) return; Mo.jugada(m, P); const e = M.est; if (CAP(m)) e.capturas++; if (PRO(m) && FL(m) !== 8) e.coronas++; if (FL(m) === 2) e.paso++; if (P.juego.jaque()) e.jaques++; celebra(); }
  function aviso(t) { const e = $('aviso'); e.textContent = t; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); }

  function sigue() {
    if (!P || ocupado) return; if (P.fin) return; if (P.modo === 'leccion') { if (P.ucis.length) aprendida(); return; } if (P.modo === 'reto') { Mo.trasJugada(); return; } if (P.modo === 'dobles') { Eq.sigue(); return; } const e = P.juego.estado();
    if (e.fin) { acaba(e.gana ? { tipo: 'mate', gana: e.gana > 0 || e.gana === 'w' ? 'w' : 'b' } : { tipo: e.tipo }); return; }
    if (P.mazo && mueveYo() && !e.legales.length) globo(T('poSalva'), null, T('poderes'));
    if (P.modo === 'linea') { alMesa(); return; }
    if (solo() && P.color !== (P.juego.t > 0 ? 'w' : 'b')) { if (P.modo === 'claude') piensaClaude(); else piensa(); } else ayuda();
  }

  // ---- Ayuda por colores ----
  // 1 avisa de lo malo, 2 colorea todo, 3 señala qué pieza mover, 4 dice la jugada y por qué. Nunca en torneos, retos ni con niebla; en línea, solo si la mesa la permite.
  function nivelAyuda() { if (!P || P.fin || rep || guiado() || P.torneo || P.va === 'n' || P.modo === 'dobles' || P.modo === 'archivo' || (P.modo === 'linea' && !P.mesa.ay) || (P.hc && P.hc.a && P.hc.q === (P.juego.t > 0 ? 'w' : 'b'))) return 0; return aj.ayuda; }
  async function ayuda() {
    if (!P || !mueveYo() || !nivelAyuda()) { pintaAyuda(); return; } const k = P.ucis.join(), id = turnoId, q = P; if (q.val && q.val.k === k) { pintaAyuda(); return; } if (q.mira === k) return; q.mira = k;
    const x = await consejo({ jugadas: P.ucis.slice(), fen: P.fen, mazo: P.mazo, todas: 160 }, () => { const j = monta(q.ucis, { fen: q.fen, mazo: q.mazo }); return { v: Ajedrez.valora(j, 60).map(([m, v]) => [j.uci(m), v]) }; }); if (q.mira === k) q.mira = null; if (id !== turnoId || P !== q || q.ucis.join() !== k) return; q.val = Object.assign({ k }, Ayuda.clases(x.v)); pintaAyuda();
  }
  const valorada = () => (P && P.val && P.val.k === P.ucis.join() && nivelAyuda() ? P.val : null);
  function pintaAyuda() {
    const v = mueveYo() ? valorada() : null, n = v ? nivelAyuda() : 0, c = Ajedrez.casilla; tab.guia = n > 2 && v.mejor ? c(v.mejor.slice(0, 2)) : -1; if (tab.sel >= 0) tab.destinos = destinos(tab.sel);
    if (n > 3 && v.mejor) { tab.flecha = [c(v.mejor.slice(0, 2)), c(v.mejor.slice(2, 4))]; tab.flechaAy = true; if (P.dicha !== v.k) { P.dicha = v.k; explica(v); } } else if (tab.flechaAy) { tab.flechaAy = false; tab.flecha = null; }
  }
  // El motivo espera a que termine de hablar el rival.
  async function explica(v) { const q = P, vale = () => P === q && valorada() === v && nivelAyuda() > 3 && mueveYo(); for (let i = 0; i < 12 && vale() && !$('globo').hidden; i++) await espera(0.5); if (vale() && $('globo').hidden) dicePista(v.mejor); }
  function dicePista(u) { const [k, p] = Repaso.motivo(P.juego, u); globo(`${u.slice(0, 2)} → ${u.slice(2, 4)}. ${T(k, p ? T(p).toLowerCase() : '')}`, null, T('pista')); }
  // Ventaja de una mesa en línea, según el color que lleva ahora cada asiento.
  function deVentaja(m) { const x = Ayuda.lee(m.vj); return x ? Object.assign({ q: m.color(x.s) }, x) : null; }

  // ---- Máquina: en un Worker; si no se puede, en el hilo principal ----
  // Dos talleres: el rival piensa en uno; pistas, tablas y repaso usan el otro.
  function taller() {
    let w = null, roto = false, n = 0; const E = new Map(), rompe = () => { roto = true; if (w) w.terminate(); w = null; const L = [...E.values()]; E.clear(); for (const x of L) { clearTimeout(x.lim); x.ok(x.aqui()); } };
    return (q, aqui) => (roto ? espera(0.05).then(aqui) : new Promise((ok) => {
      try { if (!w) { w = new Worker(Ruta('js/ajedrez.js')); w.onerror = rompe; w.onmessage = (e) => { const x = E.get(e.data.id); if (x) { E.delete(e.data.id); clearTimeout(x.lim); x.ok(e.data); } }; } } catch (e) { roto = true; ok(aqui()); return; }
      const id = ++n; E.set(id, { ok, aqui, lim: setTimeout(rompe, 12000) }); w.postMessage(Object.assign({}, q, { id }));
    }));
  }
  const rival = taller(), consejo = taller(), monta = (U, x) => { const j = new Ajedrez.Juego(x && x.fen, x && x.mazo); for (const u of U) j.haz(j.deUci(u)); return j; };
  function pideJugada() {
    const U = P.ucis.slice(), x0 = { fen: P.fen, mazo: P.mazo }, q = RIVALES[P.riv], nivel = P.fuerza != null ? P.fuerza : q ? q.f : P.nivel, estilo = q ? q.e : ''; return rival({ jugadas: U, fen: x0.fen, mazo: x0.mazo, nivel, estilo, semilla: (Date.now() ^ (U.length * 7919)) >>> 0 }, () => { const j = monta(U, x0), m = Ajedrez.decide(j, min(1, nivel), Math.random, estilo); return { uci: m ? j.uci(m) : '' }; }).then((x) => x.uci);
  }
  // Máquina del 2 contra 2: puede haber hasta tres a la vez, y todas usan el mismo taller.
  const piensaDoble = (q) => (q.mitad != null ? rival({ jugadas: q.jugadas, mitad: q.mitad, nivel: q.nivel, semilla: (Date.now() ^ (Math.random() * 1e9)) >>> 0 }, () => { const j = monta(q.jugadas, null), m = Ajedrez.decideMitad(j, 0, Math.random, q.mitad); return { uci: m ? j.uci(m) : '' }; }) : rival({ fen: q.fen, bolsa: q.bolsa, jugadas: [], nivel: q.nivel, quiere: q.quiere, semilla: (Date.now() ^ (Math.random() * 1e9)) >>> 0 }, () => { const j = new Ajedrez.Juego(q.fen, null, q.bolsa), m = Ajedrez.decideDoble(j, 0, Math.random, q.quiere); return { uci: m ? j.uci(m) : '' }; })).then((x) => x.uci);
  // Mejor jugada y valoración (centipeones para las blancas) tras las jugadas U.
  const analiza = (U, ms, x0 = { fen: P.fen, mazo: P.mazo }) => consejo({ jugadas: U, ms, fen: x0.fen, mazo: x0.mazo }, () => { const j = monta(U, x0), x = Ajedrez.analiza(j, min(ms, 90)); return { uci: x.m ? j.uci(x.m) : '', v: x.v }; });
  async function piensa() {
    const id = turnoId, n = P.ucis.length, t = seg(); P.pensando = true; pintaHud(); const u = await pideJugada(); await espera(max(0, 0.55 - (seg() - t)));
    if (id !== turnoId || P.fin || P.ucis.length !== n) return; P.pensando = false; const m = u && P.juego.deUci(u); if (m) juega(m);
  }

  // ---- Claude ----
  let aborta = null, quitaGlobo = 0;
  function callaClaude() { if (aborta) { const a = aborta; aborta = null; a.abort(); } globo(''); }
  // Bocadillo de Claude: una frase que se va sola, o un aviso con botones que espera respuesta.
  function globo(txt, botones, quien) {
    clearTimeout(quitaGlobo); $('globo').hidden = !txt; $('globo').className = botones ? '' : 'frase'; $('gTexto').textContent = txt || ''; $('gNombre').textContent = quien || 'Claude'; $('gBotones').hidden = !botones; if (!txt) return; di((quien || 'Claude') + ': ' + txt);
    $('gBotones').replaceChildren(...(botones || []).map(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'losa ' + (i ? 'baja' : 'rojo'); b.textContent = T(t); b.onclick = () => { clic(); globo(''); f(); }; return b; }));
    if (!botones) quitaGlobo = setTimeout(() => globo(''), 3500 + txt.length * 55);
  }
  // La máquina hace esta jugada (o, si Claude ya no puede jugar, toda la partida).
  function relevo(siempre) { callaClaude(); if (!P || P.fin || !solo()) return; P.atasco = false; P.nivel = 2; if (siempre) { P.modo = 'ia'; salva(); } piensa(); }
  async function piensaClaude() {
    callaClaude(); const id = turnoId, n = P.ucis.length, t = seg(), ac = (aborta = new AbortController()); P.atasco = false; P.pensando = true; pintaHud();
    const vale = () => aborta === ac && id === turnoId && P && !P.fin && P.ucis.length === n, lento = setTimeout(() => { if (vale()) globo(T('claudeTarda'), [['maqJuega', () => relevo()]]); }, 20000);
    let r = null, code = ''; try { r = await Claude.juega(P.juego, P.sans.map((s) => s[1]), { modelo: P.modelo, idioma: aj.idioma, signal: ac.signal }); } catch (e) { code = (e && e.code) || 'otro'; } clearTimeout(lento);
    await espera(max(0, 0.55 - (seg() - t))); if (!vale()) return; aborta = null; globo('');
    if (code) {
      P.pensando = false; P.atasco = true; pintaHud(); const no = Claude.negado(code); if (no) { $('bClaude').hidden = true; pintaModos(); }
      globo(T(no ? 'cPermiso' : code === 'rate_limited' ? 'cLimite' : code === 'session_expired' ? 'cSesion' : 'cFallo'), no ? [['maqJuega', () => relevo(true)]] : [['reintentar', () => { if (P && !P.fin && P.ucis.length === n) piensaClaude(); }], ['maqJuega', () => relevo()]]); return;
    }
    const real = Claude.nombre(r.aplicado), pedido = Claude.modelo(P.modelo).nombre, cambio = real && real !== pedido && P.real !== real; if (real) P.real = real;
    if (!r.m) { globo(T('cImposible')); piensa(); return; }
    P.pensando = false; await juega(r.m); if (id !== turnoId || !P || P.fin) return; if (cambio) globo(T('otroModelo', real, pedido)); else if (r.frase) globo('«' + r.frase + '»');
  }
  // Retoma una partida guardada; si era contra Claude y aquí no está, sigue la máquina.
  async function continua(p) {
    if (p.modo !== 'claude') { nueva(p); return; }
    const id = turnoId, hay = await Promise.race([Claude.disponible(), espera(4)]); if (id !== turnoId || pantalla !== 'inicio' || document.querySelector('dialog[open]')) return;   // mientras tanto se eligió otra cosa
    if (hay) nueva(p); else nueva(Object.assign({}, p, { modo: 'ia', nivel: 2 })), globo(T('claudeNo'));
  }

  // ---- Fin de partida ----
  async function acaba(f) {
    if (P.fin) return; callaClaude(); Mo.sueltaPoder(); const oculto = nublado(); P.fin = f; P.pensando = false; if (oculto) marcas(); const id = turnoId; ocupado = true; tab.sel = -1; tab.destinos = []; tab.flecha = null; if ($('dCorona').open) $('dCorona').close(); archiva(f); salva(); pintaHud(); Mo.pintaPoderes(); const dice = f.gana && P.color && Mo.habla(f.gana === P.color ? 5 : 4); await espera(dice ? 1.9 : f.tipo === 'mate' ? 0.8 : 0.35); if (id !== turnoId) return; ocupado = false; if (P.av != null && Mo.finPiso(P, f)) return;
    if (f.gana) { di(T('f' + { mate: 'Mate', tiempo: 'Tiempo', abandono: 'Abandono', ausencia: 'Ausencia' }[f.tipo], T(f.gana))); finalEpico(); return; }
    Sonido.toca('bell', { v: 0.8 }); $('tMotivo').textContent = T(f.tipo); $('tOtra').textContent = P.torneo ? T('toVolver') : P.modo === 'linea' ? T('revancha') : T('otra'); di(T('tablas') + '. ' + T(f.tipo));
    const r = await abreD('dTablas'); if (id !== turnoId) return; if (r === 'otra') otraVez(); else if (r === 'menu') alMenu(); else if (r === 'ver') repasa();
  }
  // Guarda la partida para repasarla y la suma a las estadísticas, una sola vez.
  function archiva(f) {
    if (P.ucis && P.ucis.length > 1) Instala.partida();
    if (P.torneo) Eq.resultado(P, f); if (P.modo === 'dobles') { Mo.finPartida(P, f); return; } if (guiado() || P.modo === 'archivo' || P.ucis.length < 2 || (P.mesa && P.mesa.s < 0)) return; const llave = P.mesa ? P.mesa.codigo + ':' + P.mesa.g + ':' + P.mesa.k : ''; if (llave && M.contada === llave) return; if (llave) M.contada = llave;
    const u = P.sans[P.sans.length - 1]; Logros.partida(M.est, { modo: P.av != null ? 'aventura' : P.modo, color: P.color, gana: f.gana || null, nivel: P.nivel, jugadas: P.ucis.length, tipo: f.tipo, sinDama: !!P.color && !P.caidas.includes(P.color + 'Q'), conPeon: !!u && /^[a-h]/.test(u[1]) });
    M.partidas.unshift({ h: Date.now(), m: P.modo, ucis: P.ucis.slice(), nombres: { w: nombreDe('w'), b: nombreDe('b') }, gana: f.gana || '', tipo: f.tipo, color: P.color || 'w', escena: P.escena, fen: P.fen, mazo: P.mazo, va: P.va }); M.partidas.length = min(M.partidas.length, 10); celebra(); Mo.finPartida(P, f);
  }
  function finalEpico() { const id = turnoId; victoria(P.fin.gana, P.fin.tipo, (v) => { $('fin').hidden = !v; $('fRevancha').textContent = P.modo === 'linea' ? T('revancha') : T('otra'); $('fVer').hidden = $('fVideo').hidden = P.modo === 'dobles'; if (v) alMesaFin(); }).then(() => { $('fin').hidden = true; if (id === turnoId && P && P.fin && pantalla === 'juego') suenaMesa(); }); }
  function otraVez() {
    if (P.modo === 'dobles') { Eq.otra(); return; } if (P.torneo) { alMenu(); Eq.muestraT(); return; }
    if (P.modo === 'linea') { if (P.mesa.s < 0) return; P.mesa.pideRevancha(); $('fRevancha').textContent = T('revanchaPedida'); $('fRevancha').disabled = true; alMesa(); return; }
    cierraCine(true); $('fin').hidden = true; if (P.av != null) { alMenu(); Mo.abreAventura(); return; } nueva({ hc: P.hc && (solo() ? Object.assign({}, P.hc, { q: otro(P.hc.q) }) : P.hc), riv: P.riv, va: P.va, modo: P.modo, color: solo() ? otro(P.color) : null, nivel: P.nivel, modelo: P.modelo, min: P.min });
  }
  $('fRevancha').onclick = otraVez; $('fVer').onclick = () => repasa(); $('fMenu').onclick = () => alMenu();
  function alMenu() { entrando = null; Eq.dejaEntrar(); callaClaude(); dejaRepaso(); Mo.sueltaPoder(); Mo.dejaReto(); turnoId++; ocupado = false; if (P && P.modo === 'dobles') Eq.sal(); if (P) { salva(); if (P.mesa) { P.mesa.cierra(); if (P.fin) { M.mesa = null; guarda(); } } } cierraVest(); P = null; Eq.pintaBolsa(); Sonido.calla(); if (cine) cierraCine(true); ve('inicio'); }

  // ---- Reloj ----
  let ultSeg = -1;
  const finTiempo = (g) => (P.juego.b.some((v, c) => !(c & 136) && v && (v > 0) === (g === 'w') && abs(v) !== 6) ? { tipo: 'tiempo', gana: g } : { tipo: 'tiempoTablas' });
  function reloj(dt) {
    if (P && P.modo === 'dobles') { if (Eq.tic(P)) pintaReloj(); return; } if (!P || !P.reloj || P.fin || ocupado || (!P.ucis.length && !(P.modo === 'linea' && P.marca))) return; if (P.modo === 'linea') { relojLinea(); return; } if (document.querySelector('dialog[open]')) return; const b = P.juego.t > 0 ? 'w' : 'b'; P.reloj[b] = max(0, P.reloj[b] - dt); const s = Math.ceil(P.reloj[b]);
    if (s !== ultSeg) { ultSeg = s; pintaReloj(); if (s <= 10 && s > 0) Sonido.toca('tik', { v: 0.6 }); }
    if (P.reloj[b] <= 0) acaba(finTiempo(otro(b)));
  }
  // En línea el tiempo sale de la hora real: no se detiene con un diálogo ni con la pestaña oculta. Cada cual lleva su reloj y
  // publica lo que le queda al mover; el rival lo contrasta con su propia cuenta y deja 6 segundos de margen por la red y los duelos.
  const restante = (b) => P.reloj[b] - (P.marca && !P.fin && (P.juego.t > 0 ? 'w' : 'b') === b ? (Date.now() - P.marca) / 1000 : 0), xReloj = () => ['w', 'b'].map((b) => max(0, round(P.reloj[b] * 10))).join(',');
  function relojLinea() {
    const m = P.mesa, b = P.juego.t > 0 ? 'w' : 'b'; if (!m || !P.marca) return; const q = restante(b), s = Math.ceil(q); if (s !== ultSeg) { ultSeg = s; pintaReloj(); if (s <= 10 && s > 0 && b === P.color) Sonido.toca('tik', { v: 0.6 }); } if (m.s < 0 || m.f) return;
    if (b === P.color ? q <= 0 : q <= -6 && m.enlace && Date.now() - (P.volvio || 0) > 6000) { m.rinde(b === P.color ? 'p' : 't'); alMesa(); }
  }
  function cuentaReloj(b, remota) {
    if (P.modo !== 'linea' || !P.reloj) return; const est = restante(b); let v = max(0.1, est);
    if (remota) { const m = P.mesa, s = [0, 1].find((x) => m.color(x) === b), x = m.enAsiento(s), q = x && m.relojDe(x.p); if (q && q[b] <= P.reloj[b] + 0.2 && q[b] <= max(0, est) + 6) v = max(0.1, q[b]); }
    P.reloj[b] = v; P.marca = 0;
  }
  // Una vez por segundo, también con la pestaña oculta: tiempo agotado y rival que no vuelve.
  setInterval(() => {
    if (!P || P.modo !== 'linea' || P.fin || !P.mesa || P.mesa.s < 0) return; if (P.reloj && document.hidden && !ocupado) relojLinea(); if (!P || P.fin) return;
    if (P.ido && !P.reloj && P.mesa.enlace && !P.avisoIdo && Date.now() - P.ido > ESPERA_RIVAL) { P.avisoIdo = true; globo(T('rivalIdo'), [['reclamar', () => { if (P && !P.fin && P.mesa && !P.mesa.rival) { P.mesa.rinde('v'); alMesa(); } }], ['esperar', () => { if (P) { P.ido = Date.now(); P.avisoIdo = false; } }]], P.rival || T('jugador')); }
  }, 1000);
  let ESPERA_RIVAL = 60000; const ESPERA_AZAR = 12000;
  document.addEventListener('visibilitychange', () => { if (!P || P.modo !== 'linea') return; if (document.hidden) { if (cine && cine.op.salta) cierraCine(true); } else P.volvio = Date.now(); });
  const mmss = (s) => { s = Math.ceil(s); return floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function pintaReloj() { const ab = tab.gira ? 'b' : 'w'; for (const [f, b] of [['fAbajo', ab], ['fArriba', otro(ab)]]) { const r = $(f).querySelector('.reloj'); r.hidden = !(P && P.reloj); if (P && P.reloj) { const q = max(0, P.modo === 'linea' ? restante(b) : P.reloj[b]); r.textContent = mmss(q); r.classList.toggle('poco', q <= 20); } } }

  // ---- Marcador ----
  const caras = {};
  function cara(b) {
    const riv = P && P.modo === 'ia' && P.riv && b !== P.color ? P.riv : 'K', mio = P && P.color === b, r = mio ? Mo.te.marco : P && P.mesa && P.mesa.rival && P.color && Number.isInteger(P.mesa.rival.p.mr) ? P.mesa.rival.p.mr : -1, k = riv + r; if (caras[b] && caras[b].k === k) return caras[b];
    const c = Vinetas.medallon(b, riv); if (!c) return c; if (Temporada.RANGOS[r]) { const g = c.getContext('2d'); g.lineWidth = 9; g.strokeStyle = Mo.colorR(r); g.beginPath(); g.arc(48, 48, 43, 0, 7); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i <= r; i++) { const a = Math.PI / 2 + (i - r / 2) * 0.3; g.beginPath(); g.arc(48 + 43 * Math.cos(a), 48 + 43 * Math.sin(a), 3.4, 0, 7); g.fill(); } } else Pase.anillo(c.getContext('2d'), r); c.k = k; return (caras[b] = c);
  }
  const deMesa = (m, b) => { const n = m.nombreDe(b); return n ? Apodos.texto(n, aj.idioma) || T('jugador') : ''; };          // solo se enseñan apodos de la lista
  function nombreDe(b) {
    if (P.nombres) return P.nombres[b] || T(b === 'w' ? 'reinoW' : 'reinoB');
    if (P.modo === 'ia') return P.color === b ? Cl.nombre() : P.riv ? Mo.nombreRiv(P.riv) : `${T('maquina')} (${T('n' + P.nivel)})`;
    if (P.modo === 'claude') return P.color === b ? Cl.nombre() : `Claude (${P.real || Claude.modelo(P.modelo).nombre})`;
    if (P.modo === 'dobles') return Eq.nombre(b); if (P.modo === 'linea') return deMesa(P.mesa, b) || T('esperaRival'); return T(b === 'w' ? 'reinoW' : 'reinoB');
  }
  function pintaHud() {
    if (!P || pantalla !== 'juego') return; const ab = tab.gira ? 'b' : 'w', turno = (rep ? rep.j : P.juego).t > 0 ? 'w' : 'b', hasta = rep ? rep.i : P.sans.length, puntos = { w: 0, b: 0 }, L = { w: [], b: [] };
    for (const x of P.caidas.slice(0, hasta)) if (x) { const q = otro(x[0]); L[q].push(x[1]); puntos[q] += VALOR[x[1]]; }
    const dob = P.modo === 'dobles'; if (dob) for (const b of 'wb') { L[b] = Eq.reserva(b); puntos[b] = 0; }
    for (const [f, b] of [['fAbajo', ab], ['fArriba', otro(ab)]]) {
      const e = $(f), im = cara(b), c = e.querySelector('.cara').getContext('2d'); e.classList.remove('elige'); c.clearRect(0, 0, 96, 96); if (im) c.drawImage(im, 0, 0);
      e.querySelector('.nombre').textContent = nombreDe(b); e.classList.toggle('activa', (!P.fin || !!rep) && turno === b);
      const p = e.querySelector('.presas'); p.hidden = !L[b].length; const w = p.clientWidth || 180, g = p.getContext('2d'); p.width = w * 2; p.height = 40; g.scale(2, 2); p.hidden = p.hidden || (dob && b === P.color); L[b].sort((x, y) => VALOR[y] - VALOR[x]); const paso = min(17, (w - 34) / max(1, L[b].length)); let x = 9;
      for (const t of L[b]) { Emblemas.icono(g, t, x, 10, 18, b === 'w' ? '#a78fe0' : '#eef2ff'); x += paso; } const v = puntos[b] - puntos[otro(b)]; if (v > 0) { g.fillStyle = '#e6b64c'; g.font = '700 14px "Zen Kaku Gothic New",sans-serif'; g.textBaseline = 'middle'; g.fillText('+' + v, x + 2, 10.5); }
    }
    pintaReloj(); const tapa = nublado();
    const ol = $('jugadas'), i = aj.idioma === 'es' ? 0 : 1, F = []; for (let n = 0; n < P.sans.length; n += 2) { const li = document.createElement('li'), a = document.createElement('i'); a.textContent = n / 2 + 1 + '.'; li.append(a); for (const k of [n, n + 1]) if (P.sans[k]) { const s = document.createElement(rep ? 'button' : 'span'), q = rep && rep.nota[k + 1]; s.textContent = (tapa && (k % 2 ? 'b' : 'w') !== P.color ? '···' : P.sans[k][i]) + (q ? ' ' + q : ''); s.className = (k === hasta - 1 ? 'ult' : '') + (q ? (q === '??' ? ' grave' : ' leve') : ''); if (rep) { s.type = 'button'; s.onclick = () => irA(k + 1); } li.append(s); } F.push(li); }
    ol.replaceChildren(...F); const ult = ol.querySelector('.ult'); if (rep) { if (ult) { const o = ol.getBoundingClientRect(), a = ult.getBoundingClientRect(); ol.scrollTop += a.top - o.top - o.height / 2; ol.scrollLeft += a.left - o.left - o.width / 2; } else ol.scrollTop = ol.scrollLeft = 0; } else { ol.scrollTop = ol.scrollHeight; ol.scrollLeft = ol.scrollWidth; }
    let s = ''; const me = P.mesa;
    if (!listos()) s = T('cargando'); else if (P.fin && dob) s = Eq.estado(); else if (P.fin) s = P.fin.gana ? T('f' + { mate: 'Mate', tiempo: 'Tiempo', abandono: 'Abandono', ausencia: 'Ausencia' }[P.fin.tipo], T(P.fin.gana)) : T(P.fin.tipo);
    else if (guiado()) s = ''; else if (dob) s = Eq.estado(); else if (P.modo === 'local') s = T('turno', T(turno)); else if (solo()) s = P.color === turno ? T('tuTurno') : T(P.modo === 'ia' ? 'piensa' : P.atasco ? 'claudeParado' : 'piensaClaude');
    else if (!me.enlace) s = T('sinEnlace'); else if (me.s < 0) s = T('mirando'); else if (!me.rival) s = P.ucis.length ? T('rivalFuera', nombreDe(otro(P.color)) === T('esperaRival') ? P.rival || T('jugador') : nombreDe(otro(P.color))) : T('esperaRival'); else s = P.color === turno ? T('tuTurno') : T('turnoRival', nombreDe(otro(P.color)));
    $('estado').textContent = s;
    const obs = me && me.s < 0; $('gDeshacer').disabled = P.modo === 'linea' || !P.ucis.length || !!P.fin || (solo() && P.color === 'b' && P.ucis.length < 2) || P.av != null; $('gRendir').disabled = !!P.fin || !P.ucis.length || obs; const gt = $('gTablas'); gt.disabled = P.fin ? obs || (me && me.q > me.g) : !P.ucis.length || obs || (solo() && P.color !== turno); rotula(gt, P.fin ? (P.modo === 'linea' ? 'revancha' : 'otra') : 'ofrecer');
    const linea = P.modo === 'linea', gp = $('gPista'), gr = $('gReac'); $('gDeshacer').hidden = linea; gp.hidden = linea && !P.fin; gr.hidden = !linea || !!P.fin; gr.disabled = !me || obs || !me.rival; rotula(gp, P.fin ? 'repasar' : 'pista'); gp.disabled = P.fin ? P.ucis.length < 1 : !mueveYo() || !!P.pidiendo || tapa || !!(P.hc && P.hc.a && P.hc.q === turno); if (P.torneo && P.fin) rotula(gt, 'menu'); for (const i of ['gDeshacer', 'gPista', 'gTablas', 'gRendir']) if (dob) $(i).hidden = true; if (!dob) gt.hidden = $('gRendir').hidden = false; else { gr.hidden = false; gr.disabled = !!P.fin; } $('acciones').dataset.n = dob ? 4 : linea ? 6 : 7; if (dob) Eq.pintaBolsa(); if (!rep) Mo.pintaPoderes();
  }

  function rotula(b, k) { if (b.dataset.k !== k + aj.idioma) { b.dataset.k = k + aj.idioma; b.firstChild.replaceWith(icono(IC[k] ? k : 'ofrecer')); b.lastChild.textContent = b.title = T(k); } }

  // ---- Pista y tablas contra la máquina o Claude ----
  async function pista() {
    if (!mueveYo() || P.pidiendo) return; clic(); const id = turnoId, q = P, n = P.ucis.length; P.pidiendo = true; pintaHud(); const x = await analiza(P.ucis.slice(), 900); q.pidiendo = false; if (id !== turnoId || P !== q || P.fin || P.ucis.length !== n) return;
    pintaHud(); if (!x || !x.uci) return; const c = Ajedrez.casilla; tab.sel = -1; tab.destinos = []; tab.flecha = [c(x.uci.slice(0, 2)), c(x.uci.slice(2, 4))]; dicePista(x.uci);
  }
  async function ofrece() {
    const id = turnoId, n = P.ucis.length, quien = P.modo === 'claude' ? 'Claude' : T('maquina'); if (!mueveYo()) return; if (P.ofrecio != null && n - P.ofrecio < 10) { globo(T('tYa'), null, quien); return; }
    if (!(await pregunta(T('seguroOfrece', quien), T('seguroOfreceNota'), T('siOfrece'))) || id !== turnoId || P.fin || P.ucis.length !== n || ocupado) return;
    P.ofrecio = n; ocupado = true; $('estado').textContent = T('tablasEnviadas'); let r = null, fallo = '';
    if (P.modo === 'ia') { const [x] = await Promise.all([analiza(P.ucis.slice(), 500), espera(0.7)]), v = P.color === 'w' ? -x.v : x.v; r = { acepta: v < -80 || (n >= 60 && v <= 40), frase: '' }; }
    else { callaClaude(); const ac = (aborta = new AbortController()), lim = setTimeout(() => ac.abort(), 30000); try { r = await Claude.tablas(P.juego, P.sans.map((s) => s[1]), { modelo: P.modelo, idioma: aj.idioma, signal: ac.signal }); } catch (e) { fallo = (e && e.code) || 'otro'; } clearTimeout(lim); if (aborta === ac) aborta = null; }
    if (id !== turnoId || !P) return; ocupado = false; pintaHud(); if (!r) { P.ofrecio = null; globo(T(Claude.negado(fallo) ? 'cPermiso' : fallo === 'rate_limited' ? 'cLimite' : fallo === 'session_expired' ? 'cSesion' : 'cFallo')); return; }
    globo((r.frase ? '«' + r.frase + '» ' : '') + T(r.acepta ? 'tSi' : 'tNo'), null, quien); if (r.acepta) { ocupado = true; await espera(1.6); if (id !== turnoId) return; ocupado = false; acaba({ tipo: 'acuerdo' }); } else salva();
  }

  // ---- Repaso de la partida ----
  // rep: { i jugadas hechas, j posición, ev valoraciones, mejor jugadas recomendadas, nota calificaciones }
  function repasa() {
    if (!P || !P.fin) return; callaClaude(); $('fin').hidden = true; if (cine) cierraCine(true); if (!P.ana) P.ana = { ev: [], mejor: [], nota: [] }; rep = Object.assign({ i: -1, j: P.juego }, P.ana); $('juego').classList.add('repasa'); $('repaso').hidden = false; tab.sel = -1; tab.destinos = []; mide(); irA(P.ucis.length); valora();
  }
  function dejaRepaso() { if (!rep) return; rep = null; tab.flecha = null; $('juego').classList.remove('repasa'); $('repaso').hidden = true; }
  function sal() { clic(); if (P.modo === 'archivo') { alMenu(); return; } dejaRepaso(); ponTablero(); mide(); }
  function irA(i) {
    i = max(0, min(P.ucis.length, i)); if (!rep || i === rep.i) return; const antes = rep.i, c = Ajedrez.casilla; rep.i = i; rep.j = monta(P.ucis.slice(0, i), P); tab.pon(rep.j); const u = P.ucis[i - 1];
    if (abs(i - antes) === 1 && antes >= 0 && !esPoder(P.ucis[max(i, antes) - 1])) { const atras = i < antes, v = P.ucis[atras ? i : i - 1], de = c(v.slice(atras ? 2 : 0, atras ? 4 : 2)), a = c(v.slice(atras ? 0 : 2, atras ? 2 : 4)), pz = tab.en(a); if (pz) { pz.c = de; tab.mueve(pz, a, seg()); } Sonido.toca('bamboo', { v: 0.5, r: atras ? 0.88 : 1 }); }
    tab.niebla = null; tab.ultima = u ? casillas(u) : null; tab.jaque = rep.j.jaque() ? rey(rep.j.t > 0 ? 'w' : 'b') : -1; escenario(seg()); pintaHud(); pintaRepaso();
  }
  async function valora() {
    const r = rep, q = P, n = P.ucis.length; for (let i = r.ev.length; i <= n; i++) { const x = await analiza(q.ucis.slice(0, i), n > 80 ? 110 : 170, q); if (rep !== r) return; r.ev[i] = x.v; r.mejor[i] = x.uci; if (i) r.nota[i] = Repaso.califica(r.ev[i - 1], x.v, i % 2 === 1, q.ucis[i - 1], r.mejor[i - 1]); if (r.nota[i] || i === n) pintaHud(); pintaRepaso(); }
  }
  function pintaRepaso() {
    if (!rep) return; const { i, ev, nota, mejor } = rep, n = P.ucis.length, es = aj.idioma === 'es' ? 0 : 1, t = $('rTexto'), k = nota[i]; tab.flecha = null; $('rInicio').disabled = $('rAtras').disabled = !i; $('rSig').disabled = $('rFin').disabled = i === n; let s = '';
    if (i && P.sans[i - 1]) s = `${Math.ceil(i / 2)}${i % 2 ? '.' : '…'} ${P.sans[i - 1][es]}`; else s = T('rPrincipio');
    if (k) { const j = monta(P.ucis.slice(0, i - 1), P), m = j.deUci(mejor[i - 1]); s += ` ${k} ${T(k === '??' ? 'rGrave' : k === '?' ? 'rError' : 'rDudosa')}`; if (m) { s += ' ' + T('rMejor', j.san(m, !es)); tab.flecha = [DE(m), A(m)]; } }
    else if (ev.length <= n && i === n) s += '. ' + T('rAnaliza', round((ev.length / (n + 1)) * 100)); else if (i === n) { const c = (b) => nota.filter((x, q) => q % 2 === b && x && x !== '?!').length; s = T('rResumen', c(1), c(0)); } else if (ev[i] != null) s += '. ' + (abs(ev[i]) > 20000 ? T('rMate', T(ev[i] > 0 ? 'w' : 'b')) : abs(ev[i]) < 50 ? T('rIgual') : T('rVentaja', T(ev[i] > 0 ? 'w' : 'b'), (abs(ev[i]) / 100).toFixed(1).replace('.', es ? '.' : ',')));
    t.textContent = s; const c = $('rGraf'), w = c.clientWidth || 280, h = c.clientHeight || 36; c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'), X = (q) => (n ? (q / n) * (w - 8) + 4 : 4), Y = (v) => h / 2 - (2 / (1 + Math.exp(-0.0045 * v)) - 1) * (h / 2 - 3); g.scale(2, 2);
    g.fillStyle = '#2a2650'; g.fillRect(0, 0, w, h); if (ev.length) { g.fillStyle = '#eef0ff'; g.beginPath(); g.moveTo(X(0), h); for (let q = 0; q < ev.length; q++) g.lineTo(X(q), Y(ev[q])); g.lineTo(X(ev.length - 1), h); g.fill(); }
    g.fillStyle = '#8f8ac2'; g.fillRect(0, h / 2 - 0.5, w, 1); for (let q = 1; q < nota.length; q++) if (nota[q] === '??' || nota[q] === '?') { g.beginPath(); g.arc(X(q), Y(ev[q]), nota[q] === '??' ? 3.6 : 2.6, 0, 7); g.fillStyle = nota[q] === '??' ? '#e0303c' : '#e8992e'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#13122e'; g.stroke(); }
    g.fillStyle = '#e6b64c'; g.fillRect(X(i) - 1, 0, 2, h);
  }
  function copiaPartida() {
    const f = P.fin, txt = Repaso.pgn({ sans: P.sans.map((x) => x[1]), res: f.gana ? (f.gana === 'w' ? '1-0' : '0-1') : '1/2-1/2', blancas: nombreDe('w'), negras: nombreDe('b'), fecha: P.h, fen: P.fen, va: P.mazo ? 'Powers' : P.va === 'n' ? 'Fog' : '' }), bien = () => { $('rTexto').textContent = T('rCopiada'); di(T('rCopiada')); }, mal = () => { $('xTexto').value = txt; abreD('dTexto'); $('xTexto').select(); }; clic();
    try { navigator.clipboard.writeText(txt).then(bien, mal); } catch (e) { mal(); }
  }
  $('rInicio').onclick = () => irA(0); $('rAtras').onclick = () => irA(rep.i - 1); $('rSig').onclick = () => irA(rep.i + 1); $('rFin').onclick = () => irA(P.ucis.length); $('rCopia').onclick = copiaPartida; $('rSalir').onclick = sal;
  { let q = false; const c = $('rGraf'), va = (e) => { const o = c.getBoundingClientRect(); irA(round(((e.clientX - o.left - 4) / (o.width - 8)) * P.ucis.length)); }; c.addEventListener('pointerdown', (e) => { q = true; try { c.setPointerCapture(e.pointerId); } catch (z) { /* sintético */ } va(e); }); c.addEventListener('pointermove', (e) => { if (q) va(e); }); for (const x of ['pointerup', 'pointercancel']) c.addEventListener(x, () => { q = false; }); }
  addEventListener('keydown', (e) => { if (!rep || cine || document.querySelector('dialog[open]')) return; const f = { ArrowLeft: () => irA(rep.i - 1), ArrowRight: () => irA(rep.i + 1), Home: () => irA(0), End: () => irA(P.ucis.length), Escape: sal }[e.key]; if (f) { e.preventDefault(); f(); } });

  // ---- Lecciones ----
  function leccion(n) { nueva({ modo: 'leccion', n, fen: Lecciones.L[n].fen, color: 'w', escena: 'cerezos' }); }
  const ajustaGuia = () => { if (pantalla === 'juego') { const a = $('guia').offsetHeight; if (movil && a && abs(a + 6 - tab.margen.b) > 2) mide(); } };
  function pintaGuia(nota) {
    if (P.modo === 'reto') { Mo.guia(); return; }
    const l = Lecciones.L[P.n], x = l[aj.idioma] || l.es, fin = P.n === Lecciones.L.length - 1; P.nota = nota === undefined ? P.nota : nota; $('uTitulo').textContent = `${P.n + 1}/${Lecciones.L.length} · ${x[0]}`; $('uTexto').textContent = P.hecha ? T(fin ? 'uFinal' : 'uBien') : x[1]; $('uNota').textContent = P.hecha ? '' : P.nota ? T(P.nota) : ''; $('uSigue').hidden = !P.hecha || fin; $('uPista').hidden = !!P.hecha; $('uRepite').hidden = !P.hecha; if (pantalla === 'juego') { const a = $('guia').offsetHeight; if (movil && a && abs(a + 6 - tab.margen.b) > 2) mide(); }
  }
  function aprendida() { P.hecha = true; M.est.lecciones[P.n] = 1; celebra(); guarda(); Sonido.toca('healing', { v: 0.8 }); tab.flecha = null; pintaGuia(null); di($('uTexto').textContent); $('uSigue').focus({ preventScroll: true }); }
  $('uSigue').onclick = () => { clic(); leccion(P.n + 1); }; $('uRepite').onclick = () => { clic(); leccion(P.n); }; $('uSalir').onclick = () => { clic(); alMenu(); };
  $('uPista').onclick = () => { clic(); if (P.modo === 'reto') { Mo.pista(); return; } const u = Lecciones.L[P.n].pista, c = Ajedrez.casilla; tab.flecha = [c(u.slice(0, 2)), c(u.slice(2, 4))]; };
  $('aLecciones').onclick = () => { $('dAyuda').close(); const n = Lecciones.L.findIndex((_, i) => !M.est.lecciones[i]); leccion(max(0, n)); };

  // ---- Logros y últimas partidas ----
  const cola = []; let brindando = false;
  function celebra() { const N = Logros.revisa(M.est, M.logros, Date.now()); if (!N.length) return; guarda(); cola.push(...N); brinda(); }
  async function brinda() { if (brindando) return; brindando = true; while (cola.length) { while (cine) await espera(0.4); const id = cola.shift(), e = $('brindis'), [t, s] = Array.isArray(id) ? id : [T('logroNuevo'), T('l_' + id)]; e.querySelector('b').textContent = t; e.querySelector('span').textContent = s; e.hidden = false; di(t + ' ' + s); Sonido.toca('magic', { v: 0.6 }); await espera(cola.length > 2 ? 1.8 : 2.8); e.hidden = true; await espera(0.25); } brindando = false; }
  function pintaLogros() {
    const e = M.est, el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x != null) d.textContent = x; return d; }, cab = el('tr'); cab.append(el('th'), ...['ganadas', 'perdidas', 'empates'].map((k) => el('th', '', T(k))));
    $('oTabla').replaceChildren(cab, ...['ia', 'claude', 'linea'].map((m) => { const f = el('tr'); f.append(el('th', '', T(m)), ...e[m].map((n) => el('td', '', n))); return f; })); $('oDatos').textContent = T('datos', e.racha, e.mejor, e.capturas, e.jaques);
    // Álbum: los siete remates de cada reparto que tienes o has visto.
    const F = Reparto.IDS.filter((f) => f === 'yokai' || Tienda.tiene(f) || Object.keys(e.remates).some((k) => k.startsWith(f + ':')));
    $('oRemates').replaceChildren(...F.flatMap((f) => [el('h4', '', nombreS(f)), ...[...TIPOS, 'S'].map((t) => { const si = !!e.remates[f + ':' + t], c = t === 'S' ? DueloKit.ESPECIAL[f] : DueloKit.COREO[t], b = el('button', si ? 'si' : ''); b.type = 'button'; b.append(el('b', '', si ? c.kanji : '?'), el('small', '', si ? c.nombre[aj.idioma] : t === 'S' ? T('especial') : T(t))); b.disabled = !si; b.onclick = async () => { $('dLogros').close(); const q = t === 'S' ? 'K' : t; await duelo(q, 'w', q === 'Q' ? 'R' : 'Q', 'b', false, t === 'S' ? 'S' : 'P', f); }; return b; })])); $('oCuenta').textContent = `${F.reduce((n, f) => n + Object.keys(e.remates).filter((k) => k.startsWith(f + ':')).length, 0)}/${F.length * 7}`;
    $('oLista').replaceChildren(...Logros.LISTA.map(([id, meta, f]) => { const si = !!M.logros[id], li = el('li', si ? 'si' : ''); li.append(el('b', '', (si ? '✓ ' : '') + T('l_' + id)), el('span', '', si || meta === 1 ? T('ld_' + id) : `${T('ld_' + id)} ${min(meta, f(e))}/${meta}`)); return li; }));
    $('oPartidas').replaceChildren(...(M.partidas.length ? M.partidas.map((p) => { const li = el('li'), b = el('button', 'losa baja', T('repasar')), d = new Date(p.h).toLocaleDateString(aj.idioma, { day: 'numeric', month: 'short' }); b.type = 'button'; b.onclick = () => { $('dLogros').close(); nueva({ modo: 'archivo', fen: p.fen, mazo: p.mazo, va: p.va, ucis: p.ucis, nombres: p.nombres, color: p.color, escena: p.escena, fin: { tipo: p.tipo, gana: p.gana || undefined }, h: p.h }); repasa(); }; const x = el('div'); x.append(el('b', '', `${p.nombres.w} – ${p.nombres.b}`), el('span', '', `${d} · ${p.gana ? (p.gana === 'w' ? '1-0' : '0-1') : '½-½'} · ${T('nJugadas', Math.ceil(p.ucis.length / 2))}`)); const s = el('button', 'losa baja sola'); s.type = 'button'; s.append(icono('difundir')); s.title = s.ariaLabel = T('difundir'); s.onclick = () => { $('dLogros').close(); comparte(p); }; const z = el('div', 'par'); z.append(b, s); li.append(x, z); return li; }) : [el('li', 'nada', T('sinPartidas'))]));
  }
  $('bLogros').onclick = () => { pintaLogros(); abreD('dLogros'); };

  // ---- Compartir: vídeo de la partida y enlaces ----
  let hecho = null, guardar = null; if (window.claude && claude.use) claude.use('downloads').then((d) => { guardar = d; }, () => {});
  const ENLACE = () => document.querySelector('meta[name="juego:enlace"]').content || (/^https?:$/.test(location.protocol) && !window.claude ? location.origin + location.pathname : '');
  const actual = () => (P && P.ucis.length && !guiado() ? { fen: P.fen, mazo: P.mazo, ucis: P.ucis.slice(), nombres: { w: nombreDe('w'), b: nombreDe('b') }, gana: (P.fin && P.fin.gana) || '', tipo: P.fin ? P.fin.tipo : '', escena: P.escena } : null);
  const frase = (p) => (p.gana ? T(p.tipo === 'mate' ? 'sMate' : 'sGane', p.nombres[p.gana], p.nombres[otro(p.gana)]) : T(p.tipo ? 'sEmpate' : 'sEnCurso', p.nombres.w, p.nombres.b));
  function enlaces(id, L) { $(id).replaceChildren(...L.map(([t, u]) => { const a = document.createElement('a'); a.className = 'losa baja'; a.textContent = t; a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; })); }
  function sueltaVideo() { if (hecho) URL.revokeObjectURL(hecho.url); hecho = null; $('sVe').removeAttribute('src'); $('sVe').load(); }
  const paso = (n) => { for (const k of ['sElige', 'sHace', 'sListo']) $(k).hidden = k !== n; };
  let cual = null;
  async function comparte(p) {
    cual = p || actual() || M.partidas[0] || null; sueltaVideo(); paso('sElige'); $('sError').textContent = ''; $('sHay').hidden = !cual; $('sNada').hidden = !!cual; if (cual) $('sCual').textContent = `${cual.nombres.w} – ${cual.nombres.b} · ${T('nJugadas', Math.ceil(cual.ucis.length / 2))}`;
    const u = ENLACE(), t = encodeURIComponent(T('sLema')), e = encodeURIComponent(u), L = [['WhatsApp', `https://wa.me/?text=${t}${u ? '%20' + e : ''}`], ['X', `https://twitter.com/intent/tweet?text=${t}${u ? '&url=' + e : ''}`]]; if (u) L.push(['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${e}`], ['Telegram', `https://t.me/share/url?url=${e}&text=${t}`], ['Reddit', `https://www.reddit.com/submit?url=${e}&title=${t}`]);
    enlaces('sEnlaces', L); if (u) { const b = document.createElement('button'); b.type = 'button'; b.className = 'losa baja'; b.textContent = T('sEnlace'); b.onclick = () => copia(u, b, 'sEnlace'); $('sEnlaces').append(b); } $('sPriv').hidden = !(u && window.claude);
    await abreD('dVideo'); if (rueda) rueda.corta = true; sueltaVideo();
  }
  function copia(s, b, k) { const di2 = (x) => { b.textContent = T(x); setTimeout(() => { b.textContent = T(k); }, 1800); }, mal = () => { if (k === 'sCopiar') { $('sTexto').focus(); $('sTexto').select(); } di2('noCopia'); }; try { navigator.clipboard.writeText(s).then(() => di2(k === 'sCopiar' ? 'sCopiado' : 'sEnlaceOk'), mal); } catch (e) { mal(); } }
  async function filma() {
    if (rueda || !cual) return; clic(); const p = cual, r = rueda = { corta: false }, S = $('sError'); S.textContent = ''; paso('sHace'); $('sBarra').value = 0; $('sAvance').textContent = T('sPrepara'); $('sLienzo').replaceChildren(); let v = null, error = '';
    try {
      Sonido.arranca(); await Promise.all(puestas().flatMap((x) => [reparto(x), gestos(x)])); await document.fonts.load('900 20px "Zen Kaku Gothic New"', p.nombres.w + p.nombres.b).catch(() => {}); await espera(0.05);
      const esc = p.escena || 'reino'; let dicho = -1;
      if (!r.corta) v = await Video.crea({ fen: p.fen, mazo: p.mazo, ucis: p.ucis, nombres: p.nombres, gana: p.gana, tipo: p.tipo, escena: aj.escena === 'auto' ? esc : aj.escena, tema: aj.tema, idioma: aj.idioma, vertical: aj.formato === 'v', largo: aj.largo, voces: aj.voces, medallas: aj.medallas, mio: p.color, reducido: aj.calma }, { corta: () => r.corta, muestra: (c) => $('sLienzo').replaceChildren(c), avance: (x) => { const n = floor(x * 100); if (n !== dicho) { dicho = n; $('sBarra').value = n; $('sAvance').textContent = T('sHaciendo', n); } } });
      if (!v) error = 'sCortado';
    } catch (e) { console.error(e); error = e && e.message === 'sin-codec' ? 'sNoCodec' : 'sFallo'; }
    rueda = null; $('sLienzo').replaceChildren(); mide(); tab.fondo = null; if (!$('dVideo').open) return; if (error) { paso('sElige'); S.textContent = T(error); return; }
    const url = URL.createObjectURL(v.blob); hecho = { url, blob: v.blob, nombre: `chess-m8-${aj.formato === 'v' ? 'vertical' : 'horizontal'}.${v.ext}` }; $('sVe').src = url; $('sVe').classList.toggle('alto', aj.formato === 'v'); $('sDatos').textContent = T('sListo', round(v.dur), (v.blob.size / 1048576).toFixed(1)); if (v.sinSonido) $('sDatos').textContent += ' ' + T('sSinSonido'); else if (!v.aac) $('sDatos').textContent += ' ' + T('sOpus');
    $('sTexto').value = frase(p) + (ENLACE() ? ' ' + ENLACE() : '') + '\n#ajedrez #chess #anime #ChessM8'; $('sGuarda').textContent = T(envia() ? 'sEnviar' : 'sGuardar'); $('sSube').textContent = T('sSubir');
    enlaces('sRedes', aj.formato === 'v' ? [['YouTube Shorts', 'https://www.youtube.com/upload'], ['Instagram', 'https://www.instagram.com/'], ['TikTok', 'https://www.tiktok.com/upload'], ['Facebook', 'https://www.facebook.com/reels/create']] : [['YouTube', 'https://www.youtube.com/upload'], ['Facebook', 'https://www.facebook.com/'], ['X', 'https://x.com/compose/post']]); paso('sListo'); $('sGuarda').focus();
  }
  // Fuera de Claude, el menú de compartir del teléfono manda el vídeo directo a la aplicación elegida.
  const fichero = () => new File([hecho.blob], hecho.nombre, { type: hecho.blob.type }), envia = () => { try { return !window.claude && !!navigator.canShare && navigator.canShare({ files: [fichero()] }); } catch (e) { return false; } };
  async function guarda2() {
    if (!hecho) return; const S = $('sError'); S.textContent = ''; try {
      if (guardar) { await guardar.save({ filename: hecho.nombre, data: hecho.blob }); $('sSube').textContent = T('sGuardado'); } else if (window.claude) S.textContent = T('sNoGuarda');
      else if (envia()) await navigator.share({ files: [fichero()], text: $('sTexto').value }); else { const a = document.createElement('a'); a.href = hecho.url; a.download = hecho.nombre; a.click(); $('sSube').textContent = T('sGuardado'); }
    } catch (e) { const c = (e && (e.code || e.name)) || ''; S.textContent = T(c === 'declined' || c === 'AbortError' ? 'sDeclina' : c === 'host_unavailable' || c === 'unavailable' || c === 'not_granted' ? 'sNoGuarda' : 'sNoGuardo'); }
  }
  $('bCompartir').onclick = $('fVideo').onclick = $('rVideo').onclick = () => { clic(); comparte(); }; $('sCrear').onclick = filma; $('sCancela').onclick = () => { if (rueda) rueda.corta = true; }; $('sOtro').onclick = () => { sueltaVideo(); paso('sElige'); }; $('sGuarda').onclick = guarda2; $('sCopia').onclick = () => copia($('sTexto').value, $('sCopia'), 'sCopiar'); $('sCierra').onclick = () => $('dVideo').close();

  // ---- Acciones de la partida ----
  $('gPista').onclick = () => { if (P.fin) repasa(); else pista(); };
  $('gReac').onclick = async () => { if (P && P.modo === 'dobles') { Eq.frases(); return; } $('rVeta').hidden = !P || !P.mesa || !P.mesa.rv || Bu.vetado(P.mesa.rv); const i = await abreD('dReac'); if (i === 'veta' && P && P.mesa && (await Bu.veta(P.mesa.rv, P.rival || T('jugador')))) globo(T('buVetado'), null, T('buTitulo')); if (!/^[0-5]$/.test(i) || !P || !P.mesa || P.mesa.s < 0) return; if (Date.now() - (P.reac || 0) < 3000) { $('estado').textContent = T('rEspera'); return; } P.reac = Date.now(); P.mesa.reacciona(+i); globo('«' + T('r' + i) + '»', null, T('tu')); };
  $('gDeshacer').onclick = () => { if (ocupado || cine) return; clic(); callaClaude(); tab.flecha = null; if (P.ofrecio > P.ucis.length) P.ofrecio = null; turnoId++; P.atasco = false; let n = solo() && P.color === (P.juego.t > 0 ? 'w' : 'b') ? 2 : 1; P.pensando = false; while (n-- && P.ucis.length) { P.juego.deshaz(); P.ucis.pop(); P.sans.pop(); P.caidas.pop(); } if (!P.ucis.length) M.partida = null; const u = P.ucis[P.ucis.length - 1]; P.ult = u ? casillas(u) : null; Mo.sueltaPoder(); if (P.modo === 'local' && aj.gira) tab.gira = P.juego.t < 0; tab.sel = -1; tab.destinos = []; ponTablero(); salva(); sigue(); };
  $('gVoltear').onclick = () => { clic(); tab.gira = !tab.gira; tab.fondo = null; pintaHud(); };
  $('gRendir').onclick = async () => { const id = turnoId; if (!(await pregunta(T('seguroRendir'), T('seguroRendirNota'), T('siRendir'))) || id !== turnoId || P.fin) return; const yo = P.color || (P.juego.t > 0 ? 'w' : 'b'); if (P.mesa) P.mesa.rinde(); turnoId++; ocupado = false; acaba({ tipo: 'abandono', gana: otro(yo) }); };
  $('gTablas').onclick = async () => { const id = turnoId; if (P.fin) { otraVez(); return; } if (P.modo === 'linea') { P.mesa.tablas(); clic(); $('estado').textContent = T('tablasEnviadas'); alMesa(); return; } if (solo()) { ofrece(); return; } if ((await pregunta(T('seguroTablas'), T('seguroTablasNota'), T('aceptar'))) && id === turnoId && !P.fin) acaba({ tipo: 'acuerdo' }); };
  $('gAjustes').onclick = $('bAjustes').onclick = () => abreAjustes();
  $('gMenu').onclick = async () => { if (P.modo === 'dobles' && !P.fin && Eq.enRed()) { const id = P; if ((await pregunta(T('dbSaleQ'), T('dbSaleN'), T('siMenu'))) && P === id) alMenu(); return; } if (P.torneo && !P.fin) { alMenu(); Eq.muestraT(); return; } if (P.fin || !P.ucis.length || (await pregunta(T('seguroMenu'), T('seguroMenuNota'), T('siMenu')))) alMenu(); };
  const MARCAS = [['aVoces', 'voces'], ['aVibra', 'vibra'], ['aReac', 'reac']]; for (const [i, k] of MARCAS) $(i).onchange = (e) => { aj[k] = e.target.checked; if (k === 'voces' && aj.voces) Sonido.toca('vwPa', { v: 0.9 }); if (k === 'vibra') tiembla(60); };
  async function abreAjustes() { $('aMus').value = aj.mus; $('aFx').value = aj.fx; $('aEmblemas').checked = aj.medallas; $('aCalma').checked = aj.calma; for (const [i, k] of MARCAS) $(i).checked = aj[k]; await abreD('dAjustes'); guarda(); }
  const volumen = () => Sonido.volumen(aj.fx / 100, aj.mus / 100); $('aMus').oninput = (e) => { aj.mus = +e.target.value; volumen(); }; $('aFx').oninput = (e) => { aj.fx = +e.target.value; volumen(); }; $('aFx').onchange = () => Sonido.toca('sword2', { v: 0.8 });
  $('aEmblemas').onchange = (e) => { aj.medallas = e.target.checked; }; $('aCalma').onchange = (e) => { aj.calma = e.target.checked; };

  // ---- Entrada en el tablero ----
  function destinos(c) { if (P.modo === 'dobles' && !Eq.deja(c)) return []; const V = new Map(); const v = valorada(), n = v ? nivelAyuda() : 0; for (const m of P.juego.legales()) if (DE(m) === c) { const q = n ? v.casa[P.juego.uci(m).slice(0, 4)] : ''; V.set(A(m), { a: A(m), cap: !!CAP(m), cl: n === 1 && q !== 'm' ? 'n' : q }); } return [...V.values()]; }
  // La ficha del que juega enseña en grande la pieza que tiene elegida.
  let mostrada = '';
  function pintaElegida() {
    const p = tab.arrastre ? tab.arrastre.p : tab.sel >= 0 ? tab.en(tab.sel) : null, k = p && !p.muerta ? p.b + p.t + Reparto.puesta[p.b] : ''; if (k === mostrada) return; mostrada = k; if (!k) { pintaHud(); return; }
    const e = $(p.b === (tab.gira ? 'b' : 'w') ? 'fAbajo' : 'fArriba'), c = e.querySelector('.cara').getContext('2d'), im = Vinetas.medallon(p.b, p.t); if (im) { c.clearRect(0, 0, 96, 96); c.drawImage(im, 0, 0); } e.querySelector('.nombre').textContent = T(p.t); e.classList.add('elige');
  }
  function elige(c) { const p = tab.en(c), b = P.juego.t > 0 ? 'w' : 'b'; if (!p || p.b !== b || !mueveYo() || (P.modo === 'dobles' && !Eq.deja(c))) { tab.sel = -1; tab.destinos = []; return false; } tab.sel = c; tab.destinos = destinos(c); Sonido.toca('simple7', { v: 0.35, r: 1.1 }); return true; }
  async function intenta(a, op) {
    const de = tab.sel, L = P.juego.legales().filter((m) => DE(m) === de && A(m) === a); if (!L.length) return false; let m = L[0];
    if (L.length > 1) { const id = turnoId, t = await corona(P.juego.t > 0 ? 'w' : 'b'); if (id !== turnoId || !t) { tab.arrastre = null; return false; } m = L.find((x) => LETRA[PRO(x)] === t); }
    if (P.modo === 'leccion' && !Lecciones.vale(Lecciones.L[P.n], P.juego, m)) { tab.arrastre = null; tab.sel = -1; tab.destinos = []; Sonido.toca('simple7', { v: 0.4, r: 0.7 }); pintaGuia('uCasi'); di(T('uCasi')); return false; }
    if (P.modo === 'reto' && !Mo.vale(m)) { tab.arrastre = null; tab.sel = -1; tab.destinos = []; return false; }
    juega(m, op); return true;
  }
  function corona(b) {
    return new Promise((ok) => {
      const d = $('dCorona'), res = (t) => { d.onclose = null; if (d.open) d.close(); ok(t); };
      $('coronas').replaceChildren(...['Q', 'R', 'B', 'N'].map((t) => { const x = document.createElement('button'), c = document.createElement('canvas'); c.width = 200; c.height = 290; const g = c.getContext('2d'); Reparto.pinta(g, Reparto.puesta[b], b, t, {}, { x: 100, y: 280, e: 0.4 }); x.append(c, T(t)); x.onclick = () => res(t); return x; }));
      d.onclose = () => res(null); d.showModal();
    });
  }
  let pulsa = null; const mesa = $('mesa');
  // Un dedo sobre tu pieza la mueve; en cualquier otro sitio, desliza para cambiar de mapa (o desplaza el tablero si está acercado). Dos dedos: zoom.
  // La jugada se confirma al levantar el dedo: así un pellizco nunca mueve nada.
  const dedos = new Map(); let mano = null, pellizco = null, ultimoToque = null;
  const conJugada = (p) => p.b === (P.juego.t > 0 ? 'w' : 'b') && destinos(p.c).length > 0;
  const sueltaPieza = () => { if (pulsa && !pulsa.ya) { tab.sel = -1; tab.destinos = []; } pulsa = null; tab.arrastre = null; tab.sobre = -1; };
  mesa.addEventListener('pointerdown', (e) => {
    Sonido.arranca(); if (e.button) return; const x = e.clientX, y = e.clientY; if (e.isPrimary) dedos.clear(); dedos.set(e.pointerId, [x, y]); try { mesa.setPointerCapture(e.pointerId); } catch (z) { /* puntero sintético */ }
    if (dedos.size > 1) { if (dedos.size > 2) return; sueltaPieza(); mano = null; const [a, b] = [...dedos.values()]; pellizco = { d: max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), k: tab.zoom.k, p: tab.base((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; return; }
    pellizco = null; tab.cursor = -1; mano = { id: e.pointerId, x, y, zx: tab.zoom.x, zy: tab.zoom.y, va: false, c: -1, dedo: e.pointerType !== 'mouse' }; if (!mueveYo()) return; if (Mo.pod || Eq.pod) { mano.pod = true; return; }
    const c = tab.casillaEn(x, y), es = (q) => tab.sel >= 0 && tab.destinos.some((d) => d.a === q); if (es(c)) { mano.c = c; return; }
    const p = tab.piezaEn(x, y, conJugada) || tab.en(c); if (!p) { mano.nada = true; return; } if (es(p.c)) { mano.c = p.c; return; }
    const ya = tab.sel === p.c; if (p.b === (P.juego.t > 0 ? 'w' : 'b') && elige(p.c)) { pulsa = { p, x, y, ya, id: e.pointerId }; mano = null; } else mano.nada = true;
  });
  mesa.addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY; if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [x, y]);
    if (pellizco) { if (dedos.size === 2) { const [a, b] = [...dedos.values()]; tab.enfoca(pellizco.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pellizco.d, pellizco.p[0], pellizco.p[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pintaLupa(); } return; }
    if (mano && mano.id === e.pointerId) { if (!mano.va && Math.hypot(x - mano.x, y - mano.y) > 9) mano.va = true; if (mano.va && tab.zoom.k > 1) { tab.viaje = null; tab.acerca(tab.zoom.k, mano.zx + x - mano.x, mano.zy + y - mano.y); } return; }
    if (!pulsa || pulsa.id !== e.pointerId) { if (P && e.pointerType === 'mouse') { const p = tab.piezaEn(x, y); mesa.style.cursor = mueveYo() && ((p && p.b === (P.juego.t > 0 ? 'w' : 'b')) || tab.destinos.some((d) => d.a === tab.casillaEn(x, y))) ? 'pointer' : 'default'; } return; }
    if (!tab.arrastre && Math.hypot(x - pulsa.x, y - pulsa.y) < 7) return; tab.arrastre = { p: pulsa.p, x, y }; const c = tab.casillaEn(x, y); tab.sobre = tab.destinos.some((d) => d.a === c) ? c : -1;
  });
  const suelta = (e) => {
    dedos.delete(e.pointerId); if (pellizco) { if (!dedos.size) pellizco = null; return; }
    if (mano && mano.id === e.pointerId) {
      const m = mano, dx = e.clientX - m.x, dy = e.clientY - m.y; mano = null; if (e.type !== 'pointerup') return;
      if (m.va) { if (tab.zoom.k === 1 && abs(dx) > 48 && abs(dx) > abs(dy) * 1.4) cambiaMapa(dx < 0 ? 1 : -1); return; }
      if (m.pod) { if (mueveYo()) { if (Mo.pod) Mo.tocaPoder(m.x, m.y); else if (Eq.pod) Eq.tocaPoder(m.x, m.y); } return; }
      if (m.c >= 0) { if (mueveYo() && tab.destinos.some((d) => d.a === m.c)) intenta(m.c); return; }
      if (m.nada && mueveYo()) { tab.sel = -1; tab.destinos = []; }
      const t = e.timeStamp / 1000, u = ultimoToque; ultimoToque = m.dedo ? { t, x: m.x, y: m.y } : null;                 // doble toque: acerca o vuelve a la vista completa
      if (u && m.dedo && t - u.t < 0.32 && Math.hypot(u.x - m.x, u.y - m.y) < 30) { ultimoToque = null; const p = tab.base(m.x, m.y); tab.enfoca(tab.zoom.k > 1 ? 1 : 2, p[0], p[1], m.x, m.y, seg()); pintaLupa(tab.reducido ? null : tab.viaje.a[0]); }
      return;
    }
    if (!pulsa || pulsa.id !== e.pointerId) return; const q = pulsa; pulsa = null; const a = tab.arrastre, c = tab.sobre; tab.sobre = -1; if (a) { if (c >= 0 && e.type === 'pointerup' && mueveYo()) intenta(c, { arrastrada: true }); else { tab.arrastre = null; Sonido.toca('simple7', { v: 0.25, r: 0.8 }); } } else if (q.ya) { tab.sel = -1; tab.destinos = []; }
  };
  mesa.addEventListener('pointerup', suelta); mesa.addEventListener('pointercancel', suelta);
  function pintaLupa(k) { k = k || tab.zoom.k; $('lupa').hidden = k <= 1; $('lupa').querySelector('span').textContent = '×' + k.toFixed(1); }
  $('lupa').onclick = () => { clic(); tab.enfoca(1, 0, 0, 0, 0, seg()); pintaLupa(1); };
  // Mapas: cada tablero con su paisaje.
  const MAPAS = [['marmol', 'reino'], ['jade', 'cerezos'], ['hielo', 'nieve'], ['lava', 'volcan'], ['templo', 'ruinas'], ['madera', 'cerezos'], ['neon', 'reino'], ['manga', 'nieve'], ['dulce', 'cerezos'], ['cosmos', 'ruinas'], ['dragon', 'volcan'], ['aurora', 'nieve'], ['zodiaco', 'reino'], ['abismo', 'ruinas'], ['coral', 'volcan'], ['festival', 'cerezos'], ['origami', 'cerezos']]; let fuera = 0;
  const mapas = () => MAPAS.filter((m) => Mo.temas().includes(m[0]));
  function avisoMapa(t, i, s) { const c = $('mapa'); c.hidden = false; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; c.querySelector('b').textContent = t; c.querySelector('i').replaceChildren(...(i < 0 ? [] : mapas().map((_, n) => { const u = document.createElement('u'); if (n === i) u.className = 'es'; return u; }))); clearTimeout(fuera); fuera = setTimeout(() => { c.hidden = true; }, s * 1000); }
  function cambiaMapa(d) {
    if (cine || pantalla !== 'juego') return; const L = mapas(), n = L.length, a = L.findIndex((m) => m[0] === aj.tema), i = (a + d + n) % n, [t, e] = L[i]; aj.tema = t; aj.escena = e; M.gestos = 1; guarda();
    tab.ponMapa(t, e, tab.fase, seg(), d); for (const [id, v] of [['oTema', Mo.temas().indexOf(t)], ['oEscena', ['auto', ...Escenas.NOMBRES].indexOf(e)]]) [...$(id).children].forEach((b, k) => { b.ariaPressed = String(k === v); });
    Sonido.toca('whoosh1', { v: 0.5 }); avisoMapa(T('t_' + t) + ' · ' + T('e_' + e), i, 1.7); di(T('t_' + t) + ', ' + T('e_' + e));
  }
  mesa.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!P || rep) return;
    if (d) { e.preventDefault(); let [u, v] = tab.uv(tab.cursor >= 0 ? tab.cursor : tab.gira ? 0x14 : 0x64); if (tab.cursor >= 0) { u = min(7, max(0, u + d[0])); v = min(7, max(0, v + d[1])); } tab.cursor = tab.de(u, v); const p = tab.en(tab.cursor); di(`${Ajedrez.nombre(tab.cursor)}, ${tab.oculta(p, tab.cursor) ? T('oculta') : p ? T(p.t) + ' ' + T(p.b) : T('casilla')}${((x) => (x && x.cl && x.cl !== 'n' ? ', ' + T('ayC' + x.cl) : ''))(tab.destinos.find((x) => x.a === tab.cursor))}`); } else if ((e.key === 'Enter' || e.key === ' ') && tab.cursor >= 0) { e.preventDefault(); e.stopPropagation(); if (!mueveYo()) return; if (Mo.pod) Mo.tocaPoder(0, 0, tab.cursor); else if (Eq.pod) Eq.tocaPoder(0, 0, tab.cursor); else if (tab.sel >= 0 && tab.destinos.some((x) => x.a === tab.cursor)) intenta(tab.cursor); else elige(tab.cursor); } else if (e.key === 'Escape') { Mo.sueltaPoder(); tab.sel = -1; tab.destinos = []; }
  });
  addEventListener('keydown', (e) => { if (cine && /^(Escape|Enter| )$/.test(e.key) && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); salta(); } });

  // ---- En línea ----
  let vest = null; const cierraVest = () => { if (vest) { vest.cierra(); vest = null; } };
  function listaMesas(L, n) {
    const ul = $('lMesas'); if (!L.length) { const li = document.createElement('li'); li.className = 'nada'; li.textContent = T(n == null ? 'buscando' : 'ninguna'); ul.replaceChildren(li); return; }
    ul.replaceChildren(...L.map((m) => { const li = document.createElement('li'), b = document.createElement('b'), x = document.createElement('button'); b.textContent = (Apodos.texto(m.nombre, aj.idioma) || T('jugador')) + ' · ' + m.codigo + (m.min ? ' · ' + T('min', m.min) : '') + (m.va ? ' · ' + Mo.variante(m.va) : '') + (m.vj ? ' · ' + T('hcTitulo') : ''); x.type = 'button'; x.className = 'losa baja'; x.textContent = T('entrar'); x.onclick = () => entraMesa({ codigo: m.codigo }); li.append(b, x); return li; }));
  }
  const ABRE = {};                                             // qué hace Jugar con cada rival del menú
  ABRE.linea = async (invitado) => {
    if (invitado) return; $('lBusca').textContent = T(Red.busca() ? 'buAbre' : 'buFuera'); $('lBuscaN').textContent = T(Red.busca() ? 'buNota' : 'buFueraN'); abreD('dLinea').then(() => { if (!P) cierraVest(); }); Cl.pintaYo(); $('lVisible').checked = aj.visible; $('lError').textContent = ''; $('lCon').hidden = !Red.posible(); $('lSinRed').hidden = Red.posible(); if (!Red.posible()) return; listaMesas([]);
    cierraVest(); const v = (vest = new Red.Vestibulo(listaMesas)); if (!(await v.abre()) && vest === v) { vest = null; $('lCon').hidden = true; $('lSinRed').hidden = false; }
  };
  $('lCerrar').onclick = () => $('dLinea').close(); $('lAyuda').onchange = (e) => { aj.ayL = e.target.checked; guarda(); muestraVentaja(); }; $('lVisible').onchange = (e) => { aj.visible = e.target.checked; guarda(); };
  $('lCrear').onclick = () => entraMesa({ codigo: Red.nuevoCodigo(), s: 0, min: aj.relojL, va: aj.vaL, ay: aj.ayL && aj.vaL !== 'n', vj: Ayuda.escribe(aj.hcL === '1' ? 1 : 0, eligeVentaja('hcL', 'w')), c: aj.bando === 'x' ? (Math.random() < 0.5 ? 'w' : 'b') : aj.bando });
  $('lEntrar').onsubmit = (e) => { e.preventDefault(); const c = Red.codigo($('lCodigo').value); if (!c) { $('lError').textContent = T('codigoMal'); return; } entraMesa({ codigo: c }); };
  $('lTorneo').onclick = () => { $('dLinea').close(); Eq.abreT(); }; $('bEquipo').onclick = () => { const x = Eq.pendiente(); if (x) x.f(); };
  $('bMesa').onclick = () => { const m = M.mesa; if (m) entraMesa(m); };
  // Mesa a la que se está entrando. Si se cierra la ventana o empieza otra partida, esa entrada ya no cuenta.
  let entrando = null; $('dLinea').addEventListener('close', () => { entrando = null; });
  async function entraMesa(o) {
    if (entrando) return; $('lError').textContent = T('conectando');
    const m = new Red.Mesa(Object.assign({}, o, { nombre: aj.apodo })); m.sk = mia() || ''; m.mr = Mo.te.marco; entrando = m; if (!o.torneo) m.acepta = (vj, ay, min) => { const x = Ayuda.lee(vj); return pregunta(T('hcMesa'), [x && T(x.s ? 'hcTuDas' : 'hcTeDan', partesVentaja(x, min)), ay && T(x && x.a ? x.s ? 'ayRiv' : 'ayMia' : 'ayMesa')].filter(Boolean).join(' '), T('entrar')); }; let ok = false; try { ok = await m.abre(); } catch (e) { console.error(e); } if (entrando !== m) { m.cierra(); return; } entrando = null;
    if (m.rechazada) { m.cierra(); $('lError').textContent = ''; return; }
    if (!ok) { $('lError').textContent = T('sinMesa'); if (!$('dLinea').open) { $('dLinea').showModal(); } return; }
    $('lError').textContent = ''; if ($('dLinea').open) $('dLinea').close(); let cae = false; m.alCambio = () => { if (!m.enlace) cae = true; else if (cae) { cae = false; if (P) P.volvio = Date.now(); } alMesa(); }; m.eco = () => { if (P && P.mesa === m) salva(); };
    if (o.az && !m.U.length) { m.s = o.s; m.min = o.min; m.pon(); setTimeout(() => { if (P && P.mesa === m && !m.rival && !P.saludo && !P.ucis.length) { $('bSalirMesa').onclick(); Bu.abre(T('buNoVino')); } }, ESPERA_AZAR); }
    if (o.torneo) { m.s = o.s; if (!m.U.length) m.min = o.min || m.min; m.pon(); }
    nueva({ modo: 'linea', mesa: m, color: m.color(), ucis: m.U.slice(), volvio: Date.now(), torneo: o.torneo || 0 });
  }
  function alMesa() {
    if (!P || P.modo !== 'linea') return; const m = P.mesa; if (P.color !== m.color() && !P.ucis.length && m.vj && m.color()) { reinicia(m); return; } if (P.color !== m.color() && !P.ucis.length) { P.color = m.color(); tab.gira = P.color === 'b'; tab.fondo = null; } vistePartida();
    if (m.rival) { const n = deMesa(m, otro(P.color)); if (n) P.rival = n; }
    const solo = m.s >= 0 && !m.rival && !P.ucis.length && !P.fin && !P.torneo && !m.az; if ((P.torneo || m.az) && m.rival && P.reloj && !P.marca && !P.ucis.length && !P.fin && !ocupado) P.marca = m.hx = Date.now(); $('esperaMesa').hidden = !solo; $('codigoMesa').textContent = m.codigo; $('bInvita').hidden = !!window.claude || !ENLACE(); $('notaMesa').hidden = !(m.T && m.T.tipo === 'sala');
    if (solo && aj.visible) { if (!vest) { const v = (vest = new Red.Vestibulo(() => {})); v.abre({ v: 1, m: m.codigo, n: m.nombre, c: m.c, min: m.min, va: m.va, vj: m.vj }); } else vest.anuncia(m.codigo, m.nombre, m.c, m.min, m.va, m.vj); } else if (vest) cierraVest();
    if (!P.saludo && m.rival) { P.saludo = true; if (!P.ucis.length) { Sonido.toca('gong', { v: 0.7 }); } }
    if (m.s >= 0 && !P.fin) { if (m.rival) { if (P.avisoIdo) globo(''); P.ido = 0; P.avisoIdo = false; } else if (P.ucis.length && !P.ido) P.ido = Date.now(); }
    if (m.rival) { const x = m.reaccion, n = x ? x.n : null; if (n && P.visR !== undefined && n !== P.visR && aj.reac) { globo('«' + T('r' + x.i) + '»', null, P.rival || T('jugador')); Sonido.toca('simple9', { v: 0.5 }); } P.visR = n; }
    pintaHud(); if (m.avanza()) { reinicia(m); return; }
    if (ocupado) return; if (P.fin) { alMesaFin(); return; }
    const L = m.pendientes();
    if (L.length > 1) { const id = turnoId; for (const u of L) { const x = P.juego.deUci(u); if (!x) break; anota(x); m.aplicada(u); } m.nueva = false; if (P.reloj) { for (const s of [0, 1]) { const x = m.enAsiento(s), q = x && m.relojDe(x.p); if (q) { const b = m.color(s); P.reloj[b] = min(P.reloj[b], max(0.1, q[b])); if (P.color) P.reloj[P.color] = min(P.reloj[P.color], max(0.1, q[P.color])); } } P.marca = m.hx = Date.now(); m.x = xReloj(); } if (id === turnoId) { ponTablero(); salva(); sigue(); } return; }
    if (L.length === 1) { const x = P.juego.deUci(L[0]); if (x) juega(x, { remota: true }); return; }
    const f = m.final; if (f && valeFinal(m, f)) { acaba(f.tipo === 'tiempo' ? finTiempo(f.gana) : { tipo: f.tipo, gana: f.gana }); return; }
    if (m.acuerdo) { if ($('dPregunta').open) $('dPregunta').close('no'); acaba({ tipo: 'acuerdo' }); return; }
    const q = P, n = P.ucis.length; if (m.ofrecen && P.oferta !== n && !document.querySelector('dialog[open]')) { P.oferta = n; pregunta(T('ofreceTablas', P.rival || T('jugador')), T('seguroTablasNota'), T('aceptar'), T('rechazar')).then((si) => { if (si && P === q && m.ofrecen && !P.fin) { m.tablas(); alMesa(); } }); }
    ayuda();
  }
  // El rival puede reclamar por tiempo o por ausencia; solo se acepta si cuadra con lo que se ve desde aquí.
  function valeFinal(m, f) { if (m.s < 0 || f.de == null || f.de === m.s) return true; if (f.tipo === 'tiempo') return !!P.reloj && (P.juego.t > 0 ? 'w' : 'b') === P.color && restante(P.color) <= 12; return Date.now() - (P.volvio || 0) < 30000; }
  function alMesaFin() { const b = $('fRevancha'); b.disabled = false; $('fOtro').hidden = !(P && P.mesa && P.mesa.az && P.mesa.s >= 0); if (P && P.modo === 'dobles') { Eq.fin(); return; } if (P && P.torneo) { Eq.botonFin(); return; } if (!P || P.modo !== 'linea') return; const m = P.mesa; b.disabled = m.s < 0 || m.q > m.g; b.textContent = m.q > m.g ? T('revanchaPedida') : m.revanchaRival ? T('revanchaRival', P.rival || T('jugador')) : T('revancha'); }
  function reinicia(m) { if ($('dTablas').open) { $('dTablas').onclose = null; $('dTablas').close(); } if (cine) cierraCine(true); $('fin').hidden = true; nueva({ modo: 'linea', mesa: m, color: m.color(), ucis: [], volvio: 0 }); }
  $('bCopiar').onclick = () => { const f = (k) => { $('bCopiar').textContent = T(k); setTimeout(() => { $('bCopiar').textContent = T('copiar'); }, 1800); }; try { navigator.clipboard.writeText($('codigoMesa').textContent).then(() => f('copiado'), () => f('noCopia')); } catch (e) { f('noCopia'); } };
  $('bInvita').onclick = () => { clic(); Mo.comparte(T('invitaTexto'), '?mesa=' + $('codigoMesa').textContent, $('bInvita'), 'invita'); };
  $('bSalirMesa').onclick = () => { M.mesa = null; const m = P.mesa; m.cierra(); P.mesa = null; P.modo = 'local'; P.ucis = []; alMenu(); };

  // ---- Portada ----
  // Se elige rival abajo y la figura de la derecha cambia con él; Jugar abre sus opciones.
  const RIVAL = { ia: 'R', claude: 'B', local: 'K', dobles: 'Q', linea: 'N' }, modos = () => [...$('modos').children].filter((b) => !b.hidden), modo = () => (modos().find((b) => b.dataset.m === aj.rival) || $('bIA')).dataset.m;
  function pintaModos() { const m = modo(); for (const b of $('modos').children) b.ariaPressed = String(b.dataset.m === m); portada.elige(RIVAL[m], seg(), aj.calma); Trazos.carga(`${Reparto.puesta.b}/b${RIVAL[m]}`).catch(() => {}); if (pantalla === 'inicio') zonaReyes(); }
  function eligeModo(m) { if (m === modo()) return; aj.rival = m; guarda(); clic(); pintaModos(); }
  for (const b of $('modos').children) b.onclick = () => eligeModo(b.dataset.m);
  $('bJugar').onclick = () => { ABRE[modo()](); };
  { let x0 = null, y0 = 0; const z = $('inicio'); z.addEventListener('pointerdown', (e) => { x0 = e.target.closest('button') ? null : e.clientX; y0 = e.clientY; }); z.addEventListener('pointerup', (e) => { const d = x0 == null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) < 50 || Math.abs(e.clientY - y0) > Math.abs(d)) return; const L = modos(), i = L.findIndex((b) => b.dataset.m === modo()); eligeModo(L[(i + (d < 0 ? 1 : L.length - 1)) % L.length].dataset.m); }); }
  function menuInicio() { pintaInstala(); const p = M.partida, eq = Eq.pendiente(), m = M.mesa && !M.mesa.codigo.includes('-') && Date.now() - M.mesa.hora < 864e5 ? M.mesa : null; $('bEquipo').hidden = !eq; if (eq) $('bEquipo').textContent = eq.t; $('bContinuar').hidden = !p; $('bMesa').hidden = !m; if (m) $('bMesa').textContent = T('volverMesa', m.codigo); Mo.pintaMenu(); pintaModos(); if (pantalla === 'inicio') encaja(); }
  ABRE.ia = async () => { if ((await abreD('dIA')) !== 'si') return; const color = aj.bando === 'x' ? (Math.random() < 0.5 ? 'w' : 'b') : aj.bando; nueva({ modo: 'ia', color, hc: eligeVentaja('hcI', aj.hcI === 'm' ? otro(color) : color), nivel: RIVALES[aj.riv].n, riv: aj.riv, va: aj.va, min: aj.reloj }); };
  ABRE.dobles = () => Eq.abre();
  ABRE.local = async () => { $('oGira').checked = aj.gira; const r = await abreD('dLocal'); aj.gira = $('oGira').checked; guarda(); if (r === 'si') nueva({ modo: 'local', va: aj.vaD, min: aj.reloj, hc: eligeVentaja('hcD', aj.hcD) }); };
  $('bContinuar').onclick = () => { const p = M.partida; if (p) continua(p); };
  ABRE.claude = async () => { if ((await abreD('dClaude')) !== 'si') return; nueva({ modo: 'claude', color: aj.bando === 'x' ? (Math.random() < 0.5 ? 'w' : 'b') : aj.bando, modelo: aj.modelo }); };
  Claude.disponible().then((si) => { $('bClaude').hidden = $('aClaude').hidden = !si; pintaModos(); });
  $('bAyuda').onclick = () => abreD('dAyuda');

  // ---- Vitrina ----
  function textoVitrina() { $('vNombre').textContent = T(vitrina.t); $('vTexto').textContent = FRASES[aj.idioma][Reparto.puesta[vitrina.b]]['KQRBNP'.indexOf(vitrina.t)]; $('vRemates').replaceChildren(...[[DueloKit.COREO[vitrina.t], 'P'], [DueloKit.ESPECIAL[Reparto.puesta[vitrina.b]], 'S']].map(([c, v]) => { const b = document.createElement('button'), k = document.createElement('b'); b.type = 'button'; k.textContent = c.kanji; k.ariaHidden = 'true'; b.append(k, c.nombre[aj.idioma]); b.onclick = () => verRemate(v); return b; })); for (const b of $('vBando').children) b.ariaPressed = String(b.dataset.v === vitrina.b); $('vTipos').replaceChildren(...[...TIPOS].map((t) => { const b = document.createElement('button'), si = vitrina.t === t; b.ariaPressed = String(si); b.ariaLabel = T(t); b.append(emblema(t, si ? '#fff' : '#13122e')); b.onclick = () => muestra(vitrina.b, t); return b; })); }
  // lado: por dónde entra el personaje nuevo.
  const rumbo = (t) => (TIPOS.indexOf(t) >= TIPOS.indexOf(vitrina.t) ? 1 : -1), pieza = (s, b, t) => Promise.all([Trazos.carga(`${s}/${b}${t}`), Trazos.carga(`${s}/${b}${t}-d`)]);
  async function muestra(b, t, lado) { clic(); const f = $('vTipos').contains(document.activeElement); await pieza(Reparto.puesta[b], b, t); vitrina.elige(b, t, seg(), null, lado || rumbo(t)); vitrina.quieta = aj.calma; textoVitrina(); if (pantalla === 'vitrina') mide(); if (f) $('vTipos').children[TIPOS.indexOf(t)].focus(); }
  $('bPersonajes').onclick = async () => { const id = turnoId; pon(mia(), mia()); await muestra(vitrina.b, vitrina.t); if (id === turnoId) ve('vitrina'); }; $('vCerrar').onclick = () => ve('inicio'); for (const b of $('vBando').children) b.onclick = () => muestra(b.dataset.v, vitrina.t);
  async function verRemate(v) { if (cine) return; const L = 'PNBRQ'.replace(vitrina.t, ''); await duelo(vitrina.t, vitrina.b, L[floor(Math.random() * L.length)], otro(vitrina.b), false, v); }
  const otraPieza = (d) => { const t = TIPOS[(TIPOS.indexOf(vitrina.t) + d + 6) % 6]; return enTienda ? muestraS(ts, vitrina.b, t, d) : muestra(vitrina.b, t, d); };
  $('vFinal').onclick = () => { if (!cine) victoria(vitrina.b, 'mate', () => { cierraCine(); Sonido.musica('mus_menu', { v: 0.8 }); }); };
  $('vIzq').onclick = () => otraPieza(-1); $('vDer').onclick = () => otraPieza(1);

  // ---- Tienda ----
  // Se ven los personajes en movimiento, su remate y su música antes de pagar. Las flechas o un deslizamiento cambian de pieza.
  let ts = Catalogo.lista[0], tNota = ''; const retratos = {};
  const nombreS = (s) => (Catalogo.base[s] || Catalogo.articulo(s)).nombre[aj.idioma];
  const retratoS = (s, b) => retratos[s + b] || (retratos[s + b] = Vinetas.bando(b, null, s));
  function textoTienda() {
    const tengo = Tienda.tiene(ts), fuera = !tengo && Tienda.enlace(ts), precio = Tienda.precio(ts, aj.idioma), todas = Catalogo.lista.every(Tienda.tiene), c = $('tCompra');
    $('tNombre').textContent = nombreS(ts); $('tLema').textContent = Catalogo.skins[ts].lema[aj.idioma]; const R = DueloKit.ESPECIAL[ts]; $('tRemate').firstChild.textContent = R.kanji; const q = document.createElement('small'); q.textContent = T('tRemate'); $('tRemate').lastChild.replaceChildren(q, R.nombre[aj.idioma]);
    for (const b of $('tBando').children) b.ariaPressed = String(b.dataset.v === vitrina.b);
    if (!$('tSkins').children.length) $('tSkins').replaceChildren(...Catalogo.lista.map((s) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = s; b.onclick = () => { tNota = ''; muestraS(s, vitrina.b, vitrina.t); }; return b; }));
    for (const b of $('tSkins').children) { const s = b.dataset.s; b.ariaPressed = String(s === ts); b.ariaLabel = nombreS(s); b.title = nombreS(s); b.replaceChildren(retratoS(s, vitrina.b)); b.classList.toggle('mia', Tienda.tiene(s)); }
    c.hidden = !!fuera; $('tFuera').hidden = !fuera; if (fuera) { $('tFuera').href = fuera; $('tFuera').textContent = T('tComprar', precio); }
    c.disabled = !tengo && !Tienda.activa; c.textContent = tengo ? T(aj.skin === ts ? 'tQuitar' : 'tPoner') : T(Tienda.activa ? 'tComprar' : 'tPronto', precio); $('tPrueba').hidden = tengo || Tienda.probada(ts);
    $('tTodas').hidden = todas || !(Tienda.activa || Tienda.enlace('todas')); $('tTodas').textContent = T('tTodas', Tienda.precio('todas', aj.idioma)); $('tNota').textContent = tNota || T(tengo ? 'tMia' : fuera ? 'tExterna' : Tienda.activa ? 'tPago' : 'tCerrada'); cabePronto();
  }
  // Los seis personajes de la skin elegida.
  function pintaPiezas() {
    const c = $('tPiezas'), k = ts + vitrina.b; if (c.dataset.k !== k) { c.dataset.k = k; const f = [...c.children].indexOf(document.activeElement); c.replaceChildren(...TIPOS.split('').map((t) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = t; b.ariaLabel = b.title = T(t); b.append(Vinetas.pieza(vitrina.b, t, ts)); b.onclick = () => muestraS(ts, vitrina.b, t); return b; })); if (f >= 0) c.children[f].focus(); }
    for (const b of c.children) b.ariaPressed = String(b.dataset.p === vitrina.t);
  }
  async function muestraS(s, b, t, lado) {
    clic(); const otra = s !== ts; ts = s; await pieza(s, b, t); if (ts !== s) return; Reparto.viste(s, s); delete caras.w; delete caras.b; reparto(s).then(() => gestos(s)).catch(() => 0);
    vitrina.elige(b, t, seg(), s, lado || (otra ? 1 : rumbo(t))); vitrina.quieta = aj.calma; if (otra || !enTienda) Sonido.musica('mus_' + s, { v: 0.7 }); textoTienda(); pintaPiezas(); if (pantalla === 'vitrina') mide();
  }
  async function abreTienda(s) { const id = turnoId; await muestraS(Catalogo.skins[s] ? s : mia() || ts, vitrina.b, 'K'); if (id === turnoId) ve('vitrina', true); }
  const tiendaSola = (s) => (pantalla === 'juego' ? null : abreTienda(s));   // la que se abre sin pedirla no interrumpe una partida
  async function compra(a) { clic(); tNota = T('tAbriendo'); textoTienda(); $('tCompra').disabled = true; if (!await Tienda.compra(a, aj.idioma)) { tNota = T('tFalla'); textoTienda(); } }
  function dialogoCodigo(estado) { const L = [...Catalogo.lista, ...Pase.LISTA].filter(Tienda.tiene), C = [...new Set(L.map(Tienda.codigo))]; $('kEstado').textContent = estado || ''; $('kEstado').hidden = !estado; $('kMio').hidden = !C.length; $('kCodigo').value = C.join('\n\n'); $('kError').textContent = ''; $('kTexto').value = ''; const club = Cl.hay; $('kClub').hidden = !club || Cl.dentro; $('kEnClub').hidden = !club || !Cl.dentro; if (club && Cl.dentro && C.length) Cl.envia(); $('kBaja').textContent = T(puedeCompartir() ? 'kComparte' : 'kBaja'); $('kRevisa').hidden = !Tienda.activa; $('kRecupera').open = false; if (!$('dCodigo').open) $('dCodigo').showModal(); cabePronto(); }
  const puedeCompartir = () => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.share; } catch (e) { return false; } };
  $('kBaja').onclick = async () => { clic(); const t = T('kArchivo', location.origin + location.pathname, $('kCodigo').value); if (puedeCompartir()) { try { await navigator.share({ title: 'Chess M8', text: t }); } catch (e) { /* lo cerró */ } return; } const a = document.createElement('a'), u = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.href = u; a.download = 'chess-m8-compra.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  $('kClub').onclick = () => { $('dCodigo').close(); Cl.abre(); };
  $('kRevisa').onclick = async () => { clic(); const b = $('kRevisa'), L = []; b.disabled = true; let red = false; for (const x of Tienda.pendientes) { const y = await Tienda.recoge(x); if (y.estado === 'pagado') L.push(...y.skins); else if (y.estado === 'red') red = true; } b.disabled = false; if (L.length) { abiertas(L); Instala.conserva(); if (enTienda) textoTienda(); } dialogoCodigo(L.length ? T('kPagado', [...new Set(L)].map(nombreS).join(', ')) : T(red ? 'kRed' : 'kNada')); };
  const abiertas = (L) => { Mo.alAbrir(); L = L.filter((x) => Catalogo.skins[x]); if (L.length) aj.skin = L.includes(ts) ? ts : L[0]; tNota = ''; guarda(); };
  $('bTienda').onclick = () => abreTienda(); $('tCerrar').onclick = () => { clic(); ve('inicio'); }; for (const b of $('tBando').children) b.onclick = () => muestraS(ts, b.dataset.v, vitrina.t);
  $('tRemate').onclick = async () => { if (cine) return; clic(); const b = vitrina.b, L = 'PNBRQ'.replace(vitrina.t, ''); pon(b === 'w' ? ts : null, b === 'b' ? ts : null); await duelo(vitrina.t, b, L[floor(Math.random() * L.length)], otro(b), false, 'S', ts); if (enTienda) pon(ts, ts); };
  $('tCompra').onclick = () => { if (!Tienda.tiene(ts)) { compra(ts); return; } clic(); aj.skin = aj.skin === ts ? '' : ts; guarda(); textoTienda(); };
  $('tTodas').onclick = () => { const u = Tienda.enlace('todas'); if (u) window.open(u, '_blank', 'noopener'); else compra('todas'); };
  $('tPrueba').onclick = () => { clic(); Tienda.prueba(ts); nueva({ modo: 'ia', nivel: aj.nivel, riv: aj.riv, color: vitrina.b, prueba: ts }); };
  $('tCodigo').onclick = () => { clic(); dialogoCodigo(); }; $('kCerrar').onclick = () => $('dCodigo').close();
  $('kEntrar').onsubmit = async (e) => { e.preventDefault(); const L = [], t = $('kTexto').value; for (const c of t.match(/M8\.[\w-]{10,900}\.[\w-]{86}(?![\w-])/g) || t.split(/(?=M8\.)/)) { const r = await Tienda.canjea(c); if (r) L.push(...r); } if (!L.length) { $('kError').textContent = T('kMalo'); return; } abiertas(L); dialogoCodigo(T('kListo', [...new Set(L)].map(nombreS).join(', '))); Sonido.toca('healing', { v: 0.8 }); if (enTienda) textoTienda(); };
  $('kCopia').onclick = async () => { const c = $('kCodigo'); try { await navigator.clipboard.writeText(c.value); } catch (e) { c.focus(); c.select(); try { document.execCommand('copy'); } catch (x) { /* queda seleccionado */ } } $('kCopia').textContent = T('copiado'); setTimeout(() => { $('kCopia').textContent = T('kCopia'); }, 1600); };
  // Compra confirmada: abre lo comprado y, antes que nada, ofrece guardarla (el navegador puede borrar sus datos).
  async function entrega(L) {
    Instala.conserva(); const soloPase = L.every((y) => Catalogo.pases[y]); if (soloPase) Mo.alAbrir(); else { ts = L.length === 1 ? L[0] : ts; abiertas(L); await tiendaSola(ts); }
    dialogoCodigo(T('kPagado', L.map(nombreS).join(', ')) + ' ' + T('kFalta')); if (soloPase) $('dCodigo').addEventListener('close', () => { if (!document.querySelector('dialog[open]') && pantalla !== 'juego') Mo.abreTemp(T('paGracias', L.map(nombreS).join(', '))); }, { once: true });
  }
  // En la aplicación instalada, Stripe puede abrirse en otra ventana: al volver a esta se mira si el último pago ya entró.
  let mirando = false; document.addEventListener('visibilitychange', async () => {
    const r = Tienda.reciente; if (document.hidden || mirando || !r || !Tienda.activa) return; mirando = true;
    try { for (let i = 0; i < 4 && !document.hidden; i++) { const x = await Tienda.recoge(r); if (x.estado === 'pagado') { if (P && !P.fin && pantalla === 'juego') { abiertas(x.skins); Instala.conserva(); } else await entrega(x.skins); break; } if (x.estado !== 'abierto') break; await new Promise((si) => setTimeout(si, 2500)); } } catch (e) { console.error(e); } finally { mirando = false; }
  });
  // ---- Instalar ----
  function pintaInstala() { $('bInstala').hidden = !Instala.ofrece(); $('aInstala').hidden = !Instala.puede(); }
  function abreInstala() {
    clic(); if ($('dAjustes').open) $('dAjustes').close(); const d = Instala.directa, o = !d && Instala.dentroDeOtra; $('inTexto').textContent = T('inTexto'); $('inPasos').hidden = d; $('inPasos').replaceChildren(...(d ? [] : (o ? ['inFuera1', 'inFuera2'] : ['inIos1', 'inIos2', 'inIos3'])).map((k) => { const li = document.createElement('li'); li.textContent = T(k); return li; }));
    $('inOjo').hidden = d || !Tienda.codigos().length; $('inLuego').hidden = !d; $('inYa').textContent = T(d ? 'inYa' : 'inVale'); $('dInstala').showModal(); cabePronto();
  }
  $('bInstala').onclick = $('aInstala').onclick = abreInstala; Instala.alCambiar(pintaInstala); $('inGuarda').onclick = () => { $('dInstala').close(); dialogoCodigo(); };
  $('inLuego').onclick = () => { Instala.luego(); $('dInstala').close(); pintaInstala(); }; $('inYa').onclick = async () => { const d = Instala.directa; if (!d) Instala.luego(); $('dInstala').close(); if (d) await Instala.pide(); pintaInstala(); };
  // Al volver de Stripe (?recibo=) o al entrar por un enlace (?tienda=), y repaso de pagos que quedaron a medias.
  async function vuelveDeCompra() {
    const q = new URLSearchParams(location.search), id = q.get('recibo'), s = q.get('tienda'), me = Red.codigo(q.get('mesa')), duo = Red.codigo(q.get('duo')), cop = Red.codigo(q.get('torneo')), re = /^(\d{1,6})\.(\d{1,2})$/.exec(q.get('reto') || ''), cl = /^[0-9A-Z]{6}$/i.test(q.get('clan') || '') ? q.get('clan').toUpperCase() : '', bu = /^(0|1|3|5|10)$/.test(q.get('busca') || '') ? +q.get('busca') : -1; if (id || s || me || duo || cop || re || cl || bu >= 0) try { for (const k of ['recibo', 'tienda', 'mesa', 'duo', 'torneo', 'reto', 'clan', 'busca']) q.delete(k); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')); } catch (e) { /* marco cerrado */ }
    if (bu >= 0) { aj.buMin = bu === 1 ? 0 : bu; if (Red.busca()) Bu.abre(true); return; } if (cl) { Cl.abre(cl); return; } if (duo) { Eq.abre(duo); return; } if (cop) { Eq.abreT(cop); return; }
    if (me) { await ABRE.linea(true); entraMesa({ codigo: me }); return; } if (re && +re[1]) { Mo.empieza('60', +re[1], +re[2]); return; }
    const pase = Catalogo.pases[s] ? s : ''; if (!Tienda.activa && !id) { if (pase) Mo.abreTemp(); else if (s) await tiendaSola(s); return; }
    for (const r of [...new Set([...(id ? [id] : []), ...Tienda.pendientes])]) { let x = await Tienda.recoge(r); for (let i = 0; r === id && i < 8 && x.estado === 'abierto'; i++) { await new Promise((si) => setTimeout(si, 1500)); x = await Tienda.recoge(r); } if (x.estado === 'pagado') { await entrega(x.skins); return; } if (r === id) { if (pase) Mo.abreTemp(); else await tiendaSola(s); dialogoCodigo(T(x.estado === 'devuelto' ? 'kDevuelto' : x.estado === 'pendiente' || x.estado === 'abierto' ? 'kPendiente' : 'kRed')); return; } }
    if (pase) Mo.abreTemp(); else if (s) await tiendaSola(s);
  }
  { let q = null; const c = $('cVitrina'); c.addEventListener('pointerdown', (e) => { q = e.clientX; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointerup', (e) => { if (q == null) return; const d = e.clientX - q; q = null; if (Math.abs(d) > 40) otraPieza(d < 0 ? 1 : -1); else { vitrina.actua(seg()); clic(); } }); c.addEventListener('pointercancel', () => { q = null; }); }

  // ---- Esquina ----
  $('eIdioma').onclick = () => { aj.idioma = aj.idioma === 'es' ? 'en' : 'es'; guarda(); traduce(); pintaHud(); if (pantalla === 'vitrina') { if (enTienda) textoTienda(); else textoVitrina(); mide(); } };
  $('eSonido').onclick = () => { aj.mudo = !aj.mudo; Sonido.arranca(); Sonido.mudo(aj.mudo); guarda(); traduce(); };
  $('ePantalla').onclick = () => { try { const q = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (q && q.catch) q.catch(() => {}); } catch (e) { /* no permitido en este marco */ } }; if (!document.fullscreenEnabled) $('ePantalla').hidden = true;

  // El audio solo puede empezar tras un gesto.
  let despierto = false; const despierta = () => { if (despierto) return; despierto = true; Sonido.arranca(); Sonido.precarga().then(() => Voces.prepara()); { const f = familia(mia()); Sonido.precargaMusica(['mus_' + f, 'mus_final', 'mus_victoria', `duelo_${f}1`, `duelo_${f}2`]); } if (pantalla === 'inicio') Sonido.musica('mus_menu', { v: 0.8, reinicia: true }); };
  for (const x of ['pointerdown', 'keydown']) addEventListener(x, despierta, { capture: true });

  let rel = 0; addEventListener('resize', () => { clearTimeout(rel); rel = setTimeout(mide, 60); });

  // ---- Arranque ----
  if (!Temas.NOMBRES.includes(aj.tema)) aj.tema = 'marmol'; volumen(); Sonido.mudo(aj.mudo); traduce(); mide();
  const hot = window.claude && window.claude.hot;
  async function inicia(d) {
    try { await carga(); } catch (e) { console.error(e); $('cargando').querySelector('b').textContent = 'No se pudieron cargar los personajes. Recarga la página.'; return; }
    const mias = Tienda.inicia(); await Promise.race([mias, espera(2)]);
    if (d && d.partida && !M.partida) M.partida = d.partida; ve('inicio'); mias.then(() => { Mo.alAbrir(); if (pantalla === 'inicio') pon(mia(), null); return vuelveDeCompra(); }).then(() => Cl.inicia()).catch((e) => console.error(e)); requestAnimationFrame(cuadro); if (d && d.partida && d.jugando) continua(d.partida); cargaResto();
  }
  if (hot && hot.snapshot) try { hot.snapshot(() => ({ partida: M.partida || null, jugando: !!(P && /^(ia|claude|local)$/.test(P.modo) && !P.fin) })); } catch (e) { /* opcional */ }
  if (hot && hot.ready) hot.ready(inicia); else inicia(hot && hot.data);

  // Acceso para pruebas automáticas.
  window.JuegoApp = { Eq, Bu, get P() { return P; }, get cine() { return cine; }, get ocupado() { return ocupado; }, get pantalla() { return pantalla; }, get listo() { return listoTodo; }, tab, aj, nueva, abreTienda, pon, mia, juega, acaba, entraMesa, alMenu, vitrina, repasa, irA, leccion, ofrece, pista, M, get rep() { return rep; }, get baseLista() { return baseLista; }, restante: (b) => restante(b), esperaRival: (x) => { ESPERA_RIVAL = x; }, salta, Mo, Cl, calidad: () => [FX.hz, FXq, dtMedio] };
})();
