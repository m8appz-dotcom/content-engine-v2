# Chess M8

Ajedrez 2D con dos ejércitos de anime. Cada captura abre un duelo de unos 3,5 segundos con un remate (se turnan el ataque de cada pieza y el especial de su reparto), y el jaque mate («CHECK M8») termina con el desfile del bando ganador.

Los personajes son código: cada módulo de `personajes/` guarda curvas y colores que se dibujan en un `<canvas>`. El juego no carga imágenes ni SVG. Hay cinco repartos de doce personajes: Máscaras Yokai (el principal), Piezas Vivas, Clan de Bestias, Mechas y Banda Callejera. Miran siempre de frente, también en el tablero, y se animan moviendo capas rígidas y cambiando de expresión.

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
- **Personajes**: vitrina con los gestos, los dos remates y el final de cada reino.

Durante la partida, Pista señala una buena jugada y Tablas las ofrece; la máquina decide con su análisis y Claude responde él mismo.

Solo se mueve en reposo el ejército que tiene el turno.

Controles: tocar o arrastrar; con teclado, flechas e Intro. Un toque salta el duelo. Con el dedo: deslizar a un lado (fuera de tus piezas) cambia de mapa, pellizcar o tocar dos veces acerca el tablero y arrastrar lo desplaza. En Ajustes se acortan o quitan los duelos y se reducen el movimiento y los destellos; también se eligen el tema del tablero (ocho texturas), la vista (en móvil, desde arriba), el escenario, los gritos y la vibración, que iOS no admite.


## Modos, retos y temporada

- **Rivales** (`js/modos.js`): seis, cada uno con su fuerza, su estilo y sus frases (`CHARLA` en `js/textos2.js`).
- **Poderes**: portal, rayo, refuerzo y ascenso, uno de cada por partida. Son jugadas del motor (`hazPoder` en `js/ajedrez.js`), escritas con un dígito al final (`b1d41`), así que deshacer, repasar, el vídeo y la red funcionan igual. Gastan el turno y nunca dan jaque.
- **Niebla**: reglas normales, pero solo se ve lo que alcanzan tus piezas (`ve`). El límite es solo visual: quien sepa programar podría mirar la posición en su navegador.
- **Retos** (`js/retos.js`): un reto del día igual para todo el mundo y tandas de 60 segundos. `?reto=semilla.puntos` desafía a alguien con los mismos retos.
- **Aventura** (`js/aventura.js`): ocho pisos con mejoras a elegir entre tres.
- **Temporada** (`js/temporada.js`): puntos que nunca bajan, rangos, tres misiones al día y racha con un día de margen. Empieza de nuevo cada mes; los premios se quedan. Todo se guarda en el dispositivo.
- **Invitación**: `?mesa=CÓDIGO` entra directo a una mesa en línea.

## Publicar el modo en línea

`server/servidor.js` sirve el juego y releva las partidas por WebSocket en `/ws`. Cualquier alojamiento que mantenga un proceso de Node abierto sirve; el puerto se toma de `PORT`. Para usar un servidor de partidas en otro dominio, abre el juego con `?servidor=wss://ejemplo.com/ws`.

El servidor guarda las mesas solo en memoria. Cada navegador valida las jugadas del rival con el motor, así que una jugada ilegal no se acepta. No hay protección contra quien consulta un motor externo. Cada jugador lleva su propio reloj y el rival lo contrasta con el suyo, con 6 segundos de margen.

Dentro de un artifact de Claude el juego usa la capacidad `room` en lugar de este servidor: todas las mesas comparten la sala común de la página y se separan por su código. Solo se conectan las personas con sesión iniciada que la plataforma admite (tu organización o invitados), no quien llega por un enlace público.

## Subir la web

Ya está publicado en <https://chess.m8apps.com/>. La clave privada de licencias se creó dentro de Cloudflare (secreto `TIENDA_CLAVE` del Worker `chess-m8`) y no hay copia: no borres ese Worker ni ese secreto cuando haya códigos vendidos. La pública está en `js/catalogo.js`.

