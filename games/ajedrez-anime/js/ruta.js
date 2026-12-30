// Dónde está cada archivo del juego. En la versión de un solo HTML (nube/arma.js) van dentro de la propia página.
window.Ruta = (function () {
  'use strict';
  const hechas = {};
  return (p) => {
    if (hechas[p]) return hechas[p]; const e = document.getElementById('archivo:' + p); if (!e) return window.VERSION && p.endsWith('.js') ? p + '?v=' + window.VERSION : p;
    const datos = p.endsWith('.mp3') ? Uint8Array.from(atob(e.textContent), (c) => c.charCodeAt(0)) : e.textContent.replace(/<\\\/script/g, '</script'); e.remove();
    return (hechas[p] = URL.createObjectURL(new Blob([datos], { type: p.endsWith('.mp3') ? 'audio/mpeg' : 'text/javascript' })));
  };
})();
