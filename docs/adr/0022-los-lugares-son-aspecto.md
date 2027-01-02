# ADR 0022 · Los lugares son aspecto, y se escogen por su estampa

Estado: aceptada (2026-12-31). Desde el ADR 0041 el lugar lo pone el paso de la campaña y solo se escoge en la partida rápida.

Ajustada por el ADR 0026, la azotea tiene barranco, y por el 0033, la carpintería tiene montones. El Patio y la Cancha siguen siendo solo aspecto.

## Contexto

Hacían falta más lugares además del patio. La primera versión cambiaba el color del piso y dibujaba cosas acostadas en él: se sentía el mismo patio con otra textura, y solo se llegaba por enlace. Los montículos y el barranco (ADR 0007) sí cambian el juego y vienen después.

## Decisión

- **Un lugar no toca el juego.** Relieve, bordo, golpes y balance son los mismos en los cuatro. Lo que cambie cómo se juega será otro dato y otro ADR.
- **Un lugar es un `Acabado`** (`src/dibujo/escenarios.js`): suelo, colores del bordo, surco, fondo y utilería. Agregar uno es escribir su `Acabado`, su nombre (`src/piezas/escenarios.js`) y su estampa (`src/dibujo/cerillera/estampas.js`).
- **La utilería son datos** (`src/dibujo/bulto.js`): piezas sencillas en tablas, que salen en una sola malla con su contorno. Tiene volumen, da sombra y queda fuera del bordo.
- **Se escoge en La reta, por su estampa.** Al tocarla cambia el lugar que se ve atrás: no hay botón de confirmar. Son botones de radio, así que sirven las flechas y el lector de pantalla. Se guarda en la ficha con el grupo `lugar` (ADR 0020); una ficha anterior empieza en el patio.
- **`?escenario=` escoge por ti**, como si lo hubieras tocado, y también se guarda. Uno que no existe se ignora.
- **Solo hay un lugar en memoria.** El nuevo se arma a ratos de 8 ms por cuadro y entra ya completo; el anterior se suelta. Al abrir, primero se arma lo que se ve en el menú y después la mesa. Si le das «Éntrale» antes de que acabe, se apura y la partida empieza cuando está puesto.
- **El Patio es un lugar como los otros.** Al principio conservó su dibujo de antes, sin fondo, y junto a los nuevos se veía vacío. Ahora es el patio de una casa, armado con las mismas piezas.

## Consecuencias

- La clave de un lugar queda guardada en los teléfonos: no se renombra.
- Volver a un lugar lo arma otra vez. Guardar los cuatro costaría unos 45 MB de texturas por cada uno.
- En computadora, cambiar tarda de 0.2 a 0.3 s, y de 0.6 a 1 s con el procesador cuatro veces más lento, con cuadros de hasta 83 ms. La carga inicial tarda lo mismo que cuando solo había patio. Falta medirlo en un teléfono.

## Verificación

`test/escenarios.test.js` prueba lo guardado, el enlace, que ningún lugar repita el dibujo de otro y que la utilería no invada el círculo. El recorrido `test/e2e/lugares.js` escoge con dedo y con teclado, recarga, entra sin esperar y revisa que dar vueltas no junte texturas.
