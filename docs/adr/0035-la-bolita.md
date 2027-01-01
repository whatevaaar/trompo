# ADR 0035 · La bolita

Estado: aceptada (2027-01-01)

## Contexto

La física siempre aceptó varios trompos; la ronda, la partida y las manos suponían dos. El modo que sigue es «La bolita»: tú y dos vecinos, todos contra todos. Aquí están las reglas y las manos. La pantalla va aparte y el juego publicado todavía no lo ofrece.

## Decisión

### La ronda

- **De dos a cuatro**, afinada para tres (`rondaDe`, en `src/partida/ronda.js`). Lanzan por turno, repartidos en ángulos iguales; el 0 siempre desde la cámara. Abre uno y los demás siguen en orden (`turnos`).
- **Quien se detiene, se rompe o se cae queda fuera y la ronda sigue.** Gana el último que gira. Como en el duelo, detenerse solo cuenta cuando ya lanzaron todos; caerse y romperse, siempre.
- **Romper a alguien lo saca a él**, y nada más. No hay premio para quien lo rompió ni castigo para quien va ganando.
- **El que se detuvo o se rompió se retira a los 0.4 s** (`FUERA.retira`). Es lo que dura una embestida ya lanzada: quien iba sobre él todavía lo encuentra, y después nadie tropieza con una piedra. Le sobra para acostarse, que tarda 0.27. Mientras, ya no marca ni se marca. El que se cae no estorba: sigue hasta abajo.
- **Empates en el mismo paso:** primero salen los rotos, en el orden de los golpes; luego los caídos, primero el que va más abajo; al final los detenidos, primero el que gira menos. El que falte por salir gana, así que siempre hay uno. Iguales hasta el último decimal, sale el de número más bajo, como ya era con dos.
- **Queda el orden de llegada** (`fuera` y `llegada`).
- **La partida** sigue a dos rondas: con tres dura cuatro cuando mucho. Desgaste y repuestos, por lado.

### Quién es el otro

Solo lo contesta `src/partida/rival.js`: quiénes siguen (`otros`), a quién le juega cada quien (`rival`) y con quién chocó de veras (`tocado`). La embestida, el rebote y la picada le cuentan a quien tocaron, aunque no iban por él.

### Las manos

- **Escogen a quién atender** (`src/partida/atiende.js`) por cercanía. Les parece más cerca quien se tambalea, quien trae algo rajado, quien les avisa un ataque y quien se le antoja a su maña. Se quedan con él un segundo por lo menos y no cambian por poquito.
- **Contestan un aviso venga de quien venga,** si es a ellos a quienes les pasa más cerca.
- **No se alían contra nadie.** El número de lado no entra en la decisión; hay prueba de que la misma mesa, vista desde otro puesto, da lo mismo.
- **Con un tercero mirando se cuidan** (`CALMA`): embisten de cerca, casi nunca a quien anda entero y nunca a quien ya se está acabando solo, y pican más. Quien se deja llevar por el coraje, El Cuete y Chispa, se cuida menos.
- **Entre el segundo tiro y los que siguen pasan de 0.4 a 1 s** (`SEGUIDO`): el que abre ya va perdiendo giro.

Con dos lados nada de esto corre ni gasta azar.

## Consecuencias

El bloque `bolita` mide en el Patio con 1500 rondas entre expertos y 400 en lo demás. Las filas marcadas con * salen de la tabla, con 400, y las ternas, con 150: su error es de 2 y 4 puntos.

| | Meta | Hoy |
|---|---|---|
| Gana cada puesto, entre expertos | 28–39 % | 33.2–33.5 % |
| Gana quien abre, entre expertos | 28–39 % | 28.7 % |
| * Lo mismo, entre aprendices y entre novatos | 28–39 % | 29.8 y **24.0 %** |
| Experto contra dos novatos | 65–90 % | 72.8 % |
| * Novato contra dos expertos | 3–15 % | **24.8 %** |
| Lo que dura, mediana | 10–22 s | 13.1 s |
| Rondas de más de 40 s | ≤ 5 % | 0 % |
| Lo que sigue al salir el primero, mediana | 2–9 s | 3.4 s |
| Ataques que recibe cada lado | 25–42 % | 31–34 % |
| Quien cae lejos y huye siempre | < 30 % | 17.5 % |
| * Quien cae lejos, se defiende y nunca ataca | < 30 % | **43.0 %** |
| * Ningún vecino arriba de 50 %, en las 35 ternas de cada nivel | ≤ 50 % | **se pasa en 37 de 105** |

En la Carpintería sale parecido. En la Azotea el experto les gana a dos novatos 60 %, debajo de la meta: ahí fallar puede sacarlo.

**No atacar conviene, y no se arregla con las manos.** Dos trompos frente a frente y un tercero quieto a un lado, 250 veces por fila:

| | Gana quien ataca | El atacado | El que mira |
|---|---|---|---|
| Nadie hace nada | 22 % | 23 % | 56 % |
| Embestida a un distraído | 14 % | 2 % | 84 % |
| Embestida a quien se planta | 3 % | 25 % | 72 % |
| Embestida al aire | 2 % | 54 % | 45 % |

En un duelo esa misma embestida sube de 51 a 70 %. Con tres, la cuenta del golpe la cobra el que no estaba. De ahí salen dos de las metas que faltan: el novato no ataca, así que también mira. Se probaron manos más bravas, más tranquilas, más pendientes del cansado y más distraídas de reojo: esconderse ganó entre 39 y 57 %. Solo bajó a cerca de 30 % cuando casi nadie atacaba. Con la embestida casi gratis ganó 47 %.

**Las ternas que se pasan** son 30 con Chícharo, que se hizo para perder: con él la ronda es casi un duelo y uno de los otros dos tiene que pasar de la mitad. Sin él son 7 de 60, y la peor es de 54 %.

**El novato que abre** pierde porque entre novatos nadie pega: gana el que lanzó al último y trae más giro. En su duelo ya se ve (42 %).

### Lo que se propone

1. Que sacar a alguien valga algo en la partida, por ejemplo para desempatar o para abrir. Es lo único que le paga a quien pega, y no toca la física. No está medido.
2. Si no se quiere otra regla, aceptar que con tres se vale esperar y mover esas dos metas a propósito: hasta 50 % para quien se esconde y hasta 30 % para el novato.
3. Medir el tope de 50 % sin Chícharo, o darle en la bolita un nivel más.

## Alternativas descartadas

- **Que el detenido se quede de estorbo:** es lo de la calle, pero decide rondas sin que nadie lo haya querido.
- **Que las manos vayan contra el más entero:** se sentiría como alianza contra quien va bien.
- **Que pensaran siempre en el mismo orden:** el último ve antes los avisos. En la Carpintería, el tercer puesto ganaba 41 %. En `tools/juega.js`, con más de dos, se turnan.

## Verificación

`test/bolita.test.js`: los duelos contra cifras sacadas de antes (`test/duelos.json`), y con dos, tres y cuatro lados la eliminación, los empates, el retiro, el orden, la partida, a quién atiende una mano y las acciones a terceros. El bloque `bolita` de `npm run balance` cuida las metas que se cumplen, en el Patio. Las tablas: `node tools/bolita.js`, por lugar, y `node tools/bolita.js ternas`, por nivel.
