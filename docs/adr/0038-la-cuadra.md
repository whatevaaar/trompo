# ADR 0038 · La cuadra: campaña, apuesta y partida rápida

Estado: aceptada (2027-01-01). Se juega con las pantallas del ADR 0041. El ADR 0048 reemplaza la apuesta, las prendas y las estampas doradas.

## Contexto

De a mentís, de a devis y la bolita se escogen desde el principio, sin orden ni final. Las piezas llegan al azar y la apuesta puede quitarte una para siempre. El dueño decidió una campaña fija que dé las piezas una por una, y aparte una partida rápida sin nada en juego.

## Decisión

### La campaña

- **«La cuadra» son nueve pasos fijos, en orden.** Son datos (`CAMPANAS`, en `src/piezas/campanas.js`): contra quién, dónde, a qué nivel y qué se gana. Otra campaña es otra entrada. Solo se juega el paso actual; perder lo repite; terminada, queda terminada.

| Paso | Contra | Dónde | Nivel | Se gana |
|---|---|---|---|---|
| 1 | Chícharo | Patio | novato | cuerpo ancho |
| 2 | Don Clavo | Carpintería | novato | punta chata |
| 3 | El Cuete | Cancha | novato, más flojito | cuerpo alto |
| 4 | Paloma | Azotea | novato | cabeza domo |
| 5 | Don Clavo y Paloma | Carpintería | novato, mucho más flojito | pintura turquesa |
| 6 | Doña Aguja | Patio | novato, más fuerte | punta clavo |
| 7 | Chispa | Cancha | novato, embiste más | cabeza corona |
| 8 | Chispa y La Seño | Cancha | novato, mucho más flojito | pintura rosa |
| 9 | La Seño | Patio | aprendiz, más fuerte | su trompo completo |

- **Entre un nivel y otro había un brinco.** Un paso puede traer `mano`: los pocos campos que le cambia a la mano del vecino, casi siempre qué tan fuerte jala. Va encima de su maña y solo ahí; la partida rápida, las mañas y la compuerta no se enteran.
- **Doña Aguja va antes que Chispa** para no dar tres adornos seguidos: domo, pintura y corona.

- **Las juntas** son a puntos, como la bolita (ADR 0035).

### La apuesta

- **Solo en la campaña y contra un vecino.** Si traes puesta una punta o un cuerpo que hayas ganado, pide uno; lo sabes antes de aceptar y su antojo no cambia (ADR 0034). **La cabeza no se pide:** es de adorno (ADR 0037), y arriesgarla daría las doradas sin riesgo. Sin nada de eso puesto no hay apuesta. Tú no le pides nada: el premio es el del paso.
- **Si pierdes, se la queda, pero no para siempre:** al vencerlo te regresa todas las que tenga, compuestas, junto con el premio. Rajarse es perder.
- **Nadie se atora:** donde falte una pieza entra una de siempre.

### El daño

- Dura entre rondas e intentos, también en las juntas. **Al vencer, todo lo que tienes queda compuesto,** hasta lo del cajón y lo de otros trompos.
- Las de siempre entran sanas a cada partida. Una rota no se puede poner.
- Entre rondas sigue la regla del ADR 0007: la que se rompe se juega con un repuesto de su modelo, y al final se cobra rota.
- **No hay taller.** Ganar repara, y no cuesta piezas.

### Estampas y revanchas

- **Cada vecino vencido en duelo deja su estampa.** Es dorada si había una punta o un cuerpo ganado tuyo en juego: la que pidió en esa partida, o una que ya tenía de un intento anterior. Una dorada nunca regresa a normal. Las juntas no dan.
- **Al terminar se abren las revanchas,** solo contra quien no ha dado la dorada, en cualquier orden, en el lugar y al nivel de su paso. Hacen falta: a Chícharo se llega sin nada que apostar.
- **No se entra sin algo en juego:** una punta o un cuerpo ganado, puesto, o la pieza que él ya tiene. Se ganan seis y son siete vecinos: si los seis se los quedaron, el séptimo espera, pero a los otros se les juega por la que ya tienen y al primero que venzas te la regresa. Con ésa se reintenta cuantas veces quieras, con puras de siempre si quieres, y no pide otra.
- **Ganarla** regresa lo que tenía ese vecino, compone todo lo que traes y dora su estampa. No repite el premio del paso. Lo que tienen los demás sigue con ellos.
- **Siete doradas dan un segundo trompo completo,** una sola vez. Si la última dorada llega en el paso 9, llegan los dos en la misma partida: `termina` los entrega en orden, primero el de la campaña.
- Los dos trompos se nombran por familia y modelo (ADR 0039), todavía provisionales: `merced/bascula` al terminar y `atomicos/canica-7` por las doradas. Las piezas del segundo también (clavo, ancho, corona).

### La partida rápida

- Uno o dos enemigos, dificultad y lugar, todo abierto desde el principio. Todos entran sanos, y nada se gana, se pierde ni se daña: la regla (`src/partida/rapida.js`) ni siquiera recibe lo guardado.
- **Dos enemigos se ofrece en los cuatro lugares.** En la Azotea, Paloma y La Seño: abajo está la medida. Un lugar sin nadie en `PAREJAS` contesta `sin-pareja`.

