# ADR 0037 · El carácter de las piezas

Estado: aceptada (2027-01-01)

## Contexto

El dueño lo dijo jugando: más allá de lo visual, todas las piezas se sentían igual. La medición le dio la razón. De las nueve parejas de piezas del mismo lugar, en la pelea solo se distinguían dos: la punta chata de las otras. Los cuerpos y las cabezas, nada. La compuerta (ADR 0009) cuida que ninguna pieza gane de más, pero nadie cuidaba que fueran distintas.

## Decisión

### Qué es notarse

Se cambia una sola pieza sobre el trompo común (bola, panzón y plana) y se juegan rondas completas entre expertos, contra los 27 armados y con las mismas semillas. Dos piezas **se distinguen** si, jugando siete rondas con cada una (unas tres partidas), la medida las ordena bien 9 de cada 10 veces, y además difieren en una quinta parte. Lo que no llegó a pasar en esas siete rondas cuenta como volado. El corte es nuestro: falta ver si coincide con lo que siente una persona.

### Puntas y cuerpos

- **Un latigazo da el mismo empujón a todos:** la rapidez de la embestida se divide entre el peso (`ligereza`, en `src/partida/embestida.js`). El de 75 g, el trompo común, sale como antes. El ligero sale disparado y el pesado, lento. Es una regla de física, no un «ataque» (ADR 0006).
- **Los cuerpos se separan en peso:** alto de 39 g, panzón de 58 y ancho de 84; antes, 52, 58 y 62. El alto quedó apenas más alto y el ancho, más bajo.
- **Las puntas se separan en lo derecho:** el clavo es más largo y más fino, y la chata, un poco menos ancha, para que no dependa tanto del cuerpo que lleve.
- **La bola y el panzón no se tocaron.** El trompo común es la vara: todo lo que la compuerta mide con él sale idéntico, ronda por ronda.

| | Qué se siente | Cifra |
|---|---|---|
| Clavo | La que más se ladea y la que menos camina | 22 cm/s y 26° |
| Bola | En medio | 25 cm/s y 19° |
| Chata | La más derecha y la que más se pasea | 32 cm/s y 15° |
| Alto | Embiste más rápido y lo avientan más | 240 cm/s; lo empujan a 115 |
| Panzón | En medio | 181 y 94 |
| Ancho | Lo mueven menos y embiste más lento | 138 y 75 |

### La cabeza es de adorno

Se le probó un trabajo propio al caerle una picada: el domo la resbalaba (se ladeaba menos de la mitad, pero perdía el doble de giro), la plana la aguantaba (no perdía giro, se ladeaba igual) y la corona atoraba la punta (se ladeaba más, pero ladeaba también al otro). **En la jugada difieren hasta 99 %, y en la pelea no se nota:** a cada quien le cae una picada en una de cada cinco rondas. En siete rondas, casi una de cada cinco veces no te cae ninguna, y entonces ni la pieza más distinta se distingue más de 81 % de las veces. Se midió 80 %. Contra La Seño y Doña Aguja, que pican más, llega a 90 con la corona, pero el domo y la plana se quedan en 88. Además, un armado subió a 63 % y el domo bajó a 45 % en promedio.

Se probó con un catálogo intermedio, no con el final. Exagerar más no sirve, porque el límite es qué tan seguido pasa. Se quitó: las cabezas quedan con los números de siempre y el taller lo dice tal cual.

### Lo que dice el taller

`src/piezas/caracter.js` trae, como puro dato, una frase por pieza y tres medidas por lugar, con `medidasDe` para ponerlas de 0 a 1. Cada frase dice con qué medidas se comprueba.

## Consecuencias

Cuántas veces de cien se ordenan bien con siete rondas, y en qué parte difieren. 980 rondas por pieza, con error de 1 punto:

| Pareja | En qué se nota | Antes | Ahora |
|---|---|---|---|
| Clavo y bola | se ladea | 85 y 17 %, no | 97 y 27 % |
| Clavo y chata | se ladea | 98 y 35 % | 100 y 42 % |
| Bola y chata | cabecea | 99 y 48 % | 94 y 38 % |
| Panzón y alto | a qué rapidez embiste | 55 y 1 %, no | 99 y 25 % |
| Panzón y ancho | a qué rapidez embiste | 54 y 2 %, no | 98 y 24 % |
| Alto y ancho | a qué rapidez embiste | 59 y 3 %, no | 100 y 42 % |
| Las tres cabezas | en nada | no | no |

- **El cuerpo se nota sobre todo al embestir.** Que al alto lo avienten más es cierto en promedio, pero en siete rondas solo se ordena bien de 68 a 87 % de las veces.
- **Los 27 armados, en la compuerta:** de 44.3 a 57.9 % (2600 rondas cada uno, error de 1 punto); antes, de 47.2 a 54.9 %. El mejor es la chata con el cuerpo ancho. En la Carpintería, de 41 a 57 % (520 rondas, error de 2.2).
- **La Azotea castiga lo ligero,** y la compuerta no revisa ahí los armados. Con 520 rondas cada uno, antes iban de 40 a 61 %; ahora, de 30 a 67. Los peores son los de chata y alto; los mejores, los de bola y ancho. El golpe que al pesado lo mueve poco al ligero lo tira. **Se queda: es el carácter del lugar.** Se avisa antes de jugar (ADR 0041).
- **Las mañas pasan todas,** pero el triángulo cambió: Doña Aguja le gana a Don Clavo 60.5 % (antes 71.3) y Don Clavo a El Cuete, 65.7 (antes 58.5). **Quitarse de la picada de Doña Aguja ya casi no ayuda con piezas sanas:** 1.2 puntos con 1500 rondas (error de 1.7), cuando antes eran 5.9. Pasa el control, que pide que no estorbe, pero por nada; rajado sí sirve, 11.9.
- **Entre novatos** los armados van de 40 a 67 %; antes, de 30 a 66.
- Las cifras de los ADR 0029 y 0033 son de antes de este cambio; las vigentes están en `tools/balance-controles.json`.
- **En la bolita, entre tres novatos, El Cuete, Chispa y La Seño** jalan más flojito: ligeros y rápidos, sacaban a casi todos. Con eso la mano sin maña gana lo mismo que antes.

## Alternativas descartadas

- **Que la punta aguda marque más:** era otra regla y con las marcas no se distinguía nadie: hay una cada tres rondas.
- **Que todos embistan con la misma energía,** como con la cuerda (raíz del peso): pedía cuerpos del doble de peso uno de otro para notarse.
- **Un clavo que casi no gasta giro:** parejo entre expertos, pero entre novatos, que no se pegan, ganaba 73 %.
- **Pesar más la cabeza:** para notarse, un armado llegaba a 70 %.

## Verificación

El bloque `caracter` de `npm run balance` revisa las seis parejas de puntas y cuerpos, cada una con una medida fija, escogida de antemano (`SENAS`, en `tools/piezas.js`): falla si la pareja más parecida deja de distinguirse, o si una cifra del taller se aparta 10 % de lo medido. `campo/adorno` cuida que las cabezas sigan jugando igual. `test/caracter.test.js`: que las frases coincidan con sus cifras y el empujón parejo. Las tablas: `node tools/piezas.js`, y `node tools/piezas.js jugadas` para una jugada suelta.
