# ADR 0010 · La pinta no juega

Estado: aceptada (2026-12-30)

## Contexto

Tu trompo tiene que sentirse tuyo y verse distinto a otro con las mismas piezas. Si la apariencia diera ventaja, todos se verían igual.

## Decisión

- Un trompo son dos cosas separadas: su **armado** (tres piezas, lo que lee la física) y su **pinta** (lo que lee el dibujo). La física nunca recibe la pinta.
- La pinta es un dato pequeño que sale de una semilla: nombre, letra, colores, adorno, dibujo del cono, madera y raspones. Se dibuja al momento, sin un archivo de imagen por trompo.
- **Quieto y girando se ve distinto:** cómo se dibuja el giro lo decide el ADR 0011.
- Las cicatrices de los golpes son parte de la identidad: son historia, no castigo. Cómo se ven lo decide el ADR 0030; por ahora duran una partida.

## Consecuencias

Calcomanías, grabados, cuerdas o clavos adornados se agregan como campos de la pinta. La guía estética es `docs/estetica/patio-dibujado.md`.

## Verificación

`test/pinta.test.js`: la misma semilla da la misma pinta y, de 200 semillas, al menos 199 se ven distintas. La separación la cuidan las capas: `src/fisica/` no importa `src/piezas/pinta.js` (revisión).