### La partida a medias

Como en el ADR 0034: se guarda al aceptar y al acabar cada ronda, y al volver se sigue de ahí. Mientras, no se cambian piezas, trompo ni pinta; el nombre y la mano sí. Cada partida se reconoce por su seña (`sena`), así que otra pestaña no puede cobrarla dos veces.

## Qué reemplaza

- Del ADR 0007: «Entre partidas», completo.
- Del ADR 0031: los regalos, el taller, el tope de 60 piezas y que una apuesta quite para siempre.
- Del ADR 0032: reparar y pagar.
- Del ADR 0034: escoger «De a devis» y pedirle una pieza al vecino. Siguen el antojo, guardar antes de enseñar y reanudar.
- Del ADR 0036: que la bolita espere a tu primera pieza. Pasa a ser la rápida de dos enemigos.

## Consecuencias

Partidas que gana la mano sin maña con lo último que ganó de cada lugar. 320 por cifra, error de 3 puntos; en las juntas, 192 y error de 4, y ahí lo parejo es 33 %. «Antes» es con la física y los niveles de antes, con error de 8 y 10.

| Paso | Novata, antes | Novata | Aprendiz |
|---|---|---|---|
| 1 Chícharo | 95 % | 98 % | 93 % |
| 2 Don Clavo | 73 % | 79 % | 70 % |
| 3 El Cuete | 63 % | 71 % | 86 % |
| 4 Paloma, con el cuerpo alto | 57 % | 65 % | 37 % |
| 4 Paloma, con el ancho | | 74 % | |
| 5 Don Clavo y Paloma | 58 % | 61 % | 79 % |
| 6 Doña Aguja | 65 % | 62 % | 78 % |
| 7 Chispa | 73 % | 58 % | 75 % |
| 8 Chispa y La Seño | 33 % | 53 % | 81 % |
| 9 La Seño | 13 % | 35 % | 39 % |

- **La meta:** para la mano novata, el primero casi regalado, los de en medio de 55 a 75 %, y La Seño la más difícil, de 30 a 40 %. **El 8 queda en 53 %,** apenas debajo.
- **El brinco que queda es al final:** de 53 a 35 %.
- **Hacer caso al aviso de la Azotea sirve:** cambiar el alto por el ancho sube de 65 a 74 %. Al aprendiz le va peor ahí que al novato: embiste, y con lo ligero se va él.
- Las cifras son de manos simuladas. Una persona aprende de un intento a otro; ellas no.

### La partida rápida, contra uno

Partidas que gana con el trompo de siempre, en promedio de quienes viven ahí. Error de 4 puntos.

| | Tranquilos | Picados | Bravos |
|---|---|---|---|
| Patio: novata / aprendiz | 80 / 84 % | 57 / 74 % | 43 / 58 % |
| Carpintería | 97 / 84 % | 76 / 69 % | 31 / 34 % |
| Cancha | 61 / 70 % | 23 / 44 % | 10 / 22 % |
| Azotea | 73 / 77 % | 44 / 54 % | 32 / 38 % |
| Azotea, cuerpo alto | 76 / 56 % | 44 / 46 % | 20 / 23 % |
| Azotea, cuerpo ancho | 70 / 74 % | 41 / 54 % | 44 / 41 % |

Las tres dificultades se separan en todos lados. La Cancha es la más brava y el Patio el más tranquilo, porque ahí vive Chícharo. En la Azotea el peso se nota contra los bravos.

### Dos enemigos en la Azotea

El ADR 0035 no la ofrecía porque esconderse ganaba 38 % con 150 partidas. Con 300 y error de 3 puntos gana **32 % entre expertos y 19 % entre aprendices**; huir siempre, 7 %. En el Patio, esconderse da 26 %. Lo parejo es 33 %: ya no conviene.

**Se ofrece con Paloma y La Seño** desde el 2 de enero de 2027. Con 24 partidas por cifra parecía la más repartida de las seis con Paloma; se repitió con más antes de agregarla, y cumple las metas del ADR 0035: la mano sin maña gana de 20 a 50 % y nadie pasa de 55 %.

| Nivel | La mano sin maña | Paloma | La Seño | Partidas y error |
|---|---|---|---|---|
| Novato | 25 % | 45 % | 31 % | 400, 2.5 puntos |
| Aprendiz | 26 % | 32 % | 42 % | 400, 2.5 puntos |
| Experto | 43 % | 27 % | 30 % | 600, 2 puntos |

**Contra ellas esconderse da lo mismo que pelear:** 25, 26 y 42 % (200 partidas de novato y de aprendiz, error de 3.5; 600 de experto). Huir siempre, de 5 a 11 %.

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

`test/campana.test.js`: la campaña completa, la apuesta, el daño, las revanchas, las doradas y cientos de caminos al azar que llevan aparte la cuenta de qué piezas debe haber y que desde cualquier punto todo se pueda completar. Los niveles se vuelven a medir con `node tools/campana.js`, y la rápida, con `rapida`, en cerca de un minuto con la computadora libre; ocupada tarda mucho más. `todos` mide cada paso en los tres niveles, y `mesas` y `parejas`, la mesa de cuatro y la Azotea de a tres.
