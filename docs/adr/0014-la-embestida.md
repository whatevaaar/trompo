# ADR 0014 · La embestida

Estado: aceptada (2026-12-30)

## Contexto

Ninguna habilidad era un ataque. El respingo solo servía si ya había contacto y, medido, no cambiaba nada: 52 % con él contra sin él. Una ronda entre expertos tenía 1.75 encuentros y acababa con 5.6 s en que nadie se tocaba. El dueño lo dijo así: «cuando mi trompo está cerca de otro me gustaría hacer algo para golpearlo aunque me costara estabilidad».

## Decisión

La embestida reemplaza al respingo.

- **Latigazo** sobre la mesa, a donde sea. El rumbo es el del dedo llevado al piso y la rapidez da la potencia. Ir despacio o detenerse antes de soltar es arrepentirse.
- **No busca al rival.** Fallar es posible.
- **Avisa y se avienta.** Al soltar el dedo el trompo ya se está ladeando, se planta y levanta tierra; sale 0.18 s después. El aviso es para que el otro pueda contestar.
- **Sin límite de usos: la estabilidad es la munición.** Se paga en inclinación y no en giro, así que ir ganando no la vuelve gratis. Cada instante sin tocar a nadie la sube. Dos fallas seguidas dejan al trompo a punto de arrastrar la panza.
- **El choque es de la física** (ADR 0006): la habilidad solo pone la velocidad de salida. Quien pega se frena y quien recibe sale volando porque pesan parecido.

Hay dos ayudas que no son física, las dos solo si hubo contacto: quien pega recupera un poco de inclinación y quien recibe se ladea según el impulso que calculó el choque. Un trompo rápido es un giroscopio: sin eso, el mejor golpe lo ladeaba menos que a quien lo daba.

Los números viven en `EMBESTIDA` (`src/partida/embestida.js`) y `LATIGO` (`src/entrada/gesto.js`).

**«A la mano»** era arrastrar sobre la mesa y chocaba con el latigazo. Ahora se arrastra desde su recuadro; regresarlo ahí es arrepentirse. Sus reglas y las de enderezar no cambian (ADR 0008).

Si se abre la pregunta de salida (ADR 0020), cualquier gesto a medias se olvida.

## Consecuencias

- Las piezas se volvieron a emparejar: aguantar inclinación vale más que antes y la punta de clavo y el cuerpo ancho se quedaban atrás.
- Falta la respuesta del otro lado del aviso. Es el siguiente paso.

- El control de habilidades se partió en dos: uno mide cuidar al trompo y otro embestir. Juntas, contra no hacer nada, valen cerca de 70 %, más que el 55–65 % que tenían antes sin ataque.
- Encadenar embestidas dura 3 s y pierde 85 % de las veces.


## Alternativas descartadas

- **Apuntar sola al más cercano:** se vuelve un botón que siempre conviene.
- **Límite de usos o tiempo de espera:** esconde el costo en un reloj; aquí se ve en el trompo.
- **Cobrar giro:** al que va ganando le sale barata.

## Verificación

`test/partida.test.js`, `test/gesto.test.js`, el recorrido `test/e2e/patio.js` y los controles `embestida/*` de `npm run balance`.
