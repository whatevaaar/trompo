# ADR 0019 · Los gestos se enseñan jugando

Estado: aceptada (2026-12-30)

## Contexto

Abajo había tres recuadros iguales y solo uno se tocaba. Los otros dos eran letreros con forma de botón. El dueño: «Latigazo no tiene sentido que siga siendo un botón si el efecto se da con un gesto».

## Decisión

- **Lo que no se toca no parece botón.** En la partida solo queda el de la picada (ADR 0018).
- **Dos pistas, de una en una y en su momento:** el latigazo, cuando el rival está cerca; mantener, cuando te va a embestir. Esta urge y quita a la otra.
- **No estorban:** letra sobre la tierra, abajo, dos segundos. No detienen la partida.
- **Se van cuando ya te salen:** dos embestidas que atinan, dos embestidas que rebotan en ti. Se cuenta en el aparato, en `trompo.pistas`. Lo que no se entiende empieza en cero.

## Consecuencias

- La de mantener sale con el aviso, que dura 0.18 s: las primeras veces se lee después del golpe y sirve para la siguiente.
- El novato no embiste: contra él esa pista no sale.

## Verificación

`test/pistas.test.js` y el recorrido `test/e2e/patio.js`.
