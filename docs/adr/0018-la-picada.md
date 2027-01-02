# ADR 0018 · La picada

Estado: aceptada (2026-12-30)

## Contexto

Un plantado (ADR 0017) aguanta todo lo que llega de lado. Le faltaba quien le ganara. Picar a otro es además el techo del juego de verdad: caerle encima con la punta.

## Decisión

- **Se arrastra desde su botón hasta donde va a caer,** una vez por ronda. Regresar el dedo al botón es arrepentirse.
- **El trompo salta y cae de punta ahí.** Avisa 0.3 s y vuela 0.42 s. La marca de dónde cae la ven los dos y se cierra conforme llega: da tiempo de quitarse.
- **La marca se lee también encima de un trompo,** que es a donde más se apunta. En el piso va pintada; lo que un trompo le tape se ve sobre él, con una sombra de puntos debajo.
- **Con la marca en el cuerpo del rival se le apunta a él,** al piso bajo su eje. El cuerpo tapa el piso de atrás: apuntar a lo que se ve caía 3 a 6.5 cm de más y, con el rival quieto, pegaba 53 % de las veces. En la orilla del cuerpo no corrige nada y del 60 % de su radio hacia adentro corrige todo, para que la marca no brinque. Depende de dónde está la marca y no del tiempo: enseña siempre dónde va a caer, y al soltar ahí se queda. No persigue. Tu propio trompo no cuenta.
- **El golpe es de la física:** es la caída. Encima hay una ayuda, solo si hubo contacto: ladea al otro según el impulso y le quita giro; el doble si estaba plantado, porque no pudo ceder. Las piezas se marcan con las reglas de siempre (ADR 0007).
- **Solo cuenta lo que pasa al caer,** en la segunda mitad del vuelo. Rozarse al despegar es un choque cualquiera: antes se daba por acertada ahí mismo y gastaba 7 % de las picadas entre expertos.
- **Si falla, pierde una quinta parte del giro** y se queda donde cayó. Con 10 % se midió que quien se quitaba perdía 62 % de las veces: su propio latigazo lo ladea y al otro fallar casi no le costaba.
- **No salva.** Nunca queda más derecho de lo que venía, y muy ladeado ya no puede saltar.
- **Es lo único con forma de botón durante la partida,** porque es lo único que se agarra. Va abajo a la derecha, donde llega el pulgar, y gastado se queda en puro contorno.

Los números viven en `PICADA` (`src/partida/picada.js`).

Reemplaza al ADR 0008 junto con el 0017. El ADR 0047 cambia lo que pasa al atinar y al fallar, y agrega cómo contestarla.

## Consecuencias

- Un trompo suelto se mueve más de 10 cm mientras llega la picada: atinarle pide adivinar a dónde va. A uno plantado, no.
- A un plantado lo acaba casi siempre. Es a propósito: plantarse tiene que dar miedo si el otro no ha gastado la suya.
- Las manos simuladas ya apuntaban al eje: el balance no pasa por esta puntería.
- Quien se quita al ver el aviso sigue librándola: cuando le cae, ya va a más de 20 cm.
- El botón va a la derecha también para quien juega con la zurda.

## Alternativas descartadas

- **Que persiga al rival:** sería un botón que siempre conviene.
- **Avisar más:** se probó con 0.85 s en total. El otro ya andaba en otra parte y casi ninguna atinaba.

## Verificación

`test/partida.test.js`, `test/punteria.test.js`, el recorrido `test/e2e/patio.js` y los controles `acciones/picar`, `acciones/huir` y `contras/*` de `npm run balance`.
