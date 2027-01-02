# ADR 0029 · Las mañas de los vecinos

Estado: aceptada (2026-12-31)

## Contexto

Los siete vecinos tenían cara y gestos (ADR 0027), pero detrás jugaba la misma mano con un trompo al azar. El dueño quiere que se reconozcan por cómo juegan aunque les taparas el nombre, y que a cada uno se le gane de una forma que se pueda aprender.

## Decisión

- **Una maña es un estilo sobre la mano del nivel.** El nivel que se escoge en el menú dice qué tan bien juega: tino, pulso, reacción y qué tanto le falla la orilla. La maña dice a qué juega. El menú no cambia.
- **Es puro dato** (`src/partida/manas.js`): un armado fijo y los campos de la mano que pone. Lo que esos campos hacen está en `src/partida/estilo.js`. La ficha del vecino solo trae la clave.
- **El nivel novato es la bienvenida:** nadie le gana a la mano novata más de 55 % de las rondas; La Seño, hasta 60 %. Una maña puede traer datos solo para ese nivel (`novato`). Hoy los trae Chispa, que le ganaba 67 %: no siempre jala con madre, trae menos prisa mientras le sobra giro y se avienta ya ladeada. Embestir menos no la suavizaba; cansarse sola, sí.
- **Nadie hace trampa.** Mismas piezas, acciones, costos y avisos que tú. Ninguna maña toca el tino ni la reacción, y nadie contesta un aviso antes que la mano experta.
- **Sin maña, la mano es la de siempre**, ronda por ronda: la compuerta del ADR 0009 no se movió.
- **El color sigue como estaba:** la pinta del rival nunca repite tu base ni tu nombre. El armado sí puede ser igual al tuyo.

| Vecino | Trompo | A qué juega | Cómo se le gana |
|---|---|---|---|
| Chícharo | bola, ancho, corona | Jala flojito y casi no hace nada | Con lo que sea |
| El Cuete | bola, alto, domo | Embiste sin parar. Ver a alguien plantado le da coraje, y lo embiste aunque se esté cayendo | Plantándote |
| Don Clavo | chata, ancho, plana | Se planta cuando te acercas. No se quita de la picada | Con la picada |
| Chispa | clavo, alto, corona | Siempre con madre. Mientras le sobra giro embiste mucho más | Aguantando plantado |
| Doña Aguja | clavo, panzón, plana | Guarda la picada para el plantado y el rajado, y calcula cuánto se va a resbalar | Moviéndote al ver el aviso |
| Paloma | bola, panzón, domo | Embiste hacia la orilla y casi nunca hacia adentro. En la Azotea gira al revés que tú (ADR 0043) | Quedándote en el centro |
| La Seño | bola, alto, plana | De todo, y nota casi todos los avisos. Escoge su giro según cuánto pesas (ADR 0043) | Sin contra designada: es la jefa |

Nadie cambió de maña: las entradas de las fichas ya las anunciaban. Don Clavo planta, Chispa corre, Doña Aguja mide y Paloma se asoma.

## Consecuencias

Mano y maña expertas, 1500 rondas por cifra, con error de 1.3 puntos en lo que gana y de 1.7 en la diferencia. Paloma se mide en la Azotea y los demás con bordo. «Su contra» es la mano experta que además sabe cómo ganarle (`CONTRAS`, en `tools/manas.js`).

| Vecino | Gana | Le gana una mano experta | Le gana su contra | Diferencia | En qué se le nota | Mano experta |
|---|---|---|---|---|---|---|
| Chícharo | 5.4 % | 94.6 % | | | 100 % de jalones cortos | 0 % |
| El Cuete | 37.3 % | 62.7 % | 72.5 % | +9.8 | 2.7 embestidas cada 10 s | 1.0 |
| Don Clavo | 42.5 % | 57.5 % | 76.7 % | +19.2 | 16 % del tiempo plantado | 1.5 % |
| Chispa | 47.0 % | 53.0 % | 71.4 % | +18.4 | 99 % de jalones con madre | 28 % |
| Doña Aguja | 48.7 % | 51.3 % | 57.2 % | +5.9 | 62 % de sus picadas, al plantado o rajado | 7 % |
| Paloma | 41.1 % | 58.9 % | 69.8 % | +10.9 | 98 % de sus embestidas, hacia la orilla | 92 % |
| La Seño | 56.4 % | 43.6 % | | | 33 % de las rondas hace las tres cosas | 18 % |

- **La contra de Doña Aguja no llega a la meta de 8 puntos con piezas sanas.** Su maña casi no tiene ocasión: la mano experta se planta poco. Con una pieza rajada, que es cuando ya no se la guarda, la diferencia es de 10.5. Se dejó así: si la suelta más seguido, deja de guardarla, y es en lo que se le reconoce.
- **A Paloma se le nota menos en el rumbo que en la cantidad:** en la Azotea, casi todas las embestidas de cualquiera van para afuera. Ella embiste mitad más y pica menos de la mitad.
- **Contra la mano novata**, 400 rondas por cifra y error de 2.5 puntos:

  | Chícharo | El Cuete | Don Clavo | Chispa | Doña Aguja | Paloma | La Seño |
  |---|---|---|---|---|---|---|
  | 18.8 % | 39.3 % | 21.5 % | 47.3 % | 48.3 % | 34.5 % | 31.8 % |

  Chispa todavía se reconoce: 47 % de jalones con madre contra 5 % de la mano novata, y es la que más embiste. El control revisa a la peor de las siete con el tope de 55 %.
- **En aprendiz no hay control**, solo la tabla. Chícharo es el más fácil en los tres niveles, aunque de novatos Don Clavo anda cerca: plantarse le gasta giro contra alguien que nunca lo embiste.
- **El triángulo del ADR 0009 se ve a medias:** la picadora le gana al dormilón (71.1 %) y el dormilón al andariego (59.1 %), pero el andariego no le gana a la picadora (41 %). Embestir no es moverse: cada embestida lo ladea, y ella no le da a quién embestir plantado.
- Un plantado se sigue resbalando unos centímetros. Quien solo le tira a donde está falla una de cada tres.

## Alternativas descartadas

- **Una mano por vecino, sin niveles:** el menú ya tiene su escala y habría que afinar veintiuna manos.
- **Que se plantara al ver el aviso de la embestida, sin reflejo:** contestaba más rápido que nadie.
- **Medir siempre del mismo lado:** en `tools/juega.js` el segundo piensa después y ve antes el aviso del otro. A las contras que se plantan les regalaba unos 15 puntos. Aquí se turnan el lado.

## Verificación

`test/manas.test.js`: que cada vecino traiga la suya, que sean puro dato, que nadie conteste antes que la experta, que sin maña salgan las rondas de antes y que cada quien haga lo suyo. El bloque `manas` de `npm run balance` cuida lo que gana cada quien, su contra, su rasgo, los dos lados del triángulo que sí se ven y el tope de la bienvenida, con 600 y 400 rondas por cifra para no encarecer el CI. Las de experto son las primeras de las 1500 de arriba. La tabla completa, por nivel: `node tools/manas.js`.
