# ADR 0024 · Una sola paleta: Lotería

Estado: aceptada (2026-12-31)

## Contexto

Había 187 colores escritos a mano en 33 archivos. Los mismos cuatro básicos estaban copiados en el código, en el CSS y en la página, y cada dibujo nuevo traía sus propios cafés. Un color no decía nada: el rojo era botón, adorno y peligro.

## Decisión

- **Ocho tintas, cada una con sombra, base y luz:** rojo, azul, oro, papel, tinta, nopal, rosa y turquesa. Son 24 colores y viven solo en `src/piezas/tintas.js`.
- **Un medio tono es una mezcla, no un color nuevo:** `cuarto(a, b)` pone un cuarto de `b` sobre `a`, y `medio(a, b)`, la mitad. Las mezclas que más se repiten tienen nombre: `MADERA` sale de oro y papel; `ARENA`, de papel con oro, y `BARRO`, de rojo con oro. Lo que se trasluce usa `aguada`.
- **Cada tinta tiene un oficio** (`OFICIOS`). En la interfaz y en las señales de la mesa, un color dice siempre lo mismo:

| Oficio | Color |
|---|---|
| Acción principal | Rojo |
| Lo tuyo | Azul sombra |
| El rival | Rosa |
| Lo escogido | Oro |
| Peligro | Rojo sombra |
| Fondo | Papel |
| Texto y contorno | Tinta |
| Lugares | Nopal |
| Tesoros | Turquesa |

- **El arte usa las mismas tintas, pero ahí no hablan de oficios:** una puerta azul es una puerta.
- **El cielo va junto** (`CIELO`): los rayos de la portada y el fondo de cada mesa. Para probar otro se cambia solo ahí.
- **Lo que no es pintura va aparte, en el mismo archivo:** `LUZ` tiñe lo demás y `ALTURA` son grises que dan relieve.
- **El CSS no copia colores.** `tools/build.js` escribe las variables al compilar, antes que cualquier regla, así que la página nunca se ve sin ellas.
- **Un estilo puesto a mano solo mueve o mide.** El color cambia con una clase o un atributo `data-`.

## Consecuencias

- Agregar un color es cambiar la paleta, a la vista en el PR.
- Un color que no sale de una sola mezcla se aproxima. No se mezclan mezclas.
- El azul de los trompos quedó más claro y su contorno se distingue mejor. La diana de la picada del rival pasó de bermellón a rosa.
- El menú todavía no usa todos los oficios: Tesoros sigue en oro y lo escogido, en tinta. Cambia cuando se rehaga.

## Verificación

`tools/check-repo.js` (regla `colores`, en `tools/check-colores.js`) falla con un color escrito fuera de la fuente o un estilo a mano que no esté en su lista. No tiene excepciones. Los números de los sombreadores (`src/dibujo/tinta.js`) no los revisa: son cuánto sube o baja la luz, no colores. `test/colores.test.js` prueba la revisión, las mezclas y el contraste de los oficios; `test/pinta.test.js`, que el nombre de un trompo se lea.
