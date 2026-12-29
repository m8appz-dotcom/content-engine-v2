// Buscar rival: la ventana de búsqueda y la lista de personas que no quieres volver a cruzarte. El servidor empareja (server/busca.js).
(function () {
  'use strict';
  const TARDA = 20, TOPE = 120, FUERA = 'https://chess.m8apps.com/', PASO = ['P', 'N', 'B', 'R', 'Q', 'K'];
  // K: { $, T, aj, M, guarda, clic, abreD, pregunta, comparte, nombre(), entraMesa(o), maquina(min), ocupa() }
  window.Buscando = function (K) {
    const { $, T, aj, M } = K, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const boton = (c, t, f) => { const b = el('button', 'losa ' + c, t); b.type = 'button'; b.onclick = () => { K.clic(); f(b); }; return b; };
    const lista = () => (Array.isArray(M.no) ? M.no.filter((x) => /^[0-9a-f]{10}$/.test(x)) : []), mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    let B = null, t0 = 0, n = 0, fase = '', reloj = 0, aviso = '';
    if (![0, 3, 5, 10].includes(aj.buMin)) aj.buMin = 0;

    function para() { clearInterval(reloj); if (B) { B.cierra(); B = null; } }
    function cierra() { para(); if ($('dBusca').open) $('dBusca').close(); }
    async function abre(ya) { if (!Red.busca()) { window.open(FUERA + '?busca=' + aj.buMin, '_blank', 'noopener'); return; } aviso = typeof ya === 'string' ? ya : ''; if (!$('dBusca').open) K.abreD('dBusca').then(para); if (ya) empieza(); else pinta('inicio'); }
    function empieza() {
      para(); if (!/^[A-Z0-9]{16,24}$/.test(M.yo || '')) { M.yo = Red.llave() + Red.llave(); K.guarda(); } t0 = Date.now(); n = 0; pinta('busca');
      B = new Red.Buscador({ min: aj.buMin, yo: M.yo, no: lista().join(','), cuenta: (x) => { n = x; late(); }, falla: () => { para(); aviso = T('buFalla'); pinta('inicio'); }, par: (m) => { cierra(); K.entraMesa(m); } });
      reloj = setInterval(late, 1000);
    }
    function late() {
      const s = Math.floor((Date.now() - t0) / 1000); if (!B) return; if (s >= TOPE) { para(); pinta('pausa'); return; } if (s >= TARDA && fase === 'busca') pinta('tarda');
      $('buSeg').textContent = mmss(s); $('buSeg').ariaLabel = T('buTiempo', mmss(s)); const q = n < 1 ? T('buConecta') : n === 1 ? T('buSolo') : T('buVarios', n); if ($('buCuantos').textContent !== q) $('buCuantos').textContent = q; cara(aj.calma ? 0 : s);
    }
    // Tu cara contra un rival que aún no se sabe quién es.
    function cara(i) {
      const c = $('buCara'), g = c && c.getContext('2d'); if (!g) return; const a = Vinetas.medallon(aj.cara[0], aj.cara[1]), otro = aj.cara[0] === 'w' ? 'b' : 'w', b = Vinetas.medallon(otro, PASO[i % 6]); g.clearRect(0, 0, 640, 220);
      g.fillStyle = '#2a45b5'; g.beginPath(); g.moveTo(0, 0); g.lineTo(356, 0); g.lineTo(284, 220); g.lineTo(0, 220); g.fill(); g.fillStyle = '#13122e'; g.beginPath(); g.moveTo(364, 0); g.lineTo(640, 0); g.lineTo(640, 220); g.lineTo(292, 220); g.fill();
      if (a) g.drawImage(a, 72, 30, 160, 160); if (b) { g.globalAlpha = 0.45; g.drawImage(b, 408, 30, 160, 160); g.globalAlpha = 1; } g.fillStyle = '#fff'; g.font = '400 96px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 488, 112);
    }
    function pinta(f) {
      fase = f; const L = [], salidas = () => { const d = el('div', 'fila buSalidas'); d.append(boton('oro', T('buMaquina'), () => { cierra(); K.maquina(aj.buMin || 5); }), boton('', T('buAvisa'), (b) => K.comparte(T('buAvisaT'), '?busca=' + aj.buMin, b, 'buAvisa'))); return d; };
      if (f === 'inicio') {
        const q = el('div', 'opciones'), s = el('fieldset'), v = lista().length; q.id = 'oBusca'; q.role = 'group';
        for (const m of [0, 3, 5, 10]) { const b = el('button', '', m ? T('min', m) : T('buDaIgual')); b.type = 'button'; b.ariaPressed = String(aj.buMin === m); b.onclick = () => { aj.buMin = m; K.guarda(); K.clic(); for (const x of q.children) x.ariaPressed = String(x === b); }; q.append(b); } s.append(el('legend', '', T('reloj')), q);
        L.push(el('p', '', T('buNota')), el('p', 'fuerte', T('buEres', K.nombre())), s, boton('rojo ancha', T('buYa'), () => { aviso = ''; empieza(); }), el('p', 'nota', T('buSegura')));
        if (v) { const b = el('button', 'enlace', T('buVetados', v) + ' · ' + T('buLimpia')); b.type = 'button'; b.onclick = async () => { if (await K.pregunta(T('buLimpiaQ'), T('buLimpiaN'), T('buLimpia'))) { M.no = []; K.guarda(); pinta('inicio'); } }; L.push(b); }
      } else if (f === 'pausa') L.push(el('p', 'fuerte', T('buPausa')), boton('rojo ancha', T('buSigue'), () => empieza()), salidas());
      else {
        const c = el('canvas', 'cruce'), r = el('strong', 'codigo', '0:00'), k = el('p', 'buCuantos'); c.id = 'buCara'; c.width = 640; c.height = 220; c.ariaHidden = 'true'; r.id = 'buSeg'; r.setAttribute('role', 'timer'); k.id = 'buCuantos'; k.setAttribute('role', 'status'); L.push(c, r, k);
        if (f === 'tarda') L.push(el('p', '', T('buTarda')), salidas()); L.push(boton('baja ancha', T('buPara'), () => { para(); aviso = ''; pinta('inicio'); }));
      }
      $('buCuerpo').replaceChildren(...L); $('buAviso').textContent = aviso; if (B || f === 'busca') { cara(0); if (B) late(); }
    }
    async function veta(rv, nombre) {
      if (!/^[0-9a-f]{10}$/.test(rv || '') || !(await K.pregunta(T('buVetaQ', nombre), T('buVetaN'), T('buVeta')))) return false;
      M.no = [...lista().filter((x) => x !== rv), rv].slice(-80); K.guarda(); return true;
    }
    return { abre, cierra, veta, vetado: (rv) => lista().includes(rv), get buscando() { return !!B; }, FUERA };
  };
})();
