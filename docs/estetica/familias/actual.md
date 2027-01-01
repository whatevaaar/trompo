# La familia actual

Los trompos de siempre, los de «Patio»: pintura de esmalte sobre madera torneada, con el nombre rotulado. No tienen modelos: cada uno sale de su semilla (`pinta`, en `src/piezas/pinta.js`), y hay miles. Esto registra cómo se ven hoy; no propone cambios.

## Cómo son

- **Desde arriba.** La cabeza es un disco de un solo color, sin dibujo. Alrededor, 36 pétalos del color del filete sobre la pintura, y un filete ancho con su sombra de tinta. Es lo que los distingue de las demás familias: la tapa lisa.
- **De frente.** El nombre, dos veces, con contorno y sombra maciza de tinta. Entre uno y otro, un adorno con dos volutas. Abajo, una banda de semitono, un filete delgado y una raya de tinta.
- **Por debajo.** El cono deja ver la madera, con un dibujo del color de la pintura.
- **En giro.** Franjas del color que manda en cada altura, el nombre barrido a doce cuadros por segundo, rayas de velocidad y líneas de aire a los lados. La cabeza no se barre: como es lisa, no hace falta.

## Qué cambia de uno a otro

| Qué | Opciones |
|---|---|
| Colores | Nueve combinaciones de pintura, letra, filete y tapa, escogidas a mano (`COLORES`). Solo rojo, azul, oro y papel |
| Letra | Lobster Two, Oleo Script Swash Caps, Alfa Slab One y Chango |
| Adorno | Estrella, flor, ojo, rayo y sol |
| Cono | Gajos, picos, aros y espiral |
| Madera | Tres tonos: media, tostada y clara |
| Raspones | De 24 a 64. Dejan ver la madera, y los largos llevan su raya de tinta |
| Nombre | El que le pongas o, si no, uno de treinta |

Con piezas ganadas, cada parte toma los colores del trompo del que salió (ADR 0032).

## Ejemplos

`npm run familias -- actual` dibuja estos seis de frente, de costado, desde arriba, por debajo y en giro, en `artifacts/familias/actual.png`. Entre todos salen los cinco adornos, las cuatro letras y los cuatro conos.

| Semilla | Armado | Nombre | Pintura | Letra | Adorno | Cono |
|---|---|---|---|---|---|---|
| 3 | bola, panzón, plana | Ajolote | Azul | Lobster | Estrella | Espiral |
| 7 | clavo, alto, domo | El Grillo | Papel | Lobster | Rayo | Aros |
| 41 | chata, ancho, corona | Merengue | Oro | Alfa Slab | Ojo | Espiral |
| 53 | bola, panzón, corona | La Zurda | Rojo | Chango | Sol | Gajos |
| 56 | clavo, ancho, plana | Don Chon | Oro | Oleo Script | Flor | Picos |
| 59 | bola, alto, plana | La Bruja | Azul | Alfa Slab | Estrella | Gajos |

## En qué difiere de la guía general

- Los raspones cruzan el nombre; las grietas, nunca (ADR 0030).
- El dibujo del cono casi no se ve en la partida, porque la cámara mira desde arriba. Con pintura oro, además, se confunde con la madera.
- Los pétalos se borran al girar: queda la franja de su color.
- Un nombre de doce letras anchas se achica mucho. En las familias nuevas se estira un poco a lo alto; aquí no, para no cambiarle la cara a nadie.

## Que no cambie

`test/familias.test.js` compara las órdenes con que se pintan trece semillas, y una con piezas ganadas, contra las de antes de haber familias (`test/patio.json`). Si falla, cambió la cara de los trompos ya guardados (ADR 0013).
