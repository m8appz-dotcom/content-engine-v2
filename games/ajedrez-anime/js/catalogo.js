// Catálogo de la tienda: lo leen el juego y el servidor. El precio que se cobra es SIEMPRE el de aquí, nunca el que diga el navegador.
(function (raiz) {
  'use strict';
  const API = {
    moneda: 'usd',                                                                     // precios en centavos
    tienda: '',                                                                        // dirección de tu servidor, para comprar desde el artifact
    clave: '',                                                                         // clave pública de las licencias (npm run clave)
    skins: {
      sakura: { precio: 299, nombre: { es: 'Ronin del Cerezo', en: 'Cherry Ronin' }, lema: { es: 'Seda en flor. Cortan una sola vez.', en: 'Silk in bloom. They only cut once.' } },
      magma: { precio: 299, nombre: { es: 'Señores del Magma', en: 'Magma Lords' }, lema: { es: 'Bajo la armadura respira un dragón.', en: 'A dragon breathes beneath the armor.' } },
      hielo: { precio: 299, nombre: { es: 'Corte Glacial', en: 'Glacial Court' }, lema: { es: 'El frío llega antes que el golpe.', en: 'The cold arrives before the blow.' } },
      neon: { precio: 299, nombre: { es: 'Protocolo Neón', en: 'Neon Protocol' }, lema: { es: 'Fijan el blanco. Lo borran.', en: 'Target locked. Target erased.' } },
      cosmos: { precio: 299, nombre: { es: 'Hijos del Vacío', en: 'Children of the Void' }, lema: { es: 'Llevan una galaxia en la capa.', en: 'They wear a galaxy as a cloak.' } },
      olimpo: { precio: 299, nombre: { es: 'Juicio del Olimpo', en: 'Olympus Judgment' }, lema: { es: 'Mármol, oro y la ira del cielo.', en: 'Marble, gold and the wrath of the sky.' } },
    },
    todas: { precio: 1199, nombre: { es: 'Colección completa', en: 'Full collection' } },
  };
  API.lista = Object.keys(API.skins);
  API.articulo = (id) => (id === 'todas' ? API.todas : Object.prototype.hasOwnProperty.call(API.skins, id) ? API.skins[id] : null);
  API.contenido = (id) => (id === 'todas' ? API.lista.slice() : API.articulo(id) ? [id] : []);
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.Catalogo = API;
})(typeof window !== 'undefined' ? window : globalThis);
