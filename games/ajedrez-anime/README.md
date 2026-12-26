# Chess M8

Ajedrez 2D con dos ejércitos de anime. Cada captura abre un duelo de unos 3,5 segundos con un remate de la pieza que ataca (hay tres por pieza y se van turnando), y el jaque mate («CHECK M8») termina con el desfile del bando ganador.

Los personajes son código: cada módulo de `personajes/` guarda curvas y colores que se dibujan en un `<canvas>`. El juego no carga imágenes ni SVG.

## Jugar

```bash
cd games/ajedrez-anime
node server/servidor.js        # http://localhost:8080 ; otro puerto: node server/servidor.js 3000
```

No hay dependencias que instalar (Node 22 o superior). La consola muestra también la dirección para entrar desde otros equipos de tu red.

En el menú se elige rival y se pulsa Jugar; el personaje de la derecha cambia con el rival. En una pantalla táctil también se cambia deslizando.

- **Contra la máquina**: cuatro niveles. La búsqueda corre en un Web Worker.
- **Contra Claude**: solo aparece cuando el juego se abre como artifact de Claude. Se elige el modelo que mueve las piezas rivales. Cada jugada gasta del uso de Claude de quien juega, y la plataforma pide permiso la primera vez.
- **Dos jugadores**: en la misma pantalla, con giro automático del tablero.
- **En línea**: crea una mesa y pasa el código de cuatro caracteres, o entra desde la lista de mesas abiertas. El reloj es opcional (3, 5, 10 o 15 minutos) y corre con la hora real. Hay seis reacciones fijas, sin chat libre. Quien se desconecta puede volver a su asiento; en una partida sin reloj, el rival puede reclamar la victoria cuando pasa un minuto. Los terceros miran.
- **Aprender**: doce lecciones interactivas.
- **Repasar**: al terminar se puede avanzar y retroceder, ver los errores con la jugada mejor y copiar la partida en PGN. Se guardan las últimas diez.
- **Compartir**: crea en el propio navegador un vídeo de la partida, vertical (1080×1920) u horizontal (1920×1080), de menos de un minuto o de hasta tres. Se guarda en MP4, o en WebM si el navegador no puede, y se sube a mano a cada red.
- **Logros**: estadísticas, álbum de remates vistos y catorce logros, guardados en el dispositivo.
- **Personajes**: vitrina giratoria con los remates y el final de cada reino.

Durante la partida, Pista señala una buena jugada y Tablas las ofrece; la máquina decide con su análisis y Claude responde él mismo.

Solo se mueve en reposo el ejército que tiene el turno.

Controles: tocar o arrastrar; con teclado, flechas e Intro. Un toque salta el duelo. Con el dedo: deslizar a un lado (fuera de tus piezas) cambia de mapa, pellizcar o tocar dos veces acerca el tablero y arrastrar lo desplaza. En Ajustes se acortan o quitan los duelos y se reducen el movimiento y los destellos; también se eligen el tema del tablero (ocho texturas), la vista (en móvil, desde arriba), el escenario, los gritos y la vibración, que iOS no admite.

## Publicar el modo en línea

`server/servidor.js` sirve el juego y releva las partidas por WebSocket en `/ws`. Cualquier alojamiento que mantenga un proceso de Node abierto sirve; el puerto se toma de `PORT`. Para usar un servidor de partidas en otro dominio, abre el juego con `?servidor=wss://ejemplo.com/ws`.

El servidor guarda las mesas solo en memoria. Cada navegador valida las jugadas del rival con el motor, así que una jugada ilegal no se acepta. No hay cuentas ni protección contra quien consulta un motor externo. Cada jugador lleva su propio reloj y el rival lo contrasta con el suyo, con 6 segundos de margen.

Dentro de un artifact de Claude el juego usa la capacidad `room` en lugar de este servidor: todas las mesas comparten la sala común de la página y se separan por su código. Solo se conectan las personas con sesión iniciada que la plataforma admite (tu organización o invitados), no quien llega por un enlace público.

## Tienda de skins

Seis skins, cada una con telas, aura, rastro, remate y caras propias (`js/skins.js`, `js/remates-skin.js`, `js/rostros.js`). Nombres y precios están en `js/catalogo.js`. Mientras no haya claves, la tienda enseña "Muy pronto" y deja probar cada skin una partida.

Para cobrar hace falta alojar el juego con `server/servidor.js` en un sitio que mantenga un proceso de Node encendido (el modo en línea usa WebSocket):

