# Jaque Mortal

Ajedrez 2D con dos ejércitos de anime. Cada captura abre un duelo de unos 3,5 segundos con el remate propio de la pieza que ataca, y el jaque mate termina con el desfile del bando ganador.

Los personajes son código: cada módulo de `personajes/` guarda curvas y colores que se dibujan en un `<canvas>`. El juego no carga imágenes ni SVG.

## Jugar

```bash
cd games/ajedrez-anime
node server/servidor.js        # http://localhost:8080 ; otro puerto: node server/servidor.js 3000
```

No hay dependencias que instalar (Node 18 o superior). La consola muestra también la dirección para entrar desde otros equipos de tu red.

- **Contra la máquina**: cuatro niveles. La búsqueda corre en un Web Worker.
- **Contra Claude**: solo aparece cuando el juego se abre como artifact de Claude. Se elige el modelo que mueve las piezas rivales. Cada jugada gasta del uso de Claude de quien juega, y la plataforma pide permiso la primera vez.
- **Dos jugadores**: en la misma pantalla, con giro automático del tablero.
- **En línea**: crea una mesa y pasa el código de cuatro caracteres, o entra desde la lista de mesas abiertas. Quien se desconecta puede volver a su asiento. Los terceros miran.
- **Personajes**: vitrina giratoria con los remates y el final de cada reino.

Controles: tocar o arrastrar; con teclado, flechas e Intro. Un toque salta el duelo. En Ajustes se acortan o quitan los duelos y se reducen el movimiento y los destellos.

## Publicar el modo en línea

`server/servidor.js` sirve el juego y releva las partidas por WebSocket en `/ws`. Cualquier alojamiento que mantenga un proceso de Node abierto sirve; el puerto se toma de `PORT`. Para usar un servidor de partidas en otro dominio, abre el juego con `?servidor=wss://ejemplo.com/ws`.

El servidor guarda las mesas solo en memoria. Cada navegador valida las jugadas del rival con el motor, así que una jugada ilegal no se acepta. No hay cuentas ni protección contra quien consulta un motor externo.

Dentro de un artifact de Claude el juego usa la capacidad `room` en lugar de este servidor: todas las mesas comparten la sala común de la página y se separan por su código. Solo se conectan las personas con sesión iniciada que la plataforma admite (tu organización o invitados), no quien llega por un enlace público.

## Contra Claude

`js/claude.js` usa la capacidad `sample` del artifact, que hay que declarar junto a `room` y `ui`. En cada turno envía la posición, el historial y la lista de jugadas legales, y pide un JSON con la jugada y una frase. El motor comprueba la respuesta: si no es legal, pide una corrección y, si vuelve a fallar, mueve la máquina. Si Claude tarda más de 20 segundos o falla, quien juega puede dejar esa jugada a la máquina.

La página no puede saber qué modelos tiene cada cuenta. La lista está en `MODELOS`; si el elegido no está disponible, responde otro del mismo nivel y el marcador muestra cuál.

## Audio

Los sonidos vienen de la biblioteca ReelHistorian y **no están en este repositorio**. Sin ellos el juego funciona en silencio. Para añadirlos, coloca en `audio/` estos MP3:

- Música: `mus_menu`, `mus_tablero`, `mus_final`, `mus_victoria` y `duelo1` a `duelo5`.
- Efectos (49): `anime1`, `anime2`, `anime3`, `anime4`, `anime5`, `animepunch`, `bamboo`, `bassdrop`, `bell`, `boom`, `buildup`, `cheer`, `cine2`, `cine4`, `crack`, `dabell`, `explosion`, `glass21`, `glass59`, `gong`, `healing`, `hit1`, `hit2`, `hit5`, `impact5`, `impact6`, `impact7`, `impact9`, `katana`, `magic`, `reverse4`, `riser2`, `riser5`, `riser8`, `simple7`, `simple9`, `sword1`, `sword2`, `sword3`, `sword4`, `sword5`, `thud`, `thunder`, `tik`, `whoosh1`, `whoosh2`, `whoosh3`, `whoosh4`, `whoosh5`.

`js/sonidos.js` guarda la ganancia y el instante del pico de cada efecto para que el golpe suene justo en el fotograma del impacto. Si cambias un archivo, actualiza ahí sus valores.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/ajedrez.js` | Reglas completas, notación y buscador |
| `js/trazos.js`, `js/figura.js` | Dibujo de los trazos y esqueleto: reposo, poses y armas |
| `js/sprites.js`, `js/tablero.js` | Fotogramas de reposo horneados, tablero en perspectiva y movimiento |
| `js/efectos.js`, `js/duelo.js`, `js/victoria.js` | Efectos, seis coreografías de captura y final |
| `js/malla.js` | Movimiento continuo de las figuras de portada y vitrina con WebGL |
| `js/portada.js` | Portada y vitrina |
| `js/claude.js` | Rival Claude: consigna, lectura y comprobación de la respuesta |
| `js/red.js`, `server/servidor.js` | Mesas en línea y servidor |
| `js/sonido.js`, `js/sonidos.js` | Mezcla, música y tabla de efectos |
| `js/app.js`, `js/textos.js` | Pantallas, partida y textos en español e inglés |

## Pruebas

```bash
npm test        # reglas (perft incluido), buscador, rival Claude simulado y red
```
