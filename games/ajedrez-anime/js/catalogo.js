// Catálogo de la tienda: lo leen el juego y el servidor. El precio que se cobra es SIEMPRE el de aquí, nunca el que diga el navegador.
(function (raiz) {
  'use strict';
  const API = {
    moneda: 'usd',                                                                     // precios en centavos
    tienda: 'https://chess.m8apps.com/',                                                                        // dirección de tu servidor, para comprar desde el artifact
    // Enlaces de pago de Stripe: si cambias un precio aquí, crea otro enlace con ese precio y cámbialo.
    enlaces: {
      vivas: 'https://buy.stripe.com/aFafZgfEB2O1g0xa0m5Ne00',
      bestias: 'https://buy.stripe.com/aFafZggIF60d9C9b4q5Ne01',
      mechas: 'https://buy.stripe.com/28E4gygIFewJ29H5K65Ne02',
      banda: 'https://buy.stripe.com/bJecN4785fAN9C9egC5Ne03',
      todas: 'https://buy.stripe.com/7sY00i785fANg0x4G25Ne04',
      p_aurora: 'https://buy.stripe.com/3cIaEWdwt88l8y51tQ5Ne05',
      p_abismo: 'https://buy.stripe.com/8x2cN4fEB3S5dSp8Wi5Ne06',
      p_festival: 'https://buy.stripe.com/3cI28q78560d4hPegC5Ne07',
    },
    clave: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEQQhDruDnAQCuNsP8IwtfFO2Wm1OHRC7IMLNUBu9Bj25EtE+ODqqvUVHDDb8jP2j/q5I9oKELUwIlEjWU4+g3kw==', // clave pública de las licencias (npm run clave)
    base: { yokai: { nombre: { es: 'Máscaras Yokai', en: 'Yokai Masks' }, lema: { es: 'Salen de noche. Vuelven con un rey.', en: 'They come out at night. They return with a king.' } } },
    skins: {
      vivas: { precio: 299, nombre: { es: 'Piezas Vivas', en: 'Living Pieces' }, lema: { es: 'Tienen brazos, bigote y muy mal genio.', en: 'They have arms, moustaches and a very bad temper.' } },
      bestias: { precio: 299, nombre: { es: 'Clan de Bestias', en: 'Beast Clan' }, lema: { es: 'Nadie enseñó modales a esta corona.', en: 'Nobody ever taught this crown any manners.' } },
      mechas: { precio: 299, nombre: { es: 'Mechas', en: 'Mechas' }, lema: { es: 'Fijan el blanco. Lo borran del mapa.', en: 'Target locked. Target erased.' } },
      banda: { precio: 299, nombre: { es: 'Banda Callejera', en: 'Street Gang' }, lema: { es: 'La esquina es suya. El tablero, también.', en: 'They own the corner. Now they own the board.' } },
    },
    todas: { precio: 899, nombre: { es: 'Colección completa', en: 'Full collection' } },
    // Pases de temporada: se turnan por meses (js/pase.js). Sin precio o sin enlace, el pase sale como «Muy pronto».
    pases: {
      p_aurora: { precio: 299, nombre: { es: 'Aurora', en: 'Aurora' }, lema: { es: 'Luz del norte y estrellas.', en: 'Northern lights and stars.' } },
      p_abismo: { precio: 299, nombre: { es: 'Abismo', en: 'Abyss' }, lema: { es: 'Agua profunda, coral y burbujas.', en: 'Deep water, coral and bubbles.' } },
      p_festival: { precio: 299, nombre: { es: 'Festival', en: 'Festival' }, lema: { es: 'Farolillos, papel y confeti.', en: 'Lanterns, paper and confetti.' } },
    },
  };
  API.lista = Object.keys(API.skins);
  const propio = (o, id) => Object.prototype.hasOwnProperty.call(o, id);
  API.vale = (id) => typeof id === 'string' && (propio(API.skins, id) || propio(API.pases, id));                 // lo que puede abrir un código
  API.articulo = (id) => (id === 'todas' ? API.todas : propio(API.skins, id) ? API.skins[id] : propio(API.pases, id) ? API.pases[id] : null);
  API.contenido = (id) => (id === 'todas' ? API.lista.slice() : API.articulo(id) ? [id] : []);
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Catalogo = API;
})(typeof window !== 'undefined' ? window : globalThis);
