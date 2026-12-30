// Instalar la web como aplicación. Solo existe en la web publicada (nube/arma.js añade el manifiesto): ni en el artifact ni en el archivo suelto.
(function () {
  'use strict';
  const CLAVE = 'chess-m8-instala', DIA = 864e5, hay = !!document.querySelector('link[rel=manifest]') && !window.claude && window.isSecureContext;
  const D = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } })(), graba = () => { try { localStorage.setItem(CLAVE, JSON.stringify(D)); } catch (e) { /* sin almacenamiento */ } };
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), dentroDeOtra = /Instagram|FBAN|FBAV|TikTok|musical_ly|BytedanceWebview|Line\//i.test(ua);
  const app = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; let oferta = null, alCambiar = () => 0;
  if (hay) {
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); oferta = e; alCambiar(); });
    addEventListener('appinstalled', () => { oferta = null; D.puesta = 1; graba(); alCambiar(); });
    // Sin internet: se prepara cuando el juego ya está cargado, para no competir con él.
    if ('serviceWorker' in navigator) addEventListener('load', () => setTimeout(async () => {
      try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const r = await navigator.serviceWorker.ready; if (!D.sw) setTimeout(() => { r.active.postMessage({ guarda: performance.getEntriesByType('resource').map((x) => x.name) }); D.sw = 1; graba(); }, 4000); } catch (e) { /* sin modo sin internet */ }
    }, 3000));
  }
  const puede = () => hay && !app() && !!(oferta || ios || dentroDeOtra);
  window.Instala = {
    get hay() { return hay; }, app, puede, ios, get dentroDeOtra() { return dentroDeOtra; }, get directa() { return !!oferta; }, alCambiar(f) { alCambiar = f; },
    // En el menú solo se ofrece después de acabar una partida, y calla 30 días si dicen que no.
    ofrece: () => puede() && !!D.partidas && !D.puesta && !(Date.now() - (D.no || 0) < 30 * DIA), partida() { if (hay) { D.partidas = (D.partidas || 0) + 1; graba(); } }, luego() { D.no = Date.now(); graba(); },
    async pide() { const o = oferta; if (!o) return false; oferta = null; o.prompt(); const r = await o.userChoice; if (r.outcome !== 'accepted') this.luego(); alCambiar(); return r.outcome === 'accepted'; },
    // Pide al navegador que no borre lo guardado cuando le falte sitio.
    conserva() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0); } catch (e) { /* no lo permite */ } },
  };
})();
