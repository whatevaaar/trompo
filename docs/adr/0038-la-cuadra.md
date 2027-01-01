# ADR 0038 · La cuadra: campaña, apuesta y partida rápida

Estado: aceptada (2027-01-01). Están las reglas y sus pruebas; **todavía no se juega**. Mientras no se conecte, en el juego sigue mandando lo de los ADR 0031, 0034 y 0036.

## Contexto

De a mentís, de a devis y la bolita se escogen desde el principio, sin orden ni final. Las piezas llegan al azar y la apuesta puede quitarte una para siempre. El dueño decidió una campaña fija que dé las piezas una por una, y aparte una partida rápida sin nada en juego.

## Decisión

### La campaña

- **«La cuadra» son nueve pasos fijos, en orden.** Son datos (`CAMPANAS`, en `src/piezas/campanas.js`): contra quién, dónde, a qué nivel y qué se gana. Otra campaña es otra entrada. Solo se juega el paso actual; perder lo repite; terminada, queda terminada.

| Paso | Contra | Dónde | Nivel | Se gana |
|---|---|---|---|---|
| 1 | Chícharo | Patio | novato | cuerpo ancho |
| 2 | Don Clavo | Carpintería | novato | punta chata |
| 3 | El Cuete | Cancha | novato | cuerpo alto |
| 4 | Paloma | Azotea | novato | cabeza domo |
| 5 | Don Clavo y Paloma | Carpintería | novato | pintura turquesa |
| 6 | Chispa | Cancha | novato | cabeza corona |
| 7 | Doña Aguja | Patio | novato | punta clavo |
| 8 | Chispa y La Seño | Cancha | novato | pintura rosa |
| 9 | La Seño | Patio | experto | su trompo completo |

- **Las juntas** son a puntos, como la bolita (ADR 0035).

### La apuesta

- **Solo en la campaña y contra un vecino.** Si traes puesta alguna ganada, pide una; la sabes antes de aceptar y su antojo no cambia (ADR 0034). Con puras de siempre no hay apuesta. Tú no le pides nada: el premio es el del paso.
- **Si pierdes, se la queda, pero no para siempre:** al vencerlo te regresa todas las que tenga, compuestas, junto con el premio. Rajarse es perder.
- **Nadie se atora:** donde falte una pieza entra una de siempre.

### El daño

- Dura entre rondas e intentos, también en las juntas. **Al vencer, todo lo que tienes queda compuesto,** hasta lo del cajón y lo de otros trompos.
- Las de siempre entran sanas a cada partida. Una rota no se puede poner.
- Entre rondas sigue la regla del ADR 0007: la que se rompe se juega con un repuesto de su modelo, y al final se cobra rota.
- **No hay taller.** Ganar repara, y no cuesta piezas.

### Estampas y revanchas

- **Cada vecino vencido en duelo deja su estampa.** Es dorada si había una ganada tuya en juego: la que pidió en esa partida, o una que ya tenía de un intento anterior. Una dorada nunca regresa a normal. Las juntas no dan.
- **Al terminar se abren las revanchas,** solo contra quien no ha dado la dorada, en cualquier orden, en el lugar y al nivel de su paso. Hacen falta: a Chícharo se llega sin nada que apostar.
- **No se entra sin una ganada en juego:** puesta, o la que él ya tiene. Con ésa se reintenta cuantas veces quieras, con puras de siempre si quieres, y no pide otra.
- **Ganarla** regresa lo que tenía ese vecino, compone todo lo que traes y dora su estampa. No repite el premio del paso. Lo que tienen los demás sigue con ellos.
- **Siete doradas dan un segundo trompo completo,** una sola vez. Si la última dorada llega en el paso 9, llegan los dos en la misma partida: `termina` los entrega en orden, primero el de la campaña.
- Los dos trompos se nombran por familia y modelo (ADR 0039), todavía provisionales: `merced/bascula` al terminar y `atomicos/canica-7` por las doradas. Las piezas del segundo también (clavo, ancho, corona).

### La partida rápida

- Uno o dos enemigos, dificultad y lugar, todo abierto desde el principio. Todos entran sanos, y nada se gana, se pierde ni se daña: la regla (`src/partida/rapida.js`) ni siquiera recibe lo guardado.
- **Dos enemigos en la Azotea todavía no se ofrece:** contesta `sin-pareja`, porque `PAREJAS` no tiene ahí. Abajo están la medida y la recomendación.

### La partida a medias

Como en el ADR 0034: se guarda al aceptar y al acabar cada ronda, y al volver se sigue de ahí. Mientras, no se cambian piezas, trompo ni pinta; el nombre y la mano sí. Cada partida se reconoce por su seña (`sena`), así que otra pestaña no puede cobrarla dos veces.

