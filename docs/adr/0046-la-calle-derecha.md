# ADR 0046 · La calle derecha

Estado: aceptada (2027-01-02). Cambia el camino del ADR 0041 y agrega la partida por gusto. El ADR 0048 quita las doradas: a un vencido que todavía trae su trompo se le puede apostar.

## Contexto

El camino iba de ida y vuelta, en tres renglones y de abajo para arriba, como avión de gis. El dueño lo jugó completo: sin los números no sabía cuál seguía. Además, «¡Vamos!» no dejaba volver con alguien ya vencido, ni con la campaña terminada: solo servía en el que tocaba y en las revanchas.

## Decisión

- **Una sola calle, de arriba a abajo.** El primero arriba y La Seño al final. No cabe entera en un teléfono: se recorre con el dedo y se abre en el que toca.
- **Tu trompo, parado donde vas,** como se ve de verdad. La calle está pintada hasta él y punteada de ahí en adelante.
- **Tres pesos.** El vencido, a color, con su estampa y su paloma; el que toca, casi del doble y en oro; los que faltan, apagados.
- **A un vencido se le repite cuando sea,** antes o después de terminar, también a las juntas: `{ repite: n }` en `Cual`. Va por puro gusto, como la rápida: con todo sano, sin apuesta ni premio, y no se guarda. Por eso se puede aunque otra haya quedado a medias. Al salir, se regresa al camino.
- **Una revancha sin qué apostar se juega por gusto,** en vez de cerrar el paso. La dorada sigue pidiendo una ganada en juego.

## Consecuencias

- Con todas las doradas, «¡Vamos!» ya no manda a la rápida: repite el que se escoja.
- Una partida a medias siempre se sigue desde su cuadro.

## Verificación

`test/campana.test.js` y `test/reta.test.js`: que la de por gusto no pida, no cobre y no toque la pendiente. El recorrido `cuadra.js` repite al primero a media campaña y a una junta con todo terminado; `tamanos.js`, la calle en nueve tamaños.
