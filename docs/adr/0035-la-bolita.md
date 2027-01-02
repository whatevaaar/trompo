# ADR 0035 · La bolita

Estado: aceptada (2027-01-01)

## Contexto

La física siempre aceptó varios trompos; la ronda, la partida y las manos suponían dos. El modo que sigue es «La bolita»: tú y dos vecinos, todos contra todos. Aquí están las reglas y las manos. La pantalla está en el ADR 0036.

## Decisión

### La ronda

- **De dos a cuatro**, afinada para tres (`rondaDe`, en `src/partida/ronda.js`). Lanzan por turno, repartidos en ángulos iguales; el 0 siempre desde la cámara. Abre uno y los demás siguen en orden (`turnos`).
- **Quien se detiene, se rompe o se cae queda fuera y la ronda sigue.** Gana el último que gira. Como en el duelo, detenerse solo cuenta cuando ya lanzaron todos; caerse y romperse, siempre.
- **Romper a alguien lo saca a él.** No hay castigo para quien va ganando.
- **El que se detuvo o se rompió se retira a los 0.4 s** (`FUERA.retira`). Es lo que dura una embestida ya lanzada: quien iba sobre él todavía lo encuentra, y después nadie tropieza con una piedra. Le sobra para acostarse, que tarda 0.27. Mientras, ya no marca ni se marca. El que se cae no estorba: sigue hasta abajo.
- **Empates en el mismo paso:** primero salen los rotos, en el orden de los golpes; luego los caídos, primero el que va más abajo; al final los detenidos, primero el que gira menos. El que falte por salir gana, así que siempre hay uno. Iguales hasta el último decimal, sale el de número más bajo, como ya era con dos.
- **Queda el orden de llegada** (`fuera` y `llegada`).
- **Abre la siguiente quien quedó girando.** Desgaste y repuestos, por lado.

### Los puntos

Con tres o más la partida es a puntos (`src/partida/puntos.js`); el duelo sigue a dos rondas.

- **Sacar a alguien vale un punto. Quedar girando al último vale otro,** si sacaste a alguien en esa ronda o si nadie sacó a nadie. Ver cómo se pelean los demás no paga.
- **Gana el primero que llega a tres.** Se anotan en el orden en que pasan: primero el de sacar y luego el de quedar. Si alguien llega a media ronda, ahí se acaba.
- **¿Quién lo sacó?** El último que le pegó fuerte en los 4 s antes de salir: una embestida o una picada que acertó, un rebote contra quien estaba plantado, o un choque de más de 3000 g·cm/s. Si se rompió, quien dio ese golpe. Siempre uno solo, aunque ya haya salido él. Si nadie le pegó, nadie cobra.
- **Un choque no cuenta** contra quien se aventó a darlo ni contra quien lo aguantó plantado. De los choques sueltos, 82 de cada 100 son más leves que el umbral: roces. Plantarse justo después del golpe también lo borra.

### Quién es el otro

Solo lo contesta `src/partida/rival.js`: quiénes siguen (`otros`), a quién le juega cada quien (`rival`) y con quién chocó de veras (`tocado`). La embestida, el rebote y la picada le cuentan a quien tocaron, aunque no iban por él.

### Con quiénes y dónde

- **Las parejas son un dato** (`PAREJAS`, en `src/partida/parejas.js`): por lugar y por la clave de la maña. Hay una en el Patio, dos en la Carpintería, tres en la Cancha y una en la Azotea. La de la Azotea llegó después (ADR 0038): al principio esconderse ahí ganaba 38 %.

### Las manos

- **Escogen a quién atender** (`src/partida/atiende.js`) por cercanía. Les parece más cerca quien se tambalea, quien trae algo rajado, quien les avisa un ataque y quien se le antoja a su maña. Se quedan con él un segundo por lo menos y no cambian por poquito.
- **Contestan un aviso venga de quien venga,** si es a ellos a quienes les pasa más cerca.
- **No se alían contra nadie.** El número de lado no entra en la decisión; hay prueba de que la misma mesa, vista desde otro puesto, da lo mismo.
- **Con un tercero mirando se cuidan** (`CALMA`): solo embisten de cerca, casi nunca empujan al vacío, y El Cuete y Chispa, que embisten de sobra, la mitad. Quien se planta a esperar lo hace desde más cerca. Con dos en la mesa pelean como en un duelo.
- **Entre el segundo tiro y los que siguen pasan de 0.4 a 1 s** (`SEGUIDO`): el que abre ya va perdiendo giro.

Con dos lados nada de esto corre ni gasta azar.

## Consecuencias

Con partidas completas. Las marcadas con † llevan 900 partidas y error de 1.5 puntos; las demás, de 100 a 420 y de 2 a 5 puntos.

| | Meta | Patio |
|---|---|---|
| Gana cada puesto, entre expertos | 28–39 % | 32–36 % |
| Gana quien abre la primera: expertos, aprendices, novatos | 28–39 % | 31, 33 y 33 % |
| † Cae lejos, se defiende y nunca ataca | < 30 % | 29 % |
| Huye siempre | < 20 % | 9 % |
| Novato contra dos expertos | 2–15 % | 3 % |
| † Experto contra dos novatos | 75–95 % | 93 % |
| Salidas que alguien cobra, entre expertos | 50–80 % | 61 % |
| Rondas por partida, entre expertos: mediana y 95 % | 2–4 y ≤ 6 | 3 y 5 |
| Lo mismo, entre novatos | ≤ 5 y ≤ 7 | 5 y 7 |

Por lugar, con 150 partidas y error de 4 puntos:

