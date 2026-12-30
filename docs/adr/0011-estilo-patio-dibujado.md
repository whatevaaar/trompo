# ADR 0011 · El estilo es «Patio dibujado»

Estado: aceptada (2026-12-30)

## Contexto

La primera versión no tenía identidad: trompos de colores sobre un piso gris. Se probaron rótulos, caja de cerillos, luz de las cinco de la tarde, y sus mezclas. Dos fallas se repitieron: al ganar gráfica se perdía el volumen, y al girar los trompos se perdía el estilo, porque promediar los colores da gris.

## Decisión

- Un solo estilo para todo el juego: gráfica de caja de cerillos, luz real de tarde y tinta de cómic. La guía es `docs/estetica/patio-dibujado.md`.
- **La luz y el volumen son de verdad; la tinta va encima.** Los materiales reciben luz y sombra de Three.js y después se parten en luz, semitono y sombra (`entinta`, en `src/dibujo/tinta.js`). El contorno es el mismo cuerpo, inflado.
- **El giro se dibuja, no se difumina:** franjas del color que manda, el nombre barrido a doce cuadros por segundo y líneas de aire a los lados.
- **Cada trompo lleva su nombre rotulado y se lee**, quieto y girando.
- Todo se dibuja con código a partir de semillas. Lo único que se descarga son cinco tipografías libres (licencia OFL, de `@fontsource`).

## Consecuencias

- Las texturas se pintan al abrir: más o menos un segundo en computadora. Cambiar de pieza no repinta; cambiar de pinta, sí.
- Si el aparato no alcanza, la calidad baja sola: primero la resolución y luego las sombras (`src/dibujo/calidad.js`, con `test/calidad.test.js`).
- Un material nuevo que no pase por `entinta`, o un objeto sin `delinea`, se ve ajeno.
- Otros patios (cortina, charola, caja) son posibles si cumplen la guía.

## Verificación

`test/pinta.test.js` revisa que el nombre contraste y que no haya colores repetidos en un trompo. El tamaño de la descarga lo cuida `npm run check:repo -- --bundle`. El resto es a ojo, con las capturas de `npm run test:e2e` en `artifacts/`.
