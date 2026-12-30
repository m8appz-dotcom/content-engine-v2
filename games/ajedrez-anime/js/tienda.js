// Compras del jugador: guarda sus códigos, comprueba la firma en el propio dispositivo y habla con el servidor de la tienda.
(function () {
  'use strict';
  const CLAVE = 'chess-m8-tienda', D = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })(); if (!Array.isArray(D.codigos)) D.codigos = []; if (!Array.isArray(D.recibos)) D.recibos = [];
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(D)); } catch (e) { /* sin almacenamiento */ } }, mias = new Map();       // skin -> código que la abre
  const artifact = !!window.claude, S = { activa: false, clave: Catalogo.clave, pases: [] }; let llave = null;
  const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  // Skins que abre un código, o null si la firma no es de la tienda.
  async function lee(codigo) {
    const m = /^M8\.([\w-]{10,900})\.([\w-]{86})$/.exec(String(codigo).replace(/\s+/g, '')); if (!m || !S.clave || !window.crypto || !crypto.subtle) return null;
    try {
      if (!llave) llave = await crypto.subtle.importKey('spki', bytes(S.clave), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, bytes(m[2]), new TextEncoder().encode(m[1]))) return null;
      const L = JSON.parse(new TextDecoder().decode(bytes(m[1]))).s.filter((x) => Catalogo.vale(x)); return L.length ? { codigo: m[0], skins: L } : null;
    } catch (e) { return null; }
  }
  async function canjea(codigo) { const r = await lee(codigo); if (!r) return null; for (const s of r.skins) mias.set(s, r.codigo); if (!D.codigos.includes(r.codigo)) { D.codigos.push(r.codigo); guarda(); } return r.skins; }
  const api = async (ruta, op) => { const r = await fetch('api/' + ruta, op); return Object.assign({ st: r.status }, await r.json()); };
  async function inicia() {
    if (!artifact && /^http/.test(location.protocol)) try { const r = await api('tienda'); S.activa = !!r.activa; S.pases = Array.isArray(r.pases) ? r.pases : []; if (r.clave) S.clave = r.clave; } catch (e) { /* solo archivos: sin tienda */ }
    for (const c of D.codigos.slice()) await canjea(c);
  }
  // Consulta un recibo; si está pagado, abre las skins. Los recibos pendientes se guardan y se repasan al volver.
  async function recoge(id) {
    if (!D.recibos.includes(id)) { D.recibos.push(id); D.recibos = D.recibos.slice(-12); guarda(); } let r; try { r = await api('recibo?s=' + encodeURIComponent(id)); } catch (e) { return { estado: 'red' }; }
    if (r.estado === 'pagado' && !await canjea(r.codigo)) r.estado = 'firma'; if (/^(pagado|devuelto|caducado)$/.test(r.estado) || r.st === 404 || r.st === 400) { D.recibos = D.recibos.filter((x) => x !== id && !(r.ids || []).includes(x)); guarda(); } return r.estado ? r : { estado: 'red' };
  }
  // Va a la página de pago de Stripe. En el artifact no se puede cobrar: ahí se abre la tienda externa (enlace).
  async function compra(articulo, idioma) {
    let r; try { r = await api('comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ articulo, idioma }) }); } catch (e) { return false; }
    if (!/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(r.url || '')) return false; D.recibos.push(r.id); D.ida = Date.now(); guarda(); location.href = r.url; return true;
  }
  window.Tienda = {
    inicia, canjea, recoge, compra, lee, tiene: (s) => mias.has(s), codigo: (s) => mias.get(s) || '', codigos: () => [...new Set(mias.values())], get pendientes() { return D.recibos.slice(); }, get reciente() { return Date.now() - (D.ida || 0) < 36e5 && D.recibos.length ? D.recibos[D.recibos.length - 1] : ''; }, get activa() { return S.activa; }, artifact,
    vendePase: (p) => S.activa && S.pases.includes(p),
    enlace: (s) => (!S.activa && /^https:\/\//.test(Catalogo.tienda) && !Catalogo.tienda.startsWith(location.origin) ? Catalogo.tienda.replace(/\/*$/, '/') + '?tienda=' + s : ''),
    probada: (s) => !!(D.pruebas || {})[s], prueba(s) { (D.pruebas = D.pruebas || {})[s] = 1; guarda(); },
    precio: (a, idioma) => { const n = Catalogo.articulo(a).precio / 100; try { return new Intl.NumberFormat(idioma, { style: 'currency', currency: Catalogo.moneda.toUpperCase(), currencyDisplay: 'narrowSymbol' }).format(n); } catch (e) { return n.toFixed(2) + ' ' + Catalogo.moneda.toUpperCase(); } },
  };
})();
