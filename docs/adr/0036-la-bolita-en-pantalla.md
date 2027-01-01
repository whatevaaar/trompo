# ADR 0036 · La bolita en la pantalla

Estado: aceptada (2027-01-01). Desde el ADR 0041 es la partida rápida contra dos, y también las juntas de la campaña, que sí se guardan; se escoge poniendo otro rival. Lo que pasa en la mesa sigue igual.

## Contexto

Las reglas de «La bolita» y sus manos ya estaban (ADR 0035), pero nadie podía jugarla: la pantalla, el menú y el sonido suponían dos trompos. Con tres hay que saber cuál es el tuyo, quién sacó a quién y por qué alguien cobra o no, sin dejar de ver la pelea.

## Decisión

### Escogerla

- **Un tercer cartón en La reta,** junto a «De a mentís» y «De a devis». Sale con ellos, al ganar tu primera pieza: quien empieza aprende contra uno. Si el aparato no puede guardar, esa pieza nunca llega, así que se ofrece desde el principio.
- **Se ofrece donde hay parejas de vecinos** (`src/partida/parejas.js`), que se turnan. Un vecino puede salir en un lugar que no es el suyo. En la Azotea se ve apagado, «aquí solo de a dos»: ahí esconderse todavía paga (ADR 0035). Irse a un lugar así regresa a «De a mentís».
- **Siempre es de a mentís.** No lee apuestas, no da regalos y no escribe en la colección.

### Saber quién es quién

- **Tres colores base distintos,** también para quien confunde el rojo con el verde o el azul con el amarillo: siempre azul, rojo y uno claro. Oro y papel nunca van juntos (`contrarias`, en `src/piezas/pinta.js`).
- **El tuyo lleva una flechita** de papel con tu color, que flota encima. La misma está junto a tu nombre.
- **El marcador son cerillos:** tres por jugador, bajo su nombre en el color de su trompo, en un solo renglón. Tú a la izquierda; los vecinos a la derecha, del lado en que se paran. Del daño solo se dice el tuyo, y lo peor.

### Contar lo que pasa

- **Quien saca a alguien prende su cerillo en ese momento,** suena, y un aviso lo dice: «Chispa sacó a El Cuete». Nadie más habla mientras se lee. El punto de quedar girando prende cuando el último ya se cayó.
- **Lo que se hacen dos vecinos entre ellos** se ve y se oye, pero no vibra ni sale en el aviso.
- **La caja de cerillos prende solo si quedaste girando y cobraste.** Si alguien quedó girando sin cobrar, lo dice: «pero no sacó a nadie».
- **Ni un trompo, ni un montón, ni el bordo tapan lo que dice la caja.** Se prueba por todo el ruedo y se escoge donde, desde la cámara final, se lea completo y se vea tu trompo (`src/dibujo/hueco.js`). Desde que cae, los tres se quedan en su lugar: si no, rodaban enfrente. En el duelo cae donde siempre.
- **De 0 a 3 en una sola ronda es «¡Barrida!»:** sacaste a los dos y quedaste girando. Es la jugada perfecta. Si fue un vecino, el pie dice «Chispa barrió».
- **Los avisos llevan, para quien no ve los cerillos, cuántos van.** El marcador no se anuncia solo: cada cosa se oye una vez.

### Si te sacan

- **Se sigue viendo,** con la cámara en los que quedan y sin controles. «Toca para adelantar» corre lo que falta cuatro veces más rápido (`APURA`, en `src/pelea.js`): son los mismos pasos, así que acaba igual. Brincarlo escondería quién cobró.

### Lo demás

- **Los dos vecinos llegan juntos,** en una sola entrada de 2.4 s; la de uno dura 2.
- **La cámara suelta al que salió en 1.1 s:** de golpe, marea.
- **Los dos vecinos se turnan quién piensa primero,** como en las mediciones del ADR 0035.
- **El duelo usa el mismo código** con dos lados, y sus reglas, textos y tiempos no cambian.

## Consecuencias

- Con una barrida, la partida se acaba en una ronda.
- En 200 partidas simuladas por lugar, un trompo tapa alguna letra de la caja final en el 0.5 % en el Patio y la Carpintería, y en ninguna en la Cancha. Se mide con `node tools/caja.js`.
- El segundo retrato ocupa otra hoja de caras en la tarjeta de video. Se arma la primera vez que se juega y se queda.
- Una pestaña con una colección de una versión futura no la ofrece: no se sabe si ya ganó algo.

## Alternativas descartadas

- **Un «1 – 0 – 2»:** no dice de quién es cada número ni cuánto falta.
- **Un aro en el piso bajo el tuyo:** se confunde con las estacas de plantarse y con la diana.
- **Brincar al resultado cuando te sacan:** nadie entendería por qué ganó otro.

## Verificación

`test/terna.test.js`: las parejas, los colores con visión normal y tres daltonismos, los textos, los cerillos, que apurar no cambie el resultado, que no cobre ni guarde, el orden de los tiros, la cámara y que la caja se lea con los trompos donde caigan. El recorrido `test/e2e/bolita.js`: que no exista antes de la primera pieza, la Azotea, la reta pendiente, la presentación, un punto, que te saquen, el final ganado y perdido, otra vez, que entrar y salir no junte memoria y que la colección no cambie. `npm run sonido` mide tres raspando a la vez y dos rondas de tres.
