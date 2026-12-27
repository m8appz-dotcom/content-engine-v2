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
  };
  API.lista = Object.keys(API.skins);
  API.articulo = (id) => (id === 'todas' ? API.todas : Object.prototype.hasOwnProperty.call(API.skins, id) ? API.skins[id] : null);
  API.contenido = (id) => (id === 'todas' ? API.lista.slice() : API.articulo(id) ? [id] : []);
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Catalogo = API;
})(typeof window !== 'undefined' ? window : globalThis);
