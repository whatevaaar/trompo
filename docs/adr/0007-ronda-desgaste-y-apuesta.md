# ADR 0007 · Ronda, desgaste y apuesta

Estado: aceptada (2026-12-30)

## Contexto

Queremos riesgo sin bola de nieve: perder no debe hacerte perder más. Lo decidió el dueño el 30-dic-2026.

## Decisión

### Hecho

- **Pierde la ronda** el primer trompo que se detiene o al que se le rompe una pieza. Salirse del círculo no elimina.
- **Dos de tres.** Abre quien ganó la ronda anterior, porque abrir es quedar de blanco.
- **El desgaste lo causan los golpes**, ganes o pierdas. Solo marca la punta: golpea la pieza ajena y, si el golpe es fuerte, también se marca ella.
- **Estados:** sana, marcada, rajada, rota. Rinde igual hasta romperse. Un golpe baja un estado, como máximo.
- Una pieza rota se cambia por un repuesto sano para la siguiente ronda.

### Decidido, sin implementar

- **De a mentís** nada se conserva. **De a devis** el desgaste se queda entre partidas.
- **La apuesta** es la única forma de perder una pieza para siempre. El rival escoge una de las tres que traes puestas.
- **Una pieza rota no se destruye:** queda inservible hasta pasar por el taller. Si rompes la que apostó tu rival, te la llevas rota.
- **El taller** acepta repetidas como pago: por ejemplo, tres puntas de plástico por reparar una de metal.
- **El juego inicial** no se desgasta ni se pierde.
- Ningún material es simplemente mejor que otro.
- **Barranco** (2026-12-30): en los patios que lo tengan, caerse pierde la ronda. El patio normal conserva el bordo, y ahí salirse sigue sin eliminar.

## Consecuencias

Con piezas sanas casi nada se rompe en una partida (0.7 % de las rondas). Con una rajada sube a 20 %. La rotura es una historia entre partidas y no una sorpresa. La meta inicial de 15 a 25 % se aplica a quien llega con una pieza rajada.

## Verificación

`test/partida.test.js` y los controles `mesa/sanas` y `mesa/rajadas` de `npm run balance`. Lo no implementado traerá sus pruebas.
