# ADR 0030 · Las grietas

Estado: aceptada (2026-12-31)

## Contexto

El daño de una pieza (ADR 0007) solo se leía en el marcador. Nadie lee letra chica a media pelea, y un trompo golpeado se veía igual que uno nuevo.

## Decisión

- **Cada pieza enseña su estado con tinta.** Marcada, una raya corta. Rajada, esa misma raya crece y se ramifica. Rota, la parte de lado a lado; no vuelan pedazos.
- **Sale en el golpe que la causa.** La rota se sigue viendo rota hasta que empieza otra ronda, aunque en la cuenta ya haya repuesto.
- **Por dónde se raja lo dicen la semilla del trompo y la pieza** (`src/dibujo/rajas.js`). El mismo trompo se raja siempre igual.
- **Dónde va cada una:** la cabeza, en su tapa. El cuerpo baja desde el hombro y la punta sube desde el filete, entre un nombre y el otro, y las dos salen por ambos lados. Ninguna toca el nombre: se corta antes y acaba en punta.
- **A giro rápido las grietas de la madera parpadearían**, así que se cambian por rayas quebradas que no giran con el trompo: una si está marcada, dos si está rajada. La cabeza las lleva en la tapa y el cuerpo en el hombro. Las de la punta van al aire, al pie del trompo, porque desde la cámara de la mesa la panza la tapa.
- **Son cintas de geometría, no textura** (`src/dibujo/grietas.js`): tinta con orilla de papel, nítidas a cualquier resolución. Se arman todas al empezar la ronda y un golpe solo escoge cuáles se ven. Usan el mismo sombreador que el barrido y una textura de dos pixeles que comparten todos los trompos.
- **El dibujo recibe el estado como argumento** (ADR 0005): `modelo.raja({ punta, cuerpo, cabeza })`, de 0 a 3 cada una. Acepta cualquier estado inicial, para cuando el daño dure entre partidas.

## Consecuencias

- No cambia la física, el daño ni el balance.
- Con «reducir movimiento» no hay nada que apagar: la grieta aparece de un cuadro a otro y no se anima.
- Los trompos de la caja de Tesoros y el del menú no llevan grietas. Cuando el daño dure entre partidas habrá que pasarles su estado.
- Una punta dañada, quieta y con el nombre de frente, casi no se ve: ahí la panza la tapa y el lugar libre es del nombre.

## Verificación

`test/grietas.test.js`: la misma semilla da las mismas grietas, cada estado se distingue del anterior, ninguna toca un nombre en ninguno de los 27 armados, los colores son tinta y papel, un golpe no crea geometría ni textura, y la pelea avisa en el golpe y limpia al empezar otra partida. Que se lea de un vistazo es a ojo.
