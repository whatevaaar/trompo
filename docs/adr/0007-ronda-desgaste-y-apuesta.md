# ADR 0007 · Ronda, desgaste y apuesta

Estado: aceptada (2026-12-30). El ADR 0038 reemplaza «Entre partidas», completo.

## Contexto

Queremos riesgo sin bola de nieve: perder no debe hacerte perder más. Lo decidió el dueño el 30-dic-2026.

## Decisión

### Hecho

- **Pierde la ronda** el primer trompo que se detiene o al que se le rompe una pieza. Salirse del círculo no elimina. Con más de dos, queda fuera y los demás siguen (ADR 0035).
- **Barranco:** en los lugares que lo tienen, caerse pierde la ronda (ADR 0026). Los demás conservan el bordo, y ahí salirse sigue sin eliminar.
- **Dos de tres.** Abre quien ganó la ronda anterior, porque abrir es quedar de blanco.
- **El desgaste lo causan los golpes**, ganes o pierdas. Solo marca la punta: golpea la pieza ajena y, si el golpe es fuerte, también se marca ella.
- **Estados:** sana, marcada, rajada, rota. Rinde igual hasta romperse. Un golpe baja un estado, como máximo.
- Una pieza rota se cambia por un repuesto sano para la siguiente ronda.

### Entre partidas

Las reglas están en el ADR 0031 y cómo se juegan, en el ADR 0034.

- **De a mentís** nada se conserva, aunque ganar puede traer un regalo. **De a devis** el desgaste se queda entre partidas.
- **La apuesta** es la única forma de que te quiten una pieza para siempre: lo demás que se va lo escoges tú, en el taller o por falta de lugar. El rival escoge una de las tres que traes puestas; las iniciales no cuentan. Si ganas, te llevas una de las suyas que tú escoges.
- **Una pieza rota no se destruye:** queda inservible hasta pasar por el taller. Si rompes la que apostó tu rival, te la llevas rota.
- **Los vecinos regalan** una pieza la primera vez que les ganas, y otra si ya no te queda ninguna ganada útil.
- **El taller** acepta como pago repetidas del mismo lugar: 1 por una marcada, 2 por una rajada y 3 por una rota.
- **El juego inicial** no se desgasta ni se pierde. Con puras iniciales puestas, la partida es de a mentís.

### Decidido, sin implementar

- **Materiales:** el catálogo todavía no los tiene. Ningún material es simplemente mejor que otro.

## Consecuencias

Con piezas sanas casi nada se rompe en una partida (0.7 % de las rondas). Con una rajada sube a 20 %. La rotura es una historia entre partidas y no una sorpresa. La meta inicial de 15 a 25 % se aplica a quien llega con una pieza rajada.

## Verificación

`test/partida.test.js` y los controles `mesa/sanas` y `mesa/rajadas` de `npm run balance`. La colección, la apuesta y el taller, en `test/coleccion.test.js`. Lo no implementado traerá sus pruebas.
