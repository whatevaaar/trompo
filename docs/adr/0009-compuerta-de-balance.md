# ADR 0009 · Compuerta de balance

Estado: aceptada (2026-12-30)

## Contexto

Queremos piso (cualquiera echa a andar un trompo), techo (quien sabe, gana) y variedad (ninguna pieza obligada). Las tres cosas se rompen en silencio al mover un número.

## Decisión

`npm run balance` juega con la física real y manos simuladas (`src/partida/manos.js`), que son también los rivales del juego. Falla si se sale de su rango:

| Control | Rango | Hoy |
|---|---|---|
| Tiros de novato que bailan 8 s o más | ≥ 98 % | 100.0 % |
| Experto contra novato, por ronda | 75–90 % | 85.6 % |
| Aprendiz contra novato | 55–75 % | 61.3 % |
| Experto contra aprendiz | 60–80 % | 69.1 % |
| Experto que embiste contra uno que no | 55–65 % | 57.9 % |
| Experto que se planta a tiempo contra uno que no | 55–65 % | 56.6 % |
| Experto que pica bien contra uno que no | 55–65 % | 56.7 % |
| Mantener siempre contra usarlo bien | ≤ 25 % | 1.4 % |
| Picar para huir contra no picar | ≤ 45 % | 23.9 % |
| Embestir sin parar contra usarla bien | ≤ 35 % | 16.1 % |
| Jalar con madre contra un buen jalón | 45–55 % | 48.1 % |
| Encuentros por ronda entre expertos | 3.5–6 | 3.7 |
| Lo que dura la ronda entre expertos, mediana | 8–15 s | 11.0 s |
| Final sin contacto entre expertos, mediana | ≤ 3 s | 0.9 s |
| Todo al azar contra nada | ≤ 45 % | 18.1 % |
| Gana quien abre | 45–55 % | 50.2 % |
| Mejor y peor de los 27 armados contra el resto | 40–60 % | 44.3–57.9 % |

Quién le gana a quién se mide aparte, en la situación concreta: dos trompos cerca y una sola jugada (`tools/contras.js`). La persona simulada contesta entre 0.24 y 0.34 s después del aviso.

| Situación | Gana quien ataca | Hoy |
|---|---|---|
| Embestir a un distraído | 60–80 % | 72.3 % |
| Embestir a quien ya estaba plantado | ≤ 35 % | 15.6 % |
| Embestir a quien se planta al ver el aviso | ≤ 45 % | 19.2 % |
| Picar a un plantado | ≥ 75 % | 99.9 % |
| Picar a quien se quita | ≤ 45 % | 39.1 % |

Los controles del barranco están en el ADR 0026; los de las mañas, en el 0029, los de los montones, en el 0033, los de tres trompos, en el 0035, y los de que las piezas se distingan, en el 0037. Las cifras vigentes, con muestra y error, están en `tools/balance-controles.json`.

**Cambios frente a lo platicado:** el mínimo de experto contra novato se propuso en 80 % y quedó en 75 %. Se midió que subir el piso baja el techo, y ganó el piso. Una partida es a dos de tres, así que la ventaja por partida es mayor.

**El triángulo de estilos** (picador > dormilón > andariego > picador) no sale de las piezas: están parejas y no se contrarrestan con claridad. Sale de la estrategia, y por eso lo traen las mañas de los vecinos (ADR 0029), cada una con su punta:

| Lado | Quién | Gana | |
|---|---|---|---|
| Picador contra dormilón | Doña Aguja, clavo, contra Don Clavo, chata | 71.1 % | con control |
| Dormilón contra andariego | Don Clavo contra El Cuete, bola | 59.1 % | con control |
| Andariego contra picador | El Cuete contra Doña Aguja | 41 % | **no se ve** |

**Pendiente:** el tercer lado. El andariego que hay embiste, y embestir no es quitarse. No hay control hasta que alguno gane moviéndose o haya datos de personas.

## Consecuencias

Las manos son modelos y no personas. La compuerta cuida que un cambio no rompa lo que hay; si es divertido lo dice jugar.

## Verificación

`npm run balance` en el CI y `test/balance.test.js`.
