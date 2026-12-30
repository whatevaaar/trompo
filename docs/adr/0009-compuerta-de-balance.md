# ADR 0009 · Compuerta de balance

Estado: aceptada (2026-12-30)

## Contexto

Queremos piso (cualquiera echa a andar un trompo), techo (quien sabe, gana) y variedad (ninguna pieza obligada). Las tres cosas se rompen en silencio al mover un número.

## Decisión

`npm run balance` juega con la física real y manos simuladas (`src/partida/manos.js`), que son también los rivales del juego. Falla si se sale de su rango:

| Control | Rango | Hoy |
|---|---|---|
| Tiros de novato que bailan 8 s o más | ≥ 98 % | 98.1 % |
| Experto contra novato, por ronda | 75–90 % | 78.2 % |
| Aprendiz contra novato | 55–75 % | 57.6 % |
| Experto con habilidades contra uno sin ellas | 55–65 % | 58.0 % |
| Habilidades al azar contra ninguna | ≤ 45 % | 27.1 % |
| Gana quien abre | 45–55 % | 48.7 % |
| Mejor y peor de los 27 armados contra el resto | 40–60 % | 44.8–57.2 % |

Las cifras vigentes, con muestra y error, están en `tools/balance-controles.json`.

**Cambios frente a lo platicado:** el mínimo de experto contra novato se propuso en 80 % y quedó en 75 %. Se midió que subir el piso baja el techo, y ganó el piso. Una partida es a dos de tres, así que la ventaja por partida es mayor.

**Pendiente: el triángulo de estilos** (picador > dormilón > andariego > picador). Las piezas están parejas, pero no se contrarrestan con claridad. Las manos simuladas juegan igual con cualquier punta, así que no pueden mostrarlo. No hay control hasta que cada punta tenga su estrategia o haya datos de personas.

## Consecuencias

Las manos son modelos y no personas. La compuerta cuida que un cambio no rompa lo que hay; si es divertido lo dice jugar.

## Verificación

`npm run balance` en el CI y `test/balance.test.js`.
