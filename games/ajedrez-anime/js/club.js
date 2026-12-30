// Club: perfil anónimo, copia del progreso, liga semanal y clan. Habla con server/club.js; sin conexión, el juego sigue igual.
(function () {
  'use strict';
  const CLAVE = 'chess-m8-club', METAS = [300, 1000, 2500, 6000], PREMIO = 30, { min, max, ceil } = Math;
  // K: { $, T, aj, M, guarda, clic, abreD, pregunta, noticia, icono, emblema, comparte, medalla, colorR, seg, alVolver(), pantalla() }
  window.Club = function (K) {
    const { $, T, aj, M } = K, el = (t, c, x) => { const d = document.createElement(t); if (c) d.className = c; if (x != null) d.textContent = x; if (t === 'button') d.type = 'button'; return d; };
    const D = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })(), graba = () => { try { localStorage.setItem(CLAVE, JSON.stringify(D)); } catch (e) { /* sin almacenamiento */ } };
    const hay = () => !window.claude && /^https?:$/.test(location.protocol), dentro = () => !!D.clave; if (!Apodos.vale(aj.apodo)) aj.apodo = Apodos.nuevo(); if (!Apodos.valeCara(aj.cara)) aj.cara = 'wK'; delete aj.nombre;
    const nombre = (c) => Apodos.texto(c || aj.apodo, aj.idioma) || T('jugador'); let E = null, hoja = 'liga', invita = '', mirado = null, verCod = false;

    // ---- Conexión ----
    async function api(que, p) {
      try { const r = await fetch('api/club', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, D.clave ? { authorization: 'Bearer ' + D.clave } : {}), body: JSON.stringify(Object.assign({ que }, p)), keepalive: que === 'guarda', signal: AbortSignal.timeout(12000) }), j = await r.json(); j.st = r.status; if (r.status === 401 && D.clave && que !== 'recupera') { olvida(); j.fuera = true; } return j; } catch (e) { return { st: 0 }; }
    }
    function olvida() { for (const k of Object.keys(D)) delete D[k]; E = null; verCod = false; graba(); }
    const doc = () => Progreso.saca(M, Tienda.codigos()), nuevaOp = () => 'o' + Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(36)).join('').slice(0, 18);
    async function junta(d) { const f = Progreso.funde(doc(), d); Progreso.pon(M, f, Temporada, Logros); let abre = false; for (const c of f.cod) if (!Tienda.codigos().includes(c) && await Tienda.canjea(c)) abre = true; K.guarda(); K.alVolver(abre); }
    // Huella de lo último guardado: así también viajan lecciones, logros o compras que no dan puntos.
    const huella = () => { const t = JSON.stringify(doc()); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return t.length + '.' + (h >>> 0); }, conPuntos = () => M.temp.total > D.tot || !!D.o, falta = () => conPuntos() || huella() !== D.h;
    // Envía lo ganado. Cada envío lleva un número: si se pierde la respuesta, se repite el mismo y no suma dos veces.
    let enCurso = null, ultimo = -99, cita = 0;
    const envia = () => enCurso || (enCurso = (async () => {
      for (let i = 0; i < 4 && dentro(); i++) {
        if (!D.o) { D.o = nuevaOp(); D.g = max(0, M.temp.total - D.tot); D.ho = huella(); graba(); } const r = await api('guarda', { v: D.v, o: D.o, g: D.g, datos: doc(), marco: M.temp.marco }); if (r.st === 409) { await junta(r.datos); D.v = r.v; graba(); continue; } if (r.st !== 200) return r;
        if (r.datos) await junta(r.datos); D.v = r.v; D.tot += D.g; D.h = D.ho; D.o = ''; D.g = 0; graba(); ultimo = K.seg(); if (!falta()) return r;
      } return { st: 0 };
    })().finally(() => { enCurso = null; }));
    // Con puntos, como mucho cada 45 s; sin ellos, cada 5 minutos o al dejar la página, para no gastar cupo.
    let fin = 0; function toca() {
      if (!hay() || !dentro()) return; const f = max(5, (conPuntos() ? 45 : 300) - (K.seg() - max(ultimo, 0))); if (cita && fin <= K.seg() + f) return; clearTimeout(cita); fin = K.seg() + f; cita = setTimeout(() => { cita = 0; if (dentro() && falta()) envia(); }, f * 1000);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden && hay() && dentro() && K.seg() - ultimo > 45 && falta()) envia(); });
    async function trae() {
      if (enCurso) await enCurso; const r = await api('estado'); if (r.st !== 200) return r; if (r.v !== D.v) { await junta(r.datos); D.v = r.v; graba(); } aj.apodo = r.yo.a; aj.cara = r.yo.c; K.guarda(); E = r; metas(); return r;
    }
    async function inicia() { if (!hay()) return; $('bClub').hidden = false; K.mide(); if (dentro() && !$('dClub').open) { await trae(); toca(); } }
    async function entra() {
      const r = await api('nuevo', { apodo: aj.apodo, cara: aj.cara, marco: M.temp.marco, datos: doc() }); if (r.st !== 200) return r; Object.assign(D, { clave: r.clave, v: r.v, tot: M.temp.total, o: '', g: 0, h: huella(), meta: null }); graba(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return trae();
    }
    async function recupera(c) {
      c = c.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (c.length !== 20) return { st: 401 }; D.clave = c; const r = await api('estado'); if (r.st !== 200) { olvida(); return r; } Object.assign(D, { v: -1, tot: M.temp.total, o: '', g: 0, h: '', meta: null }); graba(); return trae();
    }
    // Cada meta que cumple el clan da un premio a todos, una vez por semana. No cuenta para la liga.
    function metas() {
      const c = E && E.clan; if (!c) return; const sem = Math.floor((Math.floor(Date.now() / 864e5) + 3) / 7), h = METAS.filter((x) => c.xp >= x).length; if (!D.meta || D.meta[0] !== sem) D.meta = [sem, 0]; const n = h - D.meta[1]; if (n <= 0) return;
      D.meta[1] = h; Temporada.abre(M.temp, new Date()); Temporada.suma(M.temp, n * PREMIO); D.tot += n * PREMIO; graba(); K.guarda(); K.noticia(T('clPremio', n * PREMIO), Apodos.textoClan(c.n, aj.idioma)); K.alVolver(false);
    }

    // ---- Dibujos ----
    function retrato(c, m) { const f = Vinetas.medallon(c[0], c[1]) || K.emblema(c[1], '#13122e', 96), g = f.getContext('2d'); if (Temporada.RANGOS[m]) { g.lineWidth = 9; g.strokeStyle = K.colorR(m); g.beginPath(); g.arc(48, 48, 43, 0, 7); g.stroke(); } else Pase.anillo(g, m); f.ariaHidden = 'true'; return f; }
    // La subida: cinco cimas; la bandera marca dónde estás.
    function cimas(d) {
      const c = el('canvas', 'cimas'), g = c.getContext('2d'); c.width = 840; c.height = 210; c.ariaHidden = 'true'; g.lineJoin = 'round';
      for (let i = 4; i >= 0; i--) { const x = 20 + i * 150, y = 150 - i * 24; g.beginPath(); g.moveTo(x - 20, 210); g.lineTo(x + 62, y); g.lineTo(x + 88, y + 22); g.lineTo(x + 112, y + 6); g.lineTo(x + 225, 210); g.closePath(); g.fillStyle = i < d ? '#2a45b5' : i === d ? '#cf1f2d' : ['#e3dac4', '#d9d0ba'][i % 2]; g.fill(); g.lineWidth = 6; g.strokeStyle = '#f8f4ea'; g.stroke(); }
      const x = 82 + d * 150, y = 150 - d * 24; g.strokeStyle = '#13122e'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y - 48); g.stroke(); g.fillStyle = '#e6b64c'; g.beginPath(); g.moveTo(x + 3, y - 50); g.lineTo(x + 52, y - 36); g.lineTo(x + 3, y - 20); g.fill(); return c;
    }
    function bandera(color) { const c = el('canvas', 'bandera'), g = c.getContext('2d'); c.width = 120; c.height = 144; c.ariaHidden = 'true'; g.beginPath(); g.moveTo(8, 4); g.lineTo(112, 4); g.lineTo(112, 116); g.lineTo(60, 140); g.lineTo(8, 116); g.closePath(); g.fillStyle = Apodos.COLORES[color]; g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(74, 0); g.lineTo(120, 0); g.lineTo(120, 144); g.lineTo(30, 144); g.fill(); g.restore(); g.drawImage(K.emblema('K', '#fff', 88), 16, 18); return c; }
    const tarde = (f) => { let ocupa = false; return async (e) => { if (ocupa) return; ocupa = true; K.clic(); try { await f(e); } finally { ocupa = false; } }; }, boton = (c, t, f) => { const b = el('button', 'losa ' + c, t); b.onclick = tarde(f); return b; };
    const falla = (r) => { const e = r.error; $('clError').textContent = r.fuera ? T('clFuera') : e === 'sinClan' ? T('clNoClan') : e === 'lleno' ? T('clLleno') : e === 'yaClan' ? T('clYaClan') : r.st === 429 ? T('clCupo') : T('clRed'); };

    // ---- Elegir de una lista ----
    function rueda(rotulo, L, i, pon) {
      const d = el('div', 'rueda'), a = el('button'), b = el('b', '', L[i]), z = el('button'); a.append(K.icono('izq')); z.append(K.icono('der')); a.ariaLabel = `${rotulo}: ${T('clAnterior')}`; z.ariaLabel = `${rotulo}: ${T('clSiguiente')}`; b.ariaLive = 'polite';
      const va = (n) => { i = (i + n + L.length) % L.length; b.textContent = L[i]; K.clic(); pon(i); }; a.onclick = () => va(-1); z.onclick = () => va(1); d.append(a, b, z); return d;
    }
    const NUMS = Array.from({ length: 90 }, (_, i) => String(i + 10)).filter((x) => Apodos.vale('0.0.' + x));
    function pintaApodo() {
      const en = aj.idioma === 'en' ? 1 : 0, p = aj.apodo.split('.').map(Number), cambia = () => { aj.apodo = p.join('.'); $('apTexto').textContent = nombre(); }; $('apTexto').textContent = nombre();
      const Q = [rueda(T('clQuien'), Apodos.QUIEN.map((x) => x[en]), p[0], (i) => { p[0] = i; cambia(); }), rueda(T('clComo'), Apodos.COMO.map((x) => x[en]), p[1], (i) => { p[1] = i; cambia(); })]; if (en) Q.reverse(); $('apRuedas').replaceChildren(...Q, rueda(T('clNum'), NUMS, NUMS.indexOf(String(p[2])), (i) => { p[2] = +NUMS[i]; cambia(); }));
      $('apCaras').replaceChildren(...['w', 'b'].flatMap((b) => [...'KQRBNP'].map((t) => { const x = el('button'), c = b + t; x.append(retrato(c)); x.ariaLabel = `${T(t)}, ${T(b)}`; x.ariaPressed = String(aj.cara === c); x.onclick = () => { aj.cara = c; K.clic(); for (const y of $('apCaras').children) y.ariaPressed = String(y === x); }; return x; })));
    }
    $('apAzar').onclick = () => { K.clic(); aj.apodo = Apodos.nuevo(); pintaApodo(); };
    async function eligeApodo() { const a = aj.apodo, c = aj.cara; pintaApodo(); await K.abreD('dApodo'); K.guarda(); if (dentro() && (a !== aj.apodo || c !== aj.cara)) { const r = await api('perfil', { apodo: aj.apodo, cara: aj.cara }); if (r.st === 200) await trae(); else { aj.apodo = a; aj.cara = c; K.guarda(); if ($('dClub').open) falla(r); } } pintaYo(); if ($('dClub').open) pinta(); }
    function tarjeta(m) { const b = el('button', 'yo'); b.append(retrato(aj.cara, m), el('b', '', nombre()), el('span', '', T('clCambia'))); b.onclick = () => { K.clic(); eligeApodo(); }; return b; }
    const pintaYo = () => $('lYo').replaceChildren(tarjeta(M.temp.marco));

    // ---- Hojas ----
    const persona = (x, i) => { const li = el('li', x.yo ? 'yo' : ''); li.append(el('i', '', i + 1), retrato(x.c, x.m), el('b', '', nombre(x.a)), el('span', '', x.xp)); return li; };
    function hojaLiga() {
      const l = E.liga, F = [cimas(l.div)], h = l.quedan / 36e5, cab = el('div', 'cab'); cab.append(el('h3', '', T('dv' + l.div)), el('span', '', h > 48 ? T('clDias', ceil(h / 24)) : T('clHoras', max(1, ceil(h))))); F.push(cab); if (l.pasada) F.push(el('p', 'fuerte', T(l.pasada.d > 0 ? 'clPasSube' : l.pasada.d < 0 ? 'clPasBaja' : 'clPas', l.pasada.p)));
      F.push(el('p', 'nota', (l.div < 4 ? T('clSuben', l.suben, l.minimo) : T('clTop')) + ' ' + T('clPuntos', l.tope))); if (!l.L.length) { F.push(el('p', 'fuerte', T('clVacia'))); return F; }
      const ol = el('ol', 'tabla'), sube = l.div < 4 ? l.L.filter((x, i) => i < l.suben && x.xp >= l.minimo).length : 0; l.L.forEach((x, i) => { if (sube && !i) ol.append(el('li', 'zona sube', T('clArriba'))); if (sube && i === sube) ol.append(el('li', 'zona')); if (l.div && i === l.bajan - 1) ol.append(el('li', 'zona baja', T('clAbajo'))); ol.append(persona(x, i)); }); F.push(ol); return F;
    }
    const nc = { n: Apodos.nuevoClan(), color: 0 };
    function hojaSinClan() {
      const F = []; if (mirado) { const d = el('div', 'clan'), t = el('div'); t.append(el('h3', '', Apodos.textoClan(mirado.n, aj.idioma)), el('span', '', T('clHay', mirado.hay, mirado.cupo))); d.append(bandera(mirado.color), t); F.push(d, boton('rojo ancha', T('clUnirse'), async () => { const r = await api('clan.entra', { codigo: invita }); if (r.st !== 200) return falla(r); mirado = null; invita = ''; E.clan = r.clan; metas(); pinta(); }), boton('baja', T('cancelar'), () => { mirado = null; invita = ''; pinta(); })); return F; }
      F.push(el('p', '', T('clSinClan'))); const f = el('form', 'pide'), l = el('label', 'campo'), i = el('input'); i.maxLength = 8; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; l.append(el('span', '', T('clCodClan')), i); const b = el('button', 'losa', T('clUne')); b.type = 'submit'; f.append(l, b); f.onsubmit = (e) => { e.preventDefault(); mira(i.value); }; F.push(f);
      const s = el('section', 'reto'), en = aj.idioma === 'en' ? 1 : 0, p = nc.n.split('.').map(Number), t = el('h3', '', Apodos.textoClan(nc.n, aj.idioma)), ban = el('div', 'clan'), dib = () => { ban.replaceChildren(bandera(nc.color), t); }, cambia = () => { nc.n = p.join('.'); t.textContent = Apodos.textoClan(nc.n, aj.idioma); }; dib();
      const Q = [rueda(T('clNombre'), Apodos.GRUPO.map((x) => x[en]), p[0], (x) => { p[0] = x; cambia(); }), rueda(T('clNombre'), Apodos.DE.map((x) => x[en]), p[1], (x) => { p[1] = x; cambia(); })]; if (en) Q.reverse(); const col = el('div', 'colores'); col.role = 'group'; col.ariaLabel = T('clColor'); Apodos.COLORES.forEach((c, x) => { const q = el('button'); q.style.setProperty('--c', c); q.ariaLabel = `${T('clColor')} ${x + 1}`; q.ariaPressed = String(x === nc.color); q.onclick = () => { nc.color = x; K.clic(); for (const y of col.children) y.ariaPressed = String(y === q); dib(); }; col.append(q); });
      s.append(ban, ...Q, col, boton('rojo ancha', T('clCrea'), async () => { const r = await api('clan.crea', { nombre: nc.n, color: nc.color }); if (r.st !== 200) return falla(r); E.clan = r.clan; metas(); pinta(); })); F.push(s); return F;
    }
    async function mira(c) { c = c.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '').slice(0, 6); mirado = null; $('clError').textContent = ''; if (!c) return; const r = await api('clan.mira', { codigo: c }); if (r.st !== 200) { pinta(); falla(r); return; } invita = r.mio ? '' : c; mirado = r.mio ? null : r; pinta(); }
    function hojaClan() {
      const c = E.clan; if (!c) return hojaSinClan(); const F = [], n = Apodos.textoClan(c.n, aj.idioma), d = el('div', 'clan'), t = el('div'); t.append(el('h3', '', n), el('span', '', T('clHay', c.L.length, c.cupo))); d.append(bandera(c.color), t); F.push(d);
      const k = METAS.findIndex((x) => c.xp < x), m = el('div', 'meta'); m.append(el('b', '', T('clMeta')), el('span', '', k < 0 ? T('clMetaT', c.xp) : T('clMetaF', c.xp, METAS[k]))); const b = el('i', 'medidor'), i = el('i'); i.style.transform = `scaleX(${k < 0 ? 1 : min(1, c.xp / METAS[k])})`; b.append(i); m.append(b); F.push(m);
      const inv = boton('rojo', T('clInvita'), () => K.comparte(T('clInvitaT', n), '?clan=' + c.inv, inv, 'clInvita')), fi = el('div', 'fila'); fi.append(inv, el('span', 'cod', T('clCodigo', c.inv))); F.push(fi);
      const ol = el('ol', 'tabla'); c.L.forEach((x, j) => { const li = persona(x, j); if (x.pub === c.jefe) li.querySelector('b').append(el('small', '', T('clJefe'))); if (x.f != null) li.querySelector('b').append(el('q', '', T('fr' + x.f))); if (c.manda && !x.yo) { const q = el('button', 'quita', '×'); q.ariaLabel = `${T('clQuita')}: ${nombre(x.a)}`; q.onclick = tarde(async () => { if (await K.pregunta(T('clQuitaQ', nombre(x.a)), T('clQuitaN'), T('clQuita'))) await orden('clan.quita', { pub: x.pub }); }); li.append(q); } else if (c.manda) li.append(el('i')); ol.append(li); }); if (c.manda) ol.classList.add('manda'); F.push(ol);
      F.push(el('h3', '', T('clDi'))); const fr = el('div', 'frases'); for (let x = 0; x < 8; x++) fr.append(boton('baja', T('fr' + x), () => orden('clan.frase', { i: x }))); F.push(fr, boton('baja', T('clSale'), async () => { if (await K.pregunta(T('clSaleQ'), T('clSaleN'), T('clSale'))) await orden('clan.sale'); })); return F;
    }
    async function orden(q, p) { const r = await api(q, p); if (r.st !== 200) { if (r.fuera) pinta(); return falla(r); } E.clan = r.clan; pinta(); }
    const trozos = () => D.clave.match(/.{4}/g).join('-');
    function hojaYo() {
      const F = [tarjeta(M.temp.marco)], s = el('section', 'reto'); s.append(el('h3', '', T('clOtro'))); if (verCod) { const cop = boton('ancha', T('clCopia'), async () => { try { await navigator.clipboard.writeText(trozos()); cop.textContent = T('copiado'); } catch (e) { cop.textContent = T('noCopia'); } setTimeout(() => { cop.textContent = T('clCopia'); }, 1800); }); s.append(el('strong', 'llave', trozos()), el('p', 'nota', T('clOtroN')), cop); } else s.append(boton('ancha', T('clVer'), () => { verCod = true; pinta(); })); F.push(s);
      const z = el('section', 'reto'); z.append(el('p', 'nota', T('clGuarda')), boton('baja', T('clBorra'), async () => { if (!await K.pregunta(T('clBorraQ'), T('clBorraN'), T('clBorra'))) return; const r = await api('borra'); if (r.st !== 200) return falla(r); olvida(); pinta(); K.noticia(T('clBorrado'), ''); })); F.push(z); return F;
    }
    let pideCod = false;
    function hojaFuera() {
      const F = [cimas(2), el('p', 'fuerte', T('clHola') + ' ' + T('clSin')), tarjeta(M.temp.marco)];
      if (pideCod) { const f = el('form', 'pide'), l = el('label', 'campo'), i = el('input'); i.maxLength = 30; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; l.append(el('span', '', T('clPon')), i); const b = el('button', 'losa', T('clRecupera')); b.type = 'submit'; f.append(l, b); f.onsubmit = (e) => { e.preventDefault(); recuperaYa(i.value); }; F.push(f); }
      F.push(boton('rojo ancha', T('clEntra'), async () => { const r = await entra(); if (r.st !== 200) return falla(r); pideCod = false; await sigueInvita(); pinta(); })); if (!pideCod) F.push(boton('baja', T('clTengo'), () => { pideCod = true; pinta(); $('clCuerpo').querySelector('input').focus(); })); F.push(el('p', 'nota', T('clGuarda'))); return F;
    }
    const recuperaYa = tarde(async (c) => { $('clError').textContent = ''; const r = await recupera(c); if (r.st !== 200) { if (r.st === 401) $('clError').textContent = T('clMalCodigo'); else falla(r); return; } pideCod = false; await sigueInvita(); pinta(); });
    async function sigueInvita() { if (!invita) return; hoja = 'clan'; if (!E.clan) await mira(invita); else $('clError').textContent = T('clYaClan'); }
    function pinta() {
      const f = dentro(); $('clTabs').hidden = !f; $('clError').textContent = ''; $('clTabs').replaceChildren(...[['liga', 'clLiga'], ['clan', 'clClan'], ['yo', 'clYo']].map(([h, t]) => { const b = el('button'); b.append(el('span', '', T(t))); b.ariaPressed = String(h === hoja); b.onclick = () => { K.clic(); hoja = h; pinta(); }; return b; }));
      $('clCuerpo').replaceChildren(...(!f ? hojaFuera() : !E ? [el('p', 'fuerte', T('clCarga'))] : hoja === 'liga' ? hojaLiga() : hoja === 'clan' ? hojaClan() : hojaYo()));
    }
    async function abre(c) {
      if (c) { invita = c; hoja = 'clan'; } verCod = false; mirado = null; pinta(); if (!$('dClub').open) K.abreD('dClub'); if (!dentro()) return; if (falta()) await envia(); const r = await trae(); if (r.st !== 200) { if (r.fuera) pinta(); return falla(r); } if (invita) await sigueInvita(); else pinta(); if (invita && E.clan) $('clError').textContent = T('clYaClan');
    }
    $('bClub').onclick = () => abre();
    return { inicia, toca, abre, nombre, pintaYo, envia, trae, get dentro() { return dentro(); }, get hay() { return hay(); }, get E() { return E; }, D };
  };
})();
