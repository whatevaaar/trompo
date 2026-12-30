# ADR 0001 · Reglas del repo

Estado: aceptada (2026-12-30)

## Contexto

Volteazo puso estas reglas cuando ya había un `game.js` de 5000 líneas y documentos sueltos, y tuvo que congelar lo existente en líneas base. Aquí se empieza con ellas.

## Decisión

- **Markdown:** solo `README.md` (qué es y cómo correrlo), `HANDOFF.md` (la referencia viva, solo lo vigente, hasta 60 KB), `docs/adr/` y `docs/estetica/`.
- **Raíz:** solo lo que las herramientas buscan ahí (`root.allowed`). El código va en `src/`, `test/` y `tools/`.
- **Tamaño:** 400 líneas por módulo de `src/`, 600 en herramientas, 800 en pruebas, 600 KB por archivo.
- **Build:** 1 MB para la primera descarga. Hoy, unos 0.5 MB, casi todo Three.js.
- **Recorridos:** cero esperas de tiempo fijo.
- **Las líneas base nacen vacías.** Si algo entra, solo puede bajar (`--update-baseline`).

## Cómo pedir una excepción

Primero intenta cumplir. Si no se puede, edita a mano `tools/repo-rules.json` en el mismo PR y di qué regla, por qué y cuándo se quita. La aprueba el dueño.

## Consecuencias

Un archivo grande se parte antes de existir. Cuesta decidir dónde va cada cosa desde el principio.

## Verificación

`tools/check-repo.js` (`npm run check:repo`, y con `--bundle` después de compilar), con las reglas en `tools/repo-rules.json`. Corre en el CI.
