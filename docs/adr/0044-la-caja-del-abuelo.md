# ADR 0044 · Empieza con la caja de tu abuelo

Estado: aceptada (2027-01-02)

## Contexto

El juego abría en un menú con un trompo cualquiera. El dueño no sentía vínculo con su trompo y la campaña empezaba «sin ton ni son». Pidió pintar el mundo antes de jugar, y decidió:

- El trompo es de tu abuelo, que ya murió, y se llama El Renegado.
- Nadie te lo entrega: llega por correo, en una caja, con una carta de su puño y letra. Ir a la cuadra es conocerlo.
- Recibirlo se siente como recibir un bien de familia.

## Decisión

- **Siete escenas, y ninguna avanza sola menos el camión:** tocas la caja, jalas el mecate, lees la carta, limpias el trompo y le hallas los golpes, raspas la cajita, viajas a la cuadra y echas el primer tiro. Lo que haces con el dedo es lo que harás jugando: jalar, raspar y escoger para dónde gira (ADR 0043).
- **En tu casa hay puro papel y tinta.** El color viene en la caja, y desde el camión se ve entrar a la calle. Sale de las mismas clases con otras variables: no hay dos dibujos.
- **La carta es texto** (`src/piezas/carta.js`) con la letra Cedarville Cursive. Se puede volver a leer desde Inicio.
- **El Renegado es un trompo como los demás,** con piezas comunes y sin ventaja. Lo que lo hace ser él es su semilla, que no sale al azar, y de ahí salen sus tres golpes: una mella, un raspón y una rajada (`src/dibujo/cicatrices.js`). Se puede repintar, y los golpes se quedan.
- **Los golpes se enseñan sin explicarlos:** «Cada golpe es de alguien». De quién, lo dirán los vecinos.
- **Quien empieza, empieza con él.** A quien ya jugaba le llega como otro trompo y nada de lo suyo cambia; si tiene una partida a medias, la sigue con el que estaba.
- **Sale una vez** y se puede saltar. Saltada, El Renegado llega igual. Si no baja, se juega sin ella y sale a la próxima.
- **Baja aparte,** con su estilo y su letra, y solo si toca: tiene su propio tope de 60 KB. Mientras cubre la pantalla no se dibuja la cuadra; para el primer tiro se vuelve transparente, y lo que se ve es Inicio de verdad.
- **Darle la vuelta son 36 fotos** del mismo trompo que se va a jugar (`vueltas`, en `src/dibujo/fotos.js`), no otro dibujo ni otra escena 3D.

`src/interfaz/apertura/dibujos.js` no pasa por la regla de números con nombre: los suyos son puntos en el papel.

## Consecuencias

- Falta que los vecinos cuenten de quién es cada golpe y que eso se junte en el reverso de la carta.
- El viaje en camión dura 11 segundos; se puede tocar para llegar.

## Verificación

- `test/renegado.test.js`: cómo llega a quien empieza y a quien ya jugaba, que se guarda y se lee igual, y que al darle la vuelta salen los tres golpes.
- `test/e2e/apertura.js`: completa con dedo, completa con teclado en tres tamaños, saltada, que no salga dos veces y la carta otra vez desde Inicio.
- `tools/repo-rules.json`: el tope de lo que baja aparte.
