# ADR 0025 · El menú es una caja de cerillos

Estado: aceptada (2026-12-31). Reemplaza del ADR 0020 cómo se ven las pantallas y los dos toques para jugar; su camino, sus datos y la salida de la partida siguen igual.

## Contexto

El menú eran una portada y dos hojas de papel con botones encima del patio. Funcionaba, pero se sentía como un formulario: lo bonito quedaba atrás y lo que se tocaba era un control. Los Tesoros ya habían mostrado otra cosa: manipular el objeto. Además el dueño sentía la portada «demasiado cálida», con rayos rojos y oros sobre tierra y madera.

## Decisión

- **Un solo objeto.** Una caja de cerillos en el suelo, con tu trompo parado en un carrete. La funda corre a la derecha y deja ver tu trompo en piezas; a la izquierda, la reta. La caja de Tesoros se asienta a un lado, y el sonido y la vibración son dos corcholatas.
- **Un toque para jugar.** Se raspa el cerillo en la lija y se entra con lo último que escogiste. El dibujo del lugar y su nombre van en la tapa, para saber a dónde vas.
- **Todo gesto tiene seña y también responde a un toque.** La funda se asoma sola a los dos lados y lleva flechas; el cerillo tiembla. Arrastrar o tocar hacen lo mismo. Cerrar es jalar la funda de regreso, bajar el dedo, tocar afuera, Escape o «atrás».
- **Los botones son de verdad.** Encima de cada cosa hay un `<button>` o un `<input type="radio">` sin dibujo, que la sigue en cada cuadro (`src/interfaz/blancos.js`). Mide al menos 46 px y no se sale de la pantalla. De ahí salen el foco, las flechas y el lector de pantalla. Lo que la funda tapa no se toca.
- **El cielo es Azul y papel, siempre** (`CIELO.menu`, en `src/piezas/tintas.js`). Es la firma del menú y lo que deja respirar a los rojos, oros y maderas. No cambia con el lugar: así ninguno lo vuelve cálido. Lo que sí cambia con el lugar es el suelo, la estampa y el listón de la tapa, y acostado, una cosa suya junto a la caja. El único cambio del cielo es el sol: si tu trompo es de papel, se vuelve celeste para que no se pierda.
- **Tu trompo lleva orilla de papel**, como estampa recortada. Resalta contra el cielo sea cual sea su pinta.
- **La interfaz dice qué; el dibujo, cómo.** `src/interfaz/menu.js` decide pantallas y pedidos; `src/dibujo/cerillera/` mueve y pinta. No se conocen: los une `main.js`. Lo escogido vive en `eleccion` (`src/interfaz/opciones.js`), no en la página.
- **Se arma a ratos y una carga a la vez.** Primero lo que se ve con la caja cerrada, que se compila en la tarjeta de video sin trabar la página mientras se pinta tu trompo. Después el cajón, la mesa y lo de Tesoros, en ese orden, unos milisegundos por cuadro. Si abren la caja antes, el cajón se acaba de una vez.
- **En el menú la resolución no baja de un punto por pixel de la página:** ahora la letra chica es parte del dibujo.

## Consecuencias

- Ya no hay barda por lugar: `Acabado` perdió `barda`, y su `portada` es solo lo que se ve acostado.
- `trompo.quieto` guarda la vibración apagada. Sin vibración en el aparato, su corcholata no sale. La ficha no cambió de forma.
- Agregar una pieza, un lugar o un rival ya no es solo un dato: también pide su casilla en `piezas.js` o `reta.js`.
- Tesoros se dibuja a escala dentro del menú. Sus medidas siguen en centímetros de la caja; solo `grupo` sabe dónde está.

## Verificación

`test/menu.test.js` prueba el camino desde Inicio, lo escogido, el tamaño de lo que se toca y el resorte. El recorrido `test/e2e/menu.js` revisa cinco tamaños, dedo, teclado, nombre, vibración, «atrás» y «Otra vez»; `test/e2e/portada.js`, que nada tape ni corte el letrero con el trompo más alto y el más ancho.
