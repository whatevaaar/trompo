# ADR 0043 · El lado del giro se jala

Estado: aceptada (2027-01-02)

## Contexto

El trompo ya podía girar para los dos lados, con un botón del taller que cambiaba la cuerda de mano. El dueño no le veía diferencia, y con razón: se escogía antes de la pelea, no se veía en la mesa y nadie decía para qué servía. Pidió que importe, que se vea y que se escoja al jalar.

Importar ya importaba. Con dos trompos comunes, un buen jalón y una embestida (400 por cifra):

| El otro gira | Sale a | Se desvía | Quien embiste pierde |
|---|---|---|---|
| Igual que tú | 34 cm/s | 13° | 4 % de su giro |
| Al revés | 53 cm/s | 64° | casi nada |

En el mismo sentido las orillas se frenan una a la otra al tocarse y el golpe va derecho. En sentido contrario corren parejas y el otro sale más rápido, pero de lado.

## Decisión

- **Se gira para donde se jala.** A la izquierda, el frente del trompo va a la izquierda. De lado cuenta igual que para abajo, así que jalar en diagonal no cuesta fuerza ni giro.
- **Derecho es no decir** (menos de unos 12 grados): repite el último lado de ese trompo. Nadie tiene que aprenderlo para jugar.
- **Vale el lado en que se suelta,** que es el que se está viendo. Se puede cambiar de idea sin soltar.
- **Se ve antes:** el cordel se dobla hacia el dedo, dos flechas dan vuelta en la marca y el letrero dice qué va a pasar. Si el otro ya gira, lo dice contra él: «Mismo giro: pegas derecho» o «Giro contrario: sale de lado».
- **Se ve después:** cada trompo trae sus dos flechas en el piso, que se apagan conforme se cansa, y la tierra sale para donde gira. Las flechas van más lento que el trompo: a su paso real no se leerían. Plantado se quitan, porque mandan las estacas.
- **Quien tira después escoge sabiendo.** Por eso dos vecinos lo aprovechan (`contradice`, en `src/partida/manas.js`): Paloma gira al revés que tú en la Azotea, para sacarte; La Seño, cuando pesas más que ella, para moverte. Los demás giran siempre a la derecha, y eso también se puede aprender.
- **Se fue el botón del taller.** El lado se sigue guardando en `mano`, sin cambiar el guardado.

## Consecuencias

- No hay un lado bueno: entre manos iguales, girar igual o al revés no cambia quién gana más allá del error de la medida (en el Patio y en la Azotea).
- En la bolita el letrero solo dice izquierda o derecha: contra dos, uno puede girar igual y el otro al revés.
- Las rondas de La Seño de `test/duelos.json` se volvieron a escribir. Las de los demás no cambiaron.

## Verificación

`test/gesto.test.js`: los dos lados, derecho, de lado y cambiar de idea. `test/manas.test.js`: quién escoge y cuándo. `test/e2e/patio.js` jala a la derecha, se arrepiente y suelta a la izquierda. Si las flechas se entienden es a ojo.