`npm run sube` publica el juego en `chess.m8apps.com` con tu cuenta de Cloudflare (Node 22.19 o superior). La primera vez abre el navegador para entrar, crea la clave de licencias y pide la clave de Stripe, que va directa a Cloudflare. `npm run sube -- --prueba` comprueba todo sin subir nada, y `npm run stripe` cambia la clave de Stripe. El dominio y el nombre están en `nube/wrangler.jsonc`.

- `nube/trabajador.mjs` sirve los archivos, la tienda y el relevo en línea; cada mesa es un Durable Object.
- `npm run web` genera `nube/sitio/` (los archivos públicos) y `nube/chess-m8.html`, el juego completo en un solo archivo que se abre con doble clic. En ese archivo no hay modo en línea ni compras.
- El audio no está en el repositorio: copia los MP3 en `audio/` antes de subir, o la web saldrá sin sonido.

### Aplicación instalable y sin internet

- `nube/arma.js` añade a la web el manifiesto, los iconos (`iconos/`) y `sw.js` (de `nube/sw.js`) con la huella de cada archivo. El artifact y el archivo suelto no lo llevan.
- La página se pide siempre a la red; sin red se usa la guardada. El código se guarda por versión: si la página es de otra versión, sus archivos se piden a la red. La tienda, el Club y las partidas en línea nunca pasan por ahí.
- El menú ofrece **Instalar el juego** después de la primera partida, y calla 30 días si dicen que no. Siempre está en Ajustes. En iPhone se explican los pasos, porque Safari no deja abrir la ventana de instalación.
- En iPhone la aplicación no comparte datos con Safari: hay que poner el código de compra o entrar en el Club.

## Club: cuentas, liga y clanes

Solo existe en la web o en tu servidor, no en el artifact ni en el archivo suelto. Todo pasa por `POST /api/club` (`server/club.js`), con D1 en Cloudflare y SQLite en el servidor propio (Node 22.13 o superior; se guarda en `.datos/`, `CLUB=0` lo apaga).

- **Cuenta anónima**: se crea al pulsar «Entrar al club». Es una clave al azar que hace de llave y de código para otro móvil; el servidor solo guarda su huella. Si se pierde la clave no hay forma de recuperar la cuenta.
- **Sin texto libre**: apodos y nombres de clan salen de `js/apodos.js` y los mensajes son frases fijas. Añade palabras solo al final de cada lista, porque se guardan por su posición.
- **Progreso**: se junta entre móviles quedándose con lo mejor de cada uno (`js/progreso.js`).
- **Liga**: grupos de 30, de lunes a domingo (hora universal). Los puntos los comunica el propio juego, así que se pueden falsear: por eso hay un tope de 400 al día y ningún premio con valor.
- **Clanes**: 30 personas como máximo y solo con invitación. Quitar a alguien cambia el código.
- **Limpieza**: las ligas viejas y las cuentas sin usar en 550 días se borran solas. No se guardan direcciones IP.

## Ayuda y ventaja

- **Ayuda** (`js/ayuda.js`, `valora` en el motor): cinco niveles, de nada a la jugada completa con su motivo. Al empezar tu turno, un Worker puntúa todas las jugadas legales: verde si está a menos de 40 centipeones de la mejor, rojo si pierde 150 o más. Si todas las de una pieza son malas, marca en ámbar la menos mala. La forma también cambia (punto o aspa).
- Funciona contra la máquina, contra Claude y en la misma pantalla. En línea, solo si quien crea la mesa la permite y el rival acepta al entrar. Nunca en torneos, retos, 2 contra 2 ni con niebla.
- **Ventaja:** un bando empieza sin un peón, caballo, torre o dama, con la mitad o un quinto del reloj, o sin ayuda. En línea se guarda por asiento (`vj`), así que sigue a la persona en las revanchas, y el rival ve las condiciones antes de sentarse.

## Buscar rival

**En línea → Buscar rival** empareja con otra persona que esté buscando (3, 5, 10 minutos o cualquiera), en ajedrez clásico y sin ayudas. El enlace `?busca=5` abre la web ya buscando.

