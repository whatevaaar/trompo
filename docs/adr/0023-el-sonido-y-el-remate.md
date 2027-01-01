# ADR 0023 · El trompo raspa la tierra, y la ronda remata con una caja de cerillos

Estado: aceptada (2026-12-31)

## Contexto

El juego era mudo y la ronda acababa con un letrero. A un trompo de verdad se le oye cuánto le queda.

El primer zumbido fue una nota sostenida con armónicos que bajaba con el giro. En el teléfono, el dueño oyó «un avión triste, no un trompo»: una nota que baja despacio es algo que se cae del cielo. La madera sobre la tierra casi no tiene nota.

## Decisión

### El sonido

- **Solo escucha.** Recibe los sucesos y el estado de la ronda; nada regresa a la física, al azar de la partida ni al balance.
- **Todo se sintetiza,** sin archivos ni dependencias. Un sonido es una receta de capas (`src/efectos/recetas.js`) que se hornea a muestras, 2 ms por cuadro desde que el menú está quieto; en la pelea solo se toca. El raspado se arma sobre la marcha.
- **«Tierra»: raspado y toques, sin ninguna nota sostenida.** El dueño la escogió de oído entre cuatro, sobre la misma ronda.
  - **El giro es ritmo:** granitos de ruido, cada vez menos por segundo, siempre disparejos. Su color no baja.
  - **Sano casi no se oye.** La atención llega cuando falla: ladeado *y* ya sin giro.
  - **La caída se anuncia:** el raspado se junta en rachas y aparecen toques de madera, cada vez más seguidos. El que pierde acaba como moneda en la mesa: se atropellan, rueda y calla.
  - **Tuyo y suyo** se distinguen por la punta (clavo, agudo y seco; bola, suave; chata, arrastrado), por el tamaño del cuerpo y por lado: el tuyo a la izquierda.
  - Se agacha cuando suena un golpe o un aviso, y no pasa por el limitador.
- **Se piensa para la bocina de un teléfono,** que casi no reproduce por debajo de 200 Hz: ahí arriba van los granos y los toques.
- **Los avisos del rival son dos voces que no se parecen a nada más:** una matraca para la embestida y un chiflido que sube para la picada. Los tuyos son los mismos, más graves y bajitos.
- **Al final, un limitador** y una curva con techo: aunque suene todo a la vez, no satura.
- **El contexto de audio se hace dormido, con el menú ya quieto, y despierta al soltar el primer toque** (hacerlo en el toque trababa la página; ADR 0025). Cada toque lo vuelve a pedir si no corre: así regresa después de una llamada en Safari (`interrupted`). Se calla con la pestaña oculta, en la pausa y fuera de la ronda. Al soltar y no al apretar, porque abrirlo puede tardar y a medio gesto un toque se volvería «mantener».

### Silenciar

Una bocina en el **menú** y otra en la **pausa** («¿Te rajas?»). En el menú, porque es lo primero que se busca antes de jugar; en la pausa, porque es la única salida si te agarra sonando a media ronda. Durante la ronda no hay botón: ahí solo se queda lo que se arrastra (ADR 0019). Se guarda en el aparato, en `trompo.mudo`. Los hápticos siguen: también le sirven a quien juega callado.

### El remate

- **0.75 s de cámara lenta** sobre el que cae, 0.3 s de silencio y, con el raspado del ganador ya solo, cae una caja de cerillos junto a tu trompo. Reemplaza al letrero.
- **La caja dice el resultado:** si ganaste, su cerillo prende; si perdiste, «Se te apagó», doblado y con humo. Con la partida ganada la caja es más grande y prenden los siete. Si una pieza cambió de manos, cae junto a ella (ADR 0034).
- **Es una cosa del lugar,** con su luz, su sombra y su contorno, y no un letrero de interfaz. El texto también está en `#aviso` para el lector de pantalla.
- **No estorba:** dura 0.7 s más que antes y un toque la adelanta. El último toque de la pelea no cuenta.
- **No decide nada.** La ronda ya acabó: `src/partida/final.js` solo mueve a los dos trompos y no toca marcador ni piezas.
- Con «reducir movimiento» la cámara no viaja y la caja aparece puesta.

### Lo que se descartó

- **La nota sostenida,** con todo y su vibrato: el avión.
- **«Ronroneo»:** raspado con una matraca suave de madera cada seis vueltas.
- **«Trompo chillador»:** raspado con soplidos de aire recién lanzado.
- **«Solo cuando importa»:** callado mientras va sano.
- **Un `AudioWorklet`:** quitaría 0.03 ms por cuadro a cambio de otro archivo y otra forma de fallar en Safari.

## Consecuencias

- Los números viven en `TIERRA`, `PUNTAS`, `TOQUES` y `MONEDA` (`src/efectos/tierra.js`), `GOLPE` (`src/efectos/tonos.js`), `CONSOLA` (`src/efectos/mezcla.js`) y `FINAL` (`src/partida/final.js`).
- Que se mida bien no quiere decir que suene bien: el timbre se decide de oído, en teléfonos.
- El corte en 200 Hz es un escalón y una bocina de verdad baja poco a poco. El golpe fuerte, plantarse, la caída de la picada y perder la ronda viven sobre todo entre 200 y 400 Hz: es lo primero que hay que oír en un teléfono.
- El interruptor de silencio del iPhone también calla al juego. Es lo que se espera.
- Si tu trompo acaba pegado al fondo, la caja cae a un lado y se ve más chica.

- Se oye hasta 80 ms después de lo que pasa: se arma en pedazos de 50 ms. Un golpe no espera.

## Verificación

`test/tierra.test.js` (giro y ladeo a granos y toques), `test/sonido.test.js` (fuerza a golpe, qué suena con cada suceso), `test/final.test.js` y el recorrido `test/e2e/sonido.js`. `npm run sonido` renderiza cada sonido y tres rondas completas, deja los WAV en `artifacts/sonido/` y falla si algo satura, si no se oye arriba de 200 Hz, si el raspado tiene una nota que sobresalga 15 dB de sus vecinos (el ruido blanco da 6; el avión daba 53) o si un aviso no sobresale.
