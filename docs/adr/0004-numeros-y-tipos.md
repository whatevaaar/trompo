# ADR 0004 · Sin números mágicos y con tipos estrictos

Estado: aceptada (2026-12-30)

## Contexto

El juego vive de su tuning. Volteazo congeló 1593 literales sueltos y 94 errores de tipos al adoptar estas reglas tarde.

## Decisión

- Un número con significado tiene nombre: una constante, o una tabla del sistema al que pertenece, con su unidad. Solo se eximen -1, 0, 1, 2 y 100, los índices, los valores por defecto y los enteros junto a π.
- El código es JavaScript con JSDoc y TypeScript lo revisa en `strict`. No hay paso de compilación para Node: las herramientas de balance importan `src/` tal cual.
- No hay línea base para ninguna de las dos.

## Cómo pedir una excepción

`// eslint-disable-next-line trompo/no-magic-numbers -- motivo` o `// @ts-expect-error -- motivo`, con el motivo.

## Verificación

`npm run lint`: `tsc` y la regla `trompo/no-magic-numbers` (`tools/eslint-numeros.js`).