- El servidor empareja (`server/busca.js`, común a Node y Cloudflare) y manda a los dos a la misma mesa; la ventana está en `js/busca.js`.
- A los 20 segundos sin nadie se ofrece jugar contra la máquina, dicho así, o avisar a un amigo. A los 2 minutos la búsqueda se para sola.
- Si el rival no llega a la mesa en 12 segundos, se vuelve a buscar.
- **No volver a cruzarnos** (en Reacción) guarda en el aparato la huella del rival. La llave de cada aparato solo la ve el servidor, que no la guarda. Quien borre los datos del navegador estrena llave.
- En el artifact el botón abre la web, porque desde allí no se puede conectar con otros servidores.

## 2 contra 2 y torneos

- **2 contra 2** (`js/dobles.js`): una mesa de cuatro con dos tableros. La pieza capturada pasa a la reserva del compañero, que puede soltarla en vez de mover. La máquina ocupa los sitios vacíos y cubre a quien se desconecta. Se entra con `?duo=CÓDIGO`.
- **Mitad y mitad** (clase `Medio`): un solo tablero. Cada compañero mueve las piezas de su mitad, a-d o e-h, por turnos; la que cruza el centro cambia de dueño. Si a quien le toca no tiene jugada legal en su mitad, mueve el otro. Usa la misma sala y el mismo código.
- **Torneo** (`js/torneo.js`): de 3 a 16 jugadores, 3 o 4 rondas en las que todos juegan, 3 puntos por ganar y 1 por empatar. Se entra con `?torneo=CÓDIGO`.
- Las dos salas usan el mismo relevo que las partidas en línea (`js/reunion.js`): un jugador hace de anfitrión y, si se va, otro toma su puesto. No guardan nada en la base de datos.
- Se habla con frases fijas; nadie escribe texto libre.

## Pase de temporada

`js/pase.js` tiene tres colecciones que se turnan por meses. Cada una trae dos tableros, un marco, una estela y un efecto del mate, que se abren con el rango más alto alcanzado. Es un pago único por colección, sin renovación, y solo cambia el aspecto. Se vende como las skins: precio y enlace de pago en `js/catalogo.js` (`skins: p_aurora`, etc. en los metadatos de Stripe). Sin precio o sin enlace sale como «Muy pronto».

## Tienda de skins

La web cobra ya con **enlaces de pago** de Stripe (cuenta «M8 Apps»), sin guardar ninguna clave secreta de la cuenta:

- `js/catalogo.js` tiene un enlace por artículo. El precio que se cobra es el del enlace: si cambias un precio, crea otro enlace con los mismos metadatos (`tienda`, `articulo`, `skins`) y desactiva el anterior.
- Al pagar, Stripe avisa a `/api/aviso`. El servidor comprueba la firma con el secreto `STRIPE_AVISO`, guarda el recibo en el Durable Object `Caja` y entrega el código. Una devolución completa o una disputa cierra el recibo, pero no anula un código ya entregado.
- Los enlaces no cobran impuestos.

Para usar otra cuenta u otro alojamiento sirve el modo con `STRIPE_SECRET_KEY`, que tiene prioridad si la variable existe:

Cuatro skins; cada una es un reparto completo con sus caras, su forma de moverse, su remate especial y su música (`js/reparto.js`, `js/estilos.js`). Nombres y precios están en `js/catalogo.js`. Mientras no haya claves, la tienda enseña "Muy pronto" y deja probar cada skin una partida.

Para cobrar hay que alojar el juego. Con Cloudflare está todo preparado (ver «Subir la web»). En otro alojamiento que mantenga Node encendido:

1. `npm run clave` crea la pareja de claves de licencia: la privada queda en `.env` y la pública en `js/catalogo.js`. Hazlo una sola vez: si cambias la clave, los códigos ya vendidos dejan de valer.
2. Pon en el alojamiento, como variables secretas, `STRIPE_SECRET_KEY`, `TIENDA_CLAVE` y `SITIO_URL` (la dirección pública, con `https://`). `.env.example` explica las opcionales. No subas nunca `.env`.

Prueba primero con la clave de pruebas de Stripe y la tarjeta `4242 4242 4242 4242`. Después cambia a la clave real. Para vender también desde el artifact, escribe la dirección pública en `tienda` y la clave pública en `clave` de `js/catalogo.js`: el botón abrirá esa web y el comprador vuelve con un código.

El precio lo pone siempre el servidor. Al volver de Stripe, el servidor comprueba el pago y firma un código `M8.…` que el juego valida sin conexión. No hay cuentas: el comprador guarda su código para usarlo en otro aparato.

