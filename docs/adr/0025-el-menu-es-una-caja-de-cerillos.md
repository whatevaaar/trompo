# ADR 0025 · El menú es una caja de cerillos

Estado: aceptada (2026-12-31). Reemplaza del ADR 0020 cómo se ven las pantallas y los dos toques para jugar; su camino, sus datos y la salida de la partida siguen igual. El ADR 0041 reemplaza Inicio y La reta: de la caja de cerillos queda el taller. Raspar sigue igual, con el cerillo dibujado en la página.

## Contexto

El menú eran una portada y dos hojas de papel con botones encima del patio. Funcionaba, pero se sentía como un formulario: lo bonito quedaba atrás y lo que se tocaba era un control. Los Tesoros ya habían mostrado otra cosa: manipular el objeto. Además el dueño sentía la portada «demasiado cálida», con rayos rojos y oros sobre tierra y madera.

## Decisión

- **Un solo objeto.** Una caja de cerillos en el suelo, con tu trompo parado en un carrete. La funda corre a la derecha y deja ver tu trompo en piezas; a la izquierda, la reta. La caja de Tesoros se asienta a un lado, y el sonido y la vibración son dos corcholatas.
- **Jugar es raspar.** Se raspa el cerillo en la lija y se entra con lo último que escogiste. No es un botón: ver abajo. El dibujo del lugar y su nombre van en la tapa, para saber a dónde vas.
- **Todo gesto tiene seña y también responde a un toque.** La funda se asoma sola a los dos lados y lleva flechas; el cerillo se raspa solo tantito mientras nunca lo hayas prendido. En la funda, arrastrar o tocar hacen lo mismo. Cerrar es jalar la funda de regreso, bajar el dedo, tocar afuera, Escape o «atrás».
- **Los botones son de verdad.** Encima de cada cosa hay un `<button>` o un `<input type="radio">` sin dibujo, que la sigue en cada cuadro (`src/interfaz/blancos.js`). Mide al menos 46 px y no se sale de la pantalla. De ahí salen el foco, las flechas y el lector de pantalla. Lo que la funda tapa no se toca.
- **El cielo es Azul y papel, siempre** (`CIELO.menu`, en `src/piezas/tintas.js`). Es la firma del menú y lo que deja respirar a los rojos, oros y maderas. No cambia con el lugar: así ninguno lo vuelve cálido. Lo que sí cambia con el lugar es el suelo, la estampa y el listón de la tapa, y acostado, una cosa suya junto a la caja. El único cambio del cielo es el sol: si tu trompo es de papel, se vuelve celeste para que no se pierda.
- **Tu trompo lleva orilla de papel**, como estampa recortada. Resalta contra el cielo sea cual sea su pinta.
- **La interfaz dice qué; el dibujo, cómo.** `src/interfaz/menu.js` decide pantallas y pedidos; `src/dibujo/cerillera/` mueve y pinta. No se conocen: los une `main.js`. Lo escogido vive en `eleccion` (`src/interfaz/opciones.js`) y las piezas, en la colección (ADR 0032); nunca en la página.
- **Se arma a ratos y una carga a la vez.** Primero lo que se ve con la caja cerrada, que se compila en la tarjeta de video sin trabar la página mientras se pinta tu trompo. Después el cajón, la mesa y lo de Tesoros, en ese orden, unos milisegundos por cuadro. Si abren la caja antes, el cajón se acaba de una vez.
- **En el menú la resolución no baja de 1.5 puntos por pixel de la página:** ahora la letra chica es parte del dibujo.

## Raspar

Con el menú ya en su teléfono, el dueño acababa tocando el cerillo: raspar no se sentía y no había por qué hacerlo. Además la lija medía unos 70 px y lo suyo salía cortado.

- **El cerillo se atora.** El dedo lleva el palito y la cabeza va atrás: se detiene en el grano, se arquea y brinca (`friccion.js`, puras cuentas a paso fijo, para que salga igual con pocos cuadros). De ahí salen las chispas, el humo, la raya que se queda un rato en la lija, el sonido y los pulsos.
- **Prende por ganas.** Cada centímetro calienta más si el dedo va con brío, para los dos lados. Seis décimas de la lija en 350 ms o menos prenden a la primera, siempre; en 600 ms, humea y prende a la segunda. Un roce corto no prende, por rápido que sea. Prende a medio camino, sin esperar a que sueltes.
- **Soltar no corta el raspón.** La cabeza va atrás del dedo, así que al soltar acaba lo que le faltaba, y tantito más, calentando y chispeando. Antes eso se perdía, y el raspón más decidido era el que fallaba. Por lo mismo cuenta el brío del dedo y no los brincos de la cabeza, que son ruido. Con la pantalla trabada, el raspón entero cabe entre dos cuadros y el brío medido por cuadros daba cero: al soltar vale la hora de los eventos.
- **La llama sale de la cabeza** y se come la pantalla. Con más ganas, más grande, pero tarda lo mismo: 520 ms, los de antes. Desemboca en la presentación del vecino, que corre desde que se tapa la pantalla.
- **Un toque enseña, no juega:** el cerillo brinca, suelta una chispa y repite la seña. Otro toque antes de 3 s lo prende solo, para quien no puede o no quiere raspar. Teclado y lector de pantalla prenden a la primera.
- **La lija es todo el costado de la caja,** que ahora es alto: 117 px o más en un teléfono con la barra del navegador puesta. Lo de atrás se subió a una tarima para que el trompo no se tape.
- **Se mide lo que se ve:** `100dvh` y las áreas seguras, y se acomoda otra vez cuando la barra se esconde.
- **Menos movimiento:** el cerillo sigue al dedo sin atorarse; no hay temblor, fogonazo ni llama grande. La seña es una raya ya marcada.
- **El primer raspón de la sesión es mudo hasta que levantas el dedo.** Es regla del navegador: no suelta sonido ni vibración antes. Lo que prendió en ese raspón suena al levantarlo, si no pasaron 0.7 s. El contexto de audio se hace dormido con el menú ya quieto: hacerlo en el primer toque trababa la llama unos 100 ms.

## Consecuencias

- Las piezas ganadas van en el cajón de Tu trompo, en hileras que se recorren, y ahí mismo se reparan (ADR 0032).
- La caja cerrada avisa dos cosas: que te espera una reta y dónde quedó tu primera pieza ganada (ADR 0034).
- Ya no hay barda por lugar: `Acabado` perdió `barda`, y su `portada` es solo lo que se ve acostado.
- `trompo.quieto` guarda la vibración apagada. Sin vibración en el aparato, su corcholata no sale. La ficha no cambió de forma.
- Agregar una pieza, un lugar o un rival ya no es solo un dato: también pide su casilla en `piezas.js` o `reta.js`.
- Tesoros se dibuja a escala dentro del menú. Sus medidas siguen en centímetros de la caja; solo `grupo` sabe dónde está.

## Verificación

`test/menu.test.js` prueba el camino desde Inicio, lo escogido, el tamaño de lo que se toca y el resorte; `test/raspa.test.js`, cuándo prende, el atorón, las chispas, el sonido y la llama. El recorrido `test/e2e/tamanos.js` revisa nueve tamaños (cuatro con la barra del navegador); `test/e2e/menu.js`, el raspado para los dos lados, uno y dos toques, dedo, teclado, nombre, vibración, «atrás» y «Otra vez»; `test/e2e/portada.js`, que nada tape ni corte el letrero con el trompo más alto y el más ancho.
