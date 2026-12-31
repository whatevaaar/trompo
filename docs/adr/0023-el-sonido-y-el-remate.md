# ADR 0023 · El zumbido informa, y la ronda remata con una caja de cerillos

Estado: aceptada (2026-12-31)

## Contexto

El juego era mudo y la ronda acababa con un letrero. Un trompo de verdad zumba, y ese zumbido dice cuánto le queda.

## Decisión

### El sonido

- **Solo escucha.** Recibe los sucesos y el estado de la ronda; nada regresa a la física, al azar de la partida ni al balance.
- **Todo se sintetiza,** sin archivos ni dependencias. Un sonido es una receta de capas (`src/efectos/recetas.js`) que se hornea a muestras, 2 ms por cuadro desde el primer toque; en la pelea solo se toca. El zumbido sí es continuo.
- **El zumbido es información:** baja de tono con el giro, y con la inclinación tiembla y sube y baja con cada cabeceo que se ve. El del rival va una quinta más agudo, con otro timbre y un poco a su lado. Se agacha cuando suena un golpe o un aviso.
- **Se piensa para la bocina de un teléfono,** que casi no reproduce por debajo de 200 Hz: ahí arriba van los armónicos y la resonancia de la madera.
- **Los avisos del rival son dos voces que no se parecen a nada más:** una matraca para la embestida y un chiflido que sube para la picada. Los tuyos son los mismos, más graves y bajitos.
- **Al final, un limitador** y una curva con techo: aunque suene todo a la vez, no satura.
- **El contexto de audio nace al soltar el primer toque** y cada toque lo vuelve a pedir si no corre: así regresa después de una llamada en Safari (`interrupted`). Se calla con la pestaña oculta, en la pausa y fuera de la ronda. Al soltar y no al apretar, porque abrirlo puede tardar y a medio gesto un toque se volvería «mantener».

### Silenciar

Una bocina en la **portada** y otra en la **pausa** («¿Te rajas?»). En la portada, porque es lo primero que se busca antes de jugar; en la pausa, porque es la única salida si te agarra sonando a media ronda. Durante la ronda no hay botón: ahí solo se queda lo que se arrastra (ADR 0019). Se guarda en el aparato, en `trompo.mudo`. Los hápticos siguen: también le sirven a quien juega callado.

### El remate

- **0.75 s de cámara lenta** sobre el que cae, 0.3 s de silencio y, con el zumbido del ganador ya solo, cae una caja de cerillos junto a tu trompo. Reemplaza al letrero.
- **La caja dice el resultado:** si ganaste, su cerillo prende; si perdiste, «Se te apagó», doblado y con humo. Con la partida ganada la caja es más grande y prenden los siete.
- **Es una cosa del lugar,** con su luz, su sombra y su contorno, y no un letrero de interfaz. El texto también está en `#aviso` para el lector de pantalla.
- **No estorba:** dura 0.7 s más que antes y un toque la adelanta. El último toque de la pelea no cuenta.
- **No decide nada.** La ronda ya acabó: `src/partida/final.js` solo mueve a los dos trompos y no toca marcador ni piezas.
- Con «reducir movimiento» la cámara no viaja y la caja aparece puesta.

## Consecuencias

- Los números viven en `ZUMBIDO` y `GOLPE` (`src/efectos/tonos.js`), `CONSOLA` (`src/efectos/mezcla.js`) y `FINAL` (`src/partida/final.js`).
- Que se mida bien no quiere decir que suene bien: el timbre se decide de oído, en teléfonos.
- El corte en 200 Hz es un escalón y una bocina de verdad baja poco a poco. El golpe fuerte, plantarse, la caída de la picada, el zumbido que se acaba y perder la ronda viven sobre todo entre 200 y 400 Hz: es lo primero que hay que oír en un teléfono.
- El interruptor de silencio del iPhone también calla al juego. Es lo que se espera.
- Si tu trompo acaba pegado al fondo, la caja cae a un lado y se ve más chica.

## Verificación

`test/sonido.test.js` (giro a tono, fuerza a golpe, qué suena con cada suceso), `test/final.test.js` y el recorrido `test/e2e/sonido.js`. `npm run sonido` renderiza cada sonido y tres rondas completas, deja los WAV en `artifacts/sonido/` y falla si algo satura, si no se oye arriba de 200 Hz, si el tono no baja o si un aviso no sobresale del zumbido.