Límites: el dibujo de las skins viaja en los archivos del juego, así que alguien con conocimientos puede activarlas sin pagar; un código se puede compartir, y un reembolso no anula uno ya entregado.

**Si un comprador pierde su código:** busca su pago en Stripe, abre la sesión de pago y copia su identificador (`cs_live_…`). El enlace `https://chess.m8apps.com/?recibo=cs_live_…` le devuelve la compra y el código.

## Contra Claude

`js/claude.js` usa la capacidad `sample` del artifact, que hay que declarar junto a `room` y `ui`. En cada turno envía la posición, el historial y la lista de jugadas legales, y pide un JSON con la jugada y una frase. El motor comprueba la respuesta: si no es legal, pide una corrección y, si vuelve a fallar, mueve la máquina. Si Claude tarda más de 20 segundos o falla, quien juega puede dejar esa jugada a la máquina.

La página no puede saber qué modelos tiene cada cuenta. La lista está en `MODELOS`; si el elegido no está disponible, responde otro del mismo nivel y el marcador muestra cuál.

## Audio

Los sonidos vienen de la biblioteca ReelHistorian y **no están en este repositorio**. Sin ellos el juego funciona en silencio. Para añadirlos, coloca en `audio/` estos MP3:

- Música: `mus_menu`, `mus_final`, `mus_victoria` y, por cada reparto (`yokai`, `vivas`, `bestias`, `mechas`, `banda`), `mus_<reparto>`, `duelo_<reparto>1` y `duelo_<reparto>2`.
- Efectos (48): `animepunch`, `bamboo`, `bassdrop`, `bell`, `boing`, `boom`, `cheer`, `cine2`, `crack`, `dabell`, `espiritu`, `explosion`, `glass21`, `glass59`, `glitch`, `gong`, `healing`, `hit1`, `hit2`, `hit5`, `impact5`, `impact6`, `impact7`, `katana`, `llama`, `magic`, `muelle`, `rayo`, `reverse4`, `riser2`, `riser5`, `riser8`, `rugido`, `scratch`, `simple7`, `simple9`, `sword1`, `sword2`, `sword3`, `sword4`, `sword5`, `thud`, `thunder`, `tik`, `whoosh1`, `whoosh2`, `whoosh4`, `whoosh5`.

`js/sonidos.js` guarda la ganancia y el instante del pico de cada efecto para que el golpe suene justo en el fotograma del impacto, y la duración exacta de cada música en bucle. Si cambias un archivo, actualiza ahí sus valores.

Los gritos y el relincho no son grabaciones: `js/voces.js` los sintetiza al empezar.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/ajedrez.js` | Reglas completas, notación y buscador |
| `js/trazos.js`, `js/reparto.js` | Dibujo de los trazos; repartos, capas, reposo y gestos |
| `js/tablero.js` | Tablero en perspectiva o desde arriba, y movimiento |
| `js/efectos.js`, `js/estilos.js`, `js/duelo.js`, `js/victoria.js` | Efectos, estilo de combate de cada reparto, duelos y final |
| `js/escenas.js` | Cinco escenarios con tres fases |
| `js/ayuda.js` | Clases de jugada para la ayuda por colores, y ventaja |
| `js/repaso.js`, `js/lecciones.js`, `js/logros.js` | Análisis de la partida, lecciones y estadísticas |
| `js/temas.js` | Ocho temas de tablero y su contraste |
| `js/video.js` | Vídeo de la partida: guion, imagen y sonido |
| `js/lib/mp4-muxer.js` | Empaquetador MP4 de terceros (licencia MIT) |
| `js/voces.js` | Gritos sintetizados |
| `js/portada.js` | Portada y vitrina |
| `js/claude.js` | Rival Claude: consigna, lectura y comprobación de la respuesta |
| `js/red.js`, `server/servidor.js` | Mesas en línea y servidor |
| `js/sonido.js`, `js/sonidos.js` | Mezcla, música y tabla de efectos |
| `js/app.js`, `js/textos.js` | Pantallas, partida y textos en español e inglés |

## Pruebas

```bash
npm test        # reglas (perft incluido), buscador, rival Claude simulado, lecciones, repaso, logros y red
```
