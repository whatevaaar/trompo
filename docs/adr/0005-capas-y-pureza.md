# ADR 0005 · Capas y módulos puros

Estado: aceptada (2026-12-30)

## Contexto

El balance juega decenas de miles de rondas en Node con el mismo código que corre en el teléfono. Eso exige que las reglas no sepan que existe una pantalla.

## Decisión

| Capa | Qué es | Importa de |
|---|---|---|
| `src/main.js`, `src/pelea.js`, `src/sucesos.js`, `src/reta.js`, `src/rumbo.js`, `src/paginas.js`, `src/marca.js` | Unen todo: la página, el ciclo de la partida, lo que se percibe, quién se para enfrente y qué se guarda, a dónde se va, lo que enseña cada pantalla y la puntería. No deciden reglas | todas |
| `src/interfaz/` | Formularios y dedo | entrada, piezas, base |
| `src/dibujo/` | Three.js | fisica, piezas, base |
| `src/efectos/` | Hápticos y, después, sonido | base |
| `src/entrada/` | Del trazo al tiro | base |
| `src/partida/` | Ronda, acciones, desgaste, manos | fisica, piezas, base |
| `src/fisica/` | Cuerpo rígido y contactos | piezas, base |
| `src/piezas/` | Catálogo y pinta | base |
| `src/base/` | Vectores, números, azar | nada |

`base`, `piezas`, `fisica`, `partida` y `entrada` son **puros**: reciben el azar y el tiempo, y no tocan el DOM ni importan paquetes de fuera. Los ciclos no tienen excepción.

## Cómo pedir una excepción

Recibe el dato como argumento desde `main.js`. Si no se puede, edita `capas` en `tools/repo-rules.json` y explícalo en el PR.

## Verificación

`tools/check-repo.js`, regla `capas` (`tools/check-capas.js`), y `capas/pureza` en ESLint (`tools/eslint-pureza.js`).
