# ADR 0003 · Main siempre en verde

Estado: aceptada (2026-12-30)

## Contexto

El `main` de Volteazo falló 20 corridas seguidas porque el balance completo solo corría después de integrar y un control medía con muy pocos tiros. Vercel publicará `main`: en rojo, es producción sin revisar.

## Decisión

1. Nada se integra en rojo, y `main` en rojo es lo primero que se arregla.
2. El PR y `main` pasan por el mismo plan (abajo). `regression` corre siempre: exige `success` en lo que tocaba y que lo omitido esté en el plan. Si algo falló, se canceló o no corrió sin motivo, sale en rojo.
3. Sin `continue-on-error`, sin otro `if` de trabajo que el del plan y con `fail-fast: false`.
4. Un control que falla sin que el juego cambie es un defecto del control. No se vuelve a correr hasta que salga verde.
5. Cada control de balance declara en `tools/balance-controles.json` su muestra, la cifra de hoy y su error. Entre la cifra y el límite debe haber 2.33 errores; si no los hay, lleva `filo` con el motivo.
6. Un límite solo se mueve con una razón de juego, escrita en el PR.

Una rama y un PR por fase. El CI de un PR debe tardar 12 minutos o menos: si se pasa, se parte el trabajo más largo.

Cada parte de e2e debe tardar 10 minutos o menos, con los tiempos que `npm run test:e2e` escribe junto a cada recorrido. Un recorrido nuevo va en la parte más corta; si uno solo no cabe, se divide. El límite de 15 minutos del trabajo es para lo que se atora: lo que corta no dice qué falló ni deja correr lo que sigue. El mismo trabajo ha tardado el doble de una corrida a otra: las partes, también las de balance, se reparten con la lenta.

Un recorrido no supone cuánto tiempo pasa entre dos pasos suyos: el CI dibuja sin GPU, a unos cuantos cuadros por segundo, y su ritmo cambia de una corrida a otra.

### Qué corre

GitHub cobra cada trabajo por minuto completo. `basico` corre siempre (reglas, lint, formato, unitarias y build) y decide lo demás con `tools/ci-plan.js`:

- **Solo lo que el cambio puede mover.** A dónde llegan `e2e` y `balance` sale de sus imports, no de una lista. Las dependencias, el workflow y lo que nadie conoce piden todo. La documentación no pide nada.
- **Contra el último `main` verde,** no contra el último `main`: si aquel falló, lo que quedó sin probar sigue pendiente. Si no se puede comparar, corre todo.
- **En borrador, lo caro espera** a que el PR se marque como listo. `regression` en verde sobre un borrador solo habla de lo barato, y el resumen lo dice. Al marcarlo hay que esperar la corrida nueva antes de integrar.
- **Lo ya probado no se repite.** Una corrida verde y completa deja un comprobante con el árbol de git que probó. Si al integrar queda ese mismo árbol, `main` no lo vuelve a jugar. Dura 30 días; sin él, corre lo que toque.
- **A mano** (`workflow_dispatch`) corre todo.

`node tools/ci.js prueba <base> [hasta]` dice qué pediría un cambio.

## Cómo pedir una excepción

En el PR que la necesita, con motivo y fecha de retiro. La aprueba el dueño.

## Consecuencias

El comprobante confía en quien puede escribir en el repo: alguien así podría fabricar uno.

El azar de los controles usa semillas fijas: el mismo código da la misma cifra. Un cambio de física equivale a otra muestra.

## Verificación

`tools/check-repo.js`, regla `ci` (`tools/check-ci.js`), `test/ci.test.js` para el plan y el veredicto, y `test/balance.test.js` para las partes y los márgenes. La protección de `main` se configura a mano en GitHub y está pendiente.
