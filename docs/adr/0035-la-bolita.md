# ADR 0035 · La bolita

Estado: aceptada (2027-01-01)

## Contexto

La física siempre aceptó varios trompos; la ronda, la partida y las manos suponían dos. El modo que sigue es «La bolita»: tú y dos vecinos, todos contra todos. Aquí están las reglas y las manos. La pantalla va aparte y el juego publicado todavía no lo ofrece.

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
| Lo mismo, entre novatos | 2–4 y ≤ 6 | **5 y 7** |
| Ternas sin Chícharo, nadie arriba de 55 % | 60 de 60 | **54 de 60** |
| Ternas con Chícharo, nadie arriba de 65 % | 45 de 45 | **36 de 45** |
| El Cuete, promedio entre expertos sin Chícharo | ≥ 25 % | **21 %** |

Por lugar, con 150 partidas y error de 4 puntos:

| | Patio | Carpintería | Azotea |
|---|---|---|---|
| Gana cada puesto, entre expertos | 30–38 % | 31–35 % | 25–40 % |
| Gana quien abre: expertos, aprendices, novatos | 30, 33 y 35 % | 37, 25 y 27 % | 38, 32 y 25 % |
| Se esconde | 29 % | 29 % | 38 % |
| Huye siempre | 11 % | 11 % | 3 % |
| Novato contra dos expertos | 3 % | 4 % | 8 % |
| Experto contra dos novatos | 95 % | 94 % | 91 % |

- **En la Azotea esconderse todavía paga** (38 %): quien embiste y falla se va solo, y esa salida no es de nadie.
- **Las ternas que se pasan** son 15, diez en los niveles bajos. Chispa es la que más gira y los demás no le pegan: con Chícharo gana de 70 a 81 % de novata y 76 % de aprendiz. No sale de cuánto embiste: quitárselo casi no la mueve. Con 90 partidas por terna y error de 5 puntos, varias quedan en el límite; la peor sin Chícharo es Chispa con Doña Aguja y Paloma, aprendices, 63 %, y entre expertos La Seño con El Cuete y Paloma, 66 %.
- **Entre novatos la partida es larga** porque nadie saca a nadie: cada ronda da un punto. Con una persona enfrente eso cambia.

## Alternativas descartadas

- **A dos rondas, como el duelo:** esconderse sin atacar ganaba 43 %. Un golpe le sirve más al que mira: embestir a un distraído baja a quien ataca de 22 a 14 % de ganar la ronda y sube al tercero de 56 a 84 %. Ajustar las manos no lo arreglaba.
- **Pagar siempre el punto de quedar al último:** esconderse ganaba entre 36 y 42 %.
- **A cuatro puntos:** no baja al que se esconde, y la partida mediana pasa de 3 a 4 rondas.
- **Que el detenido se quede de estorbo:** es lo de la calle, pero decide rondas sin que nadie lo haya querido.
- **Que las manos vayan contra el más entero:** se sentiría como alianza contra quien va bien.
- **Que pensaran siempre en el mismo orden:** el último ve antes los avisos. En la Carpintería, el tercer puesto ganaba 41 %. En `tools/juega.js`, con más de dos, se turnan.

## Verificación

`test/bolita.test.js`: los duelos contra cifras sacadas de antes (`test/duelos.json`), y con dos, tres y cuatro lados la eliminación, los empates, el retiro, el orden, la partida, los puntos y quién saca a quién, a quién atiende una mano y las acciones a terceros. El bloque `bolita` de `npm run balance` cuida las metas en el Patio, con pocas partidas para que quepa en el CI. Las tablas: `node tools/bolita.js`, por lugar, y `node tools/bolita.js ternas`, por nivel.
