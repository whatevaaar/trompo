# ADR 0027 · Los vecinos rivales

Estado: aceptada

## Contexto

Cada partida es contra un vecino con nombre, silueta y gesto propios. Se ve en grande al presentarse y a unos 72 px de ancho en el marcador, junto a una mesa que ya ocupa la tarjeta de video.

## Decisión

- **Una ficha por vecino** (`src/dibujo/rivales/`) describe pelo, ropa, pose y cara. `busto.js` arma todas igual: las piezas quietas de cada parte van en una sola malla, y lo que se mueve gira en su pivote.
- **La cara es de tinta.** Ojos, cejas y boca se dibujan en una hoja con ocho muecas (`cara.js`, `muecas.js`); cambiar de gesto es correr la hoja. En reposo, ninguna se parece a otra: se reconocen sin color y sin nombre.
- **La piel va lisa**, con una sola sombra de orilla limpia (`alisa` en `tinta.js`). Los puntos del ADR 0011 se quedan en la mesa: a este tamaño ensucian la cara. Los tonos son `PIEL`, en `tintas.js`.
- **Los materiales son de todos** y viven con el retrato. Cambiar de rival suelta sus mallas y no compila nada.
- **Un solo contexto de WebGL.** El busto se dibuja en una esquina del lienzo de la mesa, antes que ella, y se copia a la estampa (`#retrato`, un lienzo 2D). La mesa lo tapa en el mismo cuadro. Va a doce dibujos por segundo; los demás cuadros no cuesta nada.
- **Es una estampa:** un timbre de papel que cuelga del nombre del rival. El aviso le deja su carril.
- **Se presenta** (`careo.js`): sale en grande con su nombre y se va a su lugar. La partida espera. Un toque lo adelanta, y ese toque también cuenta para la cuerda. «Otra vez» no lo repite.
- **Reacciona poco** (`reacciones.js`): cuando avisa su jugada, cuando le pegan de verdad, cuando casi se cae y con el resultado.
- **Con menos movimiento** cambia de lugar sin viaje, y solo se vuelve a dibujar al cambiar de cara.

El busto solo mira la partida. Quien sale en la rotación sí decide contra qué juegas: cada vecino trae su maña y su trompo (ADR 0029). Qué tan bien juega se sigue escogiendo en el menú, y los premios son las piezas (ADR 0034).

## Verificación

- `test/vecinos.test.js`: reparto, caras distintas, contraste de la piel, que animar no arme mallas y que soltar no toque lo de todos.
- `test/e2e/vecinos.js`: la presentación a 360×640, el toque que adelanta, las reacciones, menos movimiento, y que dar vueltas por los siete no junte texturas ni búferes.
