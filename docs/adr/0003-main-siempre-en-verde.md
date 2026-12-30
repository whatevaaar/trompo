# ADR 0003 · Main siempre en verde

Estado: aceptada (2026-12-30)

## Contexto

El `main` de Volteazo falló 20 corridas seguidas porque el balance completo solo corría después de integrar y un control medía con muy pocos tiros. Vercel publicará `main`: en rojo, es producción sin revisar.

## Decisión

1. Nada se integra en rojo, y `main` en rojo es lo primero que se arregla.
2. El PR y `main` corren los mismos trabajos, en paralelo. `regression` corre siempre y exige que todos den `success`.
3. Sin `continue-on-error`, sin trabajos que se omitan y con `fail-fast: false`.
4. Un control que falla sin que el juego cambie es un defecto del control. No se vuelve a correr hasta que salga verde.
5. Cada control de balance declara en `tools/balance-controles.json` su muestra, la cifra de hoy y su error. Entre la cifra y el límite debe haber 2.33 errores; si no los hay, lleva `filo` con el motivo.
6. Un límite solo se mueve con una razón de juego, escrita en el PR.

Una rama y un PR por fase. El CI de un PR debe tardar 10 minutos o menos: si se pasa, se parte el trabajo más largo.

## Cómo pedir una excepción

En el PR que la necesita, con motivo y fecha de retiro. La aprueba el dueño.

## Consecuencias

El azar de los controles usa semillas fijas: el mismo código da la misma cifra. Un cambio de física equivale a otra muestra.

## Verificación

`tools/check-repo.js`, regla `ci` (`tools/check-ci.js`), y `test/balance.test.js` para las partes y los márgenes. La protección de `main` se configura a mano en GitHub y está pendiente.