## Qué reemplaza, cuando se conecte

- Del ADR 0007: «Entre partidas», completo.
- Del ADR 0031: los regalos, el taller, el tope de 60 piezas y que una apuesta quite para siempre.
- Del ADR 0032: reparar y pagar.
- Del ADR 0034: escoger «De a devis» y pedirle una pieza al vecino. Siguen el antojo, guardar antes de enseñar y reanudar.
- Del ADR 0036: que la bolita espere a tu primera pieza. Pasa a ser la rápida de dos enemigos.

## Consecuencias

Partidas que gana la mano sin maña con lo último que ganó de cada lugar. Error de 8 puntos; en las juntas, de 10, y ahí lo parejo es 33 %.

| Paso | Mano novata | Mano aprendiz |
|---|---|---|
| 1 Chícharo | 95 % | 90 % |
| 2 Don Clavo | 73 % | 83 % |
| 3 El Cuete | 63 % | 63 % |
| 4 Paloma | 57 % | 53 % |
| 5 Don Clavo y Paloma | 58 % | 67 % |
| 6 Chispa | 73 % | 80 % |
| 7 Doña Aguja | 65 % | 88 % |
| 8 Chispa y La Seño | 33 % | 58 % |
| 9 La Seño | 13 % | 28 % |

- **La meta:** que para la mano novata baje poco a poco, que ningún duelo antes del final quede debajo de 20 % y que La Seño sea el más difícil. El más bajo de los otros duelos es Paloma, con 57 %.
- **No baja parejo:** Chispa y Doña Aguja salen más fáciles que Paloma. Un nivel más arriba caen de golpe: Chispa a 8 % y Doña Aguja a 23 %. Entre los dos niveles no hay otro.
- El Cuete va después de Don Clavo porque es más difícil.
- La Seño en aprendiz se deja ganar la mitad de las veces. En experto cierra la campaña: la mano experta le ganó 42 %.
- Las cifras son de manos simuladas y la física está cambiando: los niveles son provisionales.

### Dos enemigos en la Azotea

El ADR 0035 no la ofrece porque esconderse ganaba 38 % con 150 partidas. Con 300 y error de 3 puntos gana **32 % entre expertos y 19 % entre aprendices**; huir siempre, 7 %. En el Patio, esconderse da 26 %. Lo parejo es 33 %: ya no conviene.

**Recomendación: ofrecerla con Paloma y La Seño,** la pareja más repartida de las seis con Paloma. Gana la mano sin maña / Paloma / La Seño: 33 / 42 / 25 de novata, 21 / 25 / 54 de aprendiz y 25 / 38 / 38 entre expertos, con 24 partidas por cifra y error de 10 puntos: antes hay que repetirla con más. No se cambió `PAREJAS` porque la bolita de hoy la enseñaría en el menú. Basta agregarla ahí.

### Tres enemigos

En reglas y física **es viable**; no se implementó. En el Patio:

| | Cuatro en la mesa | Lo parejo |
|---|---|---|
| Gana cada puesto, entre expertos (200 partidas) | 22–28 % | 25 % |
| Se esconde | 22 % | 25 % |
| Huye siempre | 11 % | 25 % |
| Novato contra tres expertos | 1 % | |
| Experto contra tres novatos | 88 % | |
| Rondas, mediana y 95 %: expertos | 2 y 4 | |
| Rondas, mediana y 95 %: novatos | 6 y 9 | |
| Lo que cuesta simular un segundo, en computadora | 5 a 8 ms | con tres, 4 |

Lo que lo detiene no es la física. Entre novatos una partida dura dos minutos y medio, y **faltan colores**: de las cuatro tintas, oro y papel se confunden y nunca van juntos (ADR 0036), así que solo se distinguen tres trompos. También habría que medir con quiénes y cómo corre en un teléfono.

## Alternativas descartadas

- **Que en la revancha siempre hubiera que poner otra pieza:** con todas empeñadas, nadie podría seguir.
- **La última junta más arriba:** en aprendiz la mano novata gana 13 %, y en experto, 4 %.
- **Subir a aprendiz desde el paso 5:** Chispa era un muro para quien no ataca.

## Verificación

`test/campana.test.js`: la campaña completa, la apuesta, el daño, las revanchas, las doradas y cientos de caminos al azar que llevan aparte la cuenta de qué piezas debe haber y que desde cualquier punto todo se pueda completar. Los niveles se vuelven a medir con `node tools/campana.js`, en cerca de un minuto con la computadora libre; ocupada tarda mucho más. `todos` mide cada paso en los tres niveles, y `mesas` y `parejas`, lo que no se ofrece.
