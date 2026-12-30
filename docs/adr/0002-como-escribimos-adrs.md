# ADR 0002 · Cómo escribimos y hacemos cumplir los ADR

Estado: aceptada (2026-12-30)

## Contexto

En Volteazo funcionó que cada decisión duradera tuviera su ADR y que lo verificable lo revisara una máquina. Se adopta igual.

## Decisión

- Un ADR por decisión que dure más que una fase y que alguien podría querer revertir sin saber por qué se tomó.
- `docs/adr/NNNN-titulo-en-kebab-case.md`, sin acentos. El número no se reutiliza.
- Bajo el título, `Estado:` con `propuesta`, `aceptada (fecha)`, `reemplazada por NNNN` u `obsoleta`.
- Contexto, Decisión y Verificación no faltan.
- Uno aceptado no se reescribe para cambiar la decisión: se reemplaza con otro.
- Si una máquina puede comprobar la regla, la comprobación entra en el mismo PR y el ADR la nombra.

## Verificación

`tools/check-repo.js`, regla `adrs`: nombre, título, estado, números repetidos y que cada grupo de reglas cite un ADR que nombre a su herramienta.
