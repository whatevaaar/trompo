# ADR 0017 · Tres acciones que se contestan, y Plantarse

Estado: aceptada (2026-12-30)

## Contexto

Enderezar y «a la mano» (ADR 0008) cuidaban al trompo, pero no contestaban nada: el rival avisaba su embestida y no había qué hacer con el aviso. «A la mano» además era un botón de salvarse: tenerla ganaba 82 % contra no tenerla. El dueño decidió quitar las dos.

## Decisión

Son tres acciones y cada una tiene su respuesta:

- La **embestida** (ADR 0014) le gana al distraído.
- **Plantarse** le gana a la embestida.
- La **picada** (ADR 0018) le gana al plantado. Moverse la esquiva.

**Plantarse es mantener el dedo.** Mientras aprietas:

- Tu trompo se clava: para quien le pega de lado pesa 12 veces más. No lo protege de lo que cae desde arriba.
- Quien lo embiste rebota, se ladea y pierde giro.
- Quema giro, le peguen o no. No puedes embestir.
- **No endereza.** Frenar a un trompo lo endereza solo, porque le quita la vuelta que lo ladea; se midió de 0.25 a 0.05 rad en medio segundo. Por eso conserva la inclinación con la que se plantó.
- Se ve: se aplasta y le salen estacas de tinta y oro. El rebote tiene su voz, su color, su háptico y una pausa más larga.

**Que dé tiempo de contestar.** El aviso de la embestida dura 0.18 s y no se mueve: al dueño le gusta su riesgo. El golpe llega entre 0.2 y 0.3 s después de soltar el dedo. Una persona tarda cerca de 0.25 s en reaccionar, y «mantener» tardaba otros 0.17 en leerse: no alcanzaba nunca. Se resolvió del lado de plantarse:

- **Vale desde que baja el dedo.** Si resulta latigazo, se cancela.
- **Del plantado se sale con un latigazo,** sin levantar antes el dedo. Lo decide la rapidez de los últimos 90 ms, y de ahí salen rumbo y potencia: temblar o deslizarse despacio no suelta. Embiste al soltar o al frenar el dedo, lo que pase primero. Antes, frenarlo sin soltar volvía a plantarlo, y a quien dejaba el dedo puesto se le quedaba clavado en vez de embestir. Después de embestir, para plantarse hay que volver a tocar.
- **Vale 0.12 s después del golpe.** El trompo queda como venía y el que pegó sale rebotado. La pausa de un golpe fuerte (hasta 0.07 s) no corre ese reloj.

Los números viven en `PLANTARSE` (`src/partida/plantarse.js`).

Reemplaza al ADR 0008 junto con el 0018.

## Consecuencias

- Quien reacciona en 0.3 s alcanza a contestar desde cualquier distancia; en 0.35, solo si el otro venía de unos 14 cm o más. De cerca conviene adelantarse.
- Sin nada que enderece, cada embestida se paga por el resto de la ronda.
- El jalón con madre salía ladeado y se recuperaba con lo que se quitó. Para seguir parejo ahora sale menos ladeado, con más giro (`JALON`, ADR 0016).
- El control `duelos/habilidades` medía enderezar y ya no existe. Lo sustituyen los de `acciones` y `contras`.

## Alternativas descartadas

- **Alargar el aviso de la embestida:** cambia lo que al dueño le gusta.
- **Plantarse sin costo:** mantener siempre sería la mejor idea.

## Verificación

`test/dedo.test.js`, `test/partida.test.js`, el recorrido `test/e2e/patio.js` y los controles `acciones/*` y `contras/*` de `npm run balance`.