| | Patio | Carpintería | Azotea |
|---|---|---|---|
| Gana cada puesto, entre expertos | 30–38 % | 31–35 % | 25–40 % |
| Gana quien abre: expertos, aprendices, novatos | 30, 33 y 35 % | 37, 25 y 27 % | 38, 32 y 25 % |
| Se esconde | 29 % | 29 % | 38 % |
| Huye siempre | 11 % | 11 % | 3 % |
| Novato contra dos expertos | 3 % | 4 % | 8 % |
| Experto contra dos novatos | 95 % | 94 % | 91 % |

En la Carpintería y la Azotea quien abre queda en 25 % en algún nivel, debajo de la meta del Patio: con ese error puede ser azar.

### Las parejas

La mano sin maña, con el trompo de entrada, contra dos vecinos de su nivel: gana ella / el primero / el segundo. 150 partidas por cifra, error de 4 puntos.

| Lugar | Pareja | Novato | Aprendiz | Experto |
|---|---|---|---|---|
| Patio | Chícharo y La Seño | 42 / 2 / 56 | 37 / 4 / 59 | 45 / 1 / 53 |
| Carpintería | Don Clavo y La Seño | 29 / 37 / 33 | 26 / 25 / 49 † | 35 / 20 / 45 |
| Carpintería | Don Clavo y Paloma | 22 / 41 / 37 † | 37 / 29 / 34 | 38 / 31 / 31 |
| Cancha | Chispa y La Seño | 25 / 47 / 28 | 23 / 33 / 43 | 25 / 24 / 51 |
| Cancha | Doña Aguja y La Seño | 23 / 38 / 39 | 30 / 21 / 49 | 34 / 26 / 40 |
| Cancha | El Cuete y Paloma | 25 / 43 / 31 | 28 / 47 / 25 | 47 / 25 / 29 |
| Azotea | Paloma y La Seño ‡ | 25 / 45 / 31 | 26 / 32 / 42 | 43 / 27 / 30 |

‡ Del 2 de enero de 2027, con 400 partidas, y 600 entre expertos (ADR 0038).

† Con 750 partidas. Con 150, La Seño salía en 56 % en la primera.

**Las que se pidieron y no salieron**, con el código de antes de ajustar a Chispa: Chícharo y Doña Aguja (ella 71 % de novata; la mano 55 % entre expertos), Don Clavo y Doña Aguja (la mano 16 % de novata), Don Clavo y Chícharo (él 70 %), Chispa y El Cuete (la mano 13 % de novata y 19 % de aprendiz), El Cuete y La Seño (16 % de novata). Para sustituirlas se midieron las 21 posibles.

**Chispa fallaba con las seis en novato:** es la que más gira, los demás no le pegan y se quedaba al último. Con tres jala menos con madre de novata y de aprendiz, y de novata también embiste menos (`bolita`, en `src/partida/manas.js`). Su duelo no cambia.

### Las metas que cambiaron

No siempre se cumplió todo. Así quedó lo que se movió, y por qué:

| Meta de antes | Cifra | Ahora | Por qué |
|---|---|---|---|
| A dos rondas, esconderse gana menos de 30 % | 43 % | A puntos, menos de 30 %: 29 % | Cambió la regla, no la meta |
| A dos rondas, el novato les gana a dos expertos 3–15 % | 25 % | A puntos, 2–15 %: 3 % | Con los puntos mirar ya no alcanza |
| Nadie arriba de 50 % en las 35 ternas de vecinos, por nivel (a dos rondas) | 37 de 105 se pasaban | Las parejas del juego contra una mano sin maña: ella 20–50 %, nadie arriba de 55 %, o de 60 % con Chícharo | Tres vecinos entre sí nunca se juegan. A puntos, con tope de 55 % y de 65 % con Chícharo, se pasaban 15 de 105 |
| Entre novatos, mediana de 2 a 4 rondas y 95 % en 6 | 5 y 7 | Hasta 5 y 7 | Nadie saca a nadie: cada ronda da un punto. Con una persona que ataca debería durar menos; no está medido |
| El Cuete, 25 % en promedio entre expertos | 21 % | Sin meta | Es su maña. Se queda como dato |
| La bolita en la Azotea | Esconderse, 38 % | Se ofrece desde el ADR 0038 | Medido con más partidas y contra su pareja, esconderse ya no conviene |

## Alternativas descartadas

- **A dos rondas, como el duelo:** esconderse sin atacar ganaba 43 %. Un golpe le sirve más al que mira: embestir a un distraído baja a quien ataca de 22 a 14 % de ganar la ronda y sube al tercero de 56 a 84 %. Ajustar las manos no lo arreglaba.
- **Pagar siempre el punto de quedar al último:** esconderse ganaba entre 36 y 42 %.
- **A cuatro puntos:** no baja al que se esconde, y la partida mediana pasa de 3 a 4 rondas.
- **Que el detenido se quede de estorbo:** es lo de la calle, pero decide rondas sin que nadie lo haya querido.
- **Que las manos vayan contra el más entero:** se sentiría como alianza contra quien va bien.
- **Que pensaran siempre en el mismo orden:** el último ve antes los avisos. En la Carpintería, el tercer puesto ganaba 41 %. En `tools/juega.js`, con más de dos, se turnan.

## Verificación

`test/bolita.test.js`: los duelos contra cifras sacadas de antes (`test/duelos.json`), y con dos, tres y cuatro lados la eliminación, los empates, el retiro, el orden, la partida, los puntos y quién saca a quién, a quién atiende una mano y las acciones a terceros. El bloque `bolita` de `npm run balance` cuida las metas en el Patio, con pocas partidas para que quepa en el CI. Las tablas: `node tools/bolita.js`, por lugar, `node tools/bolita.js parejas`, las del juego, y `node tools/bolita.js ternas`, los vecinos entre sí, que ya no es meta.
