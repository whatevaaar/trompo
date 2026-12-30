# ADR 0010 · La pinta no juega

Estado: aceptada (2026-12-30)

## Contexto

Tu trompo tiene que sentirse tuyo y verse distinto a otro con las mismas piezas. Si la apariencia diera ventaja, todos se verían igual.

## Decisión

- Un trompo son dos cosas separadas: su **armado** (tres piezas, lo que lee la física) y su **pinta** (lo que lee el dibujo). La física nunca recibe la pinta.
- La pinta es un dato pequeño que sale de una semilla: madera, tintas, dibujo, repeticiones y franjas. Se dibuja al momento, sin un archivo de imagen por trompo.
- **Quieto y girando se ve distinto:** el dibujo se funde en anillos al girar y reaparece al detenerse. Es la firma visual del juego.
- Las cicatrices de los golpes serán parte de la identidad: son historia, no castigo.

## Consecuencias

Calcomanías, grabados, cuerdas o clavos adornados se agregan como campos de la pinta. La guía estética se escribirá en `docs/estetica/` cuando se decida la dirección de arte.

## Verificación

`test/partida.test.js`: la misma semilla da la misma pinta y 200 semillas dan 200 distintas. La separación la cuidan las capas: `src/fisica/` no importa `src/piezas/pinta.js` (revisión).
