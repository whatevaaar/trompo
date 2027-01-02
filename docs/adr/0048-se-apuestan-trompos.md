# ADR 0048 · Se apuestan trompos completos

Estado: aceptada (2027-01-02), a la mitad: están Chícharo y Don Clavo. Reemplaza la apuesta, las prendas y las doradas del ADR 0038, lo que de eso enseñaba el 0041 y que «un trompo nunca se pierde» del 0039.

## Contexto

Se apostaba una pieza, y lo perdido regresaba al ganar la revancha. El dueño lo jugó: no había motivo para querer ninguna pieza, perder no costaba nada («solo tienes que volver a jugar») y la pantalla repetía en una lista lo que arriesgas, lo que ganas y la estampa dorada. Apostar o no se sentía igual.

## Decisión

- **Se apuesta el trompo con el que entras.** Si ganas te quedas con el suyo; si pierdes, el tuyo se va **para siempre**. Escoger con cuál vas es escoger qué apuestas.
- **Cada vecino trae un trompo único,** que hace algo que ningún otro hace. Sus piezas están en `src/piezas/unicas.js`: la física las lee, pero no entran al catálogo, al taller ni a la compuerta de los 27 armados.
  - **El Grillo** (Chícharo): ligero y de punta picuda. Brinca y embiste rápido, y sale volando fácil.
  - **El Yunque** (Don Clavo): pesa el doble que uno común. Casi no se mueve de su lugar.
- **El Renegado nunca se apuesta.** Con él se avanza y se ganan piezas, pero nadie te da su trompo. La excepción es Chícharo, que te da el primero para que tengas qué apostar.
- **Las piezas solo arman a El Renegado** y no se pierden. Un trompo de vecino no se desarma ni se rompe: a lo más, llega rajado.
- **Con un trompo de por medio, el vecino juega en serio:** nivel experto, en vez del que toca en el paso. Medido, con el nivel normal una mano novata le ganaba a Don Clavo 40 de 40 con El Grillo: la apuesta era un regalo.
- **Solo hay uno de cada uno.** Ya que un vecino te dio el suyo, repetirle es por gusto aunque lo hayas perdido después. Si le ganaste con El Renegado, lo sigue trayendo y puedes volver por él cuando quieras.
- **La pantalla enseña los dos trompos frente a frente,** con su nombre. Si se apuestan, los encierra un círculo de gis y un renglón dice «El que gane se queda con los dos». Se van la lista, «Recuperas tu…» y las doradas.
- **El guardado sube a la versión 3.** La 2 se lee: las piezas que tenía un vecino regresan a su dueño.

## Lo que falta

- Los trompos únicos de El Cuete, Paloma, Chispa, Doña Aguja y La Seño. Mientras, quien pierde El Grillo no tiene qué apostar hasta ganar La Báscula.
- Canica 7 la daban las siete doradas: ahora no se gana en ningún lado.
- La cabeza pasa a ser adorno, en la mesa de pintura. Paloma y Chispa, que hoy dan una, necesitan otro premio.

## Cifras

Partidas que gana una mano sin maña, 40 por cifra (error de 8 puntos):

| | novata | aprendiz | experta |
|---|---|---|---|
| El Renegado contra Chícharo | 90 % | 73 % | |
| El Renegado contra Don Clavo, sin apuesta | 88 % | 80 % | |
| El Grillo contra El Yunque, de por medio | 38 % | 38 % | 75 % |

## Verificación

`test/campana.test.js`: qué se apuesta, qué se pierde, que no regresa y que juega en serio. `test/mudanza.test.js`: lo guardado de antes. `test/reta.test.js` y `test/pantallas.test.js`: qué se dice. `test/e2e/cuadra.js`: perder El Grillo, ganar El Yunque y volver por él. `PASO=2 node tools/campana.js` mide el paso con el trompo único.