1. `npm run clave` crea la pareja de claves de licencia: la privada queda en `.env` y la pública en `js/catalogo.js`. Hazlo una sola vez: si cambias la clave, los códigos ya vendidos dejan de valer.
2. Pon en el alojamiento, como variables secretas, `STRIPE_SECRET_KEY`, `TIENDA_CLAVE` y `SITIO_URL` (la dirección pública, con `https://`). `.env.example` explica las opcionales. No subas nunca `.env`.
3. Prueba primero con la clave de pruebas de Stripe y la tarjeta `4242 4242 4242 4242`. Después cambia a la clave real.
4. Para vender también desde el artifact, escribe la dirección pública en `tienda` de `js/catalogo.js`: el botón abrirá esa web y el comprador vuelve con un código.

El precio lo pone siempre el servidor. Al volver de Stripe, el servidor comprueba el pago y firma un código `M8.…` que el juego valida sin conexión. No hay cuentas: el comprador guarda su código para usarlo en otro aparato.

Límites: el dibujo de las skins viaja en los archivos del juego, así que alguien con conocimientos puede activarlas sin pagar; un código se puede compartir, y un reembolso no anula uno ya entregado.

## Contra Claude

`js/claude.js` usa la capacidad `sample` del artifact, que hay que declarar junto a `room` y `ui`. En cada turno envía la posición, el historial y la lista de jugadas legales, y pide un JSON con la jugada y una frase. El motor comprueba la respuesta: si no es legal, pide una corrección y, si vuelve a fallar, mueve la máquina. Si Claude tarda más de 20 segundos o falla, quien juega puede dejar esa jugada a la máquina.

La página no puede saber qué modelos tiene cada cuenta. La lista está en `MODELOS`; si el elegido no está disponible, responde otro del mismo nivel y el marcador muestra cuál.

## Audio

Los sonidos vienen de la biblioteca ReelHistorian y **no están en este repositorio**. Sin ellos el juego funciona en silencio. Para añadirlos, coloca en `audio/` estos MP3:

- Música: `mus_menu`, `mus_tablero`, `mus_final`, `mus_victoria` y `duelo1` a `duelo5`.
- Efectos (49): `anime1`, `anime2`, `anime3`, `anime4`, `anime5`, `animepunch`, `bamboo`, `bassdrop`, `bell`, `boom`, `buildup`, `cheer`, `cine2`, `cine4`, `crack`, `dabell`, `explosion`, `glass21`, `glass59`, `gong`, `healing`, `hit1`, `hit2`, `hit5`, `impact5`, `impact6`, `impact7`, `impact9`, `katana`, `magic`, `reverse4`, `riser2`, `riser5`, `riser8`, `simple7`, `simple9`, `sword1`, `sword2`, `sword3`, `sword4`, `sword5`, `thud`, `thunder`, `tik`, `whoosh1`, `whoosh2`, `whoosh3`, `whoosh4`, `whoosh5`.

`js/sonidos.js` guarda la ganancia y el instante del pico de cada efecto para que el golpe suene justo en el fotograma del impacto. Si cambias un archivo, actualiza ahí sus valores.

Los gritos y el relincho no son grabaciones: `js/voces.js` los sintetiza al empezar.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/ajedrez.js` | Reglas completas, notación y buscador |
| `js/trazos.js`, `js/figura.js` | Dibujo de los trazos y esqueleto: reposo, poses y armas |
| `js/sprites.js`, `js/tablero.js` | Fotogramas de reposo horneados, tablero en perspectiva y movimiento |
| `js/efectos.js`, `js/duelo.js`, `js/victoria.js` | Efectos, motor de los duelos y final |
| `js/remates.js` | Remates segundo y tercero de cada pieza |
| `js/escenas.js` | Cinco escenarios con tres fases |
| `js/repaso.js`, `js/lecciones.js`, `js/logros.js` | Análisis de la partida, lecciones y estadísticas |
| `js/temas.js` | Ocho temas de tablero y su contraste |
| `js/video.js` | Vídeo de la partida: guion, imagen y sonido |
| `js/lib/mp4-muxer.js` | Empaquetador MP4 de terceros (licencia MIT) |
| `js/voces.js` | Gritos sintetizados |
| `js/malla.js` | Volumen, giro y reposo de las figuras con WebGL |
| `js/portada.js` | Portada y vitrina |
| `js/claude.js` | Rival Claude: consigna, lectura y comprobación de la respuesta |
| `js/red.js`, `server/servidor.js` | Mesas en línea y servidor |
| `js/sonido.js`, `js/sonidos.js` | Mezcla, música y tabla de efectos |
| `js/app.js`, `js/textos.js` | Pantallas, partida y textos en español e inglés |

## Pruebas

```bash
npm test        # reglas (perft incluido), buscador, rival Claude simulado, lecciones, repaso, logros y red
```
