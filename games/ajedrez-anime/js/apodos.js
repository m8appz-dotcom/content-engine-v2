// Apodos y nombres de clan: siempre salen de estas listas, así nadie puede escribir insultos ni datos personales.
// Se guardan y viajan como números ("3.14.27"); cada jugador los lee en su idioma.
(function (raiz) {
  'use strict';
  const QUIEN = [['Zorro', 'Fox'], ['Tigre', 'Tiger'], ['Dragón', 'Dragon'], ['Búho', 'Owl'], ['Panda', 'Panda'], ['Lobo', 'Wolf'], ['Gato', 'Cat'], ['Halcón', 'Falcon'], ['Pulpo', 'Octopus'], ['Mapache', 'Raccoon'], ['Koala', 'Koala'], ['León', 'Lion'], ['Lince', 'Lynx'], ['Cuervo', 'Raven'], ['Delfín', 'Dolphin'], ['Erizo', 'Hedgehog'], ['Samurái', 'Samurai'], ['Ninja', 'Ninja'], ['Mago', 'Wizard'], ['Robot', 'Robot'], ['Cometa', 'Comet'], ['Trueno', 'Thunder'], ['Volcán', 'Volcano'], ['Tejón', 'Badger']];
  const COMO = [['Veloz', 'Swift'], ['Audaz', 'Bold'], ['Feroz', 'Fierce'], ['Fugaz', 'Fleeting'], ['Tenaz', 'Stubborn'], ['Genial', 'Great'], ['Valiente', 'Brave'], ['Brillante', 'Bright'], ['Invisible', 'Unseen'], ['Elegante', 'Elegant'], ['Sonriente', 'Smiling'], ['Celeste', 'Sky'], ['Errante', 'Roaming'], ['Paciente', 'Patient'], ['Sagaz', 'Clever'], ['Radiante', 'Radiant'], ['Gigante', 'Giant'], ['Saltarín', 'Jumpy'], ['Nocturno', 'Night'], ['Dorado', 'Golden']];
  const GRUPO = [['Clan', 'Clan'], ['Guardia', 'Guard'], ['Orden', 'Order'], ['Tropa', 'Troop'], ['Banda', 'Band'], ['Alianza', 'Alliance'], ['Escuela', 'School'], ['Legión', 'Legion']];
  const DE = [['del Trueno', 'Thunder'], ['de la Luna', 'Moon'], ['del Dragón', 'Dragon'], ['del Zorro', 'Fox'], ['de la Torre', 'Tower'], ['del Eclipse', 'Eclipse'], ['de Jade', 'Jade'], ['de Fuego', 'Fire'], ['del Viento', 'Wind'], ['de la Niebla', 'Mist'], ['del Tigre', 'Tiger'], ['del Alba', 'Dawn'], ['de Hierro', 'Iron'], ['del Cometa', 'Comet'], ['de la Marea', 'Tide'], ['del Bosque', 'Forest'], ['de los Peones', 'Pawn'], ['de la Corona', 'Crown'], ['del Rayo', 'Lightning'], ['de las Estrellas', 'Star']];
  const COLORES = ['#cf1f2d', '#2a45b5', '#1f8f6a', '#8a3fc4', '#c9731a', '#13122e'], NO = [18, 69, 88];
  const al = (n) => Math.floor(Math.random() * n), i = (idioma) => (idioma === 'en' ? 1 : 0);
  const parte = (c, L) => { const m = /^\d{1,2}(\.\d{1,2})+$/.test(String(c)) ? String(c).split('.').map(Number) : []; return m.length === L.length && m.every((x, k) => x < L[k]) ? m : null; };
  const apodo = (c) => { const m = parte(c, [QUIEN.length, COMO.length, 100]); return m && m[2] >= 10 && !NO.includes(m[2]) ? m : null; }, clan = (c) => parte(c, [GRUPO.length, DE.length]);
  const API = {
    QUIEN, COMO, GRUPO, DE, COLORES, vale: (c) => !!apodo(c), valeClan: (c) => !!clan(c), valeCara: (c) => /^[wb][KQRBNP]$/.test(String(c)),
    texto(c, idioma) { const m = apodo(c); if (!m) return ''; const a = QUIEN[m[0]][i(idioma)], b = COMO[m[1]][i(idioma)]; return (idioma === 'en' ? b + ' ' + a : a + ' ' + b) + ' ' + m[2]; },
    textoClan(c, idioma) { const m = clan(c); if (!m) return ''; const a = GRUPO[m[0]][i(idioma)], b = DE[m[1]][i(idioma)]; return idioma === 'en' ? b + ' ' + a : a + ' ' + b; },
    numero() { let n; do n = 10 + al(90); while (NO.includes(n)); return n; },
    nuevo: () => [al(QUIEN.length), al(COMO.length), API.numero()].join('.'), nuevoClan: () => [al(GRUPO.length), al(DE.length)].join('.'),
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Apodos = API;
})(typeof window !== 'undefined' ? window : globalThis);
